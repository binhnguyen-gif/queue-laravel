# Tuyển tập các bài viết LinkedIn về Hệ thống và Công nghệ (2024) - Phần 2

---

## Các vấn đề với Hệ thống Cache (Trang 21 - 22)
*(Nội dung này tương tự trang 12-13, tập trung vào 4 lỗi: Thunder herd, Cache penetration, Cache breakdown, Cache crash).*

---

## Bản tóm tắt REST API (Trang 23)
Hướng dẫn này giúp bạn hiểu thế giới của các API RESTful một cách rõ ràng:
- Khám phá 6 nguyên tắc cơ bản trong thiết kế REST API.
- Thông tin về các thành phần chính: phương thức HTTP, giao thức, đánh số phiên bản (versioning).
- Tập trung vào các khía cạnh thực tế như: phân trang (pagination), lọc (filtering) và thiết kế endpoint.

---

## Top 8 Mô hình Lập trình (Trang 24 - 25)
1.  **Lập trình mệnh lệnh (Imperative Programming)**: Mô tả một chuỗi các bước làm thay đổi trạng thái chương trình (C, C++, Java).
2.  **Lập trình khai báo (Declarative Programming)**: Nhấn mạnh vào việc thể hiện logic mà không mô tả luồng điều khiển cụ thể (Lập trình hàm là một dạng phổ biến).
3.  **Lập trình hướng đối tượng (OOP)**: Xoay quanh các đối tượng đóng gói dữ liệu (thuộc tính) và hành vi (phương thức).
4.  **Lập trình hướng khía cạnh (AOP)**: Nhằm module hóa các mối quan tâm (concerns) cắt ngang nhiều phần của hệ thống (Ví dụ: AspectJ).
5.  **Lập trình hàm (Functional Programming)**: Coi tính toán là việc đánh giá các hàm toán học, ưu tiên dữ liệu bất biến (Haskell, Lisp).
6.  **Lập trình phản ứng (Reactive Programming)**: Xử lý các luồng dữ liệu bất đồng bộ và sự lan truyền thay đổi.
7.  **Lập trình tổng quát (Generic Programming)**: Tạo mã nguồn có thể tái sử dụng, độc lập với kiểu dữ liệu (Sử dụng Template/Generics).
8.  **Lập trình đồng thời (Concurrent Programming)**: Xử lý nhiều tác vụ cùng một lúc để tối ưu hiệu suất.

---

## Tổng quan về Data Pipelines (Trang 26 - 27)
Một đường dẫn dữ liệu (Data Pipeline) thường trải qua 5 giai đoạn:
1.  **Thu thập (Collect)**: Lấy dữ liệu từ các kho lưu trữ, luồng dữ liệu hoặc ứng dụng.
2.  **Nạp (Ingest)**: Tải dữ liệu vào hệ thống và tổ chức trong các hàng đợi sự kiện.
3.  **Lưu trữ (Store)**: Dữ liệu được đưa vào Data Warehouses, Data Lakes để lưu trữ bền vững.
4.  **Tính toán (Compute)**: Tổng hợp, làm sạch và xử lý dữ liệu (Batch hoặc Stream processing).
5.  **Tiêu thụ (Consume)**: Dữ liệu sẵn sàng cho các công cụ phân tích, dashboard, AI/ML.

---

## API vs SDK (Trang 28 - 29)
- **API (Giao diện lập trình ứng dụng)**: Một bộ quy tắc và giao thức cho phép các ứng dụng giao tiếp với nhau. Tập trung vào việc định nghĩa cách các thành phần tương tác (endpoints, requests, responses).
- **SDK (Bộ công cụ phát triển phần mềm)**: Một gói toàn diện gồm các công cụ, thư viện, mã mẫu và tài liệu hướng dẫn giúp nhà phát triển xây dựng ứng dụng cho một nền tảng cụ thể. SDK thường bao gồm cả API bên trong.

---

## Bản tóm tắt các dịch vụ Cloud phổ biến (Trang 30)
So sánh tên gọi dịch vụ giữa các "ông lớn": **AWS, Azure, Google Cloud, Oracle Cloud, Alibaba Cloud** cho các hạng mục:
- Máy chủ (Cloud servers).
- Cơ sở dữ liệu (Databases).
- Hàng đợi tin nhắn (Message queues).
- Cân bằng tải & DNS.
- Bảo mật & Giám sát.

---

## Giám sát Hạ tầng Cloud (Trang 31 - 32)
Các khía cạnh thiết yếu của giám sát:
- Thu thập dữ liệu (Data Collection).
- Lưu trữ & Phân tích (Storage & Analysis).
- Cảnh báo (Alerting) & Trực quan hóa (Visualization).
- Tự động hóa & Tích hợp.
- Vòng lặp phản hồi (Feedback Loops).

---

## REST API vs GraphQL (Trang 33 - 34)
- **REST**: Sử dụng các phương thức HTTP tiêu chuẩn. Ưu điểm là đơn giản, dễ cache, nhưng nhược điểm là có thể phải gọi nhiều endpoint để lấy đủ dữ liệu (over-fetching/under-fetching).
- **GraphQL**: Cung cấp duy nhất một endpoint. Khách hàng (client) có thể yêu cầu chính xác dữ liệu mình cần. Hỗ trợ Mutations và Subscriptions. Tuy nhiên, nó chuyển độ phức tạp sang phía client và việc cache khó khăn hơn.

---

