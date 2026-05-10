### Hàng đợi thứ cấp (Secondary Queue)

Để đạt được việc đảm bảo thứ tự tin nhắn, chúng ta sẽ tạo một hàng đợi thứ cấp. Hàng đợi này thực chất là một bảng database lưu trữ tất cả các tin nhắn đến. Chúng ta có thể nhóm các tin nhắn này theo khách hàng và sắp xếp chúng bằng timestamp:

```json
{
    "message": "Tin nhắn 1 gửi Adam",
    "customer": "Adam",
    "timestamp": "1593492111"
}
{
    "message": "Tin nhắn 3 gửi Jane",
    "customer": "Jane",
    "timestamp": "1593492166"
}
{
    "message": "Tin nhắn 2 gửi Adam",
    "customer": "Adam",
    "timestamp": "1593492150"
}
```

Để tìm các tin nhắn trong hàng đợi cho một khách hàng cụ thể, chúng ta chạy truy vấn:
`SELECT * FROM messages WHERE customer = "Adam" ORDER BY timestamp`

### Dispatch một Messenger Job
Laravel có API để dispatch các chuỗi job (job chains), giúp đảm bảo các job chạy theo đúng thứ tự. Đây là giải pháp hoàn hảo. Tuy nhiên, chúng ta cần tìm cách truy vấn bảng `messages` cho mỗi khách hàng và đẩy các job vào một chuỗi chỉ dành riêng cho khách hàng đó:

```php
Bus::chain([
    new ProcessMessage('message 1'),
    new ProcessMessage('message 2'),
    // ...
])->dispatch();
```

Để làm điều đó, chúng ta sẽ dispatch một `Messenger` job ngay khi tài khoản khách hàng được kích hoạt. Job này sẽ theo dõi bảng `messages` và đẩy các job vào chuỗi dưới sự kiểm soát của nó:

```php
// Khi kích hoạt khách hàng
Messenger::dispatch($customer);
```

Bên trong job, chúng ta truy vấn để thu thập tin nhắn:

```php
public function handle()
{
    $messages = Messages::where('customer', $this->customer->id)
        ->where('status', 'pending')
        ->orderBy('timestamp')
        ->limit(10)
        ->get();

    if (! $messages->count()) {
        return $this->release(5);
    }

    foreach ($messages as $message) {
        // Đưa từng tin nhắn vào chuỗi...
        $this->chained[] = $this->serializeJob(
            new ProcessMessage($message)
        );
    }

    // Đưa một instance khác của chính messenger job này vào cuối chuỗi
    $this->chained[] = $this->serializeJob(
        new self($this->customer)
    );
}
```

Khi `Messenger` job chạy cho một khách hàng, nó thu thập tin nhắn và đưa chúng vào chuỗi. Sau đó, nó tự thêm một instance của chính nó vào cuối chuỗi để job chạy lại sau khi xử lý xong các tin nhắn hiện có. Nếu không có tin nhắn, nó tự nhả về hàng đợi để chạy lại sau 5 giây.

> **Chú ý:** Đảm bảo bạn đặt `$tries = 0` để job có thể được nhả lại hàng đợi vô số lần.

Kế hoạch thực thi:
1. START -> Chạy `Messenger`
2. `Messenger` đưa 2 tin nhắn vào chuỗi
3. `Messenger` đưa instance mới của chính nó vào cuối chuỗi
4. THEN -> Chạy `ProcessMessage` cho tin nhắn 1
5. THEN -> Chạy `ProcessMessage` cho tin nhắn 2
6. THEN -> Chạy lại `Messenger` (quay lại bước 1)

### Quản lý Kích thước Payload
Laravel lưu trữ payload của tất cả các job trong chuỗi vào payload của job đầu tiên. Nếu chuỗi quá dài, payload sẽ cực kỳ lớn. Vì vậy, chúng ta nên giới hạn kết quả (ví dụ: `limit(10)`) trong mỗi lần chạy.

