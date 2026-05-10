# Tuyển tập các bài viết LinkedIn về Hệ thống và Công nghệ (2024) - Phần 1

Tài liệu này tổng hợp các kiến thức về kiến trúc hệ thống, mạng, cơ sở dữ liệu và quy trình phát triển phần mềm được trình bày dưới dạng trực quan và dễ hiểu.

---

## Mục lục (Trang 1 - 7)

*Tài liệu bao gồm hàng trăm chủ đề từ cơ bản đến nâng cao như: Big Endian vs Little Endian, Event Sourcing, Hệ thống Cache, Cấu trúc file Linux, Luyện thi phỏng vấn, Lệnh Git, Giao thức UDP, Hệ thống Push Notification, REST API, Các mô hình lập trình, Data Pipelines, API vs SDK, Dịch vụ Cloud, Giám sát hạ tầng, GraphQL, Load Balancers, Firewalls, Các loại bộ nhớ, Cách hoạt động của ngôn ngữ lập trình (C++, Java, Python), Thuật toán cân bằng tải, v.v.*

---

## Big Endian vs Little Endian (Trang 8 - 9)

Kiến trúc bộ vi xử lý thường sử dụng hai phương pháp khác nhau để lưu trữ các byte riêng lẻ trong bộ nhớ. Sự khác biệt này được gọi là "thứ tự byte" (byte ordering) hay "tính chất endian".

*   **Little Endian**: Các bộ vi xử lý Intel x86 lưu trữ một số nguyên hai byte với byte ít quan trọng nhất (least significant byte) trước, sau đó mới đến byte quan trọng nhất. Đây gọi là thứ tự byte little-endian.
*   **Big Endian**: Trong thứ tự byte big-endian, byte quan trọng nhất được lưu trữ ở địa chỉ bộ nhớ thấp nhất, và byte ít quan trọng nhất được lưu trữ ở địa chỉ bộ nhớ cao nhất. Các kiến trúc PowerPC và Motorola 68k cũ thường sử dụng big-endian. Trong truyền thông mạng và lưu trữ file, chúng ta cũng sử dụng big-endian.

Việc xác định thứ tự byte trở nên quan trọng khi dữ liệu được chuyển giữa các hệ thống hoặc được xử lý bởi các hệ thống có tính chất endian khác nhau. Việc xử lý đúng thứ tự byte là cần thiết để diễn giải dữ liệu một cách nhất quán trên các hệ thống đa dạng.

---

## Cách đưa Event Sourcing vào hệ thống (Trang 10 - 11)

Event sourcing thay đổi mô hình lập trình từ việc lưu trữ trạng thái (state) sang lưu trữ các sự kiện (events). Kho lưu trữ sự kiện (event store) là nguồn chân lý duy nhất (source of truth). Hãy xem xét ba ví dụ sau:

1.  **New York Times**: Trang web của tờ báo này lưu trữ mọi bài báo, hình ảnh và dòng ghi tên tác giả từ năm 1851 trong một kho lưu trữ sự kiện. Dữ liệu thô sau đó được phi chuẩn hóa (denormalized) thành các góc nhìn khác nhau và đưa vào các node ElasticSearch để tìm kiếm trên trang web.
2.  **CDC (Change Data Capture)**: Một trình kết nối CDC lấy dữ liệu từ các bảng và chuyển đổi chúng thành các sự kiện. Các sự kiện này được đẩy vào Kafka và các hệ thống khác sẽ tiêu thụ sự kiện từ Kafka.
3.  **Microservice Connector**: Chúng ta cũng có thể sử dụng mô hình event-sourcing để truyền tải sự kiện giữa các microservices. Ví dụ: dịch vụ giỏ hàng tạo ra các sự kiện khác nhau khi thêm hoặc xóa mặt hàng. Kafka đóng vai trò là kho lưu trữ sự kiện, và các dịch vụ khác bao gồm dịch vụ gian lận (fraud service), dịch vụ thanh toán (billing service) và dịch vụ email sẽ tiêu thụ sự kiện từ đó. Vì các sự kiện là nguồn chân lý, mỗi dịch vụ có thể tự xác định mô hình miền (domain model) của riêng mình.

**Câu hỏi dành cho bạn**: Bạn đã từng sử dụng event sourcing trong môi trường thực tế chưa?

---

## Các vấn đề thường gặp với Hệ thống Cache (Trang 12 - 13)

Dưới đây là 4 trường hợp điển hình mà bộ nhớ đệm (cache) có thể gặp lỗi và giải pháp cho chúng.

1.  **Vấn đề bầy đàn (Thunder herd problem/Cache Stampede)**: Xảy ra khi một lượng lớn key trong cache hết hạn cùng một lúc. Khi đó, các yêu cầu truy vấn sẽ trực tiếp gửi đến cơ sở dữ liệu, gây quá tải cho DB.
    *   *Giải pháp*: Tránh đặt cùng một thời gian hết hạn cho các key (thêm một số ngẫu nhiên vào cấu hình); hoặc chỉ cho phép dữ liệu cốt lõi truy cập DB và ngăn dữ liệu không thiết yếu truy cập cho đến khi cache hoạt động trở lại.
2.  **Thâm nhập Cache (Cache penetration)**: Xảy ra khi một key không tồn tại trong cả cache và database. Ứng dụng không thể lấy dữ liệu để cập nhật cache, gây áp lực lớn cho cả hai hệ thống.
    *   *Giải pháp*: Lưu trữ một giá trị null cho các key không tồn tại; hoặc sử dụng **Bloom filter** để kiểm tra sự tồn tại của key trước khi truy vấn DB.
