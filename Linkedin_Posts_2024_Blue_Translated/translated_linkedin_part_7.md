# Tuyển tập các bài viết LinkedIn về Hệ thống và Công nghệ (2024) - Phần 7

---

## Phân biệt các loại Khóa (Locks) trong Cơ sở dữ liệu (Trang 281 - 282)
Khóa là cơ chế ngăn chặn truy cập đồng thời để đảm bảo tính nhất quán dữ liệu:
1.  **Shared Lock (Khóa chia sẻ - S)**: Cho phép nhiều giao dịch cùng đọc nhưng không được sửa.
2.  **Exclusive Lock (Khóa độc quyền - X)**: Cho phép đọc và sửa. Không cho phép bất kỳ khóa nào khác tồn tại song song.
3.  **Update Lock (Khóa cập nhật - U)**: Ngăn chặn deadlock khi một giao dịch có ý định cập nhật tài nguyên.
4.  **Schema Lock**: Bảo vệ cấu trúc của đối tượng database.
5.  **Row-Level Lock**: Khóa một dòng cụ thể, cho phép các dòng khác được truy cập đồng thời.
6.  **Table-Level Lock**: Khóa toàn bộ bảng. Đơn giản nhưng giảm khả năng xử lý đồng thời (concurrency).

---

## 6 Kỹ thuật Phân trang (Pagination) trong Thiết kế API (Trang 283 - 284)
1.  **Offset-based**: Dùng `offset` và `limit`. Đơn giản nhưng chậm khi offset lớn.
2.  **Cursor-based**: Dùng một con trỏ (thường là ID duy nhất) làm mốc. Hiệu quả cho dữ liệu lớn.
3.  **Page-based**: Dùng số trang và kích thước trang. Dễ dùng nhưng có vấn đề hiệu suất giống offset-based.
4.  **Keyset-based**: Dùng một key (như ID đã index) để lọc. Tránh được vấn đề quét dòng cũ.
5.  **Time-based**: Dùng mốc thời gian. Hữu ích cho dữ liệu sắp xếp theo thời gian (như feed mạng xã hội).
6.  **Hybrid**: Kết hợp nhiều phương pháp (ví dụ: Cursor + Time-based) để tối ưu hóa.

---

## Thanh toán QR Code hoạt động như thế nào? (Trang 287 - 288)
Quy trình gồm 2 giai đoạn chính:
- **Người bán tạo mã**: Máy tính người bán gửi Order ID & Số tiền đến PSP (Nhà cung cấp dịch vụ thanh toán) -> PSP tạo URL mã QR và trả về -> Hiển thị mã QR tại quầy.
- **Người mua thanh toán**: Người mua quét mã qua ứng dụng ví điện tử -> Xác nhận thanh toán -> Ví điện tử báo cho PSP -> PSP xác nhận và báo cho cả người mua và người bán.

---

## Cách Figma mở rộng Postgres lên gấp 100 lần (Trang 291 - 292)
Với 3 triệu người dùng hàng tháng, Figma đã mở rộng DB theo các bước:
1.  **Mở rộng theo chiều dọc (Vertical Scaling)**: Nâng cấp lên instance RDS lớn nhất, thêm bản sao đọc (read replicas) và dùng **PgBouncer** để quản lý kết nối.
2.  **Phân vùng theo chiều dọc (Vertical Partitioning)**: Tách các bảng lưu lượng cao (như "Files", "Organizations") sang các database riêng biệt.
3.  **Phân vùng theo chiều ngang (Horizontal Partitioning)**: Khi các bảng vượt quá hàng tỷ dòng, Figma chia nhỏ bảng ra nhiều DB vật lý và xây dựng dịch vụ **DBProxy** để định tuyến truy vấn.

---

## Kiến trúc Kubernetes (k8s) 101 (Trang 298 - 299)
Hệ thống điều phối container gồm:
- **Control Plane (Bộ não)**:
    - **API Server**: Trung tâm giao tiếp của mọi thành phần.
    - **Scheduler**: Phân bổ workload cho các Pod.
    - **Controller Manager**: Chạy các bộ điều khiển (Node, Job...).
    - **etcd**: Kho lưu trữ key-value cho toàn bộ dữ liệu cluster.
