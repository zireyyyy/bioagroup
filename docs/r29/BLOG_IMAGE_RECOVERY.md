# R29-A — Đối chiếu ảnh Blog

Bản Blog hiện hành có 38 bài VI/EN và 7 tệp ảnh riêng biệt. Commit `91f0246` nhập 7 bài đầu cùng 7 ảnh. Commit `e57b63e` tăng danh mục lên 38 bài, vẫn dùng 7 tệp đó. Mức dùng lại theo tệp là 8, 8, 6, 6, 4, 3 và 3 bài. Sau các lần đổi slug và biên tập, ID bài cũ và trường ảnh trong kho mã vẫn giữ nguyên. Bản chụp Sanity và bản dựng hiện tại cùng hiển thị các ánh xạ đó.

Bảng `_reports/r29-cta-blog-images/blog-image-catalog.json` ghi ID bài cũ, slug trước và sau đổi, ảnh đang hiển thị và số lần ảnh đó được sử dụng. Bảy bài có ảnh khớp lần nhập đầu. 31 bài còn lại cần đối chiếu theo dữ liệu cũ của từng bài.

Hồ sơ dự án cũ nhắc đến `04-content-data/ORIGINAL-DATABASE-BACKUP.zip`, `01-current-custom/data/source_knowledge.php` và thư mục `assets/images/knowledge/`. Bản bàn giao đang có chứa source giao diện Merywood. Đã kiểm tra Git, kho lưu cục bộ theo tên, Google Drive và nguồn web công khai, chưa lấy được bản gốc chứa cả ánh xạ và ảnh BIO-A. Chủ dự án xác nhận bản nguồn trên laptop đã bị xóa.

Khi có nguồn, đối chiếu record theo ID cũ trước, dùng slug và tiêu đề kiểm tra chéo. Ghi rõ ảnh có trong nguồn, bài đã đổi chủ đề và bản ghi thiếu tệp. Cập nhật một ảnh chính chung cho VI/EN ở mỗi bài đủ bằng chứng. Kiểm tra ảnh ở danh sách, chi tiết và thông tin chia sẻ link sau khi đồng bộ Sanity. Giữ các URL và bài đã duyệt.
