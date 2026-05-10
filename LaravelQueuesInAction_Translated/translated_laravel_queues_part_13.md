### Thất bại khi Lấy Job (Failing to Retrieve Jobs)

Một khi các job đã vào đến kho lưu trữ (store), worker sẽ bắt đầu lấy chúng ra để xử lý. Nếu worker gặp lỗi khi cố gắng lấy job (dequeue), một exception sẽ được báo cáo và worker sẽ tạm dừng một giây trước khi thử lại.

Nếu bạn đang sử dụng các công cụ theo dõi lỗi như Flare hay Bugsnag, bạn sẽ nhận được cảnh báo. Tùy tình hình, bạn có thể cần sửa lỗi kết nối ở phía kho lưu trữ hoặc tắt hoàn toàn worker cho đến khi kết nối được phục hồi để tránh lãng phí chu kỳ CPU.

> **Chú ý:** Nếu bạn dùng driver `database`, Laravel sẽ tự động thoát worker nếu phát hiện lỗi kết nối cơ sở dữ liệu.

### Thất bại khi Chạy Job (Failing To Run Jobs)
Một job có thể thất bại vì nhiều lý do: bị ném Exception, bị Timeout, Server bị sập, hoặc tiến trình Worker bị crash.

Mỗi lần job thất bại, số lần thử (attempts) sẽ tăng lên. Nếu job chạm đến giới hạn số lần thử, số lượng exception tối đa hoặc ngày hết hạn đã cấu hình, nó sẽ bị xóa khỏi hàng đợi và worker sẽ dừng việc thử lại.

Bạn có thể kiểm tra các job lỗi này trong bảng `failed_jobs` và thử lại chúng bằng lệnh:
`php artisan queue:retry {jobId}` hoặc `php artisan queue:retry all`

Trong bảng `failed_jobs`, bạn có thể thấy exception gây ra lỗi. Một lỗi khá phổ biến là:
*"Job has been attempted too many times or run too long. The job may have previously timed out."*

Lỗi này thường do 4 nguyên nhân:
1. Job bị timeout ở lần thử cuối.
2. Worker/Server bị sập giữa chừng ở lần thử cuối.
3. Job bị nhả ngược lại hàng đợi ở lần thử cuối.
4. Giá trị `retry_after` nhỏ hơn thời gian `timeout` của job, dẫn đến một instance mới của job được khởi chạy trong khi instance cũ vẫn đang chạy.

Để ngăn chặn nguyên nhân thứ 4, hãy đảm bảo `retry_after` trong file `config/queue.php` luôn lớn hơn `timeout` của job chạy lâu nhất của bạn.

---

## Lựa chọn Driver Hàng đợi Phù hợp (Choosing The Right Queue Driver)

Laravel hỗ trợ sẵn 4 driver chính: Redis, Database, SQS và Beanstalkd.

### 1. Driver Redis
Redis là kho lưu trữ key-value trong bộ nhớ (in-memory) hiệu năng cao. Bản chất đơn luồng (single-threaded) của Redis giúp đảm bảo không bao giờ có chuyện hai worker cùng lấy được một job duy nhất.
- **Ưu điểm**: Cực nhanh vì dữ liệu nằm trong RAM.
- **Lưu ý**: Payload của job nên nhỏ nhất có thể để không tốn RAM. Cần chạy đủ số lượng worker để dọn sạch hàng đợi nhanh nhất có thể.

### 2. Driver Database
Dễ thiết lập và quản lý nhất. Bạn có thể soi bảng `jobs` bất cứ lúc nào qua các công cụ GUI.
- **Khuyên dùng**: Nên là lựa chọn hàng đầu nếu bạn chưa dự đoán được lưu lượng hàng đợi cực cao ngay từ ngày đầu. Việc chuyển đổi sang driver khác sau này rất dễ dàng.