3.  **Phá vỡ Cache (Cache breakdown)**: Tương tự như vấn đề bầy đàn, nhưng xảy ra khi một "hot key" (key được truy cập cực nhiều) hết hạn, khiến một lượng lớn yêu cầu đổ dồn vào DB.
    *   *Giải pháp*: Không đặt thời gian hết hạn cho các hot key.
4.  **Sập Cache (Cache crash)**: Xảy ra khi hệ thống cache bị hỏng hoàn toàn và mọi yêu cầu đều chuyển đến database.
    *   *Giải pháp*: Thiết lập **Circuit Breaker** (Bộ ngắt mạch); hoặc thiết lập cụm (Cluster) cho cache để tăng tính sẵn sàng.

---

## Giải thích hệ thống file Linux (Trang 14)

Hệ thống file Linux từng giống như một thị trấn lộn xộn nơi mọi người xây nhà ở bất cứ đâu họ muốn. Tuy nhiên, vào năm 1994, Tiêu chuẩn Phân cấp Hệ thống File (FHS - Filesystem Hierarchy Standard) đã được giới thiệu để mang lại trật tự.

Bằng cách triển khai một tiêu chuẩn như FHS, phần mềm có thể đảm bảo bố cục nhất quán trên các bản phân phối Linux khác nhau. Tuy nhiên, không phải tất cả các bản phân phối đều tuân thủ nghiêm ngặt tiêu chuẩn này.

Để trở nên thành thạo, bạn có thể bắt đầu bằng cách khám phá. Sử dụng các lệnh như `cd` để điều hướng và `ls` để liệt kê nội dung thư mục. Hãy coi hệ thống file như một cái cây, bắt đầu từ gốc (`/`).

**Câu hỏi dành cho bạn**: Thư mục nào bạn sử dụng thường xuyên nhất?

---

## Tài liệu khuyên dùng để vượt qua kỳ phỏng vấn kỹ thuật (Trang 15 - 16)

*   **Lập trình (Coding)**: Leetcode, Sách "Cracking the coding interview", Neetcode.
*   **Phỏng vấn Thiết kế Hệ thống (System Design)**: Sách "System Design Interview" (Alex Xu, Sahn Lam), "Grokking the system design" (Design Guru), Sách "Design Data-intensive Application".
*   **Phỏng vấn Hành vi (Behavioral)**: Tech Interview Handbook (Github), A Life Engineered (Youtube), Phương pháp STAR.
*   **Thiết kế hướng đối tượng (OOD)**: Interviewready, OOD by educative, Sách "Head First Design Patterns".
*   **Phỏng vấn thử (Mock interviews)**: Interviewing.io, Pramp, Meetapro.
*   **Tìm việc**: Linkedin, Monster, Indeed.

---

## Cách các lệnh Git hoạt động (Trang 17)

Hầu như mọi kỹ sư phần mềm đều từng sử dụng Git, nhưng ít người biết nó hoạt động như thế nào. Git duy trì ba kho lưu trữ cục bộ trên máy của chúng ta, nghĩa là mã nguồn có thể nằm ở bốn nơi:

1.  **Working directory**: Nơi chúng ta chỉnh sửa file.
2.  **Staging area**: Vị trí tạm thời chứa các file cho lần commit tiếp theo.
3.  **Local repository**: Chứa mã nguồn đã được commit.
4.  **Remote repository**: Máy chủ từ xa lưu trữ mã nguồn (như Github).

Hầu hết các lệnh Git chủ yếu di chuyển file giữa bốn vị trí này.

---

## Top 4 trường hợp sử dụng phổ biến nhất cho UDP (Trang 18)

UDP (User Datagram Protocol) được sử dụng nhờ sự đơn giản, tốc độ và độ trễ thấp so với TCP.

*   **Live Video Streaming**: Các ứng dụng VoIP và họp video tận dụng UDP vì nó có thể chịu được việc mất gói tin nhưng ưu tiên độ trễ thấp.
*   **DNS**: Các truy vấn tên miền thường sử dụng UDP vì tính chất nhanh và nhẹ.
*   **Dữ liệu thị trường (Market Data Multicast)**: Trong giao dịch tần suất cao, UDP được sử dụng để phân phối dữ liệu thị trường hiệu quả cho nhiều người nhận cùng lúc.
*   **IoT**: UDP thường được dùng cho các thiết bị IoT để gửi các gói dữ liệu nhỏ giữa các thiết bị.

---

## Hệ thống Push Notification hoạt động như thế nào? (Trang 19 - 20)

Kiến trúc của một hệ thống thông báo bao gồm các kênh chính: Thông báo trong ứng dụng (In-app), Email, SMS/OTP và mạng xã hội.

**Các bước chính:**
1.  **Gateway thông báo**: Nhận yêu cầu từ các dịch vụ kinh doanh (đơn lẻ hoặc theo lô).
2.  **Dịch vụ phân phối**: Xác thực, định dạng và lên lịch tin nhắn. Sử dụng kho mẫu (template) và tùy chọn kênh của người dùng.
3.  **Bộ định tuyến (Routers)**: Thường là các hàng đợi tin nhắn (Message Queues).
4.  **Dịch vụ kênh**: Giao tiếp với các kênh nội bộ và bên thứ ba để gửi thông báo.
5.  **Phân tích & Theo dõi**: Thu thập các chỉ số phân phối để báo cáo và cải thiện trải nghiệm người dùng.
