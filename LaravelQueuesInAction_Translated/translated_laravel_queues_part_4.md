## Provisioning a Forge Server (Cấu hình một máy chủ Forge)

Để cấu hình một máy chủ Forge sử dụng API, chúng ta cần gửi một POST request tới endpoint `/servers`. Request này sẽ mất vài giây và sau đó chúng ta sẽ nhận được ID của máy chủ trong phản hồi (response).

Forge sẽ tiếp tục quá trình cài đặt cấu hình cho server trong vài phút sau khi tạo ra nó. Vì vậy, chúng ta sẽ cần phải liên tục kiểm tra trạng thái của server và cập nhật vào storage cục bộ (cơ sở dữ liệu) khi server đã sẵn sàng.

Dưới đây là action của controller `store()` có thể trông như thế nào:
```php
public function store()
{
    $server = Server::create([
        'is_ready' => false,
        'forge_server_id' => null
    ]);
    
    ProvisionServer::dispatch($server, request('server_payload'));
}
```

Đầu tiên, chúngtrong tạo một record trong database để lưu trữ server và gán `is_ready = false` để chỉ định rằng server này vẫn chưa dùng được. Sau đó, chúng ta dispatch một job `ProvisionServer` vào queue.

Dưới đây là một đoạn code mẫu của job đó:

```php
class ProvisionServer implements ShouldQueue
{
    private $server;
    private $payload;
    
    public function __construct(Server $server, $payload)
    {
        $this->server = $server;
        $this->payload = $payload;
    }
    
    public function handle()
    {
        if (! $this->server->forge_server_id) {
            $response = Http::timeout(5)->post(
                '.../servers', $this->payload
            )->throw()->json();
            
            $this->server->update([
                'forge_server_id' => $response['id']
            ]);
            
            return $this->release(120);
        }
        
        if ($this->server->stillProvisioning($this->server)) {
            return $this->release(60);
        }
        
        $this->server->update([
            'is_ready' => true
        ]);
    }
}
```

Tại đây, chúng ta kiểm tra xem nếu chưa có `forge_server_id` nào được gán — tức là chúng ta chưa tạo server — thì hãy tạo server bằng cách gọi tới Forge API và update giá trị `forge_server_id` bằng ID trả về từ response.

Bây giờ server đã được tạo trên Forge, chúng ta nhả lại job về queue bằng cách dùng lệnh `release(120)`. Điều này cung cấp cho server một vài phút để hoàn thành quá trình cài đặt (provisioning).

Khi một worker chọn chạy lại job này — sau hai phút hoặc hơn —, nó sẽ đi kiểm tra xem liệu server có đang còn trong tiến trình cài đặt không và nhả lại (release) job vào queue với độ trễ (delay) là 60 giây.

Cuối cùng, chúng ta đánh dấu server là đã sẵn sàng nếu Forge hoàn tất việc cấu hình nó.

### Quản lý số lần thử (Managing Attempts)
Như chúng ta đã biết cho đến giờ, mặc định các workers sẽ chỉ chạy job một lần duy nhất. Nếu có một exception bị throw ra hoặc job được nhả lại vào queue, worker sẽ đánh dấu nó là thất bại.

Bài toán của chúng ta ở đây đòi hỏi chúng ta phải thử lại job nhiều lần để cho server có đủ thời gian để cấu hình xong.

Chúng ta có thể sử dụng `retryUntil` để cho job liên tục được retry ví dụ trong 5 phút.
Tuy nhiên, nếu các workers của chúng ta đang phải bận rộn chạy quá nhiều jobs, có thể chúng sẽ không thể chọn chạy lại job này kịp thời gian. Đây là cách điều đó có thể diễn ra:

- Thiết lập `retryUntil()` khiến job hết hạn sau 5 phút.
- Lần chạy đầu tiên diễn ra ở mốc 3 phút kể từ khi dispatch:
  -> tạo server
  -> gọi `release(120)` (nhả về 2 phút)
- Lần chạy thứ hai diễn ra ở mốc 4 phút kể từ lần chạy đầu tiên (nghĩa là phút thứ 7 tổng thể):
  -> Lúc này Job đã đáo hạn, vì vậy nó bị đánh dấu là lỗi (failed) và không bao giờ chạy nữa.

