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

Chúng ta đã thiết lập cho nó cho phép lỗi tối đa 3 lần (attempts), điều này có nghĩa là chúng ta hoàn toàn có thể vô tình retry lại khúc code gọi lệnh hoàn trả tiền (refund the invoice) rất nhiều lần.
Theo lý thuyết, nhà cung cấp dịch vụ thanh toán của chúng ta sẽ luôn có cơ chế ngăn chặn việc hoàn tiền trùng lặp hai lần, nhưng tại sao chúng ta lại phải đánh cược rủi ro vào điều đó?

Luôn là một thói quen lập trình tốt khi chủ động né tránh những hiệu ứng phụ (side effects) không mong muốn xuất phát từ việc một job đơn lẻ chẳng may bị chạy đi chạy lại nhiều lần. Một tên gọi thuật ngữ cho sự chủ động này là **Tính Lũy đẳng (Idempotence)**.

Hãy xem thử cách mà chúng ta biến job `RefundAttendee` của mình trở thành Idempotent:

```php
public function handle()
{
    if (! $this->attendee->invoice->refunded) {
        $this->attendee->invoice->refund();
        
        $this->attendee->invoice->update([
            'refunded' => true
        ]);
    }
    
    Mail::to($this->attendee)->send(...);
}
```

Trước khi gọi hàm hoàn trả hóa đơn, chúng ta sẽ kiểm tra xem liệu nó đã được hoàn trả (refunded) trước đó hay chưa. Và ngay khi hoàn trả xong, chúng ta lập tức đánh dấu hóa đơn đó là `refunded` (đã hoàn trả) trong database.
Bằng cách đó, dẫu cho job này có bị quăng ra để retry, nó cũng sẽ không hề dính phải tác dụng phụ tai hại như việc hoàn tiền cho chiếc hóa đơn đó tới lần thứ hai.

### Kiểm tra Kép (Double Checking)
Lúc mà chúng ta gọi lệnh `refund` lên một hóa đơn, hệ thống sẽ tiến hành gửi một HTTP request đến thẳng nhà cung cấp dịch vụ thanh toán (billing provider) nhằm phát lệnh hoàn tiền. Nếu như khoản hoàn tiền đã được cấp nhưng response lại không được trả về do vấn đề mạng (networking issue), request của ta sẽ tự văng ra lỗi (error) và do đó hóa đơn vĩnh viễn không bao giờ được đánh dấu là "đã hoàn trả".

Một kịch bản tương tự cũng sẽ diễn ra nếu một lỗi xuất hiện chen ngang giữa lúc vừa mới refund xong nhưng lại chưa kịp lưu cập nhật DB để đánh dấu "đã hoàn trả". Khi job bị retry, biến `refunded` của chúng ta vẫn sẽ tiếp tục mang giá trị false.

Trong tình huống này, nhà cung cấp thanh toán của chúng ta chính là thước đo chân lý tối thượng (source of truth). Chỉ có họ mới biết chắc chắn — liệu cái hóa đơn đó đã được hoàn tiền hay chưa.
Chính vì vậy, thay vì lưu trữ cái trạng thái "refunded" trong database, việc liên hệ trực tiếp đến nhà cung cấp để kiểm tra xem hóa đơn thực sự đã refund hay chưa sẽ đáng tin cậy hơn:

```php
public function handle()
{
    if (! $this->attendee->invoice->wasRefunded()) {
        $this->attendee->invoice->refund();
    }
    
    Mail::to($this->attendee)->send(...);
}
```

Trong đoạn code ví dụ, `wasRefunded()` và `refund()` che giấu đi phần implementation thực tế của việc gửi HTTP requests tới bên thanh toán.

Hàm `wasRefunded()` có thể sẽ trông như thế này:

```php
$response = HTTP::timeout(5)->get('../invoice/'.$id)
    ->throw()
    ->json();
    
return $response['invoice']['status'] == 'refunded';
```

