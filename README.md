# Demo Cửa Hàng Hoa Tươi Hoa Xinh

Ứng dụng web demo quản lý và đặt mua hoa tươi **Hoa Xinh** viết bằng HTML5, CSS3 và JavaScript thuần (ES6+), chạy trực tiếp trên trình duyệt thông qua máy chủ tĩnh cục bộ (`HTTP Server`) và đồng bộ dữ liệu thời gian thực giữa các vai trò qua `localStorage` / `sessionStorage`.

---

## 1. Cấu trúc thư mục dự án

```text
flowershop/
├── assets/
│   └── images/                  # Hình ảnh nhận diện thương hiệu header & footer
├── css/
│   ├── styles.css               # Giao diện dùng chung, sản phẩm, đơn hàng, đánh giá, quản trị
│   ├── cart.css                 # Giao diện quản lý giỏ hàng & cảnh báo tồn kho
│   └── checkout.css             # Giao diện đặt hàng, khuyến mãi, định vị phí ship & MoMo
├── data/
│   ├── accounts.json            # Danh sách tài khoản mẫu theo từng vai trò
│   ├── flowers.json             # Danh mục hoa tươi, phụ kiện, tồn kho & trạng thái kinh doanh
│   └── promotions.json          # Bảng chương trình khuyến mãi
├── js/
│   └── app.js                   # Toàn bộ xử lý đăng nhập, giỏ hàng, đặt hàng, giao hàng, đánh giá
├── pages/
│   ├── customer/                # Trang khách hàng (Sản phẩm, Giỏ hàng, Đặt hàng, Đơn hàng, Đánh giá...)
│   ├── delivery/                # Trang nhân viên giao hàng (Chờ nhận giao, Đang giao & COD, Lịch sử)
│   ├── owner/                   # Trang chủ cửa hàng (Danh mục, Khuyến mãi, Người dùng, Thống kê...)
│   ├── sales/                   # Trang nhân viên bán hàng (Đơn mới, Xác nhận, Hóa đơn, Bàn giao ship...)
│   ├── support/                 # Trang nhân viên CSKH
│   ├── warehouse/               # Trang nhân viên kho
│   └── dashboard.html           # Bảng điều khiển chung cho các vai trò nội bộ
├── home.html                    # Trang chủ giới thiệu cửa hàng
└── index.html                   # Trang đăng nhập & khôi phục mật khẩu OTP
```

---

## 2. Hướng dẫn chạy local

Mở terminal tại thư mục dự án và chạy một trong hai lệnh máy chủ tĩnh dưới đây (để trình duyệt tải được các tệp JSON trong `data/`):

```bash
# Cách 1: Dùng Python
python -m http.server 8000

# Cách 2: Dùng Node.js
npx serve -l 8000 .
```

