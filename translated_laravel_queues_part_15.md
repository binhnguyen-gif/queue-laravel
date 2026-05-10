### Thiết kế Job Song song (Make Jobs Parallelizable)

Hãy nhớ rằng nhiều job có thể chạy cùng một lúc, điều này có thể dẫn đến **tình trạng tranh chấp (race conditions)** khi chúng cố gắng đọc/ghi vào cùng một tài nguyên.
- Bạn có thể sử dụng **Cache Locks** để ngăn nhiều job chạy đồng thời nếu việc chạy song song gây ra tác dụng phụ.
- Bạn cũng có thể sử dụng **Funnelling** (Phễu) để giới hạn số lượng thực thi đồng thời của một số job cụ thể.

---

## Bus Lệnh (The Command Bus)

Command Bus là cách chính để gửi job vào hàng đợi trong Laravel. Nó cung cấp nhiều phương thức để gửi một job đơn lẻ, một chuỗi (chain) hoặc một batch.

### 1. Gửi Job vào Hàng đợi
Sử dụng facade `Bus`:
`Bus::dispatchToQueue(new SendInvoice($order));`

### 2. Gửi Job Ngay lập tức
Nếu bạn đang ở trong một job chạy ngầm và muốn chạy một job khác ngay lập tức (thay vì xếp hàng tiếp), bạn có thể dùng:
`Bus::dispatchNow(new RestartNginx());`
Lệnh này sẽ gọi hàm `handle()` của job ngay lập tức.

### 3. Gửi Job sau khi Phản hồi (Dispatch After Response)
Đôi khi có những tác vụ rất ngắn mà bạn không muốn người dùng phải chờ, nhưng đưa vào hàng đợi thì lại quá mức cần thiết. Bạn có thể gửi chúng sau khi server đã gửi phản hồi về trình duyệt:

```php
public function store()
{
    // ...
    Bus::dispatchAfterResponse(new ReleaseLocks());
    return response('OK!');
}
```
> **Cảnh báo**: Chỉ nên dùng cho các tác vụ cực kỳ ngắn. Với các tác vụ dài, hãy dùng hàng đợi.

---

## Các Helper Gửi Job (Dispatching Helpers)

### Helper `dispatch()`
Bạn có thể dùng helper toàn cục `dispatch()` hoặc phương thức static `Job::dispatch()`. 
Một điều thú vị là việc gửi job thực tế chỉ xảy ra khi biến `$pendingDispatch` bị hủy (khi hàm kết thúc). Điều này giúp đảm bảo job chỉ được gửi đi sau khi các tác vụ khác trong hàm (như cập nhật database) đã hoàn tất.

---

## Tài liệu Tham khảo (Reference)

Dưới đây là tóm tắt các cấu hình quan trọng:

### 1. Cấu hình Worker (Dòng lệnh)
- `--queue`: Thứ tự ưu tiên của các hàng đợi.
- `--once`: Chạy duy nhất một job rồi thoát (giúp làm sạch bộ nhớ).
- `--stop-when-empty`: Thoát khi hàng đợi trống.
- `--force`: Chạy ngay cả khi ứng dụng đang ở chế độ bảo trì (maintenance mode).
- `--sleep`: Thời gian nghỉ khi không có job (mặc định 3s).
- `--timeout`: Thời gian chạy tối đa của một job trước khi worker bị đóng.

### 2. Cấu hình trong Class Job
- `$tries`: Số lần thử lại tối đa (0 là vô hạn).
- `$backoff`: Thời gian chờ giữa các lần thử lại.
- `$retryUntil`: Thời gian hết hạn của job (thay vì dùng số lần thử).
- `$deleteWhenMissingModels`: Nếu Eloquent Model bị xóa mất khi job đang chờ, job sẽ tự xóa thay vì báo lỗi.

### 3. Cấu hình Kết nối (config/queue.php)
- `retry_after`: Số giây một job được đánh dấu là "đang xử lý" trước khi bị nhả lại hàng đợi. **Bắt buộc** phải lớn hơn `timeout` của job.
- `block_for`: (Redis/Beanstalkd) Giữ kết nối mở để chờ job mới, giúp tiết kiệm CPU và mạng thay vì phải gửi yêu cầu liên tục.

### 4. Cấu hình Horizon
- `trim`: Thời gian lưu giữ các số liệu thống kê (metrics) trong Redis trước khi bị xóa.
- `fast_termination`: Nếu bật `true`, tiến trình chính của Horizon sẽ thoát ngay sau khi ra lệnh cho các worker con dừng lại, giúp Supervisor có thể khởi động instance Horizon mới nhanh hơn.
- `nice`: Độ ưu tiên của tiến trình (UNIX). Giá trị càng cao (ví dụ: 10) thì tiến trình càng "nhường nhịn" tài nguyên cho các tiến trình khác (như Web Server).

---

## Lời kết (Closing)

Sự đơn giản và mạnh mẽ của hệ thống hàng đợi trong Laravel đã giúp ngôn ngữ PHP tiến xa trong việc xử lý các logic phức tạp và tải cao. Mục tiêu của cuốn sách này là giúp bạn có cái nhìn sâu sắc về những gì hàng đợi có thể làm, cách tránh các lỗi phổ biến và vượt qua những thách thức trong thực tế.

Hy vọng sau khi đọc cuốn sách này, mỗi khi thiết kế hoặc gỡ lỗi hệ thống, bạn có thể tự tin nói: "**Tôi đã từng gặp vấn đề này rồi!**".

— **Mohamed Said**, tháng 8 năm 2020.