Một khi chúng ta gọi `wasRefunded()`, chúng ta sẽ kiểm tra xem bên phía nhà cung cấp thanh toán đã chốt đơn này là "refunded" chưa. Đây là nguồn thông tin đáng tin cậy hơn nhiều.

### Kiểm tra Chéo 3 lớp (Triple Checking) với Khóa Nguyên tử (Atomic Locks)
Sẽ không ai tự nguyện dispatch job `RefundAttendee` thành nhiều bản cho cùng một cái invoice, nhưng bạn hoàn toàn có thể vô tình làm điều đó.

Nếu hai workers khác nhau cùng nhấc 2 jobs duplicate này lên chạy vào cùng một thời điểm, bạn hoàn toàn có thể vô tình gửi nhiều lệnh hoàn tiền lên nhà cung cấp dịch vụ:

- Worker 1 & 2: Chọn chạy job `RefundAttendee` cho hóa đơn số #10.
- Worker 1 & 2: Kiểm tra hàm `wasRefunded()` và cùng nhận lại kết quả `false`.
- Worker 1 & 2: Cùng gọi hàm `refund()` để hoàn trả hóa đơn.

Để ngăn chặn kịch bản này xảy ra, bạn có thể vận dụng các **Atomic Locks (Khóa Nguyên Tử)**:

```php
public function handle()
{
    $invoice = $this->attendee->invoice;
    
    Cache::lock('refund.'.$invoice->id)
        ->get(function () use ($invoice) {
            
            if (! $invoice->wasRefunded()) {
                $invoice->refund();
            }
            
            Mail::to($this->attendee)->send(...);
        });
}
```

Ở ví dụ này, ngay trước khi thực hiện bất kỳ công việc nào, chúng ta thử giành lấy một chiếc khóa (lock) chứa trong cache key mang tên `refund.{id}`. CHỈ KHI có được khóa ấy trong tay, chúng ta mới bắt đầu cố gắng thực hiện hoàn tiền.

Trong trường hợp đã có một worker khác chộp được chiếc khóa này rồi (vì nó đang chạy job bị duplicate), job hiện tại sẽ chẳng làm gì cả và cứ thế `return` kết thúc.

> **Chú ý:** Khóa này sẽ được hệ thống ngầm trả lại (released) sau khi email gửi đi xong hoặc nếu có Exception bị thrown.

### Quản lý Retries cùng với Locks (Khóa)
Nếu worker gặp crash (sập nguồn) ở một đoạn nào đó ngay sau khi chiếm được khóa nhưng lại trước khi kịp giải phóng khóa, job `RefundAttendee` sẽ được đánh dấu là thành công dù cho nó vẫn chưa hoàn tiền. Điều đó xảy ra do ở những lượt retries tiếp theo của job này, chiếc khóa cũ vẫn sẽ nằm ở đó và ta không có cách nào lấy được một khóa mới (acquire a new lock) nữa.

Để triệt tiêu chuyện này, chúng ta cần cài đặt một thời gian đáo hạn (expiration) cho khóa và bảo đảm rằng những vòng retries tiếp theo của job sẽ diễn ra sau khi khóa cũ kia hết hạn:

```php
public function handle()
{
    $invoice = $this->attendee->invoice;
    
    Cache::lock('refund.'.$invoice->id, 10)
        ->get(
            ...
        );
}
```

Bằng cách đưa một tham số thứ hai vào phương thức `Cache::lock()`, chúng ta đang báo cho Laravel biết hãy tự động hủy khóa sau 10 giây.
Giả thiết rằng nếu worker bị crash, job sẽ được retry sau 90 giây, chúng ta hiện tại hoàn toàn có thể hết lo âu vì chúng ta biết chắc các lượt retries sẽ dư sức lấy được khóa mới.

> **Chú ý:** Job sẽ được retry lại ở giây thứ 90 đơn giản là do biến mặc định `retry_after` trong file `config/queue.php` đã được đặt thành 90.

