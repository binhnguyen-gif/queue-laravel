# 🌌 Antigravity Standard: Technical Translation Guide

Hướng dẫn này thiết lập quy trình chuẩn để chuyển ngữ các tài liệu kỹ thuật phức tạp (Sách, Documentation, Whitepapers) sang Tiếng Việt với chất lượng cao nhất, bảo toàn giá trị chuyên môn và cấu trúc hệ thống.

---

## 🛠 Bước 1: Trích xuất Dữ liệu (Pre-processing)

Trước khi dịch, dữ liệu cần được chuyển đổi sang định dạng văn bản sạch (Markdown hoặc Plain Text).

> [!IMPORTANT]
> Sử dụng các thư viện như `pdfjs-dist` (Node.js) để trích xuất văn bản từ PDF. Điều này giúp giữ nguyên thứ tự dòng và cấu trúc phân trang, tránh làm xáo trộn các khối mã nguồn (code blocks).

**Cấu trúc file nguồn lý tưởng:**
```markdown
--- Page X ---
[Nội dung văn bản]
```

---

## ✍️ Bước 2: Cấu trúc Prompt Dịch thuật (The Master Prompt)

Sử dụng Prompt sau để thiết lập tư duy cho AI. Hãy điều chỉnh phần `[Framework/Công nghệ]` cho phù hợp với tài liệu của bạn.

> [!TIP]
> **System Prompt:**
> "Bạn là một chuyên gia dịch thuật kỹ thuật cao cấp, am hiểu sâu sắc về **[Laravel/PHP]**. 
> Nhiệm vụ của bạn là dịch tài liệu sau sang Tiếng Việt với các tiêu chuẩn:
> 1. **Thuật ngữ chuyên môn:** Giữ nguyên các từ khóa gốc như *Worker, Job, Payload, Middleware...* để đảm bảo tính kỹ thuật.
> 2. **Khối Code:** Tuyệt đối giữ nguyên 100%, không dịch nội dung trong code.
> 3. **Văn phong:** Chuyên nghiệp, gãy gọn, dịch thoát ý theo ngữ cảnh lập trình thay vì dịch từng chữ (word-by-word).
> 4. **Cấu trúc:** Giữ nguyên định dạng Markdown (Headers, Bold, Lists)."

---

## 📦 Bước 3: Quản lý Dự án Lớn (Chunking Strategy)

Đối với tài liệu hàng trăm trang, **KHÔNG BAO GIỜ** dịch tất cả trong một lần.

| Quy tắc | Hành động |
| :--- | :--- |
| **Chia nhỏ (Chunking)** | Chia tài liệu thành các phần (Part) từ 10-15 trang. |
| **Nhất quán (Consistency)** | Yêu cầu AI ghi nhớ danh sách thuật ngữ (Glossary) đã dùng ở các phần trước. |
| **Theo dõi (Tracking)** | Sử dụng file `task.md` để đánh dấu các phần đã hoàn thành. |

---

## 🛡 Bước 4: Kiểm soát Chất lượng (Quality Control)

Sau khi dịch xong mỗi phần, hãy kiểm tra theo checklist sau:

> [!CHECKLIST]
> - [ ] Các khối code có bị dịch nhầm không? (Thường gặp lỗi dịch comment trong code).
> - [ ] Các liên kết (links) và định dạng bảng có hiển thị đúng không?
> - [ ] Thuật ngữ giữa Part A và Part B có thống nhất không?
> - [ ] Các cảnh báo quan trọng (Warning/Note) trong bản gốc có được làm nổi bật không?

---

## 🎨 Trình bày Bản dịch (Aesthetic Standards)

Một bản dịch chuẩn Antigravity không chỉ đúng mà còn phải **ĐẸP**:
- Sử dụng **GitHub Alerts** (`> [!NOTE]`, `> [!WARNING]`) để làm nổi bật các lưu ý của tác giả.
- Sử dụng **Bảng (Tables)** để so sánh các tham số hoặc tính năng.
- Sử dụng **Mermaid Diagrams** (nếu cần) để minh họa luồng xử lý của hệ thống.

---

> [!CAUTION]
> Luôn kiểm tra giá trị `retry_after` và `timeout` trong các ví dụ cấu hình hàng đợi. Bản dịch phải phản ánh đúng logic kỹ thuật của tác giả để tránh gây hiểu lầm cho người vận hành hệ thống.

---
*Tài liệu này được soạn thảo bởi **Antigravity AI**.*
