### Chiến lược Mở rộng Dựa trên Khối lượng công việc (Tiếp theo)

Các phương thức `scaleDown()` và `scaleUp()` có thể trông như thế này:

```php
public function scaleDown()
{
    Cache::forget('timer');
    Process::fromShellCommandline('sudo supervisorctl stop extra-workers:*')->run();
}

public function scaleUp()
{
    Cache::forget('timer');
    Process::fromShellCommandline('sudo supervisorctl start extra-workers:*')->run();
}
```

Tác vụ lập lịch này được thêm vào `app/Console/Kernel.php` và chạy mỗi phút. Nó sử dụng `Queue::size()` để kiểm tra số lượng job trong queue `orders`. Nếu số lượng lớn hơn hoặc bằng 30 trong vòng 4 phút liên tục, nó sẽ kích hoạt nhóm worker bổ sung.

### Một chiến lược Mở rộng Đơn giản hơn
Một cách tiếp cận đơn giản hơn là chạy các worker mỗi vài phút và hướng dẫn chúng tự thoát khi không còn job nào để xử lý:

```bash
# Thêm vào /etc/crontab
*/5 * * * * forge php /path/to/artisan queue:work --stop-when-empty --max-time=240
```

Option `--stop-when-empty` giúp worker tự thoát nếu hàng đợi trống. Option `--max-time=240` đảm bảo worker thoát sau 4 phút chạy ngay cả khi vẫn còn job, giúp dọn chỗ cho các lần gọi CRON tiếp theo, tránh tình trạng quá tải worker trên server.

---

## Mở rộng với Laravel Horizon (Scaling With Laravel Horizon)

Việc thiết kế một chiến lược mở rộng hiệu quả cho nhiều hàng đợi xử lý hàng nghìn job mỗi giờ có thể rất phức tạp. Để đơn giản hóa, Laravel cung cấp gói **Horizon** với giao diện dashboard trực quan và khả năng tự động mở rộng (auto scaler) mạnh mẽ.

> **Chú ý:** Tại thời điểm hiện tại, Horizon chỉ hỗ trợ driver **Redis**.

### Khởi động và Giám sát Horizon
Thay vì chạy nhiều worker riêng lẻ, bạn chỉ cần chạy và giám sát tiến trình Horizon thông qua Supervisor:

```ini
[program:horizon]
command=php artisan horizon
autostart=true
autorestart=true
user=forge
stopwaitsecs=3600
```

### Cấu hình Horizon cơ bản
Cấu hình nằm trong file `config/horizon.php`. Dưới đây là ví dụ cho môi trường production:

```php
'environments' => [
    'production' => [
        'supervisor-1' => [
            'connection' => 'redis',
            'queue' => ['deployments', 'notifications'],
            'balance' => 'auto',
            'min_processes' => 1,
            'max_processes' => 10,
        ],
    ],
]
```

### Các chiến lược Cân bằng (Balance Strategies)
1. **off**: Horizon sẽ chạy chính xác số lượng tiến trình được cấu hình trong `processes`.
2. **simple**: Horizon sẽ chia đều tổng số `processes` cho các hàng đợi được cấu hình. Nếu hàng đợi nào có độ ưu tiên cao hơn, nó sẽ được ưu ái thêm worker.
3. **auto**: Đây là chiến lược mạnh mẽ nhất. Horizon tự động thêm hoặc bớt worker cho mỗi hàng đợi dựa trên "thời gian dự kiến để dọn sạch" (**time-to-clear**). Nếu một hàng đợi có các job chạy rất lâu, Horizon sẽ cấp thêm worker cho nó ngay cả khi số lượng job ít hơn hàng đợi khác.

### Tỷ lệ Mở rộng (Rate of Scaling)
Từ Horizon v5.0, bạn có thể điều chỉnh tốc độ thêm/bớt worker:
- `balanceMaxShift`: Số lượng worker tối đa được thêm/bớt mỗi lần.
- `balanceCooldown`: Thời gian chờ (giây) giữa các lần thay đổi số lượng worker.

### Tránh Rò rỉ Bộ nhớ với Horizon
Tương tự như worker thông thường, bạn có thể khởi động lại Horizon mỗi giờ bằng CRON:
`0 * * * * forge php /path/to/artisan horizon:terminate`
Lệnh này sẽ ra lệnh cho tất cả các worker con kết thúc job hiện tại rồi mới thoát, sau đó tiến trình Horizon chính cũng sẽ thoát. Supervisor sẽ tự động khởi động lại nó.

---

## Xử lý Thất bại (Dealing With Failure)

Hệ thống hàng đợi có 3 thành phần chính: **Người tạo** (Producer), **Người thực thi** (Consumer/Worker) và **Kho lưu trữ** (Store). Lỗi có thể xảy ra ở bất kỳ đâu.

### Lỗi Serialization
Job phải được chuyển đổi thành chuỗi (serialized) trước khi gửi vào kho lưu trữ. Nếu job chứa các đối tượng không thể serialize, exception sẽ xảy ra. 
- Luôn sử dụng trait `SerializesModels` cho các Eloquent Model.
- Giữ các thuộc tính của Job nhẹ nhất có thể. Thay vì lưu một object phức tạp, hãy lưu tham chiếu (ID) của nó.

### Lỗi khi Gửi Job (Failing to Send a Job)
Lỗi có thể do kích thước payload quá lớn (SQS giới hạn 256 KB) hoặc do sự cố mạng. Bạn nên sử dụng helper `retry()` để thử lại việc gửi job:

```php
retry(2, function() {
    GenerateReport::dispatch();
}, 5000);
```

### Hàng đợi Thư chết phía Client (Client-side Dead Letter Queue)
Đối với các job quan trọng (như gửi đơn hàng cho nhà cung cấp), nếu việc gửi vào hàng đợi chính thất bại, chúng ta cần lưu nó vào một nơi tạm thời để thử lại sau mà không cần người dùng can thiệp.

```php
try {
    retry(2, function () use ($job) {
        dispatch($job)->onQueue('high');
    }, 5000);
} catch (Throwable $e) {
    // Lưu vào bảng dead_letter_queue trong Database
    DB::table('dead_letter_queue')->insert([
        'message' => serialize(clone $job),
        'failed_at' => now()
    ]);
}
```

Sau đó, bạn thiết lập một CRON job để định kỳ quét bảng này và gửi lại các "thư chết" này vào hàng đợi chính.
