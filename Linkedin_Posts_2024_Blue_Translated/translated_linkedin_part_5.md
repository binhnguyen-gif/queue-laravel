# Tuyển tập các bài viết LinkedIn về Hệ thống và Công nghệ (2024) - Phần 5

---

## Quản lý bộ nhớ và Framework Javascript (Trang 165)
- **Dọn rác tự động (Garbage Collection)**: Giải phóng bộ nhớ từ các đối tượng không còn sử dụng để tránh rò rỉ bộ nhớ (memory leaks).
- **So sánh Framework**:
    - **React**: Linh hoạt, cộng đồng plugin lớn.
    - **Vue**: Sạch sẽ, trực quan, tích hợp cao.
    - **Angular**: Quy chuẩn nghiêm ngặt, phù hợp cho dự án doanh nghiệp lớn.
- **Typescript**: Là tập siêu của Javascript, bổ sung thêm hệ thống kiểu dữ liệu (typing).

---

## Kafka có thể làm mất tin nhắn không? (Trang 166 - 167)
Dù được thiết kế để tin cậy, tin nhắn vẫn có thể mất ở 3 giai đoạn:
1.  **Producer**: Nếu cấu hình `acks` và `retries` không đúng, tin nhắn có thể chưa tới được broker.
2.  **Broker**: Dữ liệu thường được flush xuống đĩa bất đồng bộ. Nếu server sập trước khi flush, dữ liệu sẽ mất. Cần cấu hình bản sao (replicas) đúng cách.
3.  **Consumer**: Sử dụng tự động commit (auto-commit) có thể xác nhận tin nhắn đã xử lý xong trước khi thực sự hoàn thành. Tốt nhất nên kết hợp commit đồng bộ và bất đồng bộ.

---

## Kiến trúc công nghệ của Netflix (Trang 170 - 171, 176 - 177)
Netflix là một "Java shop" điển hình nhưng đã tiến hóa qua nhiều giai đoạn:
- **Ngôn ngữ**: Swift/Kotlin (Mobile), React (Web), Java 17/21 (Backend). Việc chuyển từ Java 8 lên 17 giúp tăng 20% hiệu suất CPU.
- **Giao tiếp**: Sử dụng **GraphQL Federation** thay cho kiến trúc BFF (Backend-for-Frontend) cũ bằng Groovy/RxJava.
- **Hạ tầng**: ZUUL (Gateway), Eureka (Discovery), Cassandra/CockroachDB (Database), Kafka/Flink (Streaming).

---

## 6 Mô hình Tin nhắn Đám mây (Trang 174 - 175)
1.  **Asynchronous Request-Reply**: Tách biệt xử lý backend lâu dài với client (trả về mã 202 Accepted).
2.  **Publisher-Subscriber**: Hủy bỏ sự phụ thuộc giữa người gửi và người nhận.
3.  **Claim Check**: Lưu payload lớn vào database và chỉ gửi tham chiếu (reference) qua tin nhắn.
4.  **Priority Queue**: Ưu tiên xử lý các yêu cầu quan trọng trước.
5.  **Saga**: Quản lý tính nhất quán dữ liệu giữa nhiều microservices mà không dùng giao dịch phân tán (distributed transactions).
6.  **Competing Consumers**: Nhiều consumer cùng xử lý tin nhắn trên một kênh để tăng tốc độ.

---

## 8 Cấu trúc dữ liệu "quyền năng" trong Database (Trang 182)
1.  **Skiplist**: Chỉ mục trong bộ nhớ (Redis).
2.  **Hash Index**: Triển khai cấu trúc Map.
3.  **SSTable**: Bản đồ dữ liệu bất biến trên đĩa.
4.  **LSM Tree**: Kết hợp Skiplist và SSTable, tối ưu cho việc ghi tốc độ cao.
5.  **B-tree**: Giải pháp dựa trên đĩa, hiệu suất đọc/ghi ổn định.
6.  **Inverted Index**: Dùng cho tìm kiếm văn bản (Elasticsearch).
7.  **Suffix Tree**: Tìm kiếm mẫu chuỗi.
8.  **R-tree**: Tìm kiếm đa chiều (tìm hàng xóm gần nhất).

---

## 4 Trụ cột của Thiết kế Hệ thống (Trang 184 - 185)
1.  **Khả năng mở rộng (Scalability)**: Xử lý tải tăng thêm mà không giảm hiệu suất.
2.  **Tính sẵn sàng (Availability)**: Hệ thống luôn sẵn sàng phục vụ, giảm thiểu thời gian sập.
3.  **Độ tin cậy (Reliability)**: Luôn đưa ra kết quả chính xác và nhất quán.
4.  **Hiệu suất (Performance)**: Tốc độ xử lý tác vụ dưới tải đỉnh với tài nguyên hiện có.