Sau đó mở trình duyệt tại:
- Trang đăng nhập: [http://localhost:8000](http://localhost:8000)
- Trang chủ công khai: [http://localhost:8000/home.html](http://localhost:8000/home.html)

### Lệnh làm mới / xóa dữ liệu trong DevTools Console (F12)

Lần đầu mở ứng dụng, hệ thống tự động nạp bộ dữ liệu mẫu chuẩn hóa **`2026-complete-demo-v4`**. Khi đã kiểm thử xong và muốn dựng lại bộ dữ liệu mẫu `complete v4` ban đầu hoặc xóa trắng dữ liệu, nhấn **`F12` → chọn tab `Console`** trên trình duyệt và chạy lệnh tương ứng:

```js
// 1. Khôi phục toàn bộ giỏ hàng, đơn hàng, đánh giá, tồn kho về bản mẫu complete v4 ban đầu:
resetDemoData();

// 2. Xóa sạch toàn bộ dữ liệu (đơn hàng, đánh giá, giỏ hàng, địa chỉ lưu) để test trên dữ liệu trống:
clearDemoData();
```

---

## 3. Danh sách tài khoản kiểm thử

Tất cả các tài khoản mặc định dùng chung mật khẩu: **`hoaxinh123`**

| Vai trò | Số điện thoại | Họ và tên | Mục đích kiểm thử chính |
| :--- | :--- | :--- | :--- |
| **Khách hàng 1 (Chính)** | `0901234562` | Lê Ngọc Minh Anh | Kiểm thử đầy đủ **Giỏ hàng đặc biệt** (vượt tồn kho, ngừng kinh doanh), **Theo dõi đơn hàng** đủ trạng thái và **Đánh giá 24h / Sửa 15 ngày** |
| **Khách hàng 2** | `0901234567` | Trần Hoàng Nam | Giỏ hàng hợp lệ sẵn (`286.000 ₫`) để kiểm thử ngay **Đặt hàng**, **Khuyến mãi**, **Định vị phí ship** & **MoMo / COD** |
| **Nhân viên giao hàng** | `0901234566` | Nguyễn Minh Khôi | Nhận đơn giao tận nơi, xác nhận thu hộ COD / đối chiếu MoMo, hoàn tất giao hàng để mở quyền đánh giá cho khách |
| **Nhân viên bán hàng** | `0901234563` | Phạm Thanh Thảo | Xác nhận đơn mới, bàn giao đơn cho nhân viên giao hàng, xử lý đơn nhận tại cửa hàng, xem bảng hóa đơn |
| **Chủ cửa hàng** | `0901234561` | Nguyễn Thị Minh Thư | Quản lý bảng chương trình khuyến mãi (đồng bộ trực tiếp sang trang Đặt hàng), danh mục và thống kê |
| **Nhân viên CSKH** | `0901234564` | Võ Hoàng Yến | Tra cứu đơn hàng, phản hồi liên hệ & đánh giá |
| **Nhân viên kho** | `0901234565` | Đặng Quốc Huy | Theo dõi nhập kho, tồn kho và hao hụt hoa tươi |

---

## 4. Kịch bản kiểm thử chi tiết các chức năng đã xây dựng

### 4.1. Quản lý giỏ hàng & các trường hợp tồn kho / ngừng kinh doanh
Đăng nhập tài khoản **`0901234562`** (`hoaxinh123`) → Mở **Giỏ hàng**:
- **Sản phẩm hợp lệ:** `Hoa hồng đỏ` (6 cành / tồn 120) và `Giấy gói hoa hồng phấn` (2 tờ / tồn 60).
- **Sản phẩm vượt số lượng tồn kho hiện tại:** `Tulip hồng` ban đầu có **9 cành** trong giỏ trong khi tồn kho thực tế chỉ còn **5 cành** → Ngay khi mở trang Giỏ hàng (hoặc khi khách gõ số lớn hơn tồn kho), hệ thống **tự động cập nhật đưa số lượng về mức tối đa tồn kho hiện tại (`5 cành`)** và hiển thị thông báo thích hợp cho khách hàng.
- **Sản phẩm đã ngừng kinh doanh:** `Mẫu đơn kem hồng` hiển thị nhãn `Đã ngừng kinh doanh`, khóa tăng giảm số lượng và ẩn khỏi danh sách bán ngoài cửa hàng.
- **Chặn đặt hàng khi giỏ chưa hợp lệ:** Bấm **Đặt hàng** khi chưa xử lý 2 mặt hàng trên sẽ hiển thị thông báo nhắc kiểm tra lại.
- **Xóa từng dòng / xóa đã chọn / xóa toàn bộ:** Bấm xóa sẽ mở hộp thoại xác nhận (nút `Hủy` / `Xóa`); sau khi xác nhận, thông báo thành công hiển thị ngay trong hộp thoại và tự động đóng sau 3 giây.

### 4.2. Đặt hàng, Khuyến mãi, Phí vận chuyển bản đồ & Thanh toán (COD / MoMo)
Đăng nhập tài khoản **`0901234567`** (`hoaxinh123`) → Mở **Giỏ hàng** → Bấm **Đặt hàng** (hoặc dùng `0901234562` sau khi xóa mặt hàng ngừng bán & giảm số lượng vượt tồn):
- **Tìm kiếm trên thanh điều hướng (`nav`):** Khi chưa nhập chữ mà bấm kính lúp sẽ tự `focus` vào ô tìm kiếm; khi đã có từ khóa sẽ thực hiện lọc sản phẩm.
- **Áp dụng khuyến mãi (ngay dưới Sản phẩm đặt hàng):**
  - Mở dropdown hiển thị ghi chú in nghiêng *"Mỗi đơn hàng chỉ áp dụng 1 mã giảm giá"* và các mã đủ điều kiện tự động tính theo đơn (`HOAXINH10`, `GIAM25K`...).
  - Bấm liên kết `Chi tiết` hoặc `Xem chi tiết khuyến mãi` để xem thông tin điều kiện, hạn dùng.
  - Khi đang áp dụng mã, bấm nút dấu `×` tròn ở góc phải khung khuyến mãi sẽ hiện hộp thoại xác nhận trước khi gỡ mã.
- **Tính khoảng cách đường bộ & phí vận chuyển (Photon Geocoding + OSRM Routing API):**
  - Điểm xuất phát (`0 km`): **Khu II ĐH Cần Thơ, Đường 3/2, P. Xuân Khánh, Q. Ninh Kiều, TP. Cần Thơ**.
  - Chọn nhanh trong mục **Người nhận đã lưu** (tài khoản `0901234562` có sẵn đủ 4 mốc địa chỉ) hoặc nhập địa chỉ mới:
    - **Nhận tại cửa hàng:** `0 ₫`.
    - **Mức 1 (`≤ 3 km` — VD: Đại lộ Hòa Bình, Ninh Kiều):** `15.000 ₫`.
    - **Mức 2 (`> 3 – 7 km` — VD: Lê Hồng Phong, Bình Thủy):** `25.000 ₫`.
    - **Mức 3 (`> 7 – 15 km` — VD: Lê Bình, Cái Răng):** `40.000 ₫`.
    - **Đơn hàng có tiền hàng `≥ 500.000 ₫` (trong phạm vi `≤ 15 km`):** Miễn phí vận chuyển `0 ₫`.
    - **Ngoài `15 km` (VD: Quận Ô Môn hoặc TP.HCM):** Hệ thống báo vượt phạm vi giao hàng và từ chối đặt giao tận nơi.
- **Phương thức thanh toán theo lưu đồ:**
  - **COD (Tiền mặt khi nhận hàng):** Tạo đơn với trạng thái `Chưa thanh toán`, trừ tồn kho, sinh mã `#HX-...` và chuyển sang trang Theo dõi đơn hàng.
  - **MoMo trực tuyến:** Mã hóa tham số chuẩn MoMo, mở cổng quét QR giả lập; khi bấm xác nhận hoàn tất thanh toán (giả lập Webhook MoMo báo nhận tiền), đơn được lưu với trạng thái `Đã thanh toán`.

### 4.3. Luồng Nhân viên vận chuyển giao hàng → Mở quyền đánh giá cho Khách hàng
1. Đăng nhập **Nhân viên giao hàng** (`0901234566` / `hoaxinh123`):
   - Vào **Đơn hàng chờ nhận giao**: Có sẵn đơn **`#HX-2603`** (khách `0901234562`, đã thanh toán MoMo `235.000 ₫`) → Bấm **Nhận đơn & Bắt đầu giao**.
   - Vào **Cập nhật giao hàng & Thanh toán**:
     - Đơn **`#HX-2604`** (khách `0901234562`, COD `185.000 ₫`): Bắt buộc tích ô *"Xác nhận đã thu đủ 185.000 ₫ tiền mặt"* rồi bấm **Xác nhận giao hàng thành công** → Đơn chuyển sang `Đã giao` và `Đã thanh toán`.
     - Đơn **`#HX-2605`** (khách `0901234567`, COD `155.000 ₫`): Có thể thử nút **Giao không thành công / Hẹn lại** để chuyển về `Chờ giao lại` hoặc hủy giao hoàn tồn kho.
2. Đăng xuất và đăng nhập lại **Khách hàng 1** (`0901234562` / `hoaxinh123`) → Vào **Đơn hàng**:
   - Đơn **`#HX-2604`** vừa được shipper giao xong lập tức cập nhật sang trạng thái **Đã giao** và xuất hiện nút **`Đánh giá`** để khách hàng gửi đánh giá ngay!

### 4.4. Kiểm thử đánh giá sản phẩm (Kéo thả ảnh, giới hạn 24 giờ & sửa trong 15 ngày)
- **Xem đánh giá có sẵn trên sản phẩm:** Mở các sản phẩm **Hoa hồng đỏ**, **Tulip vàng**, **Hướng dương**, **Giỏ hoa mây**, **Lá khuynh diệp**, **Ruy băng satin**, **Thiệp hoa tươi** để xem điểm sao trung bình, nhận xét và hình ảnh đánh giá mẫu có sẵn.
- **Kiểm thử đủ 4 mốc thời gian đánh giá trên tài khoản `0901234562`** (mục **Đơn hàng** → tab **Hoàn thành**):
  1. **Đơn `#HX-2606`** *(giao cách đây 3 giờ — chưa đánh giá)*: Hiện nút **`Đánh giá`** → Cho phép chọn sao, nhập nhận xét và **kéo thả nhiều hình ảnh/video trực tiếp vào khung tải lên**.
  2. **Đơn `#HX-2607`** *(giao cách đây 36 giờ — chưa đánh giá)*: Hiển thị **`Quá hạn đánh giá`** — khóa gửi đánh giá mới do đã quá 24 giờ từ lúc nhận hàng.
  3. **Đơn `#HX-2608`** *(giao & đã đánh giá cách đây 4 ngày)*: Hiện nút **`Sửa đánh giá`** — cho phép sửa số sao, nội dung và thêm/gỡ ảnh đánh giá vì vẫn trong hạn 15 ngày.
  4. **Đơn `#HX-2609`** *(giao & đã đánh giá cách đây 20 ngày)*: Hiển thị **`Đã đánh giá`** — khóa chỉnh sửa do đã quá 15 ngày.
