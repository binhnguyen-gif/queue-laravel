# Tại sao nên sử dụng Message Queue? (Why Use a Message Queue?)

Hãy nhớ rằng queuing (việc xếp hàng đợi) là một kỹ thuật giao tiếp gián tiếp giữa các chương trình (program-to-program communication). Ứng dụng của bạn có thể gửi các messages vào queue, và các phần khác của ứng dụng có thể đọc những messages đó và thực thi chúng.

Dưới đây là cách mà nó trở nên hữu ích:

### Trải nghiệm người dùng tốt hơn
Lý do phổ biến nhất để sử dụng message queue là bạn không muốn người dùng của mình phải chờ đợi một số hành động nhất định được thực hiện xong thì họ mới có thể tiếp tục sử dụng ứng dụng.

Ví dụ: người dùng không cần phải đợi cho đến khi server của bạn giao tiếp xong với một dịch vụ gửi mail của bên thứ ba trước khi họ có thể hoàn tất việc mua hàng. Bạn có thể chỉ cần gửi một phản hồi thành công (success response) để người dùng tiếp tục sử dụng ứng dụng trong khi server của bạn làm việc gửi hóa đơn ở dưới nền (background).

### Khả năng chịu lỗi (Fault Tolerance)
Hệ thống Queue được xây dựng để lưu trữ các jobs cho đến khi chúng được xử lý. Trong trường hợp xảy ra lỗi, bạn có thể cấu hình để các jobs của mình được thử lại (retry) vài lần. Nếu job vẫn liên tục thất bại, queue manager sẽ đặt nó vào một kho lưu trữ an toàn để bạn có thể can thiệp thủ công.

Ví dụ: nếu job của bạn tương tác với một external service (dịch vụ bên ngoài) và dịch vụ đó tạm thời bị sập (went down), bạn có thể cấu hình job để retry sau một khoảng thời gian cho đến khi dịch vụ này hoạt động trở lại.

### Khả năng mở rộng (Scalability)
Đối với các ứng dụng có lượng tải (load) không thể đoán trước, việc luôn phân bổ nhiều tài nguyên (resources) ngay cả khi không có lượng truy cập cao là một sự lãng phí tiền bạc. Với queues, bạn có thể kiểm soát tốc độ mà các workers của mình tiêu thụ các jobs.

Cấp phát nhiều tài nguyên hơn và các jobs của bạn sẽ được xử lý nhanh hơn, giới hạn những tài nguyên đó và các jobs của bạn sẽ được xử lý chậm hơn nhưng bạn biết chắc chắn rằng chúng cuối cùng vẫn sẽ được xử lý.

### Xử lý theo lô (Batching)
Việc gộp (batching) một tác vụ lớn thành nhiều tác vụ nhỏ hơn sẽ hiệu quả hơn. Bạn có thể tinh chỉnh các queues của mình để xử lý song song các tác vụ nhỏ này, điều này sẽ đảm bảo quá trình xử lý diễn ra nhanh hơn.

### Thứ tự và Giới hạn tỷ lệ (Ordering and Rate Limiting)
Với queues, bạn có thể đảm bảo rằng các jobs nhất định sẽ được xử lý theo một thứ tự cụ thể. Bạn cũng có thể giới hạn số lượng jobs chạy đồng thời (concurrently).

---

# Cookbook (Sổ tay hướng dẫn)

Trong phần này, chúng ta sẽ xem xét một số bài toán thực tế cùng với những giải pháp hiện đang chạy trong môi trường production. Đây là những thử thách tôi đã gặp phải trong lúc xây dựng các sản phẩm tại Laravel và cả những trường hợp thu thập được trong quá trình hỗ trợ người dùng framework suốt 4 năm qua.

Trong quá trình này, tôi sẽ giải thích mọi cấu hình queue, những điểm cần lưu ý (gotcha), và những kỹ thuật mà chúng ta sẽ gặp phải.

---

## Gửi Email Xác thực (Sending Email Verification Messages)

Khi nói đến việc tiếp nhận người dùng mới vào ứng dụng (onboarding), việc mang lại ít rào cản nhất là chìa khóa. Tuy nhiên, một số rào cản là cần thiết, chẳng hạn như việc đảm bảo địa chỉ email mà người dùng cung cấp thực sự là của họ.

Để xác minh một địa chỉ email, ứng dụng sẽ phải gửi một message chứa một đường link. Khi người dùng nhấp vào link đó, chúng ta sẽ biết họ có quyền truy cập vào địa chỉ email đó.

Action của controller xử lý việc đăng ký có thể trông như sau:

```php
function store()
{
    $this->validate(...);
    $user = User::create([
        ...,
        'email_verified' => false
    ]);
    Mail::to($user)->send(...);
    return redirect('/login?pending_verification=true');
}
```

