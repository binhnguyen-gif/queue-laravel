# Tuyển tập các bài viết LinkedIn về Hệ thống và Công nghệ (2024) - Phần 8 (Cuối)

---

## 8 Mẹo Thiết kế API Hiệu quả (Trang 334 - 335)
1.  **Hướng theo mô hình Domain**: Cấu trúc đường dẫn API dựa trên thực thể kinh doanh.
2.  **Chọn đúng phương thức HTTP**: Sử dụng đúng GET, POST, PUT, DELETE, PATCH.
3.  **Triển khai Idempotency**: Đảm bảo hệ thống ổn định khi người dùng gửi yêu cầu trùng lặp.
4.  **Chọn đúng mã trạng thái HTTP**: Sử dụng bộ mã tiêu chuẩn (200, 201, 400, 401, 404, 500...).
5.  **Quản lý phiên bản (Versioning)**: Lên kế hoạch phiên bản (v1, v2) ngay từ đầu để dễ nâng cấp.
6.  **Đường dẫn mang tính ngữ nghĩa**: Giúp API dễ hiểu và dễ tra cứu tài liệu.
7.  **Xử lý theo lô (Batch Processing)**: Sử dụng từ khóa `batch` hoặc `bulk` ở cuối đường dẫn cho các tác vụ hàng loạt.
8.  **Ngôn ngữ truy vấn**: Thiết kế bộ quy tắc lọc, sắp xếp, phân trang linh hoạt.

---

## Kafka 101: Những điều căn bản (Trang 336 - 337)
- **Kafka là gì?**: Nền tảng lưu trữ sự kiện và truyền luồng dữ liệu phân tán.
- **Tin nhắn (Message)**: Đơn vị dữ liệu cơ bản, gồm Header, Key và Value.
- **Topic & Partition**: Tin nhắn được gửi vào Topic (giống thư mục). Topic được chia thành nhiều Partition để mở rộng.
- **Producer & Consumer**: Producer tạo tin nhắn; Consumer đọc tin nhắn theo nhóm (Consumer Group).
- **Cluster**: Gồm nhiều Broker để đảm bảo tính sẵn sàng cao và dư thừa dữ liệu.

---

## 4 Lỗi hệ thống Cache thường gặp và giải pháp (Trang 349 - 350)
1.  **Thunder Herd (Bầy thú sấm sét)**: Nhiều key hết hạn cùng lúc khiến DB bị quá tải. Giải pháp: Thêm thời gian ngẫu nhiên vào cấu hình hết hạn (random expiry).
2.  **Cache Penetration (Xuyên thấu cache)**: Truy vấn các key không tồn tại cả trong cache và DB. Giải pháp: Cache giá trị null hoặc dùng **Bloom Filter**.
3.  **Cache Breakdown (Sập hot key)**: Một hot key (chiếm 80% truy vấn) hết hạn. Giải pháp: Không đặt thời gian hết hạn cho hot key.
4.  **Cache Crash (Sập hệ thống cache)**: Toàn bộ cụm cache bị sập. Giải pháp: Sử dụng **Circuit Breaker** (Cầu dao) hoặc thiết lập cụm Cache Cluster để tăng tính sẵn sàng.

---

## Sơ đồ kiến thức cho Kiến trúc sư phần mềm (Trang 346 - 347)
Hành trình trở thành Architect cần nắm vững:
- **Ngôn ngữ**: Thành thạo 1-2 ngôn ngữ (Java, Go, Python...).
- **Nguyên tắc thiết kế**: SOLID, TDD, CAP Theorem, ACID, GOF.
- **Kiến trúc**: Microservices, Event-Driven, Hexagonal, Layered...
- **Nền tảng**: Containers (Docker), K8s, Cloud, Serverless, CI/CD.
- **Dữ liệu**: SQL, NoSQL, Kafka, OLAP.
- **Bảo mật**: DNS, TLS, JWT, OAuth.
- **Kỹ năng mềm**: Ra quyết định, quản trị các bên liên quan (stakeholders), lãnh đạo.

---

## PostgreSQL: "Kẻ thống trị" thế giới Database? (Trang 344 - 345)
Postgres hỗ trợ hầu như mọi trường hợp sử dụng nhờ hệ sinh thái extension phong phú:
- **TimeSeries**: TimescaleDB.
- **Machine Learning**: pgVector (tìm kiếm vector cho AI).
- **OLAP**: Citus, Hydra.
- **Địa không gian**: PostGIS.
- **Tìm kiếm**: pgroonga, ZomboDB.
- **Đồ thị (Graph)**: Apache AGE.
- **Liên kết dữ liệu**: Khả năng truy vấn trực tiếp dữ liệu từ MySQL, MongoDB, Redis...

---

## Cách các công cụ tìm kiếm hoạt động (Trang 356 - 357)
1.  **Crawling (Thu thập)**: Các bot quét internet qua các liên kết và lưu URL.
2.  **Indexing (Lập chỉ mục)**: Phân tích nội dung trang (từ khóa, chất lượng, độ tươi mới) và lưu vào database.
3.  **Ranking (Xếp hạng)**: Sử dụng thuật toán phức tạp (tải trang, tương tác, sự liên quan) để quyết định thứ tự hiển thị.
4.  **Querying (Truy vấn)**: Khi người dùng tìm kiếm, hệ thống lọc qua chỉ mục để đưa ra kết quả phù hợp nhất.

---

## Thiết kế hệ thống tương tự YouTube (Trang 365 - 366)
Quy trình 9 bước:
1. Người dùng tải video lên.
2. Lưu file video gốc vào **Object Storage** (như S3).
3. Lưu metadata vào DB và Cache.
4. Chuyển mã (**Transcoding**) video sang nhiều định dạng và bitrate khác nhau.
5. Lưu video đã chuyển mã vào một Object Storage khác.
6. Thông báo hoàn thành qua **Message Queue**.
7. Cập nhật trạng thái vào DB.
8. Người dùng xem video qua **CDN**.
9. CDN lấy video từ Object Storage và cache lại tại các điểm gần người dùng.

---

## Lời kết: Bức tranh công nghệ 2024 (Trang 367 - 368)
Thế giới công nghệ đang dịch chuyển mạnh mẽ với:
- Sự phổ biến của các giao thức API đa dạng: **REST, GraphQL, gRPC, WebSockets**.
- Sự bùng nổ của **Generative AI** và các mô hình ngôn ngữ lớn (LLM).
- Tầm quan trọng ngày càng tăng của kỹ năng mềm bên cạnh kiến thức kỹ thuật chuyên sâu.
- Xu hướng "Cloud-Native" và "AI-First" trong phát triển ứng dụng.