> **Cảnh báo:** Việc nhả (releasing) job kèm theo một khoảng trễ không có nghĩa là job đó sẽ chạy chính xác ngay sau khi thời gian delay vừa kết thúc. Nó chỉ mang ý nghĩa rằng các workers sẽ ngó lơ job đó trong khoảng thời gian đó mà thôi.

Để đảm bảo điều này không bao giờ xảy ra, chúng ta sẽ dựa vào việc thử chạy job ở một lượng attempts nhất định thay vì đặt ra thời gian hết hạn (expiration). Vì vậy, nếu chúng ta muốn cho server thời gian tối thiểu 20 phút để hoàn thiện, chúng ta sẽ phải tạo ra 20 lần attempt job.

Nếu các workers không quá bận rộn, tiến trình thực thi thời gian sẽ như sau:
- Lần chạy đầu (00:00): `release(120);`
- Lần chạy thứ hai (02:00): `release(60);`
- Lần chạy thứ ba (03:00): `release(60);`
...
- Lần chạy thứ 20 (20:00): Job sẽ bị đánh lỗi nếu nó vẫn chưa hoàn tất.

Hãy cứ thoải mái thiết lập biến `$tries` thành 20:

```php
class ProvisionServer implements ShouldQueue
{
    public $tries = 20;
    // ...
}
```

### Giới hạn Exceptions (Limiting Exceptions)
Chúng ta muốn job tiếp tục được retry trong ít nhất 20 phút, chúng ta thực hiện bằng cách nhả lại job vào queue vài lần và thiết lập tổng số attempts tối đa là 20. Nhưng điều đó cũng có nghĩa rằng nếu có một exception bị sinh ra từ bên trong phương thức `handle()`, job sẽ vẫn bị ném ra thử lại đến 20 lần.

Các exceptions có thể được sinh ra do Forge API bị sập nhất thời hoặc một lỗi thông tin từ endpoint dùng để tạo server. Thử lại job tận 20 lần trong trường hợp này là quá nhiều, nhất là khi exception cần chúng ta lưu tâm (ví dụ một lỗi định dạng dữ liệu từ Forge API).

Vì lý do đó, chúng ta sẽ cho phép job được nhả lại (released) 20 lần nhưng chỉ cho phép nó vấp phải lỗi do exception 3 lần. Dưới đây là cách mà chúng ta làm:

```php
class ProvisionServer implements ShouldQueue
{
    public $tries = 20;
    public $maxExceptions = 3;
    // ...
}
```

Sử dụng `$maxExceptions`, chúng ta đã cấu hình cho các workers đánh hỏng (fail) job nếu có quá 3 lần exception ném ra bên trong phương thức `handle()`.

Lúc này, job sẽ được phép chạy 20 lần attempts, nhưng chỉ có thể chứa tối đa 3 lần attempt trong số đó là do bị lỗi exception.

### Xử lý Job Lỗi (Handling Job Failure)
Chúng ta không nên quên dọn dẹp (cleaning up) khi job thất bại. Vì vậy, bên trong phương thức `failed()`, chúng ta sẽ tạo một cảnh báo (alert) cho người dùng — để họ biết rằng việc tạo máy chủ đã thất bại — đồng thời xóa server khỏi dữ liệu của chúng ta:

```php
class ProvisionServer implements ShouldQueue
{
    // ...
    public function failed(Exception $e)
    {
        Alert::create([
            // ...
            'message' => "Provisioning failed!",
        ]);
        
        $this->server->delete();
    }
}
```

Nếu chúng ta kiểm tra bảng cơ sở dữ liệu `failed_jobs` sau khi job này lỗi, chúng ta sẽ thấy bản ghi của job kèm theo dấu vết gốc (stack trace) toàn phần của exception đó. Điều này sẽ giúp chúng ta thấu hiểu được chuyện gì đã xảy ra.

Nếu nội dung exception ghi rằng "Job has been attempted too many times" (Job này đã được thử lại quá nhiều lần), thì có nghĩa là job đã tiêu thụ cạn kiệt 20 lần attempts.

Tuy nhiên, nếu việc thất bại là do một exception đã bị ném ra từ trong phương thức `handle()`, chúng ta sẽ có thể quan sát đoạn stack trace của exception đó trong bảng `failed_jobs`.

