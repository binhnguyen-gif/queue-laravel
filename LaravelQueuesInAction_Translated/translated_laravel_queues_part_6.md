## Bán Vé Hội Nghị (Selling Conference Tickets)

Đại dịch đã qua! Mọi người đều đang mong chờ niềm vui được tham dự các hội nghị và gặp gỡ những người thú vị.
Bây giờ chúng ta cần viết action cho controller để bán vé hội nghị. Hãy xem nó trông như thế nào:

```php
public function store(Conference $conference)
{
    $attendee = Attendee::create([
        'conference_id' => $conference->id,
        'name' => request('name'),
        'reference' => $reference = Str::uuid()
        // ...
    ]);

    $invoice = BillingProvider::invoice([
        'customer_reference' => $reference,
        'card_token' => request('card_token'),
        // ...
    ]);

    SendTicketInformation::dispatch($attendee);
}
```

Ở đây chúng ta tạo một model `Attendee` bằng thông tin người dùng, truyền ID của model làm `customer_reference` cho nhà cung cấp dịch vụ thanh toán, và cuối cùng dispatch một job `SendTicketInformation`.

### Xử lý Thanh toán Thất bại
Trong trường hợp chúng ta không thể trừ tiền người dùng, phương thức `BillingProvider::invoice()` sẽ ném ra một exception và người dùng sẽ nhận được thông báo lỗi.
Mặc dù không có job `SendTicketInformation` nào được gửi đi trong trường hợp đó, nhưng chúng ta vẫn có bản ghi `attendee` được lưu vào cơ sở dữ liệu. Người dùng lúc này đã được đăng ký như một người tham dự!

Để khắc phục điều này, chúng ta có thể catch exception từ dịch vụ thanh toán và xóa bản ghi `attendee`. Tuy nhiên, một giải pháp thay thế trông đẹp hơn là sử dụng database transactions (giao dịch cơ sở dữ liệu):

```php
public function store(Conference $conference)
{
    DB::transaction(function() use ($conference) {
        $attendee = Attendee::create([
            'conference_id' => $conference->id,
            'name' => request('name'),
            'reference' => $reference = Str::uuid()
            // ...
        ]);

        $invoice = BillingProvider::invoice([
            'customer_reference' => $reference,
            'card_token' => request('card_token'),
            // ...
        ]);

        SendTicketInformation::dispatch($attendee);
    });
}
```

Bây giờ nếu có một exception được ném ra ở bất kỳ đâu bên trong callback của transaction, toàn bộ giao dịch sẽ được hoàn tác (reverted) và bản ghi `attendee` sẽ không tồn tại.

### Các Worker Rất Nhanh
Nếu bạn chạy đoạn code này ngay bây giờ, bạn có thể thấy một vài trường hợp của job `SendTicketInformation` trong bảng `failed_jobs` với lỗi `ModelNotFoundException`.
Lý do điều này xảy ra là job đã được dispatch và một worker đã lấy nó lên trước khi transaction được commit (xác nhận thành công).

Worker chạy trong một tiến trình PHP khác, vì vậy khi nó lấy job và cố gắng tìm `attendee` đó trong cơ sở dữ liệu, nó sẽ không thể tìm thấy vì dữ liệu vẫn chưa được lưu chính thức. Tình huống này được gọi là "**Race Condition**" (Tình trạng tranh chấp).

> **Chú ý:** Nếu bạn đang sử dụng database queue driver, phần dispatching sẽ nằm trong database transaction và bạn sẽ không gặp vấn đề đó. Job sẽ chỉ được thêm vào bảng `jobs` sau khi transaction được commit.

Để ngăn chặn Race Condition đó, chúng ta có hai lựa chọn; thứ nhất, chúng ta có thể chuyển phần dispatch job ra bên ngoài transaction:

