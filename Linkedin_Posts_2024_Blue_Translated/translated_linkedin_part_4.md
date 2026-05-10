# Tuyển tập các bài viết LinkedIn về Hệ thống và Công nghệ (2024) - Phần 4

---

## Các phương pháp kiểm thử chức năng hệ thống (Trang 123 - 124)
Việc kiểm thử đảm bảo phần mềm hoạt động ổn định và đáp ứng đúng yêu cầu người dùng:
1.  **Unit Testing**: Kiểm tra từng thành phần mã nguồn riêng lẻ.
2.  **Integration Testing**: Xác minh các phần khác nhau của hệ thống phối hợp nhịp nhàng.
3.  **System Testing**: Đánh giá toàn bộ hệ thống so với yêu cầu và hiệu suất.
4.  **Load Testing**: Kiểm tra khả năng xử lý của hệ thống dưới tải trọng cao.
5.  **Error Testing**: Đánh giá cách phần mềm xử lý dữ liệu nhập sai và điều kiện lỗi.
6.  **Test Automation**: Tự động hóa việc thực thi để tăng hiệu quả và độ lặp lại.

---

## Encoding vs Encryption vs Tokenization (Trang 125 - 126)
Ba quá trình này xử lý dữ liệu theo các cách khác nhau cho mục đích bảo mật và truyền tải:
-  **Encoding (Mã hóa định dạng)**: Chuyển dữ liệu sang định dạng khác (như Base64) để dễ dàng truyền tải qua mạng. Có thể đảo ngược dễ dàng mà không cần khóa. Không dùng để bảo mật.
-  **Encryption (Mã hóa bảo mật)**: Sử dụng thuật toán phức tạp và khóa (đối xứng hoặc bất đối xứng) để biến dữ liệu thành định dạng không thể đọc được. Chỉ ai có khóa mới giải mã được.
-  **Tokenization (Thay thế bằng Token)**: Thay thế dữ liệu nhạy cảm bằng một vật thay thế không nhạy cảm (token). Mối liên hệ được lưu trong một "kho lưu trữ token" (token vault) bảo mật. Rất hữu ích cho việc bảo vệ thông tin thẻ tín dụng (tuân thủ PCI DSS).

---

## Docker hoạt động như thế nào? (Trang 129 - 130)
Kiến trúc Docker gồm 3 thành phần chính:
-  **Docker Client**: Gửi lệnh đến Docker Daemon.
-  **Docker Host**: Docker Daemon quản lý các đối tượng như Images, Containers, Networks và Volumes.
-  **Docker Registry**: Nơi lưu trữ các Images (ví dụ: Docker Hub).
*Quy trình khi chạy `docker run`: Kéo Image -> Tạo Container -> Cấp phát hệ thống file -> Tạo giao diện mạng -> Khởi chạy container.*

---

## 6 Mô hình Cơ sở dữ liệu hàng đầu (Trang 131 - 132)
1.  **Flat Model**: Dữ liệu trong một bảng duy nhất (giống bảng tính).
2.  **Hierarchical Model**: Cấu trúc cây (cha-con). Khó xử lý quan hệ nhiều-nhiều.
3.  **Relational Model**: Dữ liệu trong các bảng có mối quan hệ (SQL). Phổ biến nhất nhờ tính linh hoạt.
4.  **Star Schema**: Dùng trong kho dữ liệu (Data Warehouse). Một bảng Fact trung tâm bao quanh bởi các bảng Dimension.
5.  **Snowflake Model**: Biến thể của Star Schema nhưng các bảng Dimension được chuẩn hóa hơn.
6.  **Network Model**: Cấu trúc đồ thị, cho phép một bản ghi có nhiều cha/con.

---

## Phát hiện lỗi Node trong hệ thống phân tán (Trang 133 - 134)
Sử dụng cơ chế Heartbeat (Nhịp đập):
-  **Push-Based**: Node tự gửi tín hiệu định kỳ.
-  **Pull-Based**: Monitor chủ động hỏi trạng thái node.
-  **Health Check**: Gửi kèm thông số sức khỏe (CPU, RAM).
-  **Timestamps**: Phát hiện độ trễ mạng.
-  **Acknowledgement**: Yêu cầu xác nhận từ bên nhận để đảm bảo đường truyền hai chiều.
-  **Quorum**: Sử dụng số đông (đa số) để quyết định trạng thái node (Paxos, Raft).

---

