### Trạng thái Nửa mở (Half-open)

Nếu chưa đầy 8 phút trôi qua kể từ khi mạch được mở, chúng ta sẽ nhả job để thử lại sau. Nếu không, chúng ta sẽ cho phép job này chạy mặc dù mạch vẫn đang mở. Chúng ta gọi trạng thái này là "**nửa mở**" (half-open).

> **Chú ý:** Tùy thuộc vào số lượng worker đang chạy, nhiều job có thể được coi là các job thử nghiệm. Nếu bạn muốn chính xác chỉ có một job chạy ở trạng thái nửa mở, bạn sẽ cần triển khai một lock để ngăn các job khác chạy.

Nếu request thử nghiệm thất bại, chúng ta sẽ reset bộ đếm thời gian và giữ mạch mở thêm 10 phút nữa. Nếu thành công, chúng ta sẽ đóng mạch bằng cách xóa cache key để cho phép các job chạy bình thường.

Dưới đây là kết quả cuối cùng:

```php
public function handle()
{
    if ($lastFailureTimestamp = Cache::get('circuit:open')) {
        if (time() - $lastFailureTimestamp < 8 * 60) {
            return $this->release(
                $lastFailureTimestamp + 600 + rand(1, 120)
            );
        } else {
            $halfOpen = true;
        }
    }

    $response = Http::acceptJson()
        ->timeout(10)
        ->get('...');

    if ($response->serverError()) {
        if (isset($halfOpen)) {
            Cache::put('circuit:open', time(), 600);
            return $this->release(600);
        }

        if (! $failures = Cache::get('failures')) {
            Cache::put('failures', 1, 60);
        } else {
            Cache::increment('failures');
        }

        if (Cache::get('failures') > 10) {
            Cache::put('circuit:open', time(), 600);
        }

        return $this->release(600);
    }

    Cache::forget('failures');
    Cache::forget('circuit:open');
    // Sử dụng response để chạy business logic.
}
```

---

## Dịch vụ thậm chí không phản hồi (That Service Is Not Even Responding)

Dịch vụ từ thử thách trước không chỉ phản hồi với lỗi status 500, mà đôi khi nó còn không phản hồi gì cả.
Với việc thiết lập timeout 10 giây khi thực hiện request, chúng ta sẽ nhận được một `ConnectionException` nếu dịch vụ không phản hồi trong vòng 10 giây đó.

Để chuẩn bị cho tình huống đó, chúng ta sẽ catch exception này và chạy logic ngắt mạch (circuit breaker):

```php
try {
    $response = Http::acceptJson()
        ->timeout(10)
        ->get('...');
} catch (ConnectionException $e) {
    // Tăng bộ đếm lỗi và thực hiện các bước còn lại của circuit breaker.
    // Nhả job để thử lại.
}
```

Bây giờ, bộ ngắt mạch sẽ kích hoạt sau 10 lần lỗi và job này sẽ không chạy cho đến khi mạch đóng lại. Trong thời gian này, các worker sẽ xử lý các job khác như bình thường.
Tuy nhiên, tùy thuộc vào số lượng worker đang chạy, sẽ mất ít nhất 10 giây để bộ ngắt mạch kích hoạt nếu dịch vụ không phản hồi. Tại sao lại là 10 giây? Nếu chúng ta có 10 worker đều đồng thời xử lý một job gọi dịch vụ này, mỗi job sẽ mất 10 giây trước khi HTTP request bị timeout và bộ ngắt mạch đếm lỗi.

Trong 10 giây đó, các worker của chúng ta sẽ phải chờ đợi các request bị timeout. Sẽ không có job nào khác được xử lý.

### Vách ngăn (Bulkheading)
Để ngăn chặn điều này, chúng ta có thể dành riêng một số lượng worker hạn chế để tiêu thụ các job giao tiếp với dịch vụ này. Ví dụ, chúng ta khởi động 5 worker với cấu hình:

