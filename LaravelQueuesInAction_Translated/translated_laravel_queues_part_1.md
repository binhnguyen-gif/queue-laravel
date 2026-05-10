# Queues 101 (Kiến thức cơ bản về Hàng đợi)

Mọi cuốn sách kỹ thuật tốt đều bắt đầu bằng một khóa học cấp tốc, và cuốn sách này cũng không phải ngoại lệ.

Trong phần này, chúng ta sẽ khám phá các thành phần chính của một hệ thống queue (hàng đợi), xem cách các queues được sử dụng trong Laravel, và hiểu tại sao chúng ta cần sử dụng queues trong các ứng dụng của mình.

---

## Các Thành phần Chính (Key Components)

Một hệ thống queue có 3 thành phần chính; queues (hàng đợi), messages (thông điệp) và workers (trình xử lý).
Hãy bắt đầu bằng cách khám phá từng thành phần này.

### Queues

Queue là một cấu trúc dữ liệu tuyến tính trong đó các phần tử chỉ có thể được thêm vào từ một đầu và chỉ có thể được lấy ra từ đầu kia.

Đó là định nghĩa bạn thường thấy trong hầu hết các cuốn sách Khoa học Máy tính, và nó có thể khá khó hiểu.
Hãy để tôi chỉ cho bạn thấy một queue hoạt động trong thực tế:

```php
$queue = [
    'DownloadProject',
    'RunTests'
];
```

Queue này đang chứa hai messages. Chúng ta có thể thêm một message mới (`enqueue`) và nó sẽ được thêm vào cuối của queue:

```php
enqueue('Deploy');

$queue = [
    'DownloadProject',
    'RunTests',
    'Deploy'
];
```

Chúng ta cũng có thể lấy một message ra khỏi hàng đợi (`dequeue`) và nó sẽ được loại bỏ khỏi phần đầu của queue:

```php
$message = dequeue(); // == DownloadProject

$queue = [
    'RunTests',
    'Deploy'
];
```

Nếu bạn đã từng nghe thuật ngữ "first-in-first-out (FIFO)" (Vào trước ra trước) mà không hiểu ý nghĩa của nó, thì bây giờ bạn đã biết nó có nghĩa là message đầu tiên trong queue sẽ là message đầu tiên được xử lý.

### Messages

Một message (thông điệp) là một trình kích hoạt kêu gọi hành động (call-to-action trigger). Bạn gửi một message từ một phần của ứng dụng và nó sẽ kích hoạt một hành động ở một phần khác. Hoặc bạn gửi nó từ một ứng dụng này và nó kích hoạt một hành động trong một ứng dụng hoàn toàn khác.

Người gửi message không cần phải lo lắng về những gì xảy ra sau khi message được gửi đi, và người nhận message cũng không cần biết người gửi là ai.

Nội dung của một message chứa một chuỗi string, chuỗi string này được người nhận diễn giải và từ đó trích xuất ra hành động cần thực hiện.

### Workers

Worker là một tiến trình chạy ngầm thời gian dài (long-running process), nó có nhiệm vụ lấy các messages ra khỏi hàng đợi (`dequeue`) và thực thi các hành động được yêu cầu.

Dưới đây là một ví dụ về một worker:

```php
while (true) {
    $message = dequeue();
    processMessage(
        $message
    );
}
```

Một khi bạn khởi động một worker, nó sẽ liên tục lấy các messages ra khỏi queue của bạn để xử lý.

Bạn có thể khởi động bao nhiêu workers tùy thích; càng có nhiều workers, các messages của bạn càng được lấy ra và xử lý nhanh chóng hơn.

---

## Queues trong Laravel

Laravel cung cấp sẵn một hệ thống queue vô cùng mạnh mẽ ngay khi vừa cài đặt. Nó hỗ trợ nhiều driver (trình điều khiển) để lưu trữ messages:
- Database
- Beanstalkd
- Redis
- Amazon SQS

Việc đẩy (enqueue) các messages vào hàng đợi trong Laravel có thể được thực hiện bằng nhiều cách khác nhau, và phương pháp cơ bản nhất là sử dụng `Queue` facade:

```php
use Illuminate\Support\Facades\Queue;

Queue::pushRaw('Send invoice #1');
```

