## Retrying a Verification Job (Thử lại Job Xác thực)

Chúng ta vẫn đang xem xét cấu hình cho các jobs gửi email xác thực. Phương thức `handle()` của job `SendVerificationMessage` hiện tại trông như thế này:

```php
function handle()
{
    Mail::to($this->user)->send(...);
}
```

Nếu nhà cung cấp dịch vụ mail bị gián đoạn tạm thời, một exception (ngoại lệ) sẽ được ném ra và job sẽ bị đánh dấu là thất bại (fail). Laravel lưu trữ một bản ghi của các jobs thất bại trong bảng database `failed_jobs`.

Record trong bảng đó có thể trông như thế này:

```json
{
    "id": 300,
    "uuid": "...",
    "connection": "database",
    "queue": "default",
    "payload": "{...}",
    "exception": "...",
    "failed_at": 1591425946
}
```

### Thử lại Thủ công và Tự động (Retrying Manually and Automatically)
Để thử lại job này, bạn cần gọi lệnh artisan `queue:retry` và cung cấp ID của job đã thất bại:

```bash
php artisan queue:retry 300
```

Việc có thể thử lại các jobs theo cách thủ công rất tuyệt vời; nhưng bây giờ nếu job thất bại, người dùng sẽ tiếp tục phải đợi email xác nhận cho đến khi bạn tự tay chạy lệnh `queue:retry`. Sẽ tiện lợi hơn nếu cấu hình để worker tự động thử lại các jobs bị lỗi vài lần trước khi đánh dấu chúng là đã thất bại hoàn toàn.

Để làm được điều đó, chúng ta cần khởi động worker cùng tùy chọn `--tries`:

```bash
php artisan queue:work --tries=3
```

Worker này sẽ cố gắng thực hiện một job 3 lần trước khi coi nó là một lỗi thực sự.
Cơ chế này hoạt động bằng cách phân phối (dispatch) lại job đó vào queue nếu nó không hoàn thành được, chừng nào số lần thử vẫn còn.

### Số lần thử cụ thể cho từng Job (Job-Specific Tries)
Bằng cách sử dụng tùy chọn `--tries` trên worker và đặt nó thành 3 lần, tất cả các jobs được tiêu thụ bởi worker này đều sẽ được cố gắng thực thi chính xác 3 lần nếu chúng gặp lỗi.

Một cách khác, chúng ta có thể cấu hình số lần thử ở cấp độ từng job bằng cách thêm một thuộc tính public `$tries` vào class:

```php
namespace App\Jobs;

class SendVerificationMessage implements ShouldQueue
{
    public $tries = 3;
}
```

Sử dụng thuộc tính `$tries`, chúng ta thậm chí có thể cấu hình số lần thử khác nhau cho từng job riêng biệt. Ví dụ, chúng ta có thể cấu hình cho job `ProcessPayment` được thử tới 10 lần:

```php
namespace App\Jobs;

class ProcessPayment implements ShouldQueue
{
    public $tries = 10;
}
```

Bất cứ giá trị nào chúng ta sử dụng ở thuộc tính public `$tries` đều sẽ ghi đè (override) lên giá trị được chỉ định trong tham số `--tries` của lệnh worker. Ghi nhớ điều đó, chúng ta có thể bỏ qua tham số `--tries` khi khởi chạy worker (để nó mặc định đánh lỗi ở lần chạy đầu tiên) và chỉ cấu hình riêng cho những jobs đặc biệt cần retry nhiều lần.

> **Chú ý:** Một "try" tương đương với một nỗ lực (attempt). Có `tries=3` nghĩa là job này sẽ được thử 3 lần, bao gồm cả lần chạy đầu tiên.

### Trì hoãn việc Thử lại (Delaying Tries)
Nếu một job chạy không thành công và đã được cấu hình nhiều lần thử (tries), worker sẽ đẩy job đó ngược lại vào queue. Job vừa được đẩy ngược đó sẽ lại được một worker lấy lên để chạy tiếp.

Việc này có thể xảy ra trong vài phút hoặc chỉ vài mili-giây, tùy thuộc vào độ bận rộn của queue và số lượng workers đang làm nhiệm vụ tiêu thụ queue đó.

Để kiểm soát lượng thời gian chúng ta dành cho nhà cung cấp dịch vụ mail có thể tự hồi phục sau khi bị sập mạng, chúng ta sẽ làm trễ (delay) các lần thử bằng cách thiết lập một thuộc tính public `$backoff` trong class của job:

```php
namespace App\Jobs;

class SendVerificationMessage implements ShouldQueue
{
    public $tries = 3;
    public $backoff = 60;
}
```