```bash
php artisan queue:work --queues=slow,default
```

Và 5 worker khác với cấu hình:

```bash
php artisan queue:work --queues=default
```

Bằng cách đó, tối đa chỉ có 5 worker bị kẹt khi xử lý các job từ queue `slow`, trong khi các worker khác vẫn đang xử lý các job khác. Từ giờ trở đi, chúng ta sẽ đẩy tất cả các job giao tiếp với dịch vụ không ổn định vào queue `slow`.
Việc giới hạn ảnh hưởng của lỗi chỉ trong 5 worker là một dạng đơn giản của một mô hình được gọi là **Bulkheading** (Vách ngăn - giống như các khoang trên tàu thủy để ngăn nước tràn toàn bộ tàu).

### Sử dụng Redis Limiters
Thay vì thay đổi cấu hình worker, bạn có thể sử dụng bộ giới hạn đồng thời (concurrency limiter) đi kèm với Laravel:

```php
Redis::funnel('slow_service')
    ->limit(5)
    ->then(function () {
        $response = Http::acceptJson()
            ->timeout(10)
            ->get('...');
        // ...
    }, function () {
        return $this->release(10);
    });
```

Với cấu hình limiter trên, chỉ có 5 worker chạy job này cùng lúc. Nếu một worker khác lấy job đó khi cả 5 slot đã đầy, nó sẽ nhả job ngay lập tức, tạo cơ hội cho các job khác được xử lý.

---

## Tái cấu trúc thành Job Middleware (Refactoring to Job Middleware)

Trong vài thử thách vừa qua, chúng ta đã phải viết rất nhiều code trong class job không liên quan trực tiếp đến bản thân công việc đó; chúng ta phải áp dụng giới hạn tỷ lệ cũng như bộ ngắt mạch.
Ngoài việc gây nhiễu cho logic thực tế của job, mã này có thể cần được sử dụng trong nhiều job khác, vì vậy việc trích xuất nó ra đâu đó là một ý tưởng tốt.

Tương tự như HTTP middleware, Laravel cho phép chúng ta chạy job bên trong một chuỗi xử lý (pipeline) của middleware.
Dưới đây là một ví dụ về middleware:

```php
class RateLimitingJobMiddleware
{
    public function handle($job, $next)
    {
        Redis::throttle('job-limiter')
            ->allow(5)
            ->every(60)
            ->then(function () use ($job, $next) {
                $next($job);
            }, function () use ($job) {
                $job->release(60);
            });
    }
}
```

Khi job của chúng ta chạy qua middleware này, nó sẽ được bọc bên trong một bộ giới hạn tỷ lệ theo thời gian. Nếu bộ giới hạn có thể giành được khóa, nó sẽ chạy callback đầu tiên. Bên trong callback đó, chúng ta có `$next($job)` để thực thi phương thức `handle()` của job.
Bạn có thể tạo thư mục `App/Jobs/Middleware` và thêm các middleware vào đó.

### Đăng ký Middleware
Để đăng ký middleware bên trong job, bạn cần thêm một phương thức `middleware()` trả về một mảng:

```php
public function middleware()
{
    return [new RateLimitingJobMiddleware];
}
```

Bạn có thể truyền tham số vào constructor của middleware, ví dụ như truyền key để sử dụng cho bộ giới hạn:

```php
public function middleware()
{
    return [
        new RateLimitingJobMiddleware($this->customer->id)
    ];
}
```

Bạn cũng có thể đăng ký nhiều middleware:

```php
public function middleware()
{
    return [
        new BulkHeadingJobMiddleware('slow_service'),
        new CircuitBreakerJobMiddleware('unstable_service')
    ];
}
```

Sử dụng các middleware này sẽ ngăn việc chiếm dụng tất cả worker khi dịch vụ chậm bằng mô hình Bulkheading. Nó cũng sẽ mở mạch và nhả job về hàng đợi nếu nhiều cuộc gọi đến dịch vụ thất bại.