### Cấu hình Khoảng Lùi (Configuring Backoffs)
Nếu có một Exception bị văng ra, khóa sẽ tự động được trả lại. Nhưng nếu bản thân hành động nhả khóa (releasing the lock) bị failed thì sao?

Khóa vẫn sẽ tự động hết hạn sau 10 giây, nhưng ngay trong nội tại 10 giây đó, job có thể sẽ retry và phát hiện khóa vẫn đang án ngự ở đó dẫn tới việc không bao giờ hoàn tất được tác vụ.

Để né việc này, chúng ta sẽ thiết lập một khoảng lùi (proper backoff) thích hợp ngay trên job:

```php
public $backoff = 11;
```

Nếu job thất bại, nó sẽ được retry sau 11 giây. Cùng với thời gian khóa tự hủy chỉ vỏn vẹn 10 giây, lượt retry lúc này sẽ thấy chiếc khóa đã sẵn sàng và có thể tiếp tục công việc.

> **Chú ý:** Nếu job failed, nó sẽ được retry sau 11 giây. Nhưng nếu worker bị sập (crash), job sẽ chỉ được retry sau 90 giây.

---

## Hoàn tiền Hóa đơn Hàng loạt (Batch Refunding Invoices)

Ở các phần trước, chúng ta đã hiểu tại sao việc dispatch vô số jobs nhỏ lẻ (multiple shorter jobs) lại là ý tưởng tốt hơn hẳn một job dài dằng dặc:

```php
$this->conference->attendees->each(function($attendee) {
    RefundAttendee::dispatch($attendee);
});
```

Mỗi lần chúng ta gọi tới hàm `dispatch()`, chúng ta đang thực thi một truy vấn (insert query) chạy xuống lưu job vào database queue driver. Và nếu chúng ta đang dùng Redis, nó có nghĩa là chúng ta đang kích hoạt vô số lệnh Redis commands.

Lệnh `dispatch()` bị gọi nhiều lần nghĩa là chúng ta đang tạo ra những chuyến đi vòng vèo (round-trips) không hồi kết nã thẳng vào queue store.

### Dispatch một Batch (Lô hàng)
Để bảo đảm rằng chúng ta chỉ thi hành một truy vấn `store` duy nhất chứa đựng tất cả các jobs, chúng ta có thể dispatch một batch (Lô):

```php
use Illuminate\Support\Facades\Bus;
use App\Jobs\RefundAttendee;

$jobs = $this->conference->attendees
    ->map(function($attendee) {
        return new RefundAttendee($attendee);
    });

Bus::batch($jobs)->dispatch();
```

Sử dụng hàm `batch()` báo hiệu cho con Bus (trạm trung chuyển) thu gom và lưu toàn bộ jobs trong duy nhất 1 truy vấn insert.

> **Chú ý:** Dispatch sử dụng một command duy nhất chỉ được hỗ trợ tại Database và Redis drivers mà thôi. Tại các driver khác, Batching hoạt động bằng cách dispatch từng job lẻ tẻ (one-by-one).

### Chuẩn bị cho Batching (Preparing for Batching)
Để có thể batch dispatch một job, bạn cần thêm trait `Batchable` vào trong class:

```php
// ...
use Illuminate\Bus\Batchable;

class RefundAttendee implements ShouldQueue
{
    use Batchable;
    use Dispatchable;
    use InteractsWithQueue;
    use Queueable;
    use SerializesModels;
}
```

Cái trait này chứa một số methods cho phép job tương tác trực tiếp với batch.

Ngoài ra, Laravel cũng lưu trữ thông tin batch vào bên trong một bảng database. Bảng này mặc định không hề tồn tại. Do đó, trước khi có thể xài batches, bạn cần chạy dòng lệnh sau:

```bash
php artisan queue:batches-table
```

Câu lệnh này sẽ tạo ra migration dành riêng cho bảng `job_batches` trong database. Lúc này hãy chạy lệnh migration:

```bash
php artisan migrate
```