> **Chú ý:** Ở các phiên bản Laravel trước 8.0, thuộc tính `$backoff` được gọi là `$retryAfter` và tùy chọn `--backoff` của worker được gọi là `--delay`.

Bằng cách làm như vậy, chúng ta đang hướng dẫn các workers thử lại job này sau mỗi 60 giây khi gặp lỗi.

Vì vậy, nếu job thất bại lúc `22:09:00`, các workers sẽ chỉ thử lại nó vào lúc `22:10:00` hoặc muộn hơn. Điều đó sẽ cấp cho dịch vụ mail 60 giây (hoặc hơn) để tự phục hồi.

Nếu job chuẩn bị được thử lần thứ ba, nó cũng sẽ bị trì hoãn thêm 60 giây. Nghĩa là, nếu lần thử thứ 2 thất bại lúc `22:10:00`, lần thử thứ 3 sẽ diễn ra lúc `22:11:00` hoặc muộn hơn.

### Khoảng lùi theo cấp số nhân (Exponential Backoffs)
Nếu job vẫn lỗi ở lần thứ hai, 60 giây có lẽ là không đủ cho dịch vụ mail tự khôi phục. Có lẽ sẽ là một ý kiến hay nếu chúng ta gia tăng thời gian chờ sau mỗi lần thử:

```php
namespace App\Jobs;

class SendVerificationMessage implements ShouldQueue
{
    public $tries = 3;
    public $backoff = [60, 120];
}
```

Sử dụng khoảng lùi cấp số nhân (exponential backoff), chúng ta đã hướng dẫn worker hoãn việc thử lại job 60 giây ở lần đầu tiên, nhưng sau đó sẽ hoãn tới 120 giây ở lần thứ hai. Lộ trình thời gian của các attempts có thể trông như sau:

- Lần chạy thứ 1: `22:09:00`
- Lần chạy thứ 2: `22:10:00`
- Lần chạy thứ 3: `22:12:00`

> **Chú ý:** Nếu bạn có `$tries = 4`, lần chạy thứ tư cũng sẽ bị hoãn 120 giây.

Bạn cũng có thể cấu hình khoảng lùi (backoff) ngay trên cấp độ worker:

```bash
php artisan queue:work --backoff=60,120
```

Điều này sẽ trì hoãn việc xử lý tất cả các jobs thất bại được worker này đón nhận trong 60 giây ở lần thử đầu tiên, và 120 giây ở mọi lần thử từ đó trở đi.

---

## Hủy các Đơn hàng Bị Bỏ quên (Canceling Abandoned Orders)

Khi người dùng thêm các mặt hàng vào giỏ hàng và bắt đầu quá trình thanh toán (checkout), bạn muốn giữ phần hàng đó lại cho họ. Tuy nhiên, nếu một người dùng từ bỏ đơn hàng (abandoned an order) — họ không bao giờ hủy hay hoàn thành thanh toán — bạn sẽ muốn thả phần hàng đang bị giữ lại đó về lại kho để những người khác có thể đặt mua.

Để làm được việc này, chúng ta sẽ lên lịch một job (schedule a job) ngay khi người dùng bắt đầu tiến trình thanh toán. Job này sẽ kiểm tra trạng thái đơn hàng sau 1 giờ và tự động hủy nó nếu nó vẫn chưa được hoàn tất tính tới thời điểm đó.

### Trì hoãn việc Xử lý một Job (Delay Processing a Job)
Hãy xem thử một job như vậy có thể được dispatch từ trong controller action như thế nào:

```php
class CheckoutController
{
    public function store()
    {
        $order = Order::create([
            'status' => Order::PENDING,
            // ...
        ]);
        
        MonitorPendingOrder::dispatch($order)->delay(3600);
    }
}
```

Bằng cách nối thêm phương thức `delay(3600)` đằng sau `dispatch()`, job `MonitorPendingOrder` sẽ được push vào queue với một khoảng trễ là 3600 giây (1 tiếng); các workers sẽ không xử lý job này trước khi 1 tiếng đồng hồ trôi qua.

Bạn cũng có thể thiết lập việc trì hoãn bằng cách sử dụng một triển khai của `DateTimeInterface`:

```php
MonitorPendingOrder::dispatch($order)->delay(
    now()->addHour()
);
```

> **Cảnh báo:** Nếu dùng SQS driver, bạn chỉ có thể delay một job tối đa 15 phút. Nếu muốn delay lâu hơn, bạn sẽ cần delay 15 phút ở lượt đầu rồi liên tục giải phóng (release) job trở lại queue thông qua `release()`. Bạn cũng cần biết rằng SQS chỉ lưu trữ job vỏn vẹn trong 12 tiếng sau khi được đẩy vào hàng đợi.