---

## Xử lý Video đã tải lên (Processing Uploaded Videos)

Đây là một thử thách khác: backend cần nhận một video được tải lên từ trình duyệt, nén file đó, và sau đó gửi nó vào kho lưu trữ. Cách tiếp cận ban đầu là:

```php
class VideoUploadController {
    public function upload($request) {
        CompressAndStoreVideo::dispatch(
            $request->file('video')
        );
    }
}
```

### Queue với File tải lên (Queueing With File Uploads)
Như đã đề cập, Laravel serialize đối tượng job và lưu trữ nó. Nếu chúng ta truyền một file upload vào constructor của job, PHP sẽ cố gắng serialize file đó. Tuy nhiên, nó sẽ thất bại với lỗi:
*Serialization of 'Illuminate\Http\UploadedFile' is not allowed*

Để gửi video đó vào queue, chúng ta cần tự serialize nó. Một cách là sử dụng binary serialization (truyền nội dung nhị phân):

```php
$content = app('files')->sharedGet(
    request()->file('video')->getPathname()
);
CompressAndStoreVideo::dispatch($content);
```

Cách này hoạt động nhưng làm cho payload của job cực kỳ lớn vì nó chứa toàn bộ nội dung file.

### Kích thước Payload của Job (Job Payload Size)
Việc có payload lớn gây ra sự quá tải đáng kể mỗi khi job được worker lấy lên. Ngay cả khi job bị nhả lại hàng đợi ngay lập tức, payload vẫn cần được tải xuống và job phải được nạp vào bộ nhớ server.
Hơn nữa, một số driver như SQS giới hạn kích thước payload tối đa (256 KB). Nếu dùng Redis, các job được lưu trong bộ nhớ (RAM), vốn không phải là vô tận.

### Giảm kích thước Payload
Chúng ta luôn muốn giữ payload đơn giản và nhỏ nhất có thể. Laravel mặc định chuyển đổi Model instance thành `ModelIdentifier` để giảm kích thước.
`ModelIdentifier` chỉ lưu giữ model ID, tên class, database connection và tên các mối quan hệ (relationships).

Laravel sử dụng thông tin này để xây dựng lại một instance Model mới khi job được xử lý. Kỹ thuật này được gọi là "**Gửi thông điệp dựa trên tham chiếu**" (Reference-Based Messaging) hoặc "**Mô hình Ký gửi**" (Claim-Check Pattern).

Chúng ta có thể áp dụng mô hình này cho thử thách xử lý video bằng cách chỉ gửi một tham chiếu (đường dẫn) đến file:

```php
$temporaryFilePath = request()
    ->file('video')
    ->store('uploaded-videos');

CompressAndStoreVideo::dispatch($temporaryFilePath);
```

Bên trong job, chúng ta tải file video từ vị trí tạm thời, xử lý nó, lưu kết quả vào vị trí vĩnh viễn, và sau đó xóa file tạm:

```php
public function handle()
{
    $newFile = VideoProcessor::compress($this->temporaryFilePath);
    
    app('files')->delete($this->temporaryFilePath);
}
```

### Xử lý Job thất bại
Nếu job thất bại, file tạm vẫn sẽ chiếm dung lượng trên đĩa cục bộ. Nếu không định thử lại job thủ công, bạn có thể xóa file tạm trong phương thức `failed()`:

```php
public function failed(Exception $e)
{
    app('files')->delete($this->temporaryFilePath);
}
```

Nếu muốn thử lại thủ công sau đó, bạn phải giữ lại file tạm. Trong trường hợp đó, bạn có thể dispatch một job để xóa file tạm sau một khoảng thời gian hợp lý (ví dụ 24 giờ):

```php
public function failed(Exception $e)
{
    DeleteFile::dispatch($this->temporaryFilePath)->delay(
        now()->addHours(24)
    );
}
```