Sau khi xác thực thông tin đầu vào (user input), chúng ta thêm người dùng vào cơ sở dữ liệu và đặt `email_verified = false`. Sau đó, chúng ta gửi email xác thực và chuyển hướng (redirect) người dùng đến route `/login`.

Trong view đăng nhập (login view), chúng ta kiểm tra query parameter `pending_verification` và hiển thị một thông báo yêu cầu người dùng kiểm tra hộp thư đến và xác minh địa chỉ email trước khi họ có thể đăng nhập.

Việc gửi email message có thể mất vài giây vì server của chúng ta sẽ phải giao tiếp với nhà cung cấp dịch vụ mail và chờ phản hồi. Người dùng sẽ phải chờ cho đến khi quá trình giao tiếp này diễn ra xong thì họ mới được redirect đến route `/login` và nhìn thấy thông báo.

Việc buộc người dùng phải chờ vài giây ngay trong lần tương tác đầu tiên của họ với ứng dụng không phải là một trải nghiệm người dùng tốt nhất vì nó có thể khiến họ nghĩ rằng ứng dụng bị chậm. Sẽ tuyệt vời hơn rất nhiều nếu chúng ta có thể chuyển hướng người dùng thẳng đến màn hình đăng nhập ngay lập tức và gửi email message chạy dưới nền (background).

Để đạt được điều này, chúng ta sẽ tiến hành cấu hình queue, tạo ra một job, và khởi động một worker.

### Cấu hình Queue
Trong thử thách này, chúng ta sẽ sử dụng queue driver là `database`. Nó rất dễ thiết lập và cung cấp cho chúng ta một mức độ quan sát (visibility) cao. Bắt đầu, chúng ta cần tạo một migration để tạo bảng `jobs` trong database:

```bash
php artisan queue:table
```

Chạy lệnh artisan này sẽ tạo ra một migration `CreateJobsTable` bên trong thư mục `database/migrations`.
Bây giờ, hãy chạy lệnh `migrate`:

```bash
php artisan migrate
```

Nếu bạn kiểm tra cơ sở dữ liệu sau bước này, bạn sẽ thấy bảng `jobs` đã được tạo.

Cuối cùng, hãy cấu hình để Laravel sử dụng database queue driver. Chúng ta sẽ chỉnh sửa biến môi trường `QUEUE_CONNECTION` trong file `.env` và thiết lập nó thành `database`:

```env
QUEUE_CONNECTION=database
```

### Tạo và Phân phối Job (Creating and Dispatching the Job)
Tiếp theo, chúng ta sẽ tạo một job `SendVerificationMessage`:

```bash
php artisan make:job SendVerificationMessage
```

Job này sẽ được tạo trong `app/jobs/SendVerificationMessage.php`, và sẽ trông như thế này:

```php
namespace App\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class SendVerificationMessage implements ShouldQueue
{
    use Dispatchable;
    use InteractsWithQueue;
    use Queueable;
    use SerializesModels;
    
    public function __construct()
    {
        //
    }
    
    public function handle()
    {
        //
    }
}
```

Để gửi email ngay từ bên trong job, chúng ta sẽ di chuyển hàm gọi `Mail::send()` từ controller sang phương thức `handle()` của job:

```php
function handle()
{
    Mail::to($this->user)->send(...);
}
```

Bây giờ chúng ta cần truyền instance `$user` vào hàm khởi tạo (constructor) của job:

```php
public $user;

public function __construct(User $user)
{
    $this->user = $user;
}
```

Để phân phối (dispatch) job này từ controller, chúng ta sẽ sử dụng phương thức static `dispatch()`:

```php
function store()
{
    $this->validate(...);
    
    $user = User::create([
        ...,
        'email_verified' => false
    ]);
    
    SendVerificationMessage::dispatch($user);
    
    return redirect('/login?pending_verification=true');
}
```

Nếu bạn chạy action controller này, command bus sẽ gửi job `SendVerificationMessage` vào trong queue.

Khi chúng ta kiểm tra bảng `jobs`, chúng ta sẽ nhìn thấy record sau:

```json
{
    "id": 1,
    "queue": "default",
    "payload": "{...}",
    "attempts": 0,
    "reserved_at": null,
    "available_at": 1591425946,
    "created_at": 1591425946
}
```

Trường `payload` chứa queued job mà chúng ta vừa gửi, nó là một chuỗi JSON string bao gồm các thông tin về job của chúng ta và phiên bản đã serialize (mã hóa chuỗi) của object `SendVerificationMessage` vừa gửi.

### Khởi động Worker (Starting a Worker)
Tại thời điểm này, chúng ta đã xoay sở để dispatch job vào database queue và chuyển hướng người dùng đến route `/login` để họ không phải chờ đợi.

