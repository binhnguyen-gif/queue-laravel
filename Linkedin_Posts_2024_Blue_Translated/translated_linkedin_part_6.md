# Tuyển tập các bài viết LinkedIn về Hệ thống và Công nghệ (2024) - Phần 6

---

## Deadlocks (Bế tắc) trong hệ thống (Trang 228 - 229)
Deadlock xảy ra khi hai hoặc nhiều giao dịch chờ đợi lẫn nhau giải phóng khóa, dẫn đến việc đình trệ vô thời hạn.
- **4 Điều kiện Coffman**:
    1. **Mutual Exclusion**: Tài nguyên không thể chia sẻ.
    2. **Hold and Wait**: Giữ tài nguyên và chờ tài nguyên khác.
    3. **No Preemption**: Không thể cưỡng chế thu hồi tài nguyên.
    4. **Circular Wait**: Chờ đợi vòng tròn.
- **Phòng ngừa**: Sắp xếp thứ tự tài nguyên, thiết lập Timeouts, thuật toán Banker.
- **Phục hồi**: Chọn một "nạn nhân" (victim) để rollback (dựa trên ưu tiên hoặc chi phí thấp nhất).

---

## Session-based vs JWT Authentication (Trang 230 - 231)
- **Session-Based (Vé máy bay chỉ có ID)**: Thông tin phiên được lưu ở server (Database/Redis). Client chỉ giữ Session ID. Dễ kiểm soát trạng thái (ví dụ: đăng xuất từ xa) nhưng khó mở rộng theo chiều ngang.
- **JWT-Based (Vé máy bay có đầy đủ thông tin)**: Mọi thông tin nằm trong Token được mã hóa và ký số. Server không cần lưu trữ trạng thái phiên. Dễ mở rộng nhưng khó thu hồi token trước khi hết hạn.

---

## 6 Trường hợp sử dụng Elasticsearch (Trang 234 - 235)
1.  **Tìm kiếm văn bản (Full-Text Search)**: Khả năng tìm kiếm mạnh mẽ và gần như thời gian thực.
2.  **Phân tích thời gian thực**: Theo dõi hoạt động người dùng, giao dịch trên dashboard.
3.  **Học máy (Machine Learning)**: Tự động phát hiện bất thường và xu hướng dữ liệu.
4.  **Dữ liệu địa không gian (Geo-Data)**: Quản lý và trực quan hóa bản đồ, dịch vụ dựa trên vị trí.
5.  **Phân tích Log và Sự kiện**: Thành phần chính của ELK stack để giám sát sức khỏe hệ thống.
6.  **SIEM (Quản lý sự kiện bảo mật)**: Phân tích các sự kiện bảo mật theo thời gian thực.

---

## Tại sao Kafka nhanh? (Trang 242 - 243)
Hai quyết định thiết kế then chốt:
1.  **Sequential I/O (I/O tuần tự)**: Kafka ghi dữ liệu vào cuối file thay vì tìm kiếm ngẫu nhiên trên đĩa, tận dụng tốc độ của đĩa cứng cho việc truy cập tuần tự.
2.  **Zero Copy**: Sử dụng lệnh `sendfile()` để bỏ qua bước sao chép dữ liệu từ bộ đệm của hệ điều hành sang ứng dụng, sau đó mới gửi ra mạng. Dữ liệu đi thẳng từ đĩa (qua OS cache) tới card mạng.

---

## 4 Chiến lược Thử lại (Retry) khi gặp lỗi (Trang 244 - 245)
1.  **Linear Backoff**: Chờ một khoảng thời gian cố định tăng dần (ví dụ: 1s, 2s, 3s...).
2.  **Linear Jitter Backoff**: Thêm yếu tố ngẫu nhiên vào khoảng chờ tuyến tính để tránh "bão thử lại" (retry storms).
3.  **Exponential Backoff**: Tăng thời gian chờ theo lũy thừa (ví dụ: 1s, 2s, 4s, 8s...). Giảm tải đáng kể cho hệ thống.
4.  **Exponential Jitter Backoff**: Kết hợp lũy thừa và ngẫu nhiên. Đây là chiến lược tối ưu nhất cho hệ thống phân tán quy mô lớn.

---

