# Tuyển tập các bài viết LinkedIn về Hệ thống và Công nghệ (2024) - Phần 3

---

## Các loại Cơ sở dữ liệu (Trang 64)
Để đưa ra quyết định tốt nhất cho dự án, bạn cần hiểu các loại cơ sở dữ liệu phổ biến:
- **Relational (RDBMS)**: SQL Server, MySQL, PostgreSQL.
- **NoSQL**: Document (MongoDB), Key-Value (Redis), Columnar (Cassandra), Graph (Neo4j).

---

## Bản tóm tắt Bảo mật Cloud (Trang 65 - 66)
Bảo mật là ưu tiên hàng đầu, đặc biệt là với mô hình đa đám mây (multi-cloud).
- Cần hiểu rõ các tính năng bảo mật độc nhất của từng nền tảng (AWS, Azure, GCP).
- Liên tục giám sát để chống lại các cuộc tấn công mạng và vi phạm tuân thủ.

---

## Luồng công việc GitOps (Trang 67 - 68)
GitOps coi Git là trung tâm để quản lý và tự động hóa toàn bộ vòng đời của ứng dụng và hạ tầng.
1.  **Hệ thống khai báo (Declarative)**: Mô tả trạng thái mong muốn của hệ thống trong Git.
2.  **Chuyển giao tự động**: Tự động triển khai thông qua các tiến trình được kích hoạt bởi Git (CI/CD).
3.  **Hạ tầng bất biến (Immutable Infrastructure)**: Thay đổi qua Git thay vì sửa trực tiếp trên môi trường đang chạy.
4.  **Khả năng quan sát (Observability)**: Giám sát để đảm bảo trạng thái thực tế khớp với trạng thái khai báo trong Git.

---

## Quy trình "Quét mã để thanh toán" (Trang 69 - 70)
Gồm hai quy trình con:
1.  **Người bán tạo mã QR**: Hệ thống gửi Order ID và số tiền đến nhà cung cấp dịch vụ thanh toán (PSP) -> PSP tạo URL mã QR -> Hiển thị mã QR tại quầy.
2.  **Người mua quét và trả tiền**: Ví điện tử thông báo cho PSP -> PSP đánh dấu đã thanh toán và thông báo cho cả người mua và người bán.

---

## Cách Công cụ tìm kiếm hoạt động (Trang 71 - 72)
1.  **Crawling (Thu thập)**: Web Crawlers quét internet, đi theo các URL để phát hiện nội dung mới.
2.  **Indexing (Lập chỉ mục)**: Phân tích trang web và lưu trữ thông tin (từ khóa, độ tươi mới...) vào database.
3.  **Ranking (Xếp hạng)**: Sử dụng thuật toán (mức độ liên quan, tốc độ tải, trải nghiệm người dùng) để sắp xếp kết quả.
4.  **Querying (Truy vấn)**: Trình xuất kết quả phù hợp nhất khi người dùng tìm kiếm.

---

## Hệ sinh thái Thanh toán (Trang 73 - 74)
- **Thanh toán tại cửa hàng**: Merchant -> ISO/MSP -> Acquiring Bank (Ngân hàng thanh toán).
- **Quy trình xử lý**: Payment Gateway -> Payment Processor -> Card Network (Visa/Mastercard) -> Issuing Bank (Ngân hàng phát hành thẻ).

---

## Cơ bản về Lập trình hướng đối tượng (OOP) (Trang 75)
4 cột trụ của OOP:
- **Đóng gói (Encapsulation)**: Che giấu chi tiết bên trong.
- **Trừu tượng (Abstraction)**: Đơn giản hóa thực thể phức tạp.
- **Kế thừa (Inheritance)**: Tái sử dụng mã nguồn.
- **Đa hình (Polymorphism)**: Một giao diện, nhiều cách thực hiện.

---

## Chúng ta Cache dữ liệu ở đâu? (Trang 76 - 77)
Dữ liệu được cache ở mọi tầng từ Frontend đến Backend:
1.  **Client apps**: Cache trình duyệt (HTTP Cache).
2.  **CDN**: Cache tài nguyên tĩnh ở các node gần người dùng.
3.  **Load Balancer**: Cache các phản hồi phổ biến.
4.  **Messaging infra**: Cache tin nhắn trong các cụm như Kafka.
5.  **Services**: Cache trong CPU và bộ nhớ (RAM) của server.
6.  **Distributed Cache**: Redis, Memcached lưu trữ key-value dùng chung cho nhiều service.
7.  **Database**: WAL (Write-ahead log), Bufferpool, Materialized View.

---