Dưới đây là sơ bộ cấu trúc bên trong phương thức `handle()` của job đó:

```php
public function handle()
{
    if ($this->order->status == Order::CONFIRMED ||
        $this->order->status == Order::CANCELED) {
        return;
    }
    
    $this->order->markAsCanceled();
}
```

Khi job chạy — sau một giờ —, chúng ta sẽ kiểm tra xem liệu đơn hàng đã bị hủy hay đã được xác nhận (confirmed), và chỉ việc `return` khỏi phương thức `handle()`. Sử dụng lệnh `return` sẽ khiến worker ngầm coi job đã thành công và xóa nó vĩnh viễn khỏi queue.

Sau cùng, chúng ta mới hủy đơn hàng nếu nó vẫn đang ở trạng thái pending (chưa hoàn thành).

### Nhắc nhở người dùng trước khi Hủy
Có thể sẽ là một ý tưởng hay nếu gửi cho người dùng một tin nhắn SMS nhắc họ về đơn hàng của mình trước khi hủy bỏ hoàn toàn. Do đó hãy gửi SMS mỗi 15 phút cho đến khi người dùng hoàn thành thanh toán hoặc chúng ta chính thức hủy đơn hàng sau 1 giờ đồng hồ.

Để làm việc này, chúng ta sẽ hoãn việc dispatch job xuống còn 15 phút thay vì 1 giờ:

```php
MonitorPendingOrder::dispatch($order)->delay(
    now()->addMinutes(15)
);
```

Khi job chạy, chúng ta muốn kiểm tra liệu 1 giờ đã trôi qua chưa rồi mới hủy đơn hàng.

Nếu chúng ta vẫn đang ở trong khoảng thời gian 1 giờ đó, thì chúng ta sẽ gửi một SMS nhắc nhở rồi trả ngược (release) job đó về lại queue để chờ thêm 15 phút nữa.

```php
public function handle()
{
    if ($this->order->status == Order::CONFIRMED ||
        $this->order->status == Order::CANCELED) {
        return;
    }
    
    if ($this->order->olderThan(59, 'minutes')) {
        $this->order->markAsCanceled();
        return;
    }
    
    SMS::send(...);
    
    $this->release(
        now()->addMinutes(15)
    );
}
```

Sử dụng `release()` bên trong một job sẽ đem lại hiệu ứng tương tự như khi gọi `delay()` lúc dispatch. Job sẽ được thả ngược lại về queue và các workers sẽ chỉ chạy nó lại sau 15 phút.

### Đảm bảo Job có Đủ Số lần Thử (Attempts)
Mỗi lần job được giải phóng trở về queue, nó sẽ được tính là một nỗ lực (attempt). Chúng ta cần phải chắc chắn rằng job có đủ biến `$tries` để chạy 4 lần:

```php
class MonitorPendingOrder implements ShouldQueue
{
    public $tries = 4;
}
```

Job này giờ đây sẽ được chạy vào các thời điểm:
- 15 phút sau khi checkout
- 30 phút sau khi checkout
- 45 phút sau khi checkout
- 60 phút sau khi checkout

Nếu người dùng xác nhận hoặc hủy đơn hàng ở khoảng phút thứ 20, job sẽ bị xóa khỏi queue khi nó chạy ở lượt attempt 30 phút, và sẽ không có SMS nào bị gửi đi.
Đó là bởi vì chúng ta đã có block kiểm tra ngay phần đầu tiên của hàm `handle()`:

```php
if ($this->order->status == Order::CONFIRMED ||
    $this->order->status == Order::CANCELED) {
    return;
}
```

### Một Lưu ý về Job Delays (Độ trễ của Job)
Không có gì đảm bảo rằng các workers sẽ cầm job lên xử lý ngay đúng chính xác khoảng thời gian delay trôi qua. Nếu queue đang quá bận rộn và không có đủ workers rảnh đang chạy, job `MonitorPendingOrder` của chúng ta có thể không chạy kịp lúc để gửi đủ 3 SMS trước khi hủy đơn hàng.

Để tăng cơ hội các jobs bị delay được xử lý đúng giờ, bạn cần phải đảm bảo mình đang có đủ lượng workers để làm rỗng queue nhanh nhất có thể. Bằng cách này, ở thời điểm job khả dụng (hết độ trễ), sẽ luôn có sẵn một worker trống trải để chạy nó.

---

## Gửi Webhooks (Sending Webhooks)