---

## Hủy bỏ Hội nghị (Canceling a Conference)

Thật đáng tiếc khi các nhà tổ chức hội nghị đã buộc phải hủy toàn bộ mọi hội nghị trong năm 2020 vì lý do đại dịch. Nhưng tại đây, chúng ta đang phải đối diện với thách thức hoàn tiền (refunding) lại cho hàng trăm vé mời.

Cùng nhìn xem một job `CancelConference` có thể trông như thế nào:

```php
class CancelConference implements ShouldQueue
{
    private $conference;
    
    public function __construct(Conference $conference)
    {
        $this->conference = $conference;
    }
    
    public function handle()
    {
        $this->conference->attendees->each(function($attendee) {
            $attendee->invoice->refund();
            Mail::to($attendee)->send(...);
        });
    }
}
```

Chúng ta chạy vòng lặp lướt qua một danh sách những người tham gia, hoàn tiền từng tấm vé một thông qua API của nhà cung cấp dịch vụ thanh toán, và cuối cùng gửi đi email để thông báo cho từng người tham gia.

### Xử lý Timeouts
Job của chúng ta có thể sẽ cần vài phút mới có thể hoàn tất xong. Dẫu vậy, mặc định các workers sẽ chỉ dành cho mỗi job tối đa vỏn vẹn 60 giây để chạy xong. Chúng ta phải bảo cho các workers biết cần phải cấp thêm thời gian:

```bash
php artisan queue:work --timeout=18000
```
Worker này sẽ cung cấp cho mỗi job hẳn 5 giờ đồng hồ để kịp báo cáo thành công. Nhưng điều này lại không hề mong muốn cho TẤT CẢ các jobs khác trong ứng dụng của chúng ta. Vậy nên hãy cài đặt timeout ở ngay cấp độ class thay thế:

```php
class CancelConference implements ShouldQueue
{
    public $timeout = 18000;
}
```

Bây giờ, sẽ chỉ có job `CancelConference` là được cấp phép chạy tối đa 5 tiếng, trong khi tất cả các jobs khác sẽ phải tuân thủ trong thời hạn 60 giây.

### Ngăn chặn Việc Lặp lại Job (Preventing Job Duplication)
Khi một worker lấy lên một job từ queue, nó sẽ đánh dấu job đó là trạng thái "được đặt chỗ trước" (reserved) để không có bất kỳ worker nào khác nhảy vào giành lấy job y hệt này. Một khi nó làm xong, nó sẽ quyết định gỡ job đó đi vĩnh viễn khỏi queue hay là nhả (release) lại để chờ chạy tiếp. Khi một job được nhả ra, nó không còn mang nhãn reserved nữa và hoàn toàn có thể được chọn bởi bất kỳ worker nào khác.

Tuy nhiên, giả sử process của worker vô tình bị sập (crash) ngay khi đang ở giữa chừng tiến trình chạy job, job đó sẽ giữ trạng thái reserved vĩnh viễn và không bao giờ được chạy nữa.

Để đề phòng thảm cảnh này, Laravel cài sẵn một khoảng thời hạn (timeout) định nghĩa một job có thể ở trong trạng thái reserved tối đa được bao lâu. Theo mặc định thời hạn này là 90 giây, và nó được thiết lập bên trong file cấu hình `config/queue.php`:

```php
return [
    'connections' => [
        'database' => [
            // ...
            'retry_after' => 90,
        ],
    ];
];
```

Chính vì chúng ta có thời gian timeout ở trong class job là 5 tiếng, nên một worker khác có thể bất ngờ chạy tới nhấc job đó lên chạy — dù cho worker 1 vẫn chưa chạy xong — chỉ sau 90 giây kể từ khi trạng thái reserved của job đó tự động bay màu do biến `retry_after`.

Sự việc này sẽ dẫn đến việc lặp lại job (job duplication). Một kết cục tồi tệ.

Để xử lý dứt điểm chuyện này, chúng ta phải luôn luôn đảm bảo giá trị của biến `retry_after` là lớn hơn bất cứ thời hạn timeout nào mà chúng ta đã set trong worker hay trong job:

