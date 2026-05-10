# Hướng dẫn Vận hành và Quản lý Hàng đợi (A Guide to Running and Managing Queues)

Sau khi đi qua tất cả các thử thách về mã nguồn, tôi tin rằng đã đến lúc chúng ta tìm hiểu sâu hơn về cách vận hành hàng đợi! Phần này là một hướng dẫn hoàn chỉnh về việc thiết kế, xử lý và giám sát các queued jobs trong một ứng dụng Laravel.

---

## Lựa chọn Máy chủ Phù hợp (Choosing the Right Machine)

Việc sử dụng tài nguyên tính toán một cách hiệu quả nhất đòi hỏi nhiều lần thử nghiệm cho đến khi tìm được cấu hình tốt nhất cho từng trường hợp. Cấp phát ít tài nguyên hơn mức cần thiết sẽ dẫn đến CPU quá tải, hàng đợi bị tắc nghẽn, job chạy lâu hơn, timeout và có khả năng gây sập hệ thống. Ngược lại, cấp phát quá nhiều tài nguyên sẽ gây lãng phí tiền bạc.

### Một vCPU chuyên dụng (One Dedicated vCPU)
Hãy bắt đầu với một thiết lập đơn giản: một server với một vCPU chuyên dụng (dedicated) chạy ở tốc độ 2.7 GHz. Bộ vi xử lý này có thể thực hiện 2,7 tỷ chu kỳ mỗi giây.

Khi chúng ta khởi chạy một worker trên máy này:
`php artisan queue:work`

Về bản chất, một worker là một vòng lặp vô tận trông như thế này:

```php
while (true) {
    $job = $this->getNextJob();
    if ($job) {
        $this->process($job);
    }
}
```

Tiến trình worker này sẽ sử dụng các chu kỳ CPU để tìm job tiếp theo và thực thi nó. Nếu không có job, vòng lặp vẫn tiếp tục tìm kiếm liên tục. Tuy nhiên, worker không sử dụng CPU 100% thời gian vì nó còn phải đợi phản hồi từ các dịch vụ khác (như Redis hoặc Database).

Để tránh việc CPU luôn bận rộn ngay cả khi hàng đợi trống, Laravel sẽ tạm dừng worker nếu không tìm thấy job:

```php
while (true) {
    $job = $this->getNextJob();
    if ($job) {
        $this->process($job);
    } else {
        sleep(3);
    }
}
```

Mặc định worker sẽ nghỉ 3 giây. Bạn có thể điều chỉnh con số này bằng option `--sleep`:
`php artisan queue:work --sleep=1`

### Chạy nhiều Worker hơn
Số lượng chu kỳ CPU mà một worker sử dụng phụ thuộc vào loại job mà nó chạy:
- **CPU Intensive (Tốn CPU)**: Nếu job thực hiện các phép tính nặng, một worker có thể chiếm dụng toàn bộ CPU. Trong trường hợp này, bạn chỉ nên chạy một worker trên một vCPU.
- **IO Intensive (Đợi phản hồi)**: Nếu job chủ yếu là đợi (gửi mail, gọi API), worker sẽ dành phần lớn thời gian ở trạng thái nhàn rỗi. Lúc này, bạn có thể chạy nhiều worker trên cùng một vCPU để tận dụng các chu kỳ CPU trống.

### Sử dụng vCPU Chia sẻ (Shared vCPU)
vCPU chia sẻ là lựa chọn tốt cho khối lượng công việc từ thấp đến trung bình. Chúng rẻ hơn vCPU chuyên dụng và phù hợp nếu bạn chưa chắc chắn về nhu cầu tài nguyên của mình. Tuy nhiên, nếu bạn sử dụng CPU quá mức trong thời gian dài, nhà cung cấp server có thể gửi cảnh báo.

---

## Lựa chọn Lượng RAM Phù hợp (Choosing the Right Amount of RAM)

Nếu job của bạn tiêu tốn nhiều RAM đến mức server chạm giới hạn và phải dùng đến ổ cứng (swapping), bạn cần nâng cấp RAM. Nhưng trước đó, hãy đảm bảo job của bạn biết cách "tự dọn dẹp".

Vì Laravel worker là một tiến trình chạy ngầm duy nhất, bạn phải giải phóng bộ nhớ sau mỗi job. Ví dụ: nếu bạn lưu dữ liệu vào một static array, hãy xóa nó khi xong việc:

```php
// Lưu vào static array
SomeClass::$property[] = $item;

// Dọn dẹp khi xong
SomeClass::$property = [];
```

