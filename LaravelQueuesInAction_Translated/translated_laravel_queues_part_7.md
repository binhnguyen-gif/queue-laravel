### Xử lý Giới hạn Tỷ lệ API (Tiếp theo)

Bằng cách sử dụng giá trị từ header `Retry-After` làm khoảng thời gian trễ khi nhả job (release job):

```php
return $this->release(
    $secondsRemaining
);
```

Bằng cách đó, job sẽ sẵn sàng ngay khi các request được phép thực hiện lại.

> **Cảnh báo:** Khi làm việc với dữ liệu đầu vào từ các dịch vụ bên ngoài — bao gồm cả các headers — bạn nên kiểm tra tính hợp lệ của dữ liệu đó trước khi sử dụng.

Bây giờ chúng ta sẽ kiểm tra cache key đó ở đầu phương thức `handle()` và nhả job về hàng đợi nếu cache key chưa hết hạn:

```php
public function handle()
{
    if ($timestamp = Cache::get('api-limit')) {
        return $this->release(
            $timestamp - time()
        );
    }
    // ...
}
```

`$timestamp - time()` sẽ cho chúng ta biết số giây còn lại cho đến khi các request được phép thực hiện.
Dưới đây là toàn bộ logic:

```php
public function handle()
{
    if ($timestamp = Cache::get('api-limit')) {
        return $this->release(
            $timestamp - time()
        );
    }

    $response = Http::acceptJson()
        ->timeout(10)
        ->withToken('...')
        ->get('https://...');

    if ($response->failed() && $response->status() == 429) {
        $secondsRemaining = $response->header('Retry-After');
        
        Cache::put(
            'api-limit',
            now()->addSeconds($secondsRemaining)->timestamp,
            $secondsRemaining
        );

        return $this->release(
            $secondsRemaining
        );
    }
    // ...
}
```

> **Chú ý:** Trong phần này chúng ta chỉ xử lý lỗi request 429. Trong thực tế, bạn sẽ cần xử lý cả các lỗi 4xx và 5xx khác.

### Thay thế Giới hạn số lần thử (Tries Limit) bằng Thời gian hết hạn (Expiration)
Vì request có thể bị tiết lưu (throttled) nhiều lần, tốt hơn là sử dụng cấu hình hết hạn job thay vì đặt giới hạn số lần thử tĩnh.

```php
public $tries = 0;

public function retryUntil()
{
    return now()->addHours(12);
}
```

Bây giờ nếu job bị tiết lưu nhiều lần, nó sẽ không thất bại cho đến khi hết thời gian 12 giờ.

### Giới hạn Exceptions
Trong trường hợp một exception không được xử lý ném ra từ bên trong job, chúng ta không muốn nó tiếp tục thử lại trong suốt 12 giờ. Vì lý do đó, chúng ta sẽ đặt giới hạn cho số lượng exception tối đa được phép:

```php
public $tries = 0;
public $maxExceptions = 3;
```

Bây giờ job sẽ được thử lại trong 12 giờ, nhưng sẽ thất bại ngay lập tức nếu có 3 lần thử thất bại do exception hoặc timeout.

---

## Giới hạn Job Đồng thời (Limiting Job Concurrency)

Đây là một thử thách tôi nhận được qua email từ một thành viên trong cộng đồng:
*Một công ty phân tích dữ liệu (business intelligence) cho phép khách hàng tạo báo cáo theo yêu cầu. Mỗi khách hàng chỉ có thể có tối đa 5 báo cáo được tạo cùng một lúc.*

Đây là cách job trông như thế nào:

```php
public function handle()
{
    $results = ReportGenerator::generate($this->report);
    
    $this->report->update([
        'status' => 'done',
        'results' => $results
    ]);
}
```

Việc tạo báo cáo mất vài phút để hoàn thành và kết quả được lưu trữ trong model `Report`.

### Phễu lọc Job (Funnelling Jobs)
Chúng ta muốn chỉ cho phép tối đa 5 job thuộc về cùng một khách hàng được chạy cùng lúc. Bất kỳ yêu cầu tạo báo cáo nào thêm từ cùng một khách hàng sẽ bị trì hoãn cho đến khi một trong 5 vị trí (slots) được giải phóng.

Laravel đi kèm với một số helper giới hạn tỷ lệ (rate limiting) có sẵn. Trong thử thách này, chúng ta sẽ sử dụng giới hạn đồng thời (**concurrency limiter**):

```php
public function handle()
{
    Redis::funnel($this->report->customer_id)
        ->limit(5)
        ->then(function () {
            $results = ReportGenerator::generate($this->report);
            
            $this->report->update([
                'status' => 'done',
                'results' => $results
            ]);
        }, function () {
            return $this->release(10);
        });
}
```