```php
$attendee = null;
DB::transaction(function() use (&$attendee, $conference) {
    $attendee = Attendee::create([
        // ...
    ]);
    // ...
});

SendTicketInformation::dispatch($attendee);
```

Bây giờ job sẽ được dispatch sau khi transaction đã được commit.
Một lựa chọn khác là dispatch job với một khoảng trễ đủ dài để đảm bảo transaction đã được commit:

```php
DB::transaction(function() use ($conference) {
    $attendee = Attendee::create([
        // ...
    ]);
    // ...
    SendTicketInformation::dispatch($attendee)->delay(5);
});
```

Bây giờ job sẽ không được worker lấy lên trước 5 giây. Điều này cho transaction đủ thời gian để commit và bản ghi `attendee` được lưu trữ ổn định trong cơ sở dữ liệu.

---

## Phát hiện Tăng trưởng Đột biến (Spike Detection)

Mặc dù có sự gia tăng đột biến về lưu lượng truy cập nghe có vẻ tốt, nhưng điều quan trọng là phải cảnh giác khi có sự đột biến như vậy xảy ra để đảm bảo chúng ta có đủ tài nguyên.
Thử thách chúng ta đang đối mặt là thông báo cho người dùng khi có sự tăng đột biến lưu lượng truy cập trên bất kỳ trang web nào của họ. Đoạn code có thể trông như sau:

```php
foreach (Site::all() as $site)
{
    if ($site->current_visitors >= $site->threshold) {
        SendSpikeDetectionNotification::dispatch($site);
    }
}
```

Đoạn code này có thể đang chạy trong một tác vụ CRON thực thi mỗi phút. Nó lặp qua tất cả các trang web hiện có và dispatch một job nếu số lượng khách truy cập hiện tại vượt qua một ngưỡng nhất định.
Đây là cách class job có thể trông như thế nào:

```php
class SendSpikeDetectionNotification implements ShouldQueue
{
    // ...
    public function handle()
    {
        SMS::send(
            $this->site->owner,
            "Spike detected on {$this->site->name}! 
            Current visitors: {$this->site->current_visitors}"
        );
    }
}
```

Khi job này chạy, chủ sở hữu trang web sẽ nhận được một tin nhắn SMS với số lượng khách truy cập hiện tại.

Mặc dù logic là hợp lệ, nhưng không có gì đảm bảo worker sẽ lấy job này ngay lập tức. Nếu hàng đợi bận, job có thể được lấy sau một khoảng thời gian trễ. Vào lúc đó, giá trị của `current_visitors` có thể đã thay đổi.
Nếu người dùng đặt ngưỡng là 100,000, ví dụ, job của chúng ta có thể gửi một SMS nói rằng:
*Spike detected on yoursite.com! Current visitors: 70,000*
Điều này khá khó hiểu và người dùng có thể nghĩ rằng hệ thống cảnh báo của chúng ta bị lỗi và thông báo quá sớm.

### Model Serialization (Sắp xếp tuần tự Model)
Như chúng ta đã giải thích trước đó, Laravel chuyển đổi mỗi job sang dạng chuỗi để có thể lưu trữ. Khi job `SendSpikeDetectionNotification` được dispatch, payload trong queue storage sẽ trông như thế này:

```json
{
    "uuid":"765434b3-8251-469f-8d9b-199c89407346",
    // ...
    "data":{
        "commandName":"App\\Jobs\\SendSpikeDetectionNotification",
        "command":"O:16:\"App\\Jobs\\SendSpikeDetectionNotification\":9:{s:22:\"...site\";O:45:\"Illuminate\\Contracts\\Database\\ModelIdentifier\":4:{s:5:\"class\";s:8:\"App\\Site\";s:2:\"id\";i:1;...}}"
    }
}
```

Thuộc tính `data.command` chứa một phiên bản đã được serialize của instance `SendSpikeDetectionNotification`. Trong phiên bản đã serialize này, thuộc tính `site` chứa một instance của `ModelIdentifier` chứ không phải là một instance của `App\Site`.