## Các trường hợp sử dụng Bộ cân bằng tải (Load Balancer) (Trang 35 - 36)
1.  **Phân phối lưu lượng (Traffic Distribution)**: Chia đều tải cho nhiều server.
2.  **Tính sẵn sàng cao (High Availability)**: Chuyển hướng khỏi các server bị lỗi.
3.  **Chấm dứt SSL (SSL Termination)**: Giải mã SSL tại Load Balancer để giảm tải cho server backend.
4.  **Duy trì phiên (Session Persistence)**: Đảm bảo các yêu cầu của một người dùng luôn được gửi đến cùng một server.
5.  **Khả năng mở rộng (Scalability)**: Dễ dàng thêm server mới vào nhóm.
6.  **Giám sát sức khỏe (Health Monitoring)**: Liên tục kiểm tra trạng thái của các server.

---

## Các trường hợp sử dụng Firewall (Tường lửa) (Trang 37 - 38)
- Quy tắc dựa trên cổng (Port-based).
- Lọc địa chỉ IP (IP Filtering).
- Quy tắc dựa trên giao thức (TCP, UDP, ICMP).
- Quy tắc dựa trên thời gian (Time-based).
- Kiểm tra trạng thái (Stateful Inspection).
- Quy tắc dựa trên ứng dụng (Application-level).

---

## Các loại Bộ nhớ (Trang 39 - 40)
Hệ thống phân cấp bộ nhớ giúp cân bằng giữa chi phí và tốc độ truy cập:
1.  **Registers**: Nhỏ, siêu nhanh, nằm trong CPU.
2.  **Caches**: RAM nhỏ, tốc độ cao nằm gần CPU (L1, L2, L3).
3.  **Main Memory (RAM)**: Lưu trữ chính cho các chương trình đang chạy.
4.  **SSD/HDD**: Lưu trữ bền vững (SSD nhanh hơn, HDD dung lượng lớn hơn).
5.  **Remote Storage**: Lưu trữ từ xa, truy cập qua mạng.

---

## C++, Java, Python hoạt động như thế nào? (Trang 41)
- **Ngôn ngữ biên dịch (Compiled)**: Mã nguồn được dịch trực tiếp thành mã máy (C, C++, Go). Chạy nhanh nhất.
- **Ngôn ngữ Bytecode**: Dịch thành mã trung gian (bytecode), sau đó chạy trên máy ảo (JVM). Có trình biên dịch JIT để tăng tốc (Java, C#).
- **Ngôn ngữ thông dịch (Interpreted)**: Được trình thông dịch thực thi trực tiếp lúc runtime (Python, Javascript). Thường chậm hơn ngôn ngữ biên dịch.

---

## 6 Thuật toán Cân bằng tải phổ biến (Trang 42 - 43)
- **Thuật toán tĩnh**:
    1.  **Round robin**: Luân phiên theo thứ tự.
    2.  **Sticky round-robin**: Gắn chặt người dùng với một instance.
    3.  **Weighted round-robin**: Ưu tiên server có cấu hình mạnh hơn (trọng số cao).
    4.  **Hash**: Dựa trên IP hoặc URL.
- **Thuật toán động**:
    5.  **Least connections**: Gửi đến server đang có ít kết nối nhất.
    6.  **Least response time**: Gửi đến server phản hồi nhanh nhất.

---

## Kiến trúc hệ thống giống ChatGPT (Trang 46 - 47)
Quy trình gồm 2 phần chính:
1.  **Huấn luyện (Training)**:
    - **Pre-training**: Huấn luyện trên lượng dữ liệu internet khổng lồ để dự đoán từ tiếp theo.
    - **Fine-tuning**: Tinh chỉnh qua 3 bước: Học có giám sát từ câu hỏi/trả lời mẫu; Huấn luyện mô hình phần thưởng (Reward Model); Học tăng cường (Reinforcement Learning - PPO) để tăng độ chính xác.
2.  **Xử lý câu hỏi (Answer a prompt)**: Đi qua các lớp kiểm duyệt nội dung (Content Moderation) trước và sau khi mô hình GPT tạo ra câu trả lời để đảm bảo an toàn và không thiên kiến.

---

## Chiến lược Phục hồi sau thảm họa (Disaster Recovery) (Trang 50 - 51)
Hai chỉ số then chốt: **RTO** (Thời gian tối đa hệ thống có thể ngoại tuyến) và **RPO** (Lượng dữ liệu tối đa có thể chấp nhận bị mất).
1.  **Backup and Restore**: Sao lưu định kỳ. RTO/RPO tính bằng giờ/ngày.
2.  **Pilot Light**: Giữ các thành phần cốt lõi ở trạng thái sẵn sàng kích hoạt. RTO tính bằng phút/giờ.
3.  **Warm Standby**: Duy trì môi trường bán hoạt động với dữ liệu được đồng bộ liên tục.
4.  **Hot Site / Multi-Site**: Môi trường bản sao hoạt động song song. RTO/RPO gần như bằng 0.

---

## Các loại kiểm thử API (Trang 54 - 55)
1.  **Smoke Testing**: Kiểm tra cơ bản xem API có hoạt động không.
2.  **Functional Testing**: Kiểm tra tính năng so với yêu cầu.
3.  **Integration Testing**: Kiểm tra sự phối hợp giữa các API.
4.  **Regression Testing**: Đảm bảo tính năng mới không làm hỏng tính năng cũ.
5.  **Load/Stress Testing**: Kiểm tra hiệu suất dưới tải trọng lớn.
6.  **Security Testing**: Kiểm tra các lỗ hổng bảo mật.
7.  **UI Testing**: Kiểm tra tương tác giữa giao diện và API.
8.  **Fuzz Testing**: Nhập dữ liệu không hợp lệ để tìm lỗ hổng.