### Hủy bỏ một Batch (Canceling a Batch)
Gọi phương thức `Bus::batch(...)->dispatch()` sẽ trả về một phiên bản của `Illuminate\Bus\Batch`. Chúng ta có thể trích xuất ID của batch ra khỏi đối tượng này và lưu trong model conference để tra cứu sau:

```php
$batch = Bus::batch($jobs)->dispatch();

$this->conference->update([
    'refunds_batch' => $batch->id
]);
```

Nhờ có đường dẫn reference tới Batch, chúng ta hoàn toàn có thể cho phép người dùng hủy giữa chừng quy trình hoàn tiền ở bất cứ lúc nào:

```php
$batch = Bus::findBatch(
    $conference->refunds_batch
);

$batch->cancel();
```

Hàm `cancel()` sẽ đánh dấu lô này là canceled (đã hủy) bên trong database, nhưng nó sẽ KHÔNG hề ngăn chặn những jobs nào còn đang tàng tàng chạy trong queue khỏi việc vận hành.

Vì lý do đó, ta cần phải lồng check xem liệu batch có còn đang hoạt động không trước khi cho code chạy. Vậy nên trong hàm `handle()` của `RefundAttendee`, chúng ta bồi thêm khúc check đó:

```php
public function handle()
{
    if ($this->batch()->canceled()) {
        return;
    }
    
    // Mã lệnh hoàn tiền thật đặt ở đây ...
    
    $this->attendee->update([
        'refunded' => true
    ]);
}
```

Giờ thì hễ worker có rớ trúng một job mồ côi nằm ở cái batch đã bị hủy, job cũng sẽ ngoan ngoãn `return` và worker sẽ lại duyệt gán mác job thành công rồi xóa nó thẳng khỏi queue.

> **Chú ý:** Bằng cách cập nhật trường `refunded` thành true trong model attendee, ta sẽ dễ dàng lùng ra xem attendee nào đã được hoàn tiền kịp thời trước khi cái batch bị đình chỉ (canceled).

### Xử lý khi Batch Jobs Gặp Lỗi (Handling Batch Jobs Failures)
Với thiết lập cấu hình mặc định, một batch sẽ lập tức bị hệ thống tự động cancel nếu như có bất kỳ một job nào của nó fail. Điều này có nghĩa nếu ta refund 1000 người mà job cho khách số #300 ngỏm, đám jobs phía sau sẽ phát hiện batch của mình đã bị báo cancel và sẽ KHÔNG thực hiện thao tác hoàn tiền. Nó cũng có ích ở vài hoàn cảnh, cơ mà trường hợp hiện tại thì sai bét nhè.

Để gồng mình giữ bằng được cái batch tiếp tục tiến độ mà không bị gãy gánh khi vài con jobs tạch ngang, ta dùng tới chức năng thần kỳ `allowFailures()`:

```php
$batch = Bus::batch($jobs)
    ->allowFailures()
    ->dispatch();
```

Giờ thì Laravel vẫn sẽ hừng hực thế lửa đẩy con thuyền batch lao tiếp về phía trước (keep going) chả bị cancel làm phiền. Thêm vào đó, nó sẽ ghi chép rõ mã ID của những jobs hỏng hóc vào chung trong bảng `job_batches`.

Bạn có thể tiện tay thử chạy lại ngẫu nhiên bất cứ failed job nào bằng cách gõ lệnh:

```bash
php artisan queue:retry {job_id}
```

Hoặc nếu thích gom củi vớt luôn nguyên một mẻ các failed jobs của cả một batch lên mần lại thì xài lệnh:

```bash
php artisan queue:retry-batch {batch_id}
```

### Giám sát Tiến trình Hoàn tiền (Monitoring the Refunding Process)
Nhiều tình huống việc ném jobs vào dispatch chỉ là thao tác fire-and-forget (Gửi xong rồi quên nó đi). Thế nhưng trong công cuộc hoàn tiền xương máu này, chuyện phải giám sát tiến độ chặng đường hoàn tiền lại trở thành nhiệm vụ vô cùng tối quan trọng (very important).