## 10 Nguyên tắc viết code tốt (Trang 135 - 136)
1. Tuân thủ quy chuẩn mã nguồn (PEP 8, Google Style...).
2. Tài liệu và Chú thích đầy đủ (Giải thích "Tại sao" thay vì "Cái gì").
3. Tính mạnh mẽ (Robustness) - xử lý tốt các tình huống ngoại lệ.
4. Tuân thủ nguyên tắc SOLID.
5. Thiết kế để dễ kiểm thử (Easy to Test).
6. Sử dụng tính trừu tượng (Abstraction) vừa đủ.
7. Sử dụng Design Patterns nhưng đừng lạm dụng (Over-design).
8. Giảm thiểu phụ thuộc toàn cục (Global Dependencies).
9. Tái cấu trúc liên tục (Continuous Refactoring).
10. Bảo mật là ưu tiên hàng đầu.

---

## Reverse Proxy vs API Gateway vs Load Balancer (Trang 139 - 140)
-  **Reverse Proxy (Kẻ ẩn danh)**: Che giấu danh tính server thật, bảo vệ khỏi tấn công trực tiếp.
-  **API Gateway (Người đưa thư)**: Định tuyến yêu cầu đến đúng dịch vụ trong hệ thống microservices phức tạp.
-  **Load Balancer (Cảnh sát giao thông)**: Điều phối lưu lượng đều cho các server để tránh nghẽn cổ chai.

---

## 6 Mô hình Quản lý Dữ liệu (Trang 144 - 145)
1.  **Cache Aside**: Kiểm tra cache trước, nếu không có mới lấy từ DB và cập nhật lại cache.
2.  **Materialized View**: Lưu kết quả truy vấn phức tạp xuống đĩa để tăng tốc độ lấy dữ liệu sau này.
3.  **CQRS**: Tách biệt mô hình Đọc (Read) và Ghi (Write) dữ liệu.
4.  **Event Sourcing**: Lưu trữ thay đổi trạng thái dưới dạng một chuỗi các sự kiện.
5.  **Index Table**: Tạo bảng phụ tối ưu cho các truy vấn cụ thể.
6.  **Sharding**: Chia nhỏ database thành các mảnh (shards) nằm trên nhiều server khác nhau.

---

## Mô hình OSI và Đóng gói dữ liệu (Trang 150 - 151)
Dữ liệu đi từ Device A đến B trải qua các tầng:
-  **Tầng ứng dụng**: Thêm HTTP Header.
-  **Tầng giao vận**: Thêm TCP/UDP Header (Segments).
-  **Tầng mạng**: Thêm IP Header (Datagrams).
-  **Tầng liên kết dữ liệu**: Thêm MAC Header (Frames).
-  **Tầng vật lý**: Gửi các bit nhị phân qua đường truyền.
*Bên nhận sẽ thực hiện quá trình ngược lại (De-encapsulation) để đọc dữ liệu.*

---

## 12-Factor App: Các quy tắc cho ứng dụng hiện đại (Trang 152 - 153)
Một số yếu tố then chốt:
- **Codebase**: Một mã nguồn quản lý bằng Git.
- **Config**: Tách biệt cấu hình khỏi mã nguồn.
- **Build, Release, Run**: Phân tách rõ ràng các giai đoạn triển khai.
- **Concurrency**: Mở rộng bằng cách thêm bản sao (instances).
- **Disposability**: Khởi động nhanh và tắt an toàn (graceful shutdown).
- **Dev/Prod Parity**: Giữ môi trường dev và prod giống nhau nhất có thể.

---

## Sự tiến hóa của kiến trúc Redis (Trang 154 - 155)
- **2010**: Redis Standalone (Đơn lẻ, lưu trong RAM).
- **2013**: Persistence (RDB/AOF - lưu xuống đĩa) và Replication (Sao chép sang node phụ).
- **2013**: Sentinel (Tự động chuyển vùng khi node chính lỗi - Failover).
- **2015**: Cluster (Chia slot dữ liệu để mở rộng theo chiều ngang).
- **2020**: Multi-threaded I/O (Xử lý mạng đa luồng để tăng hiệu suất).

---

## Cách Javascript hoạt động (Trang 164)
- **Ngôn ngữ thông dịch**: Được thực thi bởi engine (như V8) bằng công nghệ JIT (Just-In-Time).
- **Hàm là công dân hạng nhất**: Có thể gán vào biến, truyền làm tham số.
- **Định kiểu động (Dynamic Typing)**: Kiểu dữ liệu có thể thay đổi lúc runtime.
- **Lập trình bất đồng bộ**: Hỗ trợ callbacks, promises để xử lý các tác vụ nặng ở background.
- **OOP dựa trên Prototype**: Kế thừa thông qua các nguyên mẫu thay vì class truyền thống.