## Kiến trúc cốt lõi của Reddit (Trang 248 - 249)
Reddit phục vụ hơn 1 tỷ người dùng mỗi tháng nhờ:
- **Frontend**: Chuyển từ jQuery sang Node.js và các framework hiện đại. Sử dụng CDN Fastly.
- **Backend**: Chuyển đổi từ Monolith (Python) sang Microservices (Go).
- **API**: Sử dụng GraphQL Federation (DGS).
- **Lưu trữ**: Postgres (core), Memcached (cache), Cassandra (cho các tính năng mới cần tính sẵn sàng cao).
- **Xử lý**: RabbitMQ cho các tác vụ trì hoãn (voted, submit link), Kafka cho kiểm duyệt nội dung thời gian thực.
- **Hạ tầng**: AWS & Kubernetes.

---

## Cross-Site Scripting (XSS) (Trang 250 - 251)
- **Reflective XSS**: Script thực thi ngay lập tức thông qua các tham số URL hoặc form.
- **Stored XSS**: Script độc hại được lưu vào database và thực thi mỗi khi người dùng tải trang.
- **Phòng chống**: Kiểm tra dữ liệu đầu vào (Validation), mã hóa dữ liệu đầu ra (Encoding), và thiết lập chính sách bảo mật nội dung (CSP).

---

## 8 Mẹo tăng tốc Frontend (Trang 255 - 256)
1. **Nén (Compression)**: Giảm kích thước file trước khi truyền tải.
2. **Selective Rendering**: Chỉ render những gì người dùng đang thấy trên màn hình (Windowing).
3. **Code Splitting**: Chia nhỏ file bundle lớn thành các phần nhỏ để tải nhanh hơn.
4. **Priority Loading**: Ưu tiên tải các tài nguyên quan trọng ở vùng "above-the-fold".
5. **Pre-loading**: Tải trước tài nguyên trước khi người dùng yêu cầu.
6. **Tree Shaking**: Loại bỏ code thừa (dead code) không bao giờ dùng tới.
7. **Pre-fetching**: Dự đoán và tải tài nguyên người dùng có khả năng sẽ cần tiếp theo.
8. **Dynamic Imports**: Chỉ import module khi thực sự cần thiết (dựa trên hành động người dùng).

---

## Tại sao HTTP2 nhanh hơn HTTP1? (Trang 272 - 273)
1. **Lớp khung nhị phân (Binary Framing)**: Mã hóa thông điệp thành định dạng nhị phân, chia thành các "khung" (frames) nhỏ để xử lý hiệu quả.
2. **Đa luồng (Multiplexing)**: Cho phép gửi nhiều yêu cầu và phản hồi cùng lúc trên một kết nối TCP duy nhất mà không bị chặn (Head-of-line blocking).
3. **Ưu tiên luồng (Stream Prioritization)**: Nhà phát triển có thể chỉ định trọng số cho các yêu cầu quan trọng.
4. **Server Push**: Server chủ động gửi thêm tài nguyên (CSS, JS) trước khi trình duyệt yêu cầu.
5. **Nén Header HPACK**: Sử dụng thuật toán đặc biệt để nén header, tiết kiệm băng thông.

---

## 4 Cách Netflix sử dụng Caching (EVCache) (Trang 276 - 277)
1. **Lookaside Cache**: Kiểm tra cache trước khi vào DB Cassandra.
2. **Lưu trữ dữ liệu tạm thời**: Theo dõi thông tin phiên phát video (playback session).
3. **Lưu trữ chính cho tính toán trước**: Lưu trang chủ đã được tính toán sẵn cho từng người dùng vào mỗi đêm.
4. **Dữ liệu lưu lượng lớn**: Lưu trữ các chuỗi giao diện (UI strings) và bản dịch để truy cập nhanh với độ sẵn sàng cao.

---

## 6 Trường hợp cần áp dụng Tính vĩnh cửu (Idempotency) (Trang 278 - 279)
Idempotency đảm bảo một thao tác thực hiện nhiều lần vẫn đưa ra kết quả giống như thực hiện một lần.
1. **Yêu cầu API RESTful**: Đặc biệt là các phương thức PUT và DELETE.
2. **Xử lý thanh toán**: Đảm bảo khách hàng không bị trừ tiền hai lần khi nhấn nút nhiều lần hoặc lỗi mạng.
3. **Hệ thống quản lý đơn hàng**: Tránh tạo đơn hàng trùng lặp hoặc trừ kho sai.
4. **Thao tác Cơ sở dữ liệu**: Đảm bảo áp dụng lại một transaction không làm sai lệch trạng thái DB.
5. **Quản lý tài khoản người dùng**: Tránh tạo nhiều tài khoản khi đăng ký bị lỗi mạng và người dùng thử lại.
6. **Hệ thống phân tán và Tin nhắn**: Đảm bảo xử lý lại một tin nhắn từ hàng đợi không gây ra tác dụng phụ trùng lặp.