### 3. Driver SQS (Amazon Simple Queue Service)
Nếu ứng dụng của bạn nằm trên AWS, SQS là một lựa chọn tuyệt vời vì tốc độ giao tiếp cực nhanh và bạn không cần lo lắng về việc bảo trì kho lưu trữ.
- **Giới hạn**: Payload tối đa 256 KB, delay tối đa 15 phút, tuổi thọ job tối đa 12 giờ.
- **Lưu ý**: SQS không đảm bảo job chỉ được lấy ra duy nhất một lần (at-least-once delivery). Vì vậy, job của bạn **bắt buộc phải có tính lũy đẳng (idempotent)** (chạy nhiều lần không gây tác dụng phụ).
- **Cấu hình**: Bạn không thể đặt `retry_after` trong Laravel; thay vào đó bạn phải cấu hình "**Default Visibility Timeout**" trên console của AWS.

### 4. Driver Sync
Chạy job ngay lập tức trong tiến trình PHP hiện tại. Không cần worker.
- **Công dụng**: Hữu ích cho Unit Test hoặc môi trường phát triển (Local). Lưu ý rằng trong môi trường production, job sẽ chạy trong một context hoàn toàn khác (không có Request hay Session).

---

## Chuyển đổi giữa các Driver (Switching Between Drivers)

Các bước để chuyển đổi driver an toàn:
1. Cấu hình kết nối mới trong `queue.php`.
2. Cập nhật code để đẩy job mới vào kết nối mới: `NewJob::dispatch()->onConnection('redis')`.
3. Chạy các worker mới cho kết nối mới.
4. Đợi các worker cũ xử lý hết các job còn tồn đọng trong driver cũ rồi mới tắt chúng.

---

## Làm việc với Redis (Dealing With Redis)

- **Kiểm soát bộ nhớ**: Giữ payload nhỏ (dùng ID thay vì truyền cả Object Model phức tạp). Đảm bảo tốc độ xử lý nhanh để giải phóng RAM.
- **Lưu trữ bền vững (Persistence)**: Bạn có thể cấu hình Redis ghi dữ liệu xuống đĩa theo định kỳ (RDB) hoặc ghi nhật ký lệnh (AOF). Tuy nhiên, với hàng đợi, tốc độ quan trọng hơn nên việc này không quá bắt buộc nếu bạn xử lý job đủ nhanh.
- **Chia sẻ Instance**: Nếu dùng chung một instance Redis cho nhiều ứng dụng (Cache, Session, Queue), hãy chia mỗi ứng dụng vào một database Redis riêng (ví dụ: DB 0 cho Queue App A, DB 1 cho Cache App A).

---

## Hàng đợi Không máy chủ trên Vapor (Serverless Queues on Vapor)

Laravel Vapor sử dụng AWS Lambda và SQS để chạy hàng đợi serverless, mang lại khả năng mở rộng tối đa với chi phí quản lý thấp.

### Cấu hình trong `vapor.yml`:
- `queue-concurrency`: Số lượng job chạy song song tối đa (tương đương với số lượng worker).
- `queue-memory`: RAM cấp cho mỗi lần gọi Lambda (từ 128MB đến 3008MB).
- `queue-timeout`: Thời gian tối đa một job được phép chạy (tối đa 900 giây).

### Đặc điểm:
- **Khởi động lạnh (Cold Start)**: Khi Lambda được gọi lần đầu, AWS mất vài giây để khởi tạo container.
- **Tối ưu chi phí**: Bạn chỉ trả tiền cho số mili-giây thực thi. Nên chia các tác vụ nặng thành chuỗi nhiều job nhỏ thay vì chạy một job ngốn quá nhiều RAM trong thời gian dài.
- **Tự động khởi động lại**: Vapor sẽ khởi động lại container sau mỗi 250 jobs để tránh rò rỉ bộ nhớ.

---

## Quản lý Số lần thử Job (Managing Job Attempts)

Mỗi lần worker bốc một job lên được tính là một lượt thử (attempt). Một lượt thử có thể thất bại ngay cả khi code chưa chạy (lỗi mạng khi tải payload, lỗi khi unserialize).

Mặc định Laravel chỉ thử mỗi job 1 lần. Ở môi trường production, bạn nên cho phép thử lại nhiều lần:
- Lệnh chạy: `php artisan queue:work --tries=3`
- Hoặc cấu hình trong class Job: `public $tries = 10;`

Nếu job thất bại do Exception trong hàm `handle()` hoặc do Timeout, worker sẽ đẩy job ngược lại hàng đợi để thử lại ngay lập tức.
