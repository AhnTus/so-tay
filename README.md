# Sổ tay của chúng mình

Web lịch trình, ghi chú và chi tiêu cho hai người. Trang tĩnh đặt trên GitHub Pages, dữ liệu nằm trong Firestore, đăng nhập bằng Google.

## Nối Firebase

1. Vào https://console.firebase.google.com, tạo một dự án (gói Spark miễn phí, không cần Analytics).
2. **Authentication** > Sign-in method: bật **Google**.
3. **Authentication** > Settings > Authorized domains: thêm `<tên-github>.github.io`.
4. **Firestore Database**: tạo cơ sở dữ liệu ở chế độ production.
5. **Firestore** > Rules: dán nội dung `firestore.rules`, thay hai Gmail mẫu bằng Gmail của hai người, bấm Publish.
6. **Project settings** > Your apps: thêm một Web app, chép `apiKey`, `authDomain`, `projectId`, `appId` vào `firebase-config.js`.

Giá trị trong `firebase-config.js` không phải mật khẩu. Dữ liệu được bảo vệ bằng `firestore.rules`.
Đừng ghi Gmail thật vào repo này vì mã nguồn là công khai.

## Đưa lên GitHub Pages

Settings > Pages > Deploy from a branch > `main`, thư mục `/ (root)`.

Thông báo của trình duyệt chỉ hiện khi trang còn mở (tab khác hoặc thu nhỏ).
