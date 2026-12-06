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

Lần đầu mở ứng dụng, hệ thống tự động nạp bộ dữ liệu mẫu chuẩn hóa **`2026-complete-demo-v5`**. Khi đã kiểm thử xong và muốn dựng lại bộ dữ liệu mẫu `complete v5` ban đầu hoặc xóa trắng dữ liệu, nhấn **`F12` → chọn tab `Console`** trên trình duyệt và chạy lệnh tương ứng:

```js
// 1. Khôi phục toàn bộ giỏ hàng, đơn hàng, đánh giá, tồn kho về bản mẫu complete v5 ban đầu:
resetDemoData();

// 2. Xóa sạch toàn bộ dữ liệu (đơn hàng, đánh giá, giỏ hàng, địa chỉ lưu) để test trên dữ liệu trống:
clearDemoData();
```

## Tài khoản kiểm thử

| Số điện thoại | Tên | Vai trò |
|---|---|---|
| 0901234561 | Nguyễn Thị Minh Thư | Chủ cửa hàng (owner) |
| 0901234562 | Lê Ngọc Minh Anh | Khách hàng (customer) |
| 0901234567 | Trần Hoàng Nam | Khách hàng (customer) |
| 0901234563 | Phạm Thanh Thảo | Nhân viên bán hàng (sales) |
| 0901234564 | Võ Hoàng Yến | Nhân viên CSKH (support) |
| 0901234565 | Đặng Quốc Huy | Nhân viên kho (warehouse) |
| 0901234566 | Nguyễn Minh Khôi | Nhân viên giao hàng (delivery) |