Sử dụng `Redis::funnel()`, chúng ta đã giới hạn việc thực thi tạo báo cáo chỉ có tối đa 5 lần thực thi đồng thời.

> **Chú ý:** Chúng ta sử dụng `customer_id` làm lock key để áp dụng giới hạn cho từng khách hàng.

Nếu chúng ta có thể giành được một vị trí trong 5 slot, limiter sẽ thực thi closure đầu tiên được truyền vào phương thức `then()`. Nếu không thể giành được slot, closure thứ hai sẽ được thực thi và job sẽ được nhả lại hàng đợi để thử lại sau 10 giây.

> **Chú ý:** Để sử dụng bộ giới hạn tỷ lệ, bạn cần cấu hình kết nối Redis trong file `database.php`. Queue connection của bạn không nhất thiết phải sử dụng driver redis để có thể sử dụng các bộ giới hạn tỷ lệ này.

### Chờ đợi trong vài giây
Theo mặc định, bộ giới hạn sẽ đợi 3 giây trước khi từ bỏ và nhả job. Bạn có thể kiểm soát thời gian chờ bằng cách sử dụng phương thức `block()`:

```php
Redis::funnel($this->report->customer_id)
    ->block(5)
    ->limit(...)
    ->then(...)
```

`block(5)` sẽ hướng dẫn bộ giới hạn tiếp tục cố gắng giành lấy khóa trong vòng 5 giây.

### Thiết lập Timeout cho một Slot
Theo mặc định, bộ giới hạn sẽ buộc giải phóng một slot sau 60 giây. Nếu việc tạo báo cáo mất hơn 60 giây, một slot sẽ bị trống và một job khác có thể bắt đầu, dẫn đến 6 job chạy đồng thời. Chúng ta không muốn điều đó.
Hãy cấu hình timeout là 5 phút:

```php
Redis::funnel($this->report->customer_id)
    ->releaseAfter(5 * 60)
    ->block(...)
    ->limit(...)
    ->then(...)
```

Bây giờ mỗi slot sẽ được giải phóng khi việc tạo báo cáo hoàn tất, hoặc sau khi 5 phút trôi qua.

### Quản lý số lần thử (Tries)
Vì job có thể được nhả lại hàng đợi nhiều lần, chúng ta sẽ cần giới hạn số lần thử bằng cách đặt `$tries` trong class job:

```php
public $tries = 10;
```

Tuy nhiên, nếu `ReportGenerator` ném ra một exception, chúng ta không muốn tiếp tục thử lại 10 lần. Vì vậy, chúng ta sẽ giới hạn các exception được phép chỉ còn 2:

```php
public $tries = 10;
public $maxExceptions = 2;
```

Bây giờ job sẽ được thử 10 lần, 2 trong số đó có thể là do exception hoặc job bị timeout.

---

## Giới hạn Tần suất Job (Limiting Job Rate)

Trong thử thách trước, chúng ta đã giới hạn sự đồng thời của một job tạo báo cáo là 5. Trong ví dụ này, chúng ta sẽ khám phá cách giới hạn việc tạo báo cáo chỉ 5 báo cáo mỗi giờ.

Thay vì sử dụng `Redis::funnel()`, chúng ta sẽ sử dụng một bộ giới hạn tích hợp khác gọi là `Redis::throttle()`:

```php
public function handle()
{
    Redis::throttle($this->report->customer_id)
        ->allow(5)
        ->every(60 * 60)
        ->then(function () {
            $results = ReportGenerator::generate($this->report);
            
            $this->report->update([
                'status' => 'done',
                'results' => $results
            ]);
        }, function () {
            return $this->release(60 * 10);
        });
}
```

Trong ví dụ trên, chúng ta cho phép 5 báo cáo được tạo mỗi giờ. Nếu tất cả các slot đã đầy, chúng ta sẽ nhả job để thử lại sau 10 phút.
Khoảng thời gian một giờ bắt đầu tính từ khi slot đầu tiên được chiếm dụng. Ví dụ: nếu báo cáo đầu tiên được bắt đầu lúc 10:30:30, bộ giới hạn sẽ reset lúc 11:30:30.

---

## Xử lý một Dịch vụ không Ổn định (Dealing With an Unstable Service)

Có một dịch vụ thường xuyên bị sập vài ngày một lần. Các HTTP request đến API của họ trả về lỗi 500 internal server error. Có thể mất tới vài giờ trước khi dịch vụ hoạt động trở lại.
Trong thử thách này, chúng ta cố gắng giảm thiểu tác động đến hệ thống khi dịch vụ đó bị sập.

Thông thường, chúng ta muốn ngừng gửi request đến dịch vụ nếu biết nó đã bị sập trong một thời gian. Điều này sẽ giúp tiết kiệm tài nguyên quý giá và tạo cơ hội cho các job khác trong hàng đợi — những job không giao tiếp với dịch vụ này — được xử lý.

