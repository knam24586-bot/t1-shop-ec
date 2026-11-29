# Front-end T1 Shop

Front-end dùng HTML, CSS và JavaScript thuần. Không cần build framework. Mở `frontend/index.html` qua Live Server; API mặc định là `http://127.0.0.1:8000/api` và có thể đổi bằng thẻ `<meta name="t1shop-api-base" content="...">` trên trang hoặc `window.T1SHOP_API_BASE` trước khi nạp `app-bootstrap.js`.

## Cấu trúc

```text
frontend/
├── index.html
├── pages/
│   ├── Home.html, Shop.html, ProductDetails.html
│   ├── Login.html, SignUp.html, Account.html
│   ├── Cart.html, Checkout.html, OrderSuccess.html
│   ├── NotFound.html
│   └── About.html, contact.html, WishList.html, Management.html
├── assets/images/products/
├── css/
│   ├── tokens.css, base.css, layout.css, components.css
│   └── pages/{shop,auth,cart,checkout,account}.css
└── js/
    ├── app-bootstrap.js
    ├── config/app.config.js
    ├── api/{http-client,auth.api,products.api,cart.api,orders.api,wishlist.api}.js
    ├── services/{session.service,cart.service}.js
    ├── components/{header,toast,loading}.js
    ├── pages/{login,signup,shop,product-details,cart,checkout,order-success,account,wishlist}.page.js
    └── utils/{format,validation,dom}.js
```

`app-bootstrap.js` nạp các module chung theo thứ tự phụ thuộc. Luồng gọi được giữ một chiều: **trang → service → API module → HTTP client → FastAPI**. Các URL cũ của trang chủ, đăng ký, chi tiết sản phẩm, tài khoản, trang tài khoản cũ và lỗi chuyển tiếp sang tên trang chuẩn mới.

## API và phiên đăng nhập

- `app.config.js` giữ một địa chỉ API mặc định có thể cấu hình.
- `http-client.js` thêm Bearer token, giải mã response và chuyển lỗi API thành thông báo có thể hiển thị.
- `auth.api.js` gọi đăng ký, đăng nhập, `/auth/me` và đăng xuất. `session.service.js` lưu access token/user, xóa phiên khi đăng xuất hoặc token hết hạn.
- `products.api.js`, `cart.api.js` và `orders.api.js` gom endpoint theo nghiệp vụ. Giỏ hàng yêu cầu JWT; backend kiểm tra ownership.
- `wishlist.api.js` cũng đọc/ghi danh sách theo tài khoản; trang yêu thích không còn dùng các mục mẫu tĩnh.
- Trang Shop chỉ hiển thị sản phẩm backend trả về, không dùng mảng sản phẩm mẫu. Thêm giỏ gửi `variant_id` đang bán được.
- Checkout COD gửi địa chỉ tới `/orders/cod`; trang kết quả chỉ hiện mã đơn backend trả về. Trang Account đọc `/auth/me` và `/orders/customer`.

## Thứ tự làm việc khi thêm/chỉnh trang

1. Cấu hình API và HTTP client.
2. Đăng ký, đăng nhập, phiên và đăng xuất.
3. Danh sách/chi tiết sản phẩm.
4. Giỏ hàng, kiểm tra đăng nhập và ownership.
5. Checkout COD, tạo đơn và trang kết quả.
6. Hồ sơ và lịch sử đơn hàng.
7. Thành phần giao diện chung, CSS theo lớp và dọn dữ liệu giả.

Khi thêm trang, đặt HTML trong `pages/`, CSS riêng trong `css/pages/`, controller riêng trong `js/pages/`; dùng API module hiện có thay vì gọi `fetch` trực tiếp. Dữ liệu đưa vào `innerHTML` cần escape bằng `T1ShopFormat.escapeHtml`.
