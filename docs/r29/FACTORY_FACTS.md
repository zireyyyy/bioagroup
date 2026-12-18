# R29-A — Nội dung nhà máy chốt ngày 18/12/2026

| Mục | Nội dung VI/EN |
| --- | --- |
| B1–B2 | Giữ cách ghi GMP và HACCP đã được chủ dự án xác nhận. Bổ sung GMP vào đoạn giới thiệu EN của Gia Công Mỹ Phẩm. Gỡ câu “nội dung nguồn Bio-A” ở cả hai ngôn ngữ. |
| B3 | Trang chủ và Về Chúng Tôi dùng chung các số 2.000+ mẫu R&D, 5+ năm hoạt động, sản lượng thực tế 5.000.000 sản phẩm/năm, nhà máy 1.000 m². |
| B4 | Bỏ Mẹ & Bé khỏi menu, danh mục sản xuất, biểu mẫu tư vấn và mô tả SEO. Đường dẫn cũ vẫn chuyển về Gia Công Mỹ Phẩm. |
| B5–B6 | Bio-A gửi mẫu đến phòng kiểm nghiệm bên ngoài và theo dõi chất lượng trong sản xuất. Bio-A hỗ trợ chuẩn bị, trực tiếp nộp hồ sơ đăng ký nhãn hiệu và có thể chuẩn bị hồ sơ công bố song song. |
| B7 | Tên nhà máy EN trên trang thương mại và thông tin doanh nghiệp là **Bio-A Group Cosmetic & Cosmeceutical Manufacturing Factory**. Hai câu tên trong Chính sách bảo mật EN cần duyệt riêng theo hồ sơ pháp lý đã chốt. |
| B8 | Trang Dịch Vụ Khác ghi rõ cung ứng và hỗ trợ tìm nguồn tuýp, chai airless, hũ, sachet, doypack và chai/lọ. Danh mục Gia Công Mỹ Phẩm nêu son, kem nền, phấn, mascara, kẻ mắt, má hồng và các dạng pad, xịt, balm. |
| C1–C5 | Trang chủ dùng chung nội dung Danh Mục Sản Xuất cho các cỡ màn hình. Nhóm Thương Hiệu Mới và Đơn Vị Phân Phối nhận đúng nội dung. Rà bản EN của serum và kiểm soát trong sản xuất. |
| MOQ, giá và tiến độ | MOQ 1.000 sản phẩm. Giá thương lượng theo chi phí sản xuất và bao bì. Thời gian sản xuất tùy mã sản phẩm. |
| Đơn hàng quốc tế | Trang Liên Hệ ghi nhận đơn hàng trong nước và quốc tế. Website giữ danh tính khách hàng và danh sách thị trường ở chế độ riêng tư. |
| E1–E5 | Nút tư vấn tiếng Anh ở đầu trang và trong nội dung dùng “Get Started”. Liên hệ ở khu vực Quy Trình dùng Telegram cho EN, Zalo cho VI. Trang 404 mặc định EN. Các nhãn trợ năng ở VI được dịch. Tầm nhìn là “uy tín trong khu vực”. |
| ISO | Vị trí đề xuất là An Toàn & Tuân Thủ, bên cạnh GMP và HACCP. Chờ mã tiêu chuẩn, phạm vi và hiệu lực trước khi lên nội dung. |

## Phương án đồng bộ Sanity

| Trang | Thêm cặp ô VI/EN | Gỡ ô cũ chưa có chỉnh sửa riêng |
| --- | ---: | ---: |
| Trang chủ | 6 | 9 |
| Về Chúng Tôi | 5 | 7 |
| Gia Công Mỹ Phẩm | 9 | 11 |
| Dịch Vụ Khác | 4 | 4 |
| Liên Hệ | 4 | 4 |
| **Tổng** | **28** | **35** |

Mô phỏng với `node tools/cms-sync-slots.mjs --from 83ae48b` báo 0 xung đột. Nội dung từng ô nằm trong `_reports/r29-factory-facts/cms-text-diff.json`. Bản sao năm tài liệu và revision đã lưu trong khu vực riêng. Khi được duyệt, đọc lại revision, sao lưu trước khi ghi, chỉ đồng bộ các trường chữ nằm trong danh sách đã duyệt và kiểm tra lại Preview. Đưa danh mục ô chữ mới vào Studio cùng đợt đồng bộ để biên tập viên thấy đúng các trường. Giữ nguyên 41 ô ảnh, các ảnh người dùng tải lên và chế độ một ảnh mỗi ô.

Chủ dự án đã duyệt đồng bộ. Sau khi so khớp danh sách và sao lưu mới, Sanity áp dụng cả năm tài liệu trong một giao dịch. Kiểm tra sau ghi xác nhận các trường ngoài danh sách giữ nguyên. Studio đã cập nhật bộ trường mới. Nhật ký nằm tại `_reports/r29-cta-blog-images`.
