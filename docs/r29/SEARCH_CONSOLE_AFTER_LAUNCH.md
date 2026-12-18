# R29 — Kiểm tra sitemap và Search Console sau go-live

Sitemap phát hành là `https://bioagroup.vn/sitemap.xml`. Dùng property Domain `bioagroup.vn` hoặc URL-prefix `https://bioagroup.vn/` đã có quyền vận hành. Ưu tiên property đã được xác minh đang dùng. Kiểm tra quyền gửi sitemap trước khi mở. Nếu Google yêu cầu xác minh Domain, dùng bản ghi DNS do Search Console cấp. Lượt rà chuẩn bị chưa xác minh được quyền property trong tài khoản. [Thêm và xác minh property Search Console](https://support.google.com/webmasters/answer/34592)

## Khi chủ dự án báo đã thay ảnh

- Chạy `node tools/cms-preview-status.mjs` và `node tools/r29-launch-smoke.mjs preview`. Ghi lại commit, `snapshotSha`, số URL sitemap và số bài Blog VI/EN. So sánh ảnh mới với bản đã chốt ở cả danh sách lẫn trang chi tiết.
- Kiểm tra `node tools/r29-launch-smoke.mjs maintenance` trong khi chờ duyệt mở. Hồ sơ chuẩn bị ghi nhận 100 URL sitemap, 38 bài mỗi ngôn ngữ, 26 đường dẫn Blog cũ chuyển 301 và 8 URL mẫu có canonical đúng. Bốn trang chính sách VI/EN nằm ngoài sitemap và có meta `noindex`. Đếm lại theo bản CMS cuối đã duyệt.

## Lượt đầu sau khi mở

1. Chạy từ mạng trong Đông Nam Á với đúng snapshot đã duyệt.

   ```powershell
   node tools/r29-launch-smoke.mjs public https://bioagroup.vn '<snapshotSha đã duyệt>'
   ```

   Xác nhận bản ghim đúng, sitemap trả XML trên tên miền chính, robots.txt dẫn đến sitemap, các URL trong sitemap trả 200 và canonical/hreflang VI/EN khớp. Chạy `node tools/r29-launch-smoke.mjs outside` từ mạng ngoài khu vực để kiểm tra việc chặn khách ngoài vùng.

2. Trong URL Inspection, chạy **Test live URL** cho sitemap và 8 URL mẫu dưới đây. Ghi lại **Page fetch**, trạng thái cho phép lập chỉ mục và kết quả hiển thị ảnh nếu có. Ở tab **Google Index**, đối chiếu canonical do Google chọn khi dữ liệu đã có. Kết quả live dùng để xác nhận Google truy cập được phiên bản đang phục vụ. [Hướng dẫn URL Inspection](https://support.google.com/webmasters/answer/9012289)

3. Khi Google lấy được sitemap, mở **Sitemaps** của property chính và gửi đúng `https://bioagroup.vn/sitemap.xml` nếu chưa có. Với sitemap đã được gửi, xem **Last read**, **Status** và **Discovered pages**; gửi lại nếu cần sau khi xử lý lỗi. Trạng thái **Success** xác nhận Google đã đọc sitemap. Theo dõi số URL đã lập chỉ mục ở báo cáo **Page indexing**, lọc theo sitemap này. [Hướng dẫn báo cáo Sitemaps](https://support.google.com/webmasters/answer/7451001)

| Trang kiểm tra | VI | EN |
| --- | --- | --- |
| Trang chủ | `https://bioagroup.vn/` | `https://bioagroup.vn/en/` |
| Gia Công Mỹ Phẩm | `https://bioagroup.vn/contract-manufacturing-cosmetics/` | `https://bioagroup.vn/en/contract-manufacturing-cosmetics/` |
| Danh sách Blog | `https://bioagroup.vn/blog/` | `https://bioagroup.vn/en/blog/` |
| Bài Blog mẫu | `https://bioagroup.vn/blog/gia-cong-kem-duong-vung-nhay-cam/` | `https://bioagroup.vn/en/blog/gia-cong-kem-duong-vung-nhay-cam/` |

Nếu danh sách ảnh vừa thay có bài khác cần ưu tiên, dùng cặp VI/EN của bài đó để kiểm tra ảnh và thông tin chia sẻ trên bản phát hành.

## Đọc kết quả sau mở

| Tín hiệu | Việc kiểm tra |
| --- | --- |
| Google thấy 403, còn lượt thử trong Đông Nam Á trả 200 | Đối chiếu lượt fetch thật trong Search Console với thời điểm triển khai, quy tắc geo và xác minh Googlebot của Cloudflare. Kiểm tra lại trên Google sau khi khắc phục. |
| Google thấy 503 hoặc robots.txt chặn toàn bộ | Xác minh Production đang phục vụ đúng bản đã mở và cổng bảo trì đã chuyển đúng chế độ. |
| Google chọn canonical khác hoặc gặp lỗi chuyển hướng | Kiểm tra URL tuyệt đối trên tên miền chính, cặp VI/EN và đích 301. Dùng sitemap cùng bản đã ghim làm mốc. |
| Live test đạt, dữ liệu lập chỉ mục còn cũ | Ghi thời điểm crawl gần nhất và theo dõi lại báo cáo sau khi Google thu thập. |

Nhật ký ghi thời điểm mở, commit, `snapshotSha`, trạng thái và thời điểm đọc sitemap, số URL Google thấy, kết quả từng URL mẫu và lỗi cần xử lý.