Nếu bạn đang sử dụng queue driver là database, việc gọi hàm `pushRaw()` sẽ thêm một dòng mới vào bảng `jobs` trong cơ sở dữ liệu với message "Send invoice #1" được lưu trong trường `payload`.

Tuy nhiên, việc đưa vào hàng đợi những message dạng chuỗi thô (raw string messages) như thế này không thực sự hữu ích. Các workers sẽ không thể xác định được hành động nào cần được kích hoạt. Vì lý do đó, Laravel cho phép bạn đưa vào queue các instance của class (đối tượng):

```php
use Illuminate\Support\Facades\Queue;

Queue::push(
    new SendInvoice(1)
);
```

> **Chú ý:** Laravel sử dụng thuật ngữ `push` thay vì `enqueue`, và `pop` thay vì `dequeue`.

Khi bạn đẩy một đối tượng vào hàng đợi, queue manager (trình quản lý hàng đợi) sẽ mã hóa nối tiếp (serialize) nó và tạo ra một payload dạng chuỗi string làm nội dung cho message. Khi các workers lấy (dequeue) message đó ra, chúng sẽ có thể trích xuất ngược lại đối tượng đó và gọi phương thức phù hợp để kích hoạt hành động.

Laravel gọi một message có chứa class instance là một "**Job**". Để tạo một job mới trong ứng dụng của bạn, bạn có thể chạy dòng lệnh artisan sau:

```bash
php artisan make:job SendInvoice
```

Lệnh này sẽ tạo ra một job có tên `SendInvoice` bên trong thư mục `app/Jobs`.
Job đó sẽ trông như thế này:

```php
namespace App\Jobs;

class SendInvoice implements ShouldQueue
{
    use Dispatchable;
    use InteractsWithQueue;
    use Queueable;
    use SerializesModels;
    
    public function __construct()
    {
    }
    
    public function handle()
    {
        // Thực thi logic của job.
    }
}
```

Khi một worker lấy (dequeue) job này ra khỏi hàng đợi, nó sẽ tự động thực thi phương thức `handle()`. Bên trong phương thức đó, bạn nên đặt toàn bộ logic nghiệp vụ (business logic) của mình.

> **Chú ý:** Bắt đầu từ Laravel 8.0, bạn có thể sử dụng phương thức magic `__invoke` thay vì `handle` để làm tên phương thức xử lý chính.

---

## Command Bus (Trạm trung chuyển dòng lệnh)

Laravel đi kèm với một command bus có thể được sử dụng để phân phối (dispatch) các jobs vào queue. Việc phân phối thông qua command bus cho phép chúng ta sử dụng một số chức năng đặc biệt mà tôi sẽ hướng dẫn cho bạn sau này.

Trong suốt cuốn sách này, chúng ta sẽ sử dụng command bus để phân phối các jobs của mình thay vì sử dụng phương thức `Queue::push()`.

Dưới đây là một ví dụ về việc sử dụng helper `dispatch()`, một hàm sử dụng command bus ở phía sau hệ thống:

```php
dispatch(
    new SendInvoice(1)
);
```

Hoặc bạn có thể sử dụng `Bus` facade:

```php
use Illuminate\Support\Facades\Bus;

Bus::dispatch(
    new SendInvoice(1)
);
```

Bạn cũng có thể sử dụng phương thức static `dispatch()` trực tiếp ngay trên chính class của job:

```php
SendInvoice::dispatch(1);
```

> **Chú ý:** Các tham số được truyền vào phương thức static `dispatch()` sẽ tự động được truyền vào instance của job (thông qua hàm constructor).

---

## Khởi động một Worker

Để khởi động một worker, bạn cần chạy dòng lệnh artisan sau:

```bash
php artisan queue:work
```

Lệnh này sẽ khởi động một instance (phiên bản) của ứng dụng của bạn và liên tục kiểm tra queue để tìm các jobs cần xử lý.

```php
$app = require_once __DIR__.'/bootstrap/app.php';

while (true) {
    $job = $app->dequeue();
    $app->process($job);
}
```

Việc tái sử dụng cùng một instance ứng dụng mang lại lợi ích rất lớn về hiệu năng (performance gain) do server của bạn sẽ chỉ phải khởi động (bootstrap) ứng dụng duy nhất một lần trong suốt khoảng thời gian tiến trình worker còn sống. Chúng ta sẽ nói thêm về điều đó sau.