Trong lúc đó, job đang nằm yên trong bảng database `jobs` cùng với những jobs khác sinh ra từ những user đăng ký khác.

Để bắt đầu xử lý những jobs đó, chúng ta cần khởi động một worker:

```bash
php artisan queue:work
```

Một khi bạn chạy lệnh này, bạn sẽ nhìn thấy thông tin về các jobs đang được xử lý bởi worker bên trong cửa sổ terminal của bạn:

```
[2020-03-06 06:57:14][1] Processing: App\Jobs\SendVerificationMessage
[2020-03-06 06:57:16][1] Processed:  App\Jobs\SendVerificationMessage
[2020-03-06 06:57:16][2] Processing: App\Jobs\SendVerificationMessage
[2020-03-06 06:57:17][2] Processed:  App\Jobs\SendVerificationMessage
[2020-03-06 06:57:17][3] Processing: App\Jobs\SendVerificationMessage
[2020-03-06 06:57:19][3] Processed:  App\Jobs\SendVerificationMessage
```

Job có ID = 1 được xử lý đầu tiên, sau đó đến ID = 2, rồi ID = 3, v.v.

Ngay khi worker lấy một job lên, nó sẽ thực thi phương thức `handle()`, phương thức này sẽ chạy đoạn code dùng để gửi email message.

### Chạy các Jobs Đồng thời (Running Jobs Concurrently)
Ngay lúc này, nếu queue chứa đầy các verification messages cần được gửi đi, một user mới đăng ký sẽ phải chờ trong một khoảng thời gian dài trước khi họ nhận được email xác nhận. Thông báo đó sẽ không được gửi cho tới khi tất cả các messages đang ở phía trước trong queue được xử lý xong.

Để giải quyết vấn đề này, chúng ta cần xử lý những jobs đó song song (in parallel).

Mỗi worker chỉ có thể xử lý một job tại một thời điểm nhất định. Để xử lý nhiều jobs song song, chúng ta cần khởi động nhiều workers hơn:

```bash
php artisan queue:work
php artisan queue:work
php artisan queue:work
```

> **Chú ý:** Để chạy nhiều workers trên local machine, bạn cần mở nhiều cửa sổ terminal khác nhau. Mỗi cửa sổ dành cho một worker.

Nếu chúng ta có 3 workers đang chạy và queue có nhiều jobs, chúng ta sẽ có 3 jobs được xử lý tại cùng một thời điểm.
Có nhiều workers đang chạy sẽ tăng tốc độ tiêu thụ (consumption) các jobs và dọn sạch queue để đón nhận các jobs mới.

---

## High Priority Jobs (Jobs Ưu tiên Cao)

Ở thử thách trước, chúng ta đã học được rằng để xử lý các jobs nhanh hơn, chúng ta cần khởi động nhiều workers hơn.

Nhưng ngay cả khi có nhiều workers đang chạy, nếu queue luôn chứa đầy các jobs `SendVerificationMessage` và chúng ta push một job `ProcessPayment`, các workers sẽ không nhấc job đó lên xử lý cho đến khi tất cả những job `SendVerificationMessage` phía trước hoàn tất.

Việc gửi tin nhắn xác nhận có thể chờ, nhưng việc xử lý thanh toán (processing payments) cần phải có mức độ ưu tiên cao hơn. Chúng ta cần nói cho các workers biết phải xử lý các jobs `ProcessPayment` trước những thứ khác.

Để làm được điều đó, chúng ta cần đẩy (push) tất cả các jobs `ProcessPayment` vào một queue đặc biệt, cấu hình để các workers tiêu thụ jobs từ queue đó—bên cạnh queue `default`—, và cuối cùng cấp cho queue đó mức độ ưu tiên cao hơn (higher priority).

### Phân phối đến Nhiều Queues (Dispatching to Multiple Queues)
Nếu bạn nhìn vào kết nối database queue trong file `config/queue.php`, bạn sẽ thấy điều này:

```php
return [
    'connections' => [
        'database' => [
            'driver' => 'database',
            'table' => 'jobs',
            'queue' => 'default',
            'retry_after' => 90,
        ],
    ]
];
```

Có dòng `queue = default` hướng dẫn cho Laravel đẩy (push) các jobs vào một hàng đợi có tên là `default` và các workers cũng sẽ xử lý các jobs từ chính hàng đợi đó.

Để enqueue các jobs `ProcessPayment` của chúng ta vào một queue riêng biệt tên là `payments`, chúng ta sẽ cần phải chỉ định một cách rõ ràng để Laravel làm như vậy trong quá trình dispatch job:

```php
ProcessPayment::dispatch($payment)->onQueue('payments');
```