Webhook là một phương thức để mở rộng ứng dụng bằng cách cho phép các tích hợp (integrations) bên thứ 3 đăng ký (subscribe) lắng nghe các sự kiện (events) cụ thể. Khi bất kỳ sự kiện nào trong số này diễn ra, ứng dụng sẽ gọi tới một địa chỉ Webhook URL được phía tích hợp thiết lập:

```php
SendWebhook::dispatch($integration, $event);
```

Bên trong job `SendWebhook`, chúng ta sẽ sử dụng HTTP client có sẵn của Laravel để gửi requests tới URL của tích hợp:

```php
use Illuminate\Support\Facades\Http;

class SendWebhook implements ShouldQueue
{
    // ...
    public function handle()
    {
        $response = Http::timeout(5)->post(
            $this->integration->url,
            $this->event->data
        );
    }
}
```

> **Chú ý:** Chúng ta cấu hình timeout (thời gian chờ tối đa) 5 giây trên client. Việc này sẽ chặn job khỏi tình trạng bị kẹt và chờ vô tận. Hãy luôn luôn thiết lập một khoảng thời gian timeout hợp lý khi thực hiện các requests ở trong code của bạn.

### Xử lý Lỗi Request (Handling Request Errors)
Nếu chúng ta nhận lại được một HTTP status code không phải là `2xx`, chúng ta muốn retry (thử lại) job vài lần trước khi đánh dấu là nó đã thất bại. Tuy nhiên thay vì thử lại job ở một lượng số lần nhất định, chúng ta muốn thử lại nó trong tối đa 24 giờ.

Đầu tiên, hãy bắt (catch) lấy các phản hồi lỗi (error response) và trả lại job về queue cùng với một khoảng lùi cấp số nhân (exponential backoff):

```php
$response = Http::timeout(...)->post(...);

if ($response->failed()) {
    $this->release(
        now()->addMinutes(15 * $this->attempts())
    );
}
```

> **Chú ý:** Hàm `attempts()` sẽ trả về số lượt mà job đã được thử. Nếu là lần chạy đầu tiên, `attempts()` sẽ trả về 1.

Những gì đang diễn ra ở job này là chúng ta nhả lại job vào queue với một khoảng trễ tăng dần, dưới đây là thời gian các độ trễ:
- Lần chạy đầu tiên: `release(15); // 15 * 1`
- Lần chạy thứ 2: `release(30); // 15 * 2`
- Lần chạy thứ 3: `release(45); // 15 * 3`

### Thiết lập Expiration (Hết hạn) cho Job
Chúng ta muốn liên tục retry job trong khoảng thời gian dài tối đa là 24 giờ đúng không? Chúng ta có thể làm vài phép tính để tính xem 1 ngày hoàn chỉnh sẽ cho phép chạy được bao nhiêu lần attempts dựa trên khoảng lùi cấp số nhân của mình. Nhưng còn có một cách khác dễ hơn:

```php
class SendWebhook implements ShouldQueue
{
    public function retryUntil()
    {
        return now()->addDay();
    }
}
```

Thêm một phương thức public `retryUntil()` vào class của job sẽ hướng dẫn Laravel đặt ra một thời gian đáo hạn (expiration date) cho job. Ở trường hợp này, job sẽ hết hạn sau 24 giờ.

> **Cảnh báo:** Thời gian hết hạn được tính bằng cách gọi hàm `retryUntil()` khi job được dispatch lần đầu. Nếu bạn `release` nhả job quay lại, khoảng thời gian hết hạn này sẽ **không** được tính toán lại.

Nhưng nên nhớ rằng, mặc định chỉ có duy nhất 1 lần attempt được cho phép khi bạn start worker. Trong trường hợp của chúng ta, chúng ta muốn job này retry số lần không giới hạn (unlimited number of times) do chúng ta đã có rào chắn về khoảng thời gian đáo hạn rồi. Để làm việc này, chúng ta cần gán biến public `$tries` về `0`:

```php
class SendWebhook implements ShouldQueue
{
    public $tries = 0;
}
```

Bây giờ Laravel sẽ không bao giờ đánh rớt job này dựa trên số lượng attempts nữa.

### Xử lý Lỗi Cuối cùng (Handling Job Failure)
Nếu HTTP request được gửi cho webhook vẫn cứ liên tục thất bại ròng rã suốt hơn 24 giờ, Laravel sẽ đánh dấu job là thất bại. Trong tình huống đó, chúng ta muốn thông báo (notify) cho nhà phát triển của hệ thống tích hợp để họ xử lý.

Để làm được việc này, chúng ta sẽ thêm phương thức public `failed()` vào class của job:

```php
class SendWebhook implements ShouldQueue
{
    // ...
    public function failed(Exception $e)
    {
        Mail::to(
            $this->integration->developer_email
        )->send(...);
    }
}
```