```php
return [
    'connections' => [
        'database' => [
            // 'driver' => 'database',
            // // ...
            'retry_after' => 18060,
        ],
    ];
];
```

Việc set `retry_after` thành 5 tiếng + 1 phút mang lại cho worker thêm một phút lót đường sau khi job timeout trôi qua để hoàn thiện nốt mọi công tác lau dọn trước khi cánh cổng 5 giờ hoàn toàn đóng sập.

### Bảo đảm Hệ thống có Đủ Lượng Workers
Nếu một job cần tới 5 giờ mới có thể hoàn tất, thì worker làm nhiệm vụ xử lý nó sẽ bị chiếm dụng liên tục suốt cả 5 tiếng đồng hồ và sẽ không rảnh tay để dọn bớt các jobs khác trong suốt quãng thời gian ấy.

Khi chúng ta sở hữu những loại jobs long-running (thời gian chạy quá dài) này trong hệ thống, luôn là một ý tưởng hay nếu bạn bảo đảm mình cung cấp đủ số lượng workers nhằm gánh vác các jobs khác. Dẫu vậy, dù cho bạn có nhiều workers hơn, đôi khi bạn vẫn sẽ rơi vào cái bẫy nơi TẤT CẢ các workers đều bốc phải mấy cái jobs 5 tiếng kia.

Để phòng tránh, chúng ta phải đẩy những jobs long-running vào một queue đặc biệt và điều phối đủ lượng workers riêng cho nó mà thôi. Rồi những workers còn lại trong hệ thống sẽ thong thả xử lý các jobs từ queue chính yếu.

Nếu chúng ta dispatch job `CancelConference` vào một queue tên là `cancelations`, cấp cho queue đó hẳn 5 workers riêng, và chuẩn bị thêm 5 workers nữa để làm các jobs từ `default` queue. Thì chúng ta sẽ chỉ có tối đa 50% số workers bị chìm đắm trong chuỗi những jobs chạy siêu lâu.

Vì vậy, hãy phân phối job `CancelConference` của mình tới thẳng queue `cancelations`:

```php
CancelConference::dispatch($conference)->onQueue('cancelations');
```

Sau đó chúng ta khởi động 5 workers để xử lý jobs riêng cho cái queue đó:

```bash
php artisan queue:work --queue=cancelations,default --timeout=18000
```

> **Chú ý:** Chúng ta vừa cấu hình worker để tiêu thụ jobs ở cả hai đầu `cancelations` và `default`. Cách làm này đảm bảo nếu queue `cancelations` lỡ may trống trải thì worker sẽ không hề bị lãng phí.

### Dùng một Kết nối (Connection) Biệt lập
Vừa rồi chúng ta đã thao tác thay đổi giá trị `retry_after`. Điều này vô tình áp dụng lên toàn bộ các jobs được đẩy vào trong database queue connection của chúng ta. Tức là nếu một worker nào đó tự dưng bị dập nguồn giữa lúc đang hăng say với các loại job, các workers khác sẽ chả bao giờ dám bốc cái job đó lên trong suốt 5 tiếng đồng hồ tới.

Bởi thế, chúng ta chỉ nên giới hạn thiết lập giá trị `retry_after = 18060` giây vỏn vẹn trong queue `cancelations` mà thôi. Để làm được việc này, chúng ta cần sinh ra một connection hoàn toàn tách biệt bên trong file `config/queue.php`:

```php
return [
    'connections' => [
        'database' => [
            // 'driver' => 'database',
            // // ...
            'retry_after' => 90,
        ],
        'database-cancelations' => [
            // 'driver' => 'database',
            // // ...
            'retry_after' => 18060,
        ],
    ];
];
```

Thay vì đẩy job của chúng ta sang cái queue `cancelations`, nay chúng ta sẽ đẩy thẳng nó vào mồm của connection `database-cancelations`:

```php
CancelConference::dispatch($conference)->onConnection(
    'database-cancelations'
);
```

Chúng ta cũng hoàn toàn có thể thiết lập connection ngay phía bên trong job class:

```php
class CancelConference implements ShouldQueue
{
    public $connection = 'database-cancelations';
}
```

Cuối cùng, dưới đây là cú pháp để trỏ các workers tiêu thụ jobs ngay tại chiếc connection mới toanh thay vì cái `default`:

