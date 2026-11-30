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

> **Tự động làm mới dữ liệu mẫu:** Ngay lần đầu mở phiên bản này, hệ thống tự động xóa các dữ liệu đơn hàng/giỏ hàng/đánh giá cũ từ phiên trước và nạp bộ dữ liệu mẫu chuẩn hóa (`2026-complete-demo-v3`). Nếu muốn đặt lại toàn bộ dữ liệu mẫu về trạng thái ban đầu bất cứ lúc nào, mở Console (F12) gõ `localStorage.clear(); location.reload();`.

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