Để ngăn chặn việc một worker chiếm hết RAM của hệ thống, Laravel giới hạn mức tiêu thụ bộ nhớ ở mức 128MB mặc định cho mỗi tiến trình worker. Bạn có thể thay đổi bằng option `--memory`:
`php artisan queue:work --memory=256`

> **Cảnh báo:** Giới hạn này của worker nên thấp hơn mức `memory_limit` được thiết lập trong file `php.ini`.

---

## Giữ cho các Worker luôn Chạy (Keeping the Workers Running)

Worker là một tiến trình PHP chạy vô hạn, nhưng nó có thể thoát vì nhiều lý do: chạm giới hạn bộ nhớ, job bị timeout, mất kết nối database hoặc crash.

Thay vì phải khởi động lại thủ công, chúng ta sử dụng các công cụ quản lý tiến trình như **Supervisor**.

### Cấu hình Supervisor
Ví dụ cấu hình chạy 4 worker cho queue `notifications` trong file `/etc/supervisor/conf.d/notification-workers.conf`:

```ini
[program:notification-workers]
command=php artisan queue:work notifications --tries=3 --memory=256
process_name=%(program_name)s_%(process_num)02d
autostart=true
autorestart=true
stopasgroup=true
user=forge
numprocs=4
stdout_logfile=/home/forge/.forge/notifications-workers.log
stopwaitsecs=3600
```

**Giải thích các thông số chính:**
- `numprocs=4`: Chạy 4 tiến trình cùng lúc.
- `autostart` & `autorestart`: Tự động chạy khi Supervisor khởi động và tự khởi động lại nếu bị crash.
- `stopwaitsecs=3600`: Thời gian (giây) Supervisor chờ worker hoàn tất job hiện tại trước khi cưỡng bức dừng tiến trình. Con số này nên lớn hơn thời gian chạy của job lâu nhất của bạn.

### Quản lý Worker với Supervisor
- Cập nhật cấu hình: `supervisorctl reread` và `supervisorctl update`.
- Khởi chạy: `supervisorctl start notification-workers:*`.
- Dừng worker: `supervisorctl stop notification-workers:*`. Khi dừng, worker sẽ hoàn tất job đang làm rồi mới nghỉ.
- Khởi động lại (sau khi deploy code): `supervisorctl restart notification-workers:*`.

---

## Tránh Rò rỉ Bộ nhớ (Avoiding Memory Leaks)

Theo thời gian, bộ nhớ có thể bị rò rỉ và khiến server bị chậm hoặc crash. Giải pháp đơn giản nhất là khởi động lại worker thường xuyên.

Bạn có thể dùng CRON job để chạy lệnh `queue:restart` mỗi giờ:
`0 * * * * forge php /path/to/artisan queue:restart`

Hoặc sử dụng các option ngay khi chạy lệnh worker:
`php artisan queue:work --max-jobs=1000 --max-time=3600`
Worker sẽ tự thoát sau khi xử lý 1000 jobs hoặc sau 1 giờ. Supervisor sẽ tự động bật lại chúng.

Bạn cũng có thể ép worker thoát ngay từ bên trong code của job:

```php
public function handle()
{
    // Logic của job...
    app('queue.worker')->shouldQuit = 1;
}
```

---

## Mở rộng Worker (Scaling Workers)

Việc mở rộng có thể thực hiện theo 3 cách:
1. Thêm/bớt server vào cụm (cluster).
2. Chạy thêm/bớt worker trên một server.
3. Nâng cấp tài nguyên cho server.

### Mở rộng theo Lịch cố định (Scaling on a Fixed Schedule)
Nếu bạn biết chính xác khi nào lưu lượng tăng cao (ví dụ: giờ cao điểm của app đặt xe), bạn có thể dùng CRON để bật thêm các nhóm Supervisor vào khung giờ đó và tắt đi khi hết nhu cầu.

### Mở rộng dựa trên Khối lượng công việc (Scaling Based on Workload)
Bạn có thể viết logic trong Laravel Scheduler để kiểm tra kích thước hàng đợi và đưa ra quyết định mở rộng:

```php
protected function schedule(Schedule $schedule)
{
    $schedule->call(function () {
        if (Queue::size('orders') < 30) {
            return $this->scaleDown();
        }
        
        Cache::increment('timer');
        if (Cache::get('timer') == 4) {
            return $this->scaleUp();
        }
    })->everyMinute();
}
```