`ModelIdentifier` là một instance đơn giản lưu giữ thông tin về model. Worker sử dụng thông tin này để truy xuất model từ cơ sở dữ liệu khi nó lấy job lên.
Laravel làm điều đó vì nhiều lý do. Quan trọng nhất là để giảm kích thước của job payload và ngăn chặn các vấn đề có thể phát sinh từ việc cố gắng serialize và un-serialize đối tượng model.

Phép màu này được thực hiện bên trong trait `SerializesModels` được thêm mặc định vào mọi class Job được tạo ra trong ứng dụng Laravel của bạn. Bạn nên giữ trait đó nếu job của bạn chấp nhận một Eloquent Model trong constructor.

### Làm cho Job trở nên Độc lập (Making the Job Self-Contained)
Bây giờ chúng ta đã biết cách model serialization hoạt động trong các queued jobs, chúng ta hiểu rằng một instance mới của model sẽ được lấy ra khi worker thực hiện job. Trạng thái của model đó có thể đã thay đổi kể từ thời điểm job được dispatch.

Chúng ta phải giữ cho các job của mình trở nên **độc lập (self-contained)**; nó cần có khả năng chạy mà không gặp bất kỳ tác dụng phụ tiêu cực nào do sự thay đổi trạng thái. Để áp dụng điều này vào thử thách của chúng ta, hãy truyền giá trị của `current_visitors` khi dispatch job:

```php
foreach (Site::all() as $site)
{
    if ($site->current_visitors >= $site->threshold) {
        SendSpikeDetectionNotification::dispatch(
            $site, $site->current_visitors
        );
    }
}
```

Với thay đổi này, payload của job sẽ chứa một instance của `ModelIdentifier` và số lượng khách truy cập hiện tại của trang web tại thời điểm phát hiện đột biến.
Class job của chúng ta bây giờ sẽ trông như thế này:

```php
class SendSpikeDetectionNotification implements ShouldQueue
{
    private $site;
    private $visitors;

    public function __construct(Site $site, $visitors)
    {
        $this->site = $site;
        $this->visitors = $visitors;
    }
}
```

Và đây là phương thức `handle()`:

```php
public function handle()
{
    SMS::send(
        $this->site->owner,
        "Spike detected on {$this->site->name}! 
        Current visitors: {$this->visitors}"
    );
}
```

Bây giờ khi chúng ta gửi tin nhắn SMS, chúng ta sẽ sử dụng thuộc tính `$visitors` của class thay vì thuộc tính `current_visitors` của model. Khi người dùng nhận được cảnh báo, họ sẽ có thông tin chính xác về trang web của mình tại thời điểm phát hiện đột biến.

---

## Gửi Hóa Đơn Hàng Tháng (Sending Monthly Invoices)

Đây là một phần của thử thách mà tôi đã thấy trong một câu hỏi trên StackOverflow:
*Vào đầu mỗi tháng, ứng dụng gửi một email cho mọi người dùng kèm theo hóa đơn cho thấy mức độ sử dụng của họ trong suốt cả tháng và số tiền thanh toán đến hạn.*

Thanh toán được tính bằng USD, và mỗi người dùng được lập hóa đơn bằng đơn vị tiền tệ địa phương của họ. Đây là đoạn code trong scheduled command:

```php
foreach (User::all() as $user) {
    GenerateInvoice::dispatch($user, $month);
}
```

Bên trong job `GenerateInvoice`, chúng ta tính toán mức sử dụng, chuyển đổi sang tiền tệ địa phương, cộng thuế, tạo hóa đơn và gửi email cho người dùng:

```php
public function handle()
{
    // Số tiền đến hạn bằng USD
    $amount = UsageMeter::calculate($this->user, $this->month);
    
    $amountInLocalCurrency = $amount * Currency::exchangeRateFor(
        $this->user->currency
    );
    
    $taxInLocalCurrency = ($amount * 14 / 100) * Currency::exchangeRateFor(
        $this->user->currency
    );
    
    $total = $amountInLocalCurrency + $taxInLocalCurrency;
    
    Mail::to($this->user)->send("Your usage last month was {$total}{$this->user->currency}");
}
```

Bộ chuyển đổi tiền tệ gửi một API request để tìm tỷ giá hối đoái hiện tại và lưu trữ nó trong một biến tĩnh (static variable). Điều này giúp chúng ta tránh gửi request đó mỗi khi muốn chuyển đổi sang cùng một đơn vị tiền tệ:

```php
class Currency {
    public static $rates = [];

    public static function exchangeRateFor($currency)
    {
        if (!isset(static::$rates[$currency])) {
            static::$rates[$currency] = ExchangeRateApi::get('USD', $currency);
        }
        return static::$rates[$currency];
    }
}
```

> **Chú ý:** Kỹ thuật này được gọi là "**Memoization**" (Ghi nhớ).

Khi chúng ta gọi `Currency::exchangeRateFor('CAD')`, bộ chuyển đổi sẽ sử dụng dịch vụ `ExchangeRateApi` để lấy tỷ giá USD-to-local-currency và lưu trữ nó trong thuộc tính tĩnh `$rates`. Lần tới khi chúng ta gọi `Currency::exchangeRateFor()` để tính thuế, bộ chuyển đổi sẽ không sử dụng dịch vụ `ExchangeRateApi` nữa mà sử dụng tỷ giá đã lưu trữ.

### Sử dụng Cùng một Trạng thái
Job `GenerateInvoice` sẽ hoạt động hoàn hảo trong tháng đầu tiên. Vào tháng tiếp theo, người dùng sẽ bắt đầu báo cáo rằng các con số bị sai. Tỷ giá hối đoái được sử dụng trong các tính toán bị sai.

Mặc dù một tập hợp các job hoàn toàn mới được dispatch mỗi tháng, nhưng tỷ giá hối đoái từ tháng trước vẫn được sử dụng. Lý do là thuộc tính tĩnh `Currency::$rates` vẫn lưu trữ các tỷ giá cũ. Vì vậy, khi `Currency::exchangeRateFor()` được gọi vào tháng tiếp theo, bộ chuyển đổi đã không sử dụng dịch vụ `ExchangeRateApi` để lấy dữ liệu mới.

Khi bạn khởi động một worker process, một instance ứng dụng duy nhất được khởi động (booted up) và lưu trữ trong bộ nhớ. Tất cả các job được xử lý bởi worker này sẽ sử dụng cùng một instance ứng dụng đó và cùng một bộ nhớ chung.
Điều này khác với khi ứng dụng đang phục vụ một HTTP request, nơi mỗi request được phục vụ bằng một process riêng biệt khởi động một instance riêng biệt.

### Làm cho Job trở nên Độc lập
Luôn là một thói quen tốt để đảm bảo các queued jobs được độc lập; rằng mỗi job có mọi thứ nó cần để chạy.
Vì vậy, khi dispatch các job, chúng ta sẽ lấy tỷ giá hối đoái mới và sau đó truyền nó vào mỗi job:

```php
foreach (User::all() as $user) {
    $exchangeRate = Currency::exchangeRateFor($user->currency);
    GenerateInvoice::dispatch($user, $month, $exchangeRate);
}
```

> **Chú ý:** Việc dispatch các job đang diễn ra bên trong một scheduled CRON task. Mỗi khi task chạy, một trạng thái mới (fresh state) được tạo ra cho nó.

Bên trong phương thức `handle()` của job `GenerateInvoice`, chúng ta sẽ sử dụng tỷ giá hối đoái được truyền vào constructor:

```php
public function handle()
{
    // ...
    $amountInLocalCurrency = $amount * $this->exchangeRate;
    $taxInLocalCurrency = ($amount * 14 / 100) * $this->exchangeRate;
    // ...
}
```

Bây giờ tỷ giá hối đoái mới nhất sẽ được lấy ra trong khi các job đang được dispatch — mỗi tháng — và được sử dụng khi các job đang được xử lý.

### Trạng thái Mới cho Mỗi Job
Mặc dù mọi HTTP request và mọi console command đều được xử lý bằng một instance ứng dụng mới, nhưng queue chạy trong một process duy nhất. Tại sao? Bởi vì nó mang lại hiệu năng tốt hơn.

Việc tạo một process mới trên máy và khởi động ứng dụng Laravel — với tất cả các service providers, packages, và container bindings — tiêu tốn tài nguyên cũng như thời gian quý giá. Việc tạo process một lần cho phép ứng dụng của bạn chạy nhiều job nhanh hơn và ít tốn kém hơn.

Tuy nhiên, nếu bạn cần có một instance mới mỗi lần, bạn có thể sử dụng lệnh `queue:listen` thay thế:

```bash
php artisan queue:listen --timeout=60 --backoff=30,60 --tries=2
```

Lệnh này khởi động một process sống lâu trên server của bạn, điểm khác biệt giữa process này và worker process là nó sẽ khởi động một process con mới cho mỗi job trong queue của bạn. Process con đó sẽ có một instance ứng dụng mới và một trạng thái mới.

---

## Xử lý Giới hạn Tỷ lệ API (Dealing With API Rate Limits)

Nếu ứng dụng của bạn giao tiếp với các API bên thứ 3, rất có khả năng một số chiến lược giới hạn tỷ lệ (rate limiting) sẽ được áp dụng. Hãy xem cách chúng ta có thể đối phó với một job gửi HTTP request đến một API chỉ cho phép 30 requests mỗi phút:

Đây là cách job có thể trông như thế nào:

```php
public $tries = 10;

public function handle()
{
    $response = Http::acceptJson()
        ->timeout(10)
        ->withToken('...')
        ->get('https://...');

    if ($response->failed() && $response->status() == 429) {
        return $this->release(30);
    }
    // ...
}
```

Nếu chúng ta gặp phản hồi giới hạn tỷ lệ 429 (Too Many Requests), chúng ta sẽ nhả job về hàng đợi để được thử lại sau 30 giây. Chúng ta cũng cấu hình job để được thử lại 10 lần.

### Không gửi các Request mà chúng ta biết chắc sẽ Thất bại
Khi chúng ta chạm giới hạn, bất kỳ request nào được gửi trước thời điểm reset giới hạn đều sẽ thất bại. Ví dụ: nếu chúng ta đã gửi đủ 30 requests lúc 10:10:45, chúng ta sẽ không thể gửi lại trước 10:11:00.
Nếu chúng ta biết các request sẽ tiếp tục thất bại, việc gửi chúng và làm trì hoãn việc xử lý các job khác trong hàng đợi là vô nghĩa. Thay vào đó, chúng ta sẽ đặt một key vào cache khi chạm giới hạn, và nhả job ngay lập tức nếu key đó chưa hết hạn.

Thông thường khi một API phản hồi bằng mã 429, một header `Retry-After` sẽ được gửi kèm theo số giây cần đợi trước khi chúng ta có thể gửi request lại:

```php
if ($response->failed() && $response->status() == 429) {
    $secondsRemaining = $response->header('Retry-After');
    
    Cache::put(
        'api-limit',
        now()->addSeconds($secondsRemaining)->timestamp,
        $secondsRemaining
    );

    return $this->release($secondsRemaining);
}
```

Ở đây chúng ta đặt một cache key `api-limit` với thời gian hết hạn dựa trên giá trị từ header `Retry-After`. Giá trị lưu trong cache key sẽ là timestamp khi các request được phép thực hiện lại.