Một cách khác, bạn có thể thiết lập biến public `$queue` ngay trong job class và gán cho nó giá trị `payments`:

```php
namespace App\Jobs;

class ProcessPayment implements ShouldQueue
{
    public $queue = 'payments';
}
```

> **Chú ý:** Bằng cách định nghĩa queue thành một public property, bạn không cần phải gọi hàm `onQueue('payments')` mỗi khi phân phối job nữa. Mỗi khi job này được dispatch, Laravel sẽ tự động gửi nó đến `payments` queue.

### Xử lý Jobs từ Nhiều Queues
Tại lúc này, chúng ta đang có tất cả các jobs `ProcessPayment` được lưu trong queue `payments` trong khi tất cả các jobs khác lại đang ở queue `default`. Ở phần thử thách trước, chúng ta đã có vài workers đang chạy. Mặc định những workers này đang xử lý các jobs từ `default` queue.

Hãy hướng dẫn những workers này xử lý luôn các jobs từ `payments` queue nữa.
Chúng ta sẽ thực hiện việc đó bằng cách tắt (terminate) các workers cũ đi và khởi động các workers mới kèm theo tham số cấu hình `--queue`:

```bash
php artisan queue:work --queue=payments,default
```

Câu lệnh này sẽ chỉ định cho worker pop (dequeue) các jobs từ hai queues là `payments` và `default`, với queue `payments` được đặt mức ưu tiên cao hơn (higher priority).

Để giúp bạn có khái niệm làm thế nào việc này hoạt động, hãy xem qua một phiên bản giản lược hóa của một vòng lặp (worker loop):

```php
$queues = explode(',',
    $workCommand->getOption('queue')
);

while (true) {
    if ($job = getNextJob($queues)) {
        $job->run();
    }
}

function getNextJob($queues) {
    foreach($queues as $queue) {
        if ($job = $queue->pop()) {
            return $job;
        }
    }
    return null;
}
```

Ở mỗi vòng lặp, worker kiểm tra queue đầu tiên trong danh sách—nó là `payments` trong ví dụ của chúng ta—và tìm cách để pop ra một job. Nếu có sẵn một job, job đó sẽ được xử lý rồi vòng lặp bắt đầu lại. Ở vòng lặp tiếp theo, worker lại tiếp tục kiểm tra `payments` queue trước thay vì nhìn sang các queues khác.

Các jobs từ queue `default` sẽ không bao giờ được xử lý chừng nào `payments` queue chưa được làm sạch.

### Sử dụng Nhiều Workers Riêng rẽ cho Những Queues Khác nhau
Việc sử dụng `--queue=payments,default` trong câu lệnh `queue:work` đã cho phép chúng ta cấu hình mức độ ưu tiên queue cho mỗi worker. Tuy nhiên, nếu queue `payments` luôn trong tình trạng quá tải với hàng nghìn jobs, những jobs nằm trong các queue có độ ưu tiên thấp hơn có thể sẽ không bao giờ được chạy.

Trong hầu hết các trường hợp ở production mà tôi từng gặp, đây chưa bao giờ là một vấn đề. Mặc dù vậy, nếu bạn muốn đảm bảo luôn luôn có một worker làm nhiệm vụ xử lý jobs cho mỗi queue khác nhau, bạn có thể thiết lập riêng rẽ một worker riêng cho mỗi cái:

```bash
php artisan queue:work --queue=payments
php artisan queue:work --queue=default
```

Khởi động 2 workers này đảm bảo rằng luôn có một worker thực thi jobs thuộc queue `payments` trong khi worker kia xử lý jobs từ queue `default`.

Sẽ có một lưu ý về việc này: nếu queue `default` trống (empty) trong khi `payments` lại chứa đầy các jobs, worker thứ hai sẽ nằm im (idle). Tốt hơn là chúng ta nên cấu hình các workers xử lý jobs từ hàng đợi kia nếu hàng đợi ưu tiên chính của nó đang trống.

> **Chú ý:** Quá trình chạy các workers tiêu thụ RAM và CPU cycle. Chúng ta nên luôn luôn cố gắng sử dụng tất cả workers một cách hiệu quả nhất có thể.

Để làm được điều đó, chúng ta sẽ khởi động các workers bằng cấu hình như sau:

```bash
php artisan queue:work --queue=payments,default
php artisan queue:work --queue=default,payments
```

Bây giờ, worker đầu tiên sẽ tiêu thụ các jobs thuộc `payments` queue miễn là ở đó có job; nếu không có, nó sẽ tiêu thụ jobs từ `default` queue. Worker thứ hai sẽ tiêu thụ các jobs của `default` queue nếu nó đang bận rộn; nếu không, nó sẽ chuyển sang tìm kiếm jobs từ `payments` queue.
