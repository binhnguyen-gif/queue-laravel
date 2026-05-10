### Chiến lược Thử lại và Thời gian chờ (Backoff Strategies)

Nếu một job thất bại, worker thường thử lại ngay lập tức. Tuy nhiên, đôi khi bạn muốn trì hoãn việc thử lại sau vài giây hoặc vài phút. Bạn có thể sử dụng option `--backoff` của worker, thuộc tính `$backoff` trong class job, hoặc phương thức `backoff()`:

```bash
php artisan queue:work --tries=3 --backoff=30
```

```php
class SendInvoice implements ShouldQueue {
    public $tries = 10;
    public $backoff = 30; // Chờ 30 giây trước khi thử lại
}
```

Bạn cũng có thể cấu hình **Exponential Backoff** (thời gian chờ tăng dần) để worker trì hoãn các lần thử sau lâu hơn các lần thử trước:

```php
public $backoff = [30, 90, 300];
```
Trong ví dụ này, lần thử lại đầu tiên sẽ chờ 30 giây, lần thứ hai chờ 90 giây, và từ lần thứ ba trở đi sẽ chờ 5 phút.

### Thử lại do Lỗi Worker
Nếu worker gặp lỗi khi giao tiếp với kho lưu trữ (queue store), một lượt thử vẫn được tính nhưng worker không thể cấu hình backoff. Trong trường hợp này, job sẽ được nhả lại hàng đợi dựa trên cấu hình `retry_after` của kết nối.

> **Cảnh báo:** Hãy đảm bảo `retry_after` luôn dài hơn thời gian chạy của job lâu nhất để tránh việc một instance mới được bắt đầu trong khi instance cũ vẫn đang xử lý.

### Thử lại trong một Khoảng thời gian (retryUntil)
Đôi khi bạn muốn thử lại một job liên tục cho đến một thời điểm cụ thể thay vì giới hạn số lần thử. Bạn có thể dùng phương thức `retryUntil()`:

```php
public function retryUntil()
{
    return now()->addDays(5); // Thử lại liên tục trong vòng 5 ngày
}
```

### Xử lý Exception và Timeout
Mặc định, mỗi lần bạn gọi `$this->release()` thủ công, Laravel sẽ tính đó là một lượt thử. Nếu bạn muốn giới hạn số lần job bị lỗi thực sự (ném exception hoặc timeout) nhưng vẫn cho phép thử lại nhiều lần do bị giới hạn tốc độ (throttled), hãy sử dụng `$maxExceptions`:

```php
class SendInvoice implements ShouldQueue {
    public $tries = 10;
    public $maxExceptions = 2; // Chỉ cho phép tối đa 2 lỗi thật sự
}
```
Ở ví dụ này, job có thể được `release()` tối đa 10 lần, nhưng nếu nó ném ra 2 exception, nó sẽ bị coi là thất bại hoàn toàn.

---

## Xử lý Hàng đợi khi Triển khai (Handling Queues on Deployments)

Vì worker là các tiến trình chạy ngầm dài hạn, chúng cần được khởi động lại để nhận mã nguồn mới hoặc cấu hình mới sau khi deploy.

### Khởi động lại Worker qua CLI
Sử dụng lệnh sau trong script deployment của bạn:
`php artisan queue:restart`
Lệnh này sẽ ra lệnh cho các worker kết thúc job hiện tại rồi mới thoát (**Graceful termination**). Supervisor sẽ tự động bật lại các worker với mã nguồn mới.

### Xử lý Migrations
Đây là một vấn đề quan trọng: Nếu bạn deploy mã nguồn mới kèm theo migrations làm thay đổi cấu trúc database, các worker cũ vẫn đang chạy mã nguồn cũ có thể gặp lỗi khi thao tác với database mới.

Để tránh điều này, bạn nên:
1. Ra lệnh cho worker dừng hẳn: `sudo supervisorctl stop group-name:*`.
2. Chạy migrations.
3. Sau khi tất cả đã xong, mới bật lại worker: `sudo supervisorctl start group-name:*`.

---

## Thiết kế Job Đáng tin cậy (Designing Reliable Queued Jobs)

### Làm cho Job trở nên Độc lập (Self-contained)
Chúng ta không thể biết chắc khi nào một job sẽ chạy. Trạng thái hệ thống có thể thay đổi từ lúc dispatch đến lúc thực thi. Vì vậy, job cần chứa đủ thông tin cần thiết tại thời điểm nó được tạo ra:

```php
// Tốt: Truyền luôn commit hash tại thời điểm bấm nút
DeployProject::dispatch($site, $site->lastCommitHash());
```

### Làm cho Job trở nên Đơn giản (Simple)
Tránh truyền các object phức tạp (như Cache Manager hay các class nặng) vào constructor của job. Thay vào đó, hãy sử dụng **Service Container** bên trong hàm `handle()` để resolve các dependency đó. Điều này giúp giảm tài nguyên khi serialize/unserialize job.

### Làm cho Job nhẹ hơn (Lightweight)
Payload của job nên nhẹ nhất có thể để tiết kiệm RAM (Redis) và tránh giới hạn kích thước (SQS - 256KB).
- Sử dụng các kiểu dữ liệu đơn giản (string, int, bool, array).
- Sử dụng trait `SerializesModels` để Laravel chỉ lưu ID của model thay vì toàn bộ dữ liệu.
- Lưu ý: Payload của toàn bộ chuỗi (Chain) được lưu trong payload của job đầu tiên. Nếu chuỗi quá dài, hãy cân nhắc việc thêm các job tiếp theo vào chuỗi ngay từ bên trong hàm `handle()` của job cuối cùng.

---

## Tính Lũy đẳng (Idempotent)
Một job có tính lũy đẳng là job có thể chạy nhiều lần mà không gây ra tác dụng phụ tiêu cực nào. Đây là yếu tố sống còn để đảm bảo hệ thống luôn nhất quán ngay cả khi job bị thử lại nhiều lần.