```bash
php artisan queue:work database-cancelations
```

> **Cảnh báo:** Các Workers KHÔNG THỂ tự do bay nhảy giữa nhiều connections khác nhau. Bất kỳ những workers nào được chỉ định cho `database-cancelations` connection sẽ MÃI MÃI chỉ xử lý các jobs bên trong cái connection đó mà thôi. Nếu connection đó đang không có gì trong bụng, worker sẽ nằm phơi thây (idle) rảnh rỗi.

### Dispatch Nhiều Jobs Nhỏ thay vì Gói Gọn Một Job Lớn
Job của chúng ta có thể sẽ tốn đến 5 tiếng đồng hồ dài lê thê để hoàn tiền cho tất cả thành viên và miệt mài gửi email cho từng người một. Và trong cả cái hành trình còng lưng gánh tạ đó, worker sẽ hoàn toàn mất khả năng tiếp thu bất kỳ job nào khác.

Tệ hại hơn nữa, lỡ may có một lỗi exception xuất hiện ở chặng cuối cùng và con job bị quật ngã, chúng ta sẽ phải lặp lại tiến trình từ con số 0 tròn trĩnh rồi sẽ tốn vô vàn công sức kiểm tra rà soát để đảm bảo không dại dột hoàn tiền lần 2 cho những thành viên đã được hoàn tiền từ trước.

Thay vì dispatch một job khổng lồ tốn thì giờ như vậy, điều gì sẽ diễn ra nếu chúng ta dispatch vô số cái jobs siêu ngắn? Thử một lần chơi lớn, bạn sẽ hưởng ngay vô số quả ngọt:

Thứ nhất, các workers sẽ không thể nào bị giam cầm 5 tiếng đồng hồ chỉ vì lo giải quyết mớ bòng bong hoàn tiền của hội nghị A; worker đó chỉ cần húp cái job hoàn tiền của riêng cá nhân A rồi sau đó bay sang xử lý job hoàn tiền cho cá nhân B.

Thứ hai, lỡ như việc refund của ai đó thất bại, ta hoàn toàn có thể retry đúng cái job lẻ tẻ ấy mà chẳng hề phải nơm nớp lo sợ dẫm chân lên những user vốn đã nhận lại tiền trót lọt.

Thử xem cách mà chúng ta nhào nặn nó nhé:

```php
$this->conference->attendees->each(function($attendee) {
    RefundAttendee::dispatch($attendee);
});
```

Thay vì dispatch một job `CancelConference` tổ bố từ controller, chúng ta sẽ lặp qua danh sách những người tham gia và dispatch hàng tá jobs `RefundAttendee`.

Hình dáng của con job ấy sẽ như thế này:

```php
class RefundAttendee implements ShouldQueue
{
    public $tries = 3;
    public $timeout = 60;
    
    private $attendee;
    
    public function __construct(Attendee $attendee)
    {
        $this->attendee = $attendee;
    }
    
    public function handle()
    {
        $this->attendee->invoice->refund();
        Mail::to($this->attendee)->send(...);
    }
}
```

Tới đây, chúng ta có thể quay trở về yên ổn với cấu trúc 1 connection đa queues rồi chia binh lực ra với 5 workers làm nòng cốt dọn dẹp `cancelations` queue và 5 workers còn lại giữ nguyên ở vị trí bảo an cho `default` queue.

```bash
php artisan queue:work --queue=cancelations,default
php artisan queue:work --queue=default,cancelations
```

---

## Ngăn chặn việc Hoàn tiền Hai lần (Preventing a Double Refund)

Job `RefundAttendee` từ nhiệm vụ trước đó của chúng ta thực thi tận 2 thứ; một là hoàn trả hóa đơn và hai là gửi email báo cáo:

```php
class RefundAttendee implements ShouldQueue
{
    public $tries = 3;
    public $timeout = 60;
    
    private $attendee;
    
    public function __construct(Attendee $attendee)
    {
        $this->attendee = $attendee;
    }
    
    public function handle()
    {
        $this->attendee->invoice->refund();
        Mail::to($this->attendee)->send(...);
    }
}
```
Chúng ta đã thiết lập cho nó cho phép lỗi tối đa 3 lần (attempts).