Đây là cách job trông như thế nào:

```php
public function handle()
{
    $response = Http::acceptJson()
        ->timeout(10)
        ->get('...');

    if ($response->serverError()) {
        return $this->release(600);
    }
    // Sử dụng response để chạy business logic.
}
```

### Triển khai Mạch Ngắt (Circuit Breaker)
Những gì chúng ta muốn triển khai ở đây được gọi là mô hình "**Ngắt mạch**" (Circuit Breaker). Đó là một cách để ngăn ngừa lỗi lặp lại liên tục. Khi chúng ta nhận thấy một dịch vụ nhất định bị lỗi nhiều lần liên tiếp, chúng ta sẽ ngừng gửi request đến đó trong một thời gian để nó có thời gian phục hồi.

Để triển khai mô hình này, chúng ta cần đếm số lần lỗi liên tiếp trong một khoảng thời gian. Chúng ta sẽ lưu trữ số đếm này trong một cache key:

```php
public function handle()
{
    $response = Http::acceptJson()
        ->timeout(10)
        ->get('...');

    if ($response->serverError()) {
        if (! Cache::get('failures')) {
            Cache::put('failures', 1, 60);
        } else {
            Cache::increment('failures');
        }
        return $this->release(600);
    }
    
    Cache::forget('failures');
    // Sử dụng response để chạy business logic.
}
```

Ở đây chúng ta kiểm tra xem bộ đếm lỗi có tồn tại không và tạo nó. Bộ đếm sẽ hết hạn và tự động bị xóa khỏi cache sau 1 phút. Trong thời gian này, chúng ta sẽ tăng bộ đếm sau mỗi lần lỗi. Nếu bất kỳ request nào thành công, chúng ta gọi `Cache::forget()` để xóa key và reset bộ đếm.

### Mở Mạch (Opening the Circuit)
Sau mỗi lần lỗi, chúng ta cần kiểm tra xem số lần lỗi có vượt quá một ngưỡng nhất định hay không và mở mạch để dừng các job khác gửi request trong vài phút:

```php
public function handle()
{
    // ...
    if ($response->serverError()) {
        // ...
        if (Cache::get('failures') > 10) {
            Cache::put('circuit:open', time(), 600);
        }
        return $this->release(600);
    }
    // ...
}
```

Nếu số lần lỗi liên tiếp trong vòng một phút vượt quá 10, chúng ta sẽ lưu một lock trong cache chứa timestamp hiện tại và hết hạn sau 10 phút.

### Kiểm tra Mạch Hở (Checking for an Open Circuit)
Bây giờ trước khi chạy job, chúng ta cần kiểm tra xem mạch có đang hở (open) hay không và nhả job ngay lập tức:

```php
public function handle()
{
    if ($lastFailureTimestamp = Cache::get('circuit:open')) {
        return $this->release(
            $lastFailureTimestamp + 600 + rand(1, 120)
        );
    }

    $response = Http::acceptJson()
        ->timeout(10)
        ->get('...');
    // ...
}
```

Nếu mạch đang hở, chúng ta sẽ nhả job về hàng đợi với một khoảng thời gian trễ thay đổi ngẫu nhiên từ 1 đến 120 giây sau khi mạch đóng lại. Lý do cho sự chậm trễ ngẫu nhiên là để tránh làm quá tải dịch vụ bằng quá nhiều request cùng lúc ngay khi mạch vừa đóng lại.

> **Chú ý:** Mạch hở (Open) nghĩa là không có dòng điện (không gửi request), mạch đóng (Closed) thì ngược lại. (Open = dừng gửi, Closed = cho phép gửi).

Dưới đây là mã nguồn hoàn chỉnh:

```php
public function handle()
{
    if ($lastFailureTimestamp = Cache::get('circuit:open')) {
        return $this->release(
            $lastFailureTimestamp + 600 + rand(1, 120)
        );
    }

    $response = Http::acceptJson()
        ->timeout(10)
        ->get('...');

    if ($response->serverError()) {
        if (! $failures = Cache::get('failures')) {
            Cache::put('failures', 1, 60);
        } else {
            Cache::increment('failures');
        }

        if (Cache::get('failures') > 10) {
            Cache::put('circuit:open', time(), 600);
        }

        return $this->release(600);
    }

    Cache::forget('failures');
    // Sử dụng response để chạy business logic.
}
```

Bây giờ chúng ta đã có bộ ngắt mạch (circuit breaker) hoạt động, nó giám sát số lượng lỗi và mở mạch nếu ghi nhận hơn 10 lỗi liên tiếp. Mạch sẽ vẫn hở trong 10 phút để dịch vụ có thời gian phục hồi trước khi thử lại các job. Nếu mạch đang hở, các job sẽ được nhả về hàng đợi ngay lập tức với một khoảng thời gian trễ ngẫu nhiên.
