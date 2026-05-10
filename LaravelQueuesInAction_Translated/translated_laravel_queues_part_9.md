## Khởi tạo Cơ sở dữ liệu Không máy chủ (Provisioning a Serverless Database)

Trong thử thách này, chúng ta muốn người dùng có thể khởi tạo một cơ sở dữ liệu serverless trên nền tảng AWS. Để làm được điều đó, chúng ta cần tạo một mạng (network), cấp quyền truy cập internet cho mạng đó, và sau đó mới tạo cơ sở dữ liệu.

Mỗi bước này có thể mất tới 5 phút để hoàn thành. AWS sẽ bắt đầu quá trình cho chúng ta với trạng thái `provisioning` (đang khởi tạo) và chúng ta sẽ phải theo dõi tài nguyên cho đến khi trạng thái trở thành `active` (hoạt động). Chúng ta không thể thực hiện bước tiếp theo cho đến khi tài nguyên từ bước trước đó đã sẵn sàng.

Phương thức `handle` của job `EnsureANetworkExists` có thể trông như sau:

```php
public function handle()
{
    $network = Network::first();
    
    if ($network && $network->isActive()) {
        // Nếu đã có mạng và nó đã hoạt động, không cần làm gì cả.
        return;
    }
    
    if (!$network) {
        Network::create(...);
        // Tạo mạng và kiểm tra lại sau 2 phút để xem nó đã hoạt động chưa.
        return $this->release(120);
    }
    
    // Kiểm tra lại sau 2 phút.
    return $this->release(120);
}
```

Nếu mạng chưa tồn tại, chúng ta tạo mới và đợi nó hoạt động. Job này có thể được nhả lại hàng đợi và thử lại vài lần cho đến khi trạng thái mạng chuyển sang `active`.

Job `EnsureNetworkHasInternetAccess` cũng hoạt động tương tự:

```php
public function handle()
{
    $network = Network::first();
    if ($network->hasInternetAccess()) {
        return;
    }
    $network->addInternetAccess();
    return $this->release(120);
}
```

Cuối cùng, job `CreateDatabase` tạo instance cơ sở dữ liệu bằng cách gắn nó vào mạng và theo dõi trạng thái:

```php
public function handle()
{
    $network = Network::first();
    if ($this->database->isActive()) {
        return;
    }
    if (! $this->database->isAttached()) {
        $network->attachDatabase($this->database);
        return $this->release(120);
    }
    return $this->release(120);
}
```

Ba job này cần được chạy lần lượt. Chúng ta cũng cần dọn dẹp các tài nguyên đã tạo trong trường hợp bất kỳ bước nào bị thất bại. Bạn có thể coi nó giống như một database transaction, nơi tất cả các cập nhật đều thành công hoặc mọi thứ được khôi phục về trạng thái ban đầu.

---

## Dispatch một Chuỗi các Job (Dispatching a Chain of Jobs)

Command bus của Laravel cung cấp một phương thức để dispatch một chuỗi các job. Đây là cách chúng ta có thể sử dụng nó:

```php
$database = Database::create([
    'status' => 'provisioning'
]);

Bus::chain([
    new EnsureANetworkExists(),
    new EnsureNetworkHasInternetAccess(),
    new CreateDatabase($database)
])->dispatch();
```

Đầu tiên, chúng ta tạo một bản ghi database với trạng thái `provisioning`. Sau đó, chúng ta dispatch chuỗi bằng `Bus::chain`. Không giống như batch, các job bên trong một chuỗi được xử lý theo thứ tự tuần tự. Nếu một job chưa hoàn thành, nó sẽ được thử lại cho đến khi thành công (sau đó job tiếp theo trong chuỗi mới được dispatch) hoặc thất bại hoàn toàn (sau đó toàn bộ chuỗi sẽ bị xóa).

### Xử lý Thất bại (Handling Failure)
Trong trường hợp thất bại, chúng ta cần một cách để hoàn tác (rollback) bất kỳ thay đổi nào đã xảy ra. Quy trình hoàn tác thông minh các hiệu ứng của một chuỗi job được gọi là "**Giao dịch bù trừ**" (Compensating Transaction).

Dưới đây là logic xử lý:

```php
$network = Network::first();
if (! $network->usedByOtherResources()) {
    $network->delete();
    return;
}
if (! $network->activeDatabases()->count()) {
    $network->removeInternetAccess();
}
```

Để chạy giao dịch bù trừ này, chúng ta có thể gắn nó vào chuỗi bằng phương thức `catch()`:

```php
Bus::chain([
    new EnsureANetworkExists(),
    new EnsureNetworkHasInternetAccess(),
    new CreateDatabase($database)
])->catch(function() {
    $network = Network::first();
    if (! $network->usedByOtherResources()) {
        $network->delete();
        return;
    }
    if (! $network->activeDatabases()->count()) {
        $network->removeInternetAccess();
    }
})->dispatch();
```

Nếu bất kỳ job nào trong chuỗi thất bại, closure được truyền vào `catch()` sẽ được thực thi.

> **Chú ý:** Khi nói một job "thất bại", nghĩa là nó đã tiêu tốn hết tất cả số lần thử (retries) đã cấu hình. `catch()` sẽ không được gọi cho đến khi tất cả các lần thử của job bị cạn kiệt.
> **Chú ý:** Phương thức `failed()` bên trong job bị lỗi cũng sẽ được kích hoạt sau khi closure từ phương thức `catch()` được gọi.

