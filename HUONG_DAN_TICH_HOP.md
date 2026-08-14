# 📖 HƯỚNG DẪN CHI TIẾT TÍCH HỢP GOOGLE SHEETS VỚI WEB APP QUẢN LÝ LỚP

Hệ thống **Quản lý lớp — Thầy Hoàng Nam** là một ứng dụng Web đơn trang (SPA) sử dụng **Google Sheets** làm cơ sở dữ liệu lưu trữ phía Backend thông qua **Google Apps Script Web App API**.

Tài liệu này sẽ hướng dẫn bạn từng bước từ lúc khởi tạo bảng tính Google Sheet cho đến khi kết nối thành công và vận hành ứng dụng.

---

## 📌 MỤC LỤC
1. [Chuẩn bị & Kiến trúc Hệ thống](#1-chuẩn-bị--kiến-trúc-hệ-thống)
2. [Hướng dẫn Thiết lập Google Apps Script (Backend)](#2-hướng-dẫn-thiết-lập-google-apps-script-backend)
3. [Hướng dẫn Triển khai Web App (Deploy)](#3-hướng-dẫn-triển-khai-web-app-deploy)
4. [Hướng dẫn Kết nối trên Giao diện Web (Frontend)](#4-hướng-dẫn-kết-nối-trên-giao-diện-web-frontend)
5. [Mã Chỉnh Sửa (writeKey) & Cách Tự Đổi Mật Khẩu](#5-mã-chỉnh-sửa-writekey--cách-tự-đổi-mật-khẩu)
6. [Cấu trúc Bảng dữ liệu Google Sheet](#6-cấu-trúc-bảng-dữ-liệu-google-sheet)
7. [Xử lý Sự cố & Câu hỏi Thường gặp (Troubleshooting)](#7-xử-lý-sự-cố--câu-hỏi-thường-gặp-troubleshooting)

---

## 1. CHUẨN BỊ & KIẾN TRÚC HỆ THỐNG

### Các tệp tin trong dự án:
- `index.html`: Giao diện người dùng (Dashboard, Học sinh, Sổ điểm, Báo cáo, Modal cài đặt).
- `styles.css`: Hệ thống giao diện hiện đại (Be Vietnam Pro font, Responsive, Theme màu sáng).
- `app.js`: Logic quản lý dữ liệu, đồng bộ thời gian thực, xử lý tính toán và gọi API.
- `ma.gs`: Mã nguồn Google Apps Script (Backend xử lý dữ liệu Google Sheet).

### Sơ đồ luồng hoạt động:
```
[Trình duyệt Web (index.html + app.js)]
         │
         ├── (1) HTTP GET  ?action=bootstrap  ──►  [Google Apps Script (ma.gs)]
         │                                                      │
         ├── (2) HTTP POST (lưu/sửa/xóa + writeKey) ────────────┤
         │                                                      ▼
         └──◄────── Trả về dữ liệu JSON ─────────────── [Google Sheet Bảng tính]
```

---

## 2. HƯỚNG DẪN THIẾT LẬP GOOGLE APPS SCRIPT (BACKEND)

### 🔹 Bước 2.1: Tạo Google Sheet mới
1. Truy cập vào [Google Sheets](https://sheets.google.com).
2. Nhấp vào **Tạo bảng tính mới** (+ Blank spreadsheet).
3. Đặt tên cho Bảng tính (Ví dụ: `Sổ Điểm Lớp Thầy Nam`).

### 🔹 Bước 2.2: Mở Apps Script Editor
1. Trên thanh Menu của Google Sheet, chọn **Tiện ích mở rộng** (*Extensions*) ➔ **Apps Script**.
2. Một trang quản lý mã nguồn Google Apps Script sẽ mở ra.

### 🔹 Bước 2.3: Dán Mã Nguồn `ma.gs`
1. Xóa toàn bộ nội dung mã mặc định trong tệp `Code.gs`.
2. Mở tệp `ma.gs` trong dự án của bạn, **sao chép toàn bộ nội dung** và dán vào cửa sổ Apps Script.
3. Nhấn biểu tượng 💾 **Lưu dự án** (*Ctrl + S*).

### 🔹 Bước 2.4: Chạy hàm `setup` khởi tạo dữ liệu ban đầu
1. Trên thanh công cụ phía trên của Apps Script, chọn hàm **`setup`** từ menu xổ xuống.
2. Nhấn nút **Chạy** (*Run*).
3. **Cấp quyền ủy quyền (Authorization)**:
   - Khi hộp thoại yêu cầu cấp quyền xuất hiện ➔ Chọn **Xem lại quyền** (*Review permissions*).
   - Chọn tài khoản Google của bạn.
   - Nhấn vào chữ **Nâng cao** (*Advanced*) ➔ Chọn **Đi tới Dự án không tên (không an toàn)**.
   - Nhấn **Cho phép** (*Allow*).
4. **Kiểm tra kết quả**: Quay lại tab Google Sheet, bạn sẽ thấy hệ thống tự động khởi tạo 2 trang tính:
   - `QuanLyDiem`: Chứa sẵn cột tiêu đề và dữ liệu mẫu 2 lớp 10A4, 10A3.
   - `CaiDat`: Chứa thông tin tên giáo viên và lớp mặc định.

---

## 3. HƯỚNG DẪN TRIỂN KHAI WEB APP (DEPLOY)

Để ứng dụng Web có thể gửi và nhận dữ liệu từ Google Sheet, bạn cần xuất bản script này thành một **Web App**:

1. Tại cửa sổ Apps Script, nhấn nút **Triển khai** (*Deploy*) ở góc trên bên phải ➔ Chọn **Triển khai mới** (*New deployment*).
2. Nhấn vào biểu tượng bánh răng ⚙️ bên cạnh "Select type" ➔ Chọn **Ứng dụng web** (*Web app*).
3. Cấu hình các mục như sau:
   - **Mô tả** (*Description*): `API Quản lý điểm v1`
   - **Thực thi dưới dạng** (*Execute as*): **Tôi** (*Me - địa chỉ email Google của bạn*). ⚠️ *Rất quan trọng!*
   - **Ai có quyền truy cập** (*Who has access*): **Bất kỳ ai** (*Anyone*). ⚠️ *Rất quan trọng để tránh lỗi phân quyền/CORS.*
4. Nhấn nút **Triển khai** (*Deploy*).
5. **Sao chép URL Ứng dụng web**: Sau khi triển khai xong, Google sẽ cung cấp cho bạn một đường link Web App có dạng:
   `https://script.google.com/macros/s/AKfycb.../exec`
   *(Hãy lưu lại đường link này để dùng ở Bước 4).*

---

## 4. HƯỚNG DẪN KẾT NỐI TRÊN GIAO DIỆN WEB (FRONTEND)

1. Mở trang Web ứng dụng (`index.html`) trên trình duyệt.
2. Tại thanh điều hướng Sidebar bên trái, nhấn nút **⚙️ Cài đặt**.
3. Điền các thông tin trong Modal Cài đặt:
   - **Tên giáo viên**: Nhập tên của bạn (Ví dụ: `Hoàng Nam`).
   - **Tên lớp mặc định**: Nhập tên lớp (Ví dụ: `10A4`).
   - **URL Web App Google Apps Script**: Dán đường link URL copy ở Bước 3.
   - **Mã chỉnh sửa**: Nhập `QLL-HN-84P7-M2X9` (Xem mục 5 bên dưới để biết thêm chi tiết).
4. Nhấn nút **Thử kết nối**:
   - Khi dòng thông báo hiển thị màu xanh: `✓ Kết nối thành công với Google Apps Script!`, nghĩa là tích hợp đã hoàn tất.
5. Nhấn **Lưu cài đặt**.
6. Đèn trạng thái đồng bộ (**Sync Orb**) ở góc dưới bên trái sẽ chuyển sang **Màu xanh sáng** báo hiệu dữ liệu đã được kết nối với Google Sheet.

---

## 5. MÃ CHỈNH SỬA (WRITEKEY) & CÁCH TỰ ĐỔI MẬT KHẨU

### 🔑 Mã chỉnh sửa mặc định:
Mã chỉnh sửa được khai báo tại **Dòng 5** trong tệp `ma.gs`:
```javascript
const WRITE_KEY = 'QLL-HN-84P7-M2X9';
```

### 🔒 Tự đổi Mã chỉnh sửa bí mật của riêng bạn:
Để tránh trường hợp người khác có đường link Web App của bạn tự ý chỉnh sửa hay xóa dữ liệu học sinh, bạn nên đổi mã này:

1. Mở trình chỉnh sửa **Google Apps Script** (`ma.gs`).
2. Sửa dòng 5 thành chuỗi mật khẩu bí mật của bạn:
   ```javascript
   const WRITE_KEY = 'MatKhauBaoMatCuaToi2026';
   ```
3. Nhấn **Lưu** 💾 (`Ctrl + S`).
4. **Cập nhật lại phiên bản triển khai (BẮT BUỘC)**:
   - Chọn **Triển khai** (*Deploy*) ➔ **Quản lý các bản triển khai** (*Manage deployments*).
   - Nhấn biểu tượng cây bút ✏️ (*Chỉnh sửa*).
   - Tại mục **Phiên bản** (*Version*), chọn **Phiên bản mới** (*New version*).
   - Nhấn **Triển khai** (*Deploy*).
5. Mở Web App ➔ Vào **⚙️ Cài đặt** ➔ Nhập mã mới `MatKhauBaoMatCuaToi2026` ➔ Nhấn **Lưu cài đặt**.

---

## 6. CẤU TRÚC BẢNG DỮ LIỆU GOOGLE SHEET

Google Sheet sử dụng trang tính `QuanLyDiem` gồm 10 cột dữ liệu chuẩn:

| Cột | Tên cột (Header) | Kiểu dữ liệu | Diễn giải |
| :---: | :--- | :---: | :--- |
| **A** | `STT` | Số nguyên | Số thứ tự duy nhất của học sinh (ID) |
| **B** | `Họ tên` | Chuỗi (Text) | Họ và tên đầy đủ |
| **C** | `Lớp` | Chuỗi (Text) | Tên lớp (Ví dụ: 10A4, 10A3) |
| **D** | `Số lần gọi tên` | Số nguyên | Tổng số lần phát biểu / gọi tên trong tiết |
| **E** | `Điểm cộng` | Số nguyên | Tổng số điểm cộng tích lũy |
| **F** | `Số lần vi phạm` | Số nguyên | Tổng số lần vi phạm nề nếp |
| **G** | `TX1` | Số thực (0 - 10) | Điểm thường xuyên cột 1 |
| **H** | `TX2` | Số thực (0 - 10) | Điểm thường xuyên cột 2 |
| **I** | `TX3` | Số thực (0 - 10) | Điểm thường xuyên cột 3 |
| **J** | `TX4` | Số thực (0 - 10) | Điểm thường xuyên cột 4 |

---

## 7. XỬ LÝ SỰ CỐ & CÂU HỎI THƯỜNG GẶP (TROUBLESHOOTING)

### ❓ Lỗi 1: Đèn báo "Mất kết nối" hoặc thông báo "Không kết nối được"
- **Nguyên nhân 1**: Chọn sai quyền khi Triển khai Web App.
  - *Khắc phục*: Kiểm tra lại mục "Who has access" khi Deploy đã được chọn là **Anyone** chưa.
- **Nguyên nhân 2**: Đường link URL Web App bị dán thiếu hoặc sai ký tự.
  - *Khắc phục*: Copy lại toàn bộ link có đuôi `/exec`.

### ❓ Lỗi 2: "Không có quyền chỉnh sửa" khi Lưu/Xóa học sinh
- **Nguyên nhân**: Ô "Mã chỉnh sửa" nhập trên Web không khớp với `WRITE_KEY` khai báo ở Dòng 5 trong `ma.gs`.
  - *Khắc phục*: Kiểm tra chính xác mã trong `ma.gs` và nhập lại trong mục **⚙️ Cài đặt**.

### ❓ Lỗi 3: Đã sửa code trong `ma.gs` nhưng trên Web không có hiệu lực
- **Nguyên nhân**: Khi sửa code trong Apps Script, bạn chưa cập nhật phiên bản triển khai.
  - *Khắc phục*: Mỗi khi sửa `ma.gs`, bạn bắt buộc phải chọn **Deploy** ➔ **Manage deployments** ➔ Sửa bản hiện tại ➔ Chọn **New version** ➔ Nhấn **Deploy**.

---
*Tài liệu hướng dẫn được tạo tự động cho hệ thống Quản lý lớp — Thầy Hoàng Nam.*