## 5 Thành phần của ngôn ngữ SQL (Trang 79)
1.  **DDL (Định nghĩa dữ liệu)**: CREATE, ALTER, DROP.
2.  **DQL (Truy vấn dữ liệu)**: SELECT.
3.  **DML (Thao tác dữ liệu)**: INSERT, UPDATE, DELETE.
4.  **DCL (Kiểm soát dữ liệu)**: GRANT, REVOKE (phân quyền).
5.  **TCL (Kiểm soát giao dịch)**: COMMIT, ROLLBACK.

---

## gRPC là gì? (Trang 80 - 81)
Khung làm việc RPC hiệu năng cao của Google:
- Sử dụng **Protocol Buffers** làm ngôn ngữ định nghĩa giao diện (nhỏ và nhanh hơn JSON).
- Chạy trên nền **HTTP/2** (hỗ trợ multiplexing).
- Hỗ trợ **Streaming hai chiều** thời gian thực.

---

## Kiến trúc Livestream (YouTube, TikTok, Twitch) (Trang 82 - 83)
1.  **Streamer**: Gửi tín hiệu đến server Point-of-Presence (PoP) gần nhất.
2.  **Transcoding**: Chuyển mã sang nhiều độ phân giải khác nhau và chia nhỏ thành các đoạn (segments).
3.  **Packaging**: Đóng gói vào định dạng như **HLS** (HTTP Live Streaming).
4.  **Delivery**: Các đoạn video được cache qua CDN và gửi đến người xem.

---

## Quy trình Khởi động Linux (Boot Process) (Trang 84 - 85)
1.  **BIOS/UEFI**: Nạp từ bộ nhớ non-volatile, thực hiện tự kiểm tra (POST).
2.  **Phát hiện thiết bị**: CPU, RAM, ổ cứng.
3.  **Boot Loader**: Chạy GRUB để chọn hệ điều hành.
4.  **Kernel**: Khởi tạo nhân hệ điều hành.
5.  **systemd**: Tiến trình người dùng đầu tiên, quản lý các dịch vụ và giao diện người dùng.

---

## Cách Visa kiếm tiền (Trang 86 - 87)
- Người bán trả **Merchant Discount Fee** cho ngân hàng thanh toán (Acquiring Bank).
- Ngân hàng thanh toán giữ lại một phần (markup) và trả **Interchange Fee** cho ngân hàng phát hành thẻ (Issuing Bank).
- Cả hai ngân hàng đều trả phí dịch vụ cho **Card Network** (Visa/Mastercard) dựa trên mỗi lần quẹt thẻ.

---

## Quản lý Cấu hình: Truyền thống vs IaC (Trang 90 - 91)
- **Truyền thống**: Cài đặt thủ công bởi DevOps, quản lý thay đổi qua các lệnh từng bước.
- **IaC (Hạ tầng dưới dạng mã)**: Tự động hóa việc cung cấp hạ tầng bằng mã nguồn (Terraform, AWS CloudFormation). Có tính lặp lại cao và có thể quản lý phiên bản (version control).

---

## Polling vs Webhooks (Trang 98 - 99)
- **Polling**: Ứng dụng liên tục hỏi server "Có gì mới không?". Tốn tài nguyên và không phải thời gian thực.
- **Webhooks**: Server tự động gọi đến endpoint của ứng dụng khi có sự kiện mới. Tiết kiệm tài nguyên và là thời gian thực.

---

## Quản lý Dữ liệu Nhạy cảm (Trang 107 - 108)
- **Mã hóa**: Sử dụng SSL cho truyền tải, không lưu mật khẩu dạng plain text.
- **Khử nhạy (Desensitization/Anonymization)**: Loại bỏ hoặc sửa đổi thông tin định danh (PII) trước khi chia sẻ dữ liệu.
- **Quyền tối thiểu (Minimal Permissions)**: Sử dụng RBAC (Role-Based Access Control) để giới hạn quyền truy cập.

---

## Các chỉ số thiết kế hệ thống (Trang 115 - 116)
1.  **Tính sẵn sàng cao (High Availability)**: Mục tiêu "4 số 9" (99.99%) - chỉ sập 8.64 giây/ngày. Sử dụng các mô hình Hot-hot, Hot-warm, Clusters.
2.  **Thông lượng cao (High Throughput)**: Xử lý số lượng yêu cầu lớn (QPS/TPS). Sử dụng cache và xử lý bất đồng bộ.
3.  **Khả năng mở rộng cao (High Scalability)**: Dễ dàng mở rộng theo chiều ngang (thêm máy) hoặc chiều dọc (thêm tài nguyên).

---

## Stack Overflow: Lý thuyết vs Thực tế (Trang 117 - 118)
- **Lý thuyết phỏng vấn**: Microservices, Sharding, Event Sourcing, Cloud.
- **Thực tế**: Chỉ dùng **9 server vật lý** (on-premise) và chạy kiến trúc **Monolith** (nguyên khối). 
- *Bài học*: Kiến trúc tốt nhất là kiến trúc hoạt động hiệu quả trong thực tế, không nhất thiết phải phức tạp.