### Hủy kích hoạt tài khoản khách hàng
Chúng ta cần cách để dừng job này nếu tài khoản khách hàng bị khóa. Chúng ta có thể thêm flag `is_active` vào model customer và kiểm tra nó trong job:

```php
public function handle()
{
    if (! $this->customer->is_active) {
        return $this->fail(new \Exception('Tài khoản không hoạt động!'));
    }
    // ...
}
```

---

## Tặng thưởng Khách hàng thân thiết (Rewarding Loyal Customers)

Trong một ứng dụng hướng sự kiện (event-driven), sự kiện `NewOrderSubmitted` có thể có nhiều listeners:

```php
protected $listen = [
    NewOrderSubmitted::class => [
        UpdateCustomerMetrics::class,
        SendInvoice::class,
        SendGiftCoupon::class,
    ],
];
```

`UpdateCustomerMetrics` cần chạy ngay lập tức để cập nhật dashboard cho khách hàng. Tuy nhiên, `SendInvoice` và `SendGiftCoupon` (gửi email) có thể thực hiện sau để người dùng không phải chờ đợi.

### Đẩy Listeners vào Hàng đợi
Bằng cách triển khai interface `ShouldQueue` trên các listener classes, chúng ta yêu cầu Laravel gửi listener này vào hàng đợi thay vì gọi nó ngay lập tức:

```php
class SendInvoice implements ShouldQueue
{
    public $tries = 3;
    public $timeout = 40;
    // ...
    public function handle(NewOrderSubmitted $event) { ... }
}
```

### Gửi Coupon quà tặng có điều kiện
Không phải đơn hàng nào cũng được tặng coupon. Việc dispatch job vào hàng đợi rồi mới quyết định có gửi hay không là một sự lãng phí tài nguyên.

Để giải quyết vấn đề này, chúng ta sử dụng phương thức `shouldQueue()`:

```php
class SendGiftCoupon implements ShouldQueue
{
    public function handle(NewOrderSubmitted $event) { ... }

    public function shouldQueue(NewOrderSubmitted $event)
    {
        return $event->customer->eligibleForRewards();
    }
}
```

Khi Laravel phát hiện phương thức này, nó sẽ gọi nó TRƯỚC KHI gửi listener vào hàng đợi. Nếu trả về `false`, listener sẽ không được đẩy vào queue. Điều này giúp quyết định chính xác hơn (ngay khi đặt hàng) và tiết kiệm tài nguyên hệ thống.

---

## Gửi Thông báo Triển khai (Sending Deployment Notifications)

Chúng ta muốn gửi thông báo sau mỗi lần triển khai (deployment) thành công qua Email, Slack, Telegram, v.v.

```php
public function handle()
{
    // Triển khai trang web...
    Notification::send(
        $this->site->developers,
        new DeploymentSucceededNotification($this->deployment)
    );
}
```

Việc gửi thông báo có thể tốn thời gian và dễ gặp lỗi nếu dịch vụ (như Slack) bị sập. Để tránh làm chậm các job triển khai chính, chúng ta sẽ đưa các thông báo này vào hàng đợi.

### Đưa Thông báo vào Hàng đợi (Queueing Notifications)
Tương tự như listener, chúng ta triển khai interface `ShouldQueue` trong notification class:

```php
class DeploymentSucceededNotification extends Notification implements ShouldQueue
{
    public $tries = 3;
    public $connection = 'redis';
    public $queue = 'mail';
    // ...
}
```

Một job riêng biệt sẽ được tạo cho **mỗi người nhận** và **mỗi kênh thông báo** (channel). Nếu bạn gửi thông báo cho 3 lập trình viên qua 2 kênh (Mail và Slack), 6 job thông báo sẽ được đẩy vào hàng đợi.

### Sử dụng Mailables
Nếu bạn chỉ gửi thông báo qua email, sử dụng Mailables có thể tiện lợi hơn. Việc đưa Mailables vào hàng đợi cũng hoạt động tương tự bằng cách triển khai interface `ShouldQueue`.