Dẫu cho mỗi em job `RefundAttendee` đều được xử lý biệt lập (separately), Laravel vẫn chễm chệ ở đó rà soát và bao quát trọn vẹn mọi động thái.

Tận dụng đường liên kết tham chiếu về con batch, chúng ta có thể phô diễn ra trước mắt người tổ chức hội nghị thông tin chi tiết về tiến độ thực thi:

```php
$batch = Bus::findBatch(
    $conference->refunds_batch
);

return [
    'progress' => $batch->progress().'%',
    'remaining_refunds' => $batch->pendingJobs,
    'has_failures' => $batch->hasFailures(),
    'is_cancelled' => $batch->canceled()
];
```

### Thông báo Nhận tin Thành Công (Notifying the Organizer on Success)
Chặng đường hoàn tiền kiểu gì cũng lê lết một khoảng dài, còn gì tuyệt vời hơn nếu chúng ta báo hỷ cho nhà tổ chức khi toàn bộ tiền đã về tay mọi thực khách:

```php
Bus::batch($jobs)
    ->allowFailures()
    ->then(function ($batch) {
        $conference = Conference::firstWhere(
            'refunds_batch', '=', $batch->id
        );
        
        Mail::to($conference->organizer)->send(
            'Tất cả những người tham gia đều đã được hoàn tiền thành công!'
        );
    })
    ->dispatch();
```

Khi mà toàn bộ các jobs trong khối batch chốt mâm trót lọt tốt đẹp (finish successfully), Laravel sẽ dõng dạc lôi ra xử lý bất cứ cái callback nào mà bạn trét sẵn trong rọ `then()`. Tại trường hợp này, khối callback của ta sẽ đánh điện gửi một lá mail thông điệp thành công đến tận tay người tổ chức sự kiện.

### Báo tin Nhận Thất bại (Notifying the Organizer on Failure)
```php
Bus::batch($jobs)
    ->allowFailures()
    ->then(...)
    ->catch(function ($batch, $e) {
        $conference = Conference::firstWhere(
            'refunds_batch', '=', $batch->id
        );
        
        Mail::to($conference->organizer)->send(
            'Thôi xong, hệ thống đã thất bại trong việc hoàn tiền cho một số thực khách!'
        );
    })
    ->dispatch();
```

Gần giống như `then()`, việc đính vào móc câu `catch()` cho phép chúng ta thả xích một hàm callback ngay từ khoảnh khắc cái cớ vấp ngã đầu tiên xảy ra (first failure).

Bởi ta đắp lên phương thức `allowFailures()` ngay đây, dòng thác lũ batch jobs vẫn cứ sẽ nghiến răng trườn tới bình thường dù cho vừa chứng kiến một job lẻ rớt xuống đài. Thế nhưng được cảnh báo nguy hiểm chớp nhoáng tận tai vị chủ quản vẫn là một trải nghiệm xịn sò.

### Báo cáo Khép lại Tiến trình (Notifying the Organizer on Completion)
```php
Bus::batch($jobs)
    ->allowFailures()
    ->then(...)
    ->catch(...)
    ->finally(function ($batch) {
        $conference = Conference::firstWhere(
            'refunds_batch', '=', $batch->id
        );
        
        Mail::to($conference->organizer)->send(
            'Tác vụ hoàn tiền cho tất cả người tham gia vừa chính thức khép lại!'
        );
    })
    ->dispatch();
```

Các hàm Callbacks được cấu hình qua nấc `finally()` sẽ bị đem đi nã đạn xối xả đúng vào phút chót khi mọi mầm mống công việc của đám batch jobs vĩnh viễn tàn dư kết thúc (are done). Trong mớ jobs lổn nhổn kia có khi vài job phất cờ chiến thắng, có khi vài tên gục xác dở dang, lệnh `finally` này thì vẫn sẽ không vì thế mà thay đổi quy tắc hoạt động của chính mình.