- **Nodes (Công nhân)**:
    - **Pods**: Đơn vị nhỏ nhất, chứa một hoặc nhiều container.
    - **Kubelet**: Agent đảm bảo container chạy đúng trong Pod.
    - **Kube Proxy**: Quản lý mạng và định tuyến lưu lượng đến đúng container.

---

## Các mô hình vòng đời phát triển phần mềm (SDLC) (Trang 303 - 304)
1.  **Waterfall (Thác nước)**: Tuyến tính, tuần tự. Khó thay đổi khi đã bắt đầu.
2.  **Agile**: Phát triển theo các chu kỳ ngắn (sprints). Linh hoạt, thích ứng nhanh.
3.  **V-Model**: Mở rộng của Waterfall, mỗi bước phát triển đi kèm một bước kiểm thử tương ứng.
4.  **Iterative (Lặp)**: Xây dựng hệ thống dần dần qua từng phiên bản.
5.  **Spiral (Xoắn ốc)**: Tập trung vào phân tích rủi ro trong từng chu kỳ.
6.  **RAD (Phát triển ứng dụng nhanh)**: Tập trung vào tạo nguyên mẫu (prototyping) và phản hồi nhanh.

---

## Các con số độ trễ (Latency) cần biết (Trang 308 - 309)
- **Truy cập RAM**: ~100 ns.
- **Gửi 1KB qua mạng 1Gbps**: ~10 us.
- **Đọc từ ổ SSD**: ~100 us.
- **Thao tác ghi Database**: ~1 ms (Postgres commit).
- **Gửi gói tin từ Mỹ sang Hà Lan và ngược lại**: ~100 ms.
- **Chu kỳ Refresh/Retry hệ thống giám sát**: 1 - 10 s.

---

## Cách Discord lưu trữ hàng nghìn tỷ tin nhắn (Trang 326 - 327)
Sự tiến hóa của Database tại Discord:
- **MongoDB**: Dùng đầu tiên (2015) nhưng nhanh chóng cạn kiệt RAM khi đạt 100 triệu tin nhắn.
- **Cassandra**: Chứa được hàng nghìn tỷ tin nhắn nhưng gặp vấn đề về độ trễ không ổn định do dừng dọn rác (GC pauses) và compaction quá nặng.
- **ScyllaDB**: Cơ sở dữ liệu tương thích Cassandra nhưng viết bằng C++. Kết hợp với dịch vụ dữ liệu bằng **Rust** giúp giảm độ trễ đọc p99 từ 40-125ms xuống còn 15ms.

---

## 6 Nguyên tắc thiết kế hệ thống Chống chịu lỗi (Fault-Tolerant) (Trang 330 - 331)
1.  **Replication (Sao chép)**: Tạo nhiều bản sao dữ liệu/dịch vụ ở các node khác nhau.
2.  **Redundancy (Dư thừa)**: Có các thành phần dự phòng sẵn sàng thay thế khi lỗi.
3.  **Load Balancing**: Phân phối tải để không có node nào trở thành điểm gây lỗi duy nhất (SPOF).
4.  **Failover Mechanisms**: Tự động chuyển sang hệ thống dự phòng khi hệ thống chính sập.
5.  **Graceful Degradation (Suy giảm có kiểm soát)**: Hệ thống vẫn hoạt động với chức năng tối thiểu thay vì sập hoàn toàn.
6.  **Monitoring & Alerting**: Theo dõi sức khỏe hệ thống và cảnh báo ngay khi có bất thường.

---

## 10 Đánh đổi (Trade-offs) trong Thiết kế Hệ thống (Trang 332)
1.  **Mở rộng Dọc vs Ngang**: Thêm tài nguyên cho server cũ hay thêm server mới.
2.  **SQL vs NoSQL**: Cấu trúc chặt chẽ vs Schema linh hoạt.
3.  **Xử lý theo lô (Batch) vs Luồng (Stream)**: Xử lý hàng loạt sau một thời gian vs Xử lý ngay lập tức theo thời gian thực.
4.  **Chuẩn hóa (Normalization) vs Phi chuẩn hóa (Denormalization)**: Tiết kiệm không gian lưu trữ vs Tăng tốc độ truy vấn.