---

## 8 Chiến lược Thu hồi Cache (Cache Eviction) (Trang 199 - 200)
1.  **LRU (Least Recently Used)**: Loại bỏ mục ít được truy cập gần đây nhất.
2.  **MRU (Most Recently Used)**: Loại bỏ mục vừa được truy cập gần đây nhất.
3.  **SLRU (Segmented LRU)**: Chia cache thành vùng thử thách và vùng bảo vệ.
4.  **LFU (Least Frequently Used)**: Loại bỏ mục có tần suất truy cập thấp nhất.
5.  **FIFO (First In First Out)**: Loại bỏ mục cũ nhất theo thứ tự hàng đợi.
6.  **TTL (Time-to-Live)**: Loại bỏ dựa trên thời gian tồn tại định sẵn.
7.  **RR (Random Replacement)**: Loại bỏ ngẫu nhiên.
8.  **Two-Tiered**: Kết hợp cache trong bộ nhớ và cache phân tán.

---

## Các phương thức HTTP phổ biến (Trang 205 - 206)
- **GET**: Lấy tài nguyên (idempotent).
- **POST**: Tạo tài nguyên mới (không idempotent).
- **PUT**: Cập nhật hoặc tạo tài nguyên (idempotent).
- **DELETE**: Xóa tài nguyên (idempotent).
- **PATCH**: Cập nhật một phần tài nguyên.
- **HEAD**: Giống GET nhưng chỉ lấy Header, không lấy nội dung.
- **OPTIONS**: Kiểm tra các tùy chọn giao tiếp cho tài nguyên.

---

## 4 Thuật toán Phân mảnh dữ liệu (Sharding) (Trang 209 - 210)
1.  **Range-Based**: Dựa trên dải giá trị (ví dụ: theo chữ cái tên khách hàng).
2.  **Hash-Based**: Dùng hàm băm trên shard key để phân phối dữ liệu đều hơn.
3.  **Consistent Hashing**: Giảm thiểu việc di chuyển dữ liệu khi thêm/bớt shard.
4.  **Virtual Bucket**: Ánh xạ dữ liệu vào các bucket ảo trước khi đưa vào shard vật lý, giúp quản lý linh hoạt hơn.

---

## 25 Công trình nghiên cứu (Papers) thay đổi thế giới máy tính (Trang 215 - 216)
Một số tên tuổi lớn:
- **Dynamo (Amazon)**: Hệ thống lưu trữ key-value sẵn sàng cao.
- **MapReduce (Google)**: Xử lý dữ liệu quy mô lớn song song.
- **Attention Is All You Need**: Kiến trúc Transformer - nền tảng của AI hiện đại (LLMs).
- **Bitcoin**: Hệ thống tiền điện tử ngang hàng.
- **Raft**: Thuật toán đồng thuận dễ hiểu hơn Paxos.

---

## IPv4 vs IPv6 (Trang 217 - 218)
- **Độ dài**: IPv4 (32-bit, ~4.3 tỷ địa chỉ), IPv6 (128-bit, vô số địa chỉ).
- **Header**: IPv6 có header đơn giản và hiệu quả hơn (40 bytes cố định), giúp xử lý gói tin nhanh hơn.
- **Chuyển đổi**: Sử dụng kỹ thuật **Dual Stack** (chạy song song cả hai giao thức) để quá trình chuyển đổi mượt mà.

---

## Thay đổi dữ liệu tức thời (CDC - Change Data Capture) (Trang 221 - 222)
CDC giúp đồng bộ dữ liệu giữa database, data lake và data warehouse theo thời gian thực:
- Công cụ (như Debezium) theo dõi **Transaction Logs** của database để bắt các thay đổi (Insert, Update, Delete).
- Các thay đổi được đẩy vào hàng đợi (Kafka) và truyền đến các hệ thống đích.
- Giúp phân tích dữ liệu và ra quyết định không bị trễ.

---

## 5 Cách cải thiện hiệu suất API (Trang 225)
1.  **Phân trang kết quả (Pagination)**: Tránh trả về tập dữ liệu quá lớn một lúc.
2.  **Ghi Log bất đồng bộ**: Đẩy log vào buffer thay vì ghi trực tiếp xuống đĩa ở mỗi yêu cầu.
3.  **Cache dữ liệu**: Sử dụng Redis để lưu dữ liệu hay truy cập.
4.  **Nén Payload**: Sử dụng gzip để giảm dung lượng truyền tải.
5.  **Connection Pooling**: Tái sử dụng các kết nối database/mạng để giảm chi phí thiết lập.