### Giữ cho Giao dịch bù trừ Ngắn gọn
Closure được truyền vào `catch()` sẽ được gọi trước khi worker xóa job khỏi hàng đợi và lấy job khác. Nếu thời gian chạy job cộng với thời gian thực thi closure vượt quá `timeout` của job, worker sẽ thoát ngay lập tức và bạn có thể rơi vào trạng thái hệ thống không nhất quán.

Vì vậy, hãy luôn cố gắng giữ các tác vụ bên trong `catch()` hoặc phương thức `failed()` càng ngắn càng tốt. Nếu bạn cần thực hiện công việc tốn thời gian, hãy dispatch một queued job khác:

```php
Bus::chain([
    // ...
])->catch(function() {
    $network = Network::first();
    RemoveUnusedNetworkResources::dispatch($network);
})->dispatch();
```

---

## Tạo Báo cáo Phức tạp (Generating Complex Reports)

Kích thước và cấu trúc dữ liệu có thể làm cho việc tạo báo cáo trở nên rất phức tạp và tốn thời gian. Chạy tác vụ này trong nền sẽ giúp phản hồi người dùng nhanh hơn.

Thử thách này bao gồm việc đọc dữ liệu từ một bảng tính lớn, chuyển đổi nó sang dạng đơn giản hơn, lưu trữ và sau đó tạo bản tóm tắt cuối cùng. Để giữ các job ngắn gọn, chúng ta sẽ chia thành các job riêng biệt:
- `ExtractData` (Trích xuất dữ liệu)
- `TransformChunk` (Chuyển đổi từng phần)
- `StoreData` (Lưu trữ dữ liệu)
- `GenerateSummary` (Tạo tóm tắt)

### Kết hợp Chaining và Batching
Trong khi trích xuất dữ liệu, chúng ta sẽ chia nó thành các phần nhỏ (chunks). Điều này cho phép chúng ta xử lý các phần này song song và tạo báo cáo nhanh hơn.

```php
$report = Report::create([...]);

Bus::chain([
    new ExtractData($report),
    function () use ($report) {
        $jobs = collect($report->chunks)->mapInto(TransformChunk::class);
        Bus::batch($jobs)->dispatch();
    }
])->dispatch();
```

Khi job `ExtractData` kết thúc, Laravel sẽ dispatch job tiếp theo trong chuỗi. Trong trường hợp này, đó là một closure. Khi closure chạy, nó sẽ thu thập các phần đã tạo và dispatch một batch gồm các job `TransformChunk`.

### Dispatch một Chuỗi sau khi Batch kết thúc
Sau khi batch chạy xong, chúng ta cần thu thập các phần đã được chuyển đổi và lưu vào database. Chỉ sau đó, chúng ta mới có thể tạo bản tóm tắt:

```php
$jobs = $report->chunks->mapInto(TransformChunk::class);

Bus::batch($jobs)->then(function() use($report) {
    Bus::chain([
        new StoreData($report),
        new GenerateSummary($report)
    ])->dispatch();
})->dispatch();
```

Kế hoạch thực thi sẽ như sau:
1. START
2. -> Chạy `ExtractData`
3. THEN -> Dispatch nhiều job `TransformChunk`
4. THEN -> Chạy song song tất cả các job `TransformChunk` trong batch
5. THEN -> Dispatch một chuỗi (chain)
6. THEN -> Chạy `StoreData`
7. THEN -> Chạy `GenerateSummary`
8. END

### Làm cho Code dễ đọc hơn
Đoạn code trên có thể hơi khó hiểu. Để dễ đọc hơn, chúng ta có thể tạo một class `ReportGenerationPlan`:

```php
class ReportGenerationPlan {
    public static function start($report)
    {
        Bus::chain([
            new ExtractData($report),
            function () use ($report) {
                static::step2($report);
            }
        ])->catch(function() use ($report) {
            static::failed($report);
        })->dispatch();
    }

    private static function step2($report)
    {
        $jobs = $report->chunks->mapInto(TransformChunk::class);
        Bus::batch($jobs)
            ->then(function() use ($report) {
                static::step3($report);
            })
            ->catch(function() use ($report) {
                static::failed($report);
            })->dispatch();
    }

    private static function step3($report)
    {
        Bus::chain([
            new StoreData($report),
            new GenerateSummary($report)
        ])->catch(function() use ($report) {
            static::failed($report);
        })->dispatch();
    }

    private static function failed($report)
    {
        // Thực hiện công việc dọn dẹp ...
        $report->update(['status' => 'failed']);
    }
}
```

> **Cảnh báo:** Luôn sử dụng các static methods trong các class "kế hoạch" (plan) để tránh sử dụng `$this` bên trong closure. Việc serialize một closure chứa `$this` thường hay gặp lỗi.

Để bắt đầu, bạn chỉ cần gọi: `ReportGenerationPlan::start($report);`

---

## Tổng hợp Tin nhắn (Message Aggregation)

Thử thách: Một ứng dụng thu thập tin nhắn từ các nền tảng mạng xã hội khác nhau và đưa chúng vào một nền tảng hỗ trợ khách hàng duy nhất. Thách thức ở đây là **đảm bảo thứ tự phân phát tin nhắn** cho mỗi khách hàng.

Nếu chúng ta dispatch một job cho mỗi tin nhắn nhận được, không có gì đảm bảo worker sẽ lấy chúng theo đúng thứ tự. Ví dụ: trong khi tin nhắn 1 đang được xử lý, nền tảng hỗ trợ gặp sự cố nên job bị nhả lại hàng đợi. Trong khi đó, tin nhắn 2 đến và được xử lý thành công trước khi tin nhắn 1 được thử lại.

Để đảm bảo thứ tự, chúng ta chỉ muốn gửi tin nhắn 2 nếu tin nhắn 1 đã được gửi thành công.
