# R29 — Quy trình mở website BIO-A

## Trạng thái trước khi mở

R29-A đã có xác nhận B1–B8. Bản VI/EN và các điều khoản đặt hàng đã đồng bộ vào năm tài liệu Sanity. Các nút tư vấn EN dùng “Get Started”. Chủ dự án tiếp tục thay ảnh trong Studio và duyệt nội dung cuối trên Preview, gồm ảnh Blog đã đối chiếu từ nguồn cũ.

Sau khi duyệt Preview, R29-B ghim đúng phiên bản CMS để tạo bản phát hành lặp lại được. R29-C hợp nhất bản đã duyệt, xác minh trên Production trong chế độ bảo trì, rồi chuyển sang công khai khi chủ dự án cho phép. Việc tải ảnh trong Studio cập nhật nội dung Preview.

### Giới hạn khu vực khi mở website

Production ở chế độ công khai phục vụ 11 quốc gia thuộc nhóm Đông Nam Á theo [UN M49](https://unstats.un.org/unsd/methodology/m49/#geo-regions). Cloudflare Pages xác định quốc gia theo IP của yêu cầu tại biên mạng. Yêu cầu ngoài vùng, hoặc IP chưa xác định được quốc gia, trả về 403 cho trang, ảnh và API. Website đang bảo trì vẫn dùng cổng xác thực hiện tại. CMS Preview tiếp tục phục vụ việc xem và duyệt ảnh. [Tài liệu Cloudflare về quốc gia của yêu cầu](https://developers.cloudflare.com/workers/runtime-apis/request/#incomingrequestcfproperties)

Khi Production đã mở, website cho phép Googlebot và công cụ kiểm tra URL của Google đọc trang, ảnh, robots.txt và sitemap công khai trên tên miền chính nếu IP khớp dải common crawlers do Google công bố. Ứng dụng đọc và làm mới danh sách từ endpoint HTTPS chính thức của Google. Ngoại lệ chỉ dùng cho GET/HEAD và không áp dụng vào API hoặc đường dẫn nội bộ. Khi bảo trì, Google vẫn nhận robots chặn thu thập và HTTP 503 cho trang. [Hướng dẫn xác minh crawler của Google](https://developers.google.com/crawling/docs/crawlers-fetchers/verify-google-requests)

Google khuyến nghị xử lý crawler theo cùng quy tắc quốc gia với khách truy cập. Ngoại lệ mở đường thu thập dữ liệu cho Googlebot đã xác minh, còn quyết định lập chỉ mục thuộc Google. Sau khi mở, xác minh trong Search Console bằng URL Inspection, kiểm tra sitemap và theo dõi kết quả lập chỉ mục. [Google Search Central](https://developers.google.com/search/docs/specialty/international/locale-adaptive-pages)

### Ngôn ngữ mặc định khi vào trang chủ

Khi khách mở trang chủ từ thanh địa chỉ hoặc từ bên ngoài website, trình duyệt được nhận diện bằng tín hiệu điều hướng. Theo quốc gia IP do Cloudflare xác định, Việt Nam mở bản VI, còn 10 nước Đông Nam Á khác chuyển tạm thời đến `/en/`. Website lưu lựa chọn VI/EN mà khách bấm trong phiên trình duyệt. Link đã chỉ rõ bản ngôn ngữ, trang con và điều hướng nội bộ giữ trang đích tương ứng. Preview dùng cùng quy tắc mặc định và vẫn mở cho người duyệt ngoài khu vực.

Chỉ trang chủ `/` trong lượt điều hướng của người dùng mới có thể trả 302. Các URL nội dung, canonical, hreflang, sitemap và đường dẫn cho Googlebot đã xác minh giữ nguyên. Lượt tải trang chủ và phản hồi 302 sử dụng `private, no-store`. Khi mở website, kiểm tra cả hai URL trang chủ bằng URL Inspection và thử đổi VI/EN từ mạng tại Việt Nam và từ một nước Đông Nam Á khác. [Hướng dẫn website đa ngôn ngữ của Google](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites)

### Lệnh kiểm tra trước và sau mở

```powershell
node tools/r29-launch-smoke.mjs preview
node tools/r29-launch-smoke.mjs maintenance
# Từ mạng IP trong Đông Nam Á, sau khi đã mở đúng snapshot được duyệt
node tools/r29-launch-smoke.mjs public https://bioagroup.vn '<snapshotSha đã duyệt>'
# Từ mạng IP ngoài Đông Nam Á, sau khi đã mở
node tools/r29-launch-smoke.mjs outside
```

Chế độ công khai kiểm tra bản ghim CMS, robots, sitemap và canonical VI/EN, chuyển hướng Blog, tải ảnh chia sẻ, 404 và cấu hình Turnstile. Một lượt gửi thử form và đối chiếu bản ghi D1/Google Sheets thực hiện riêng sau khi chủ dự án cho phép. Khi token Cloudflare không xác thực được, kết nối lại quyền vận hành trước bước xác minh cấu hình Production và mốc quay lui.

[Checklist sitemap và Search Console sau go-live](SEARCH_CONSOLE_AFTER_LAUNCH.md) ghi sẵn property đích, 8 URL mẫu VI/EN và cách đối chiếu lỗi thu thập sau mở.

## R29-0 — Kiểm tra ngày 17/12/2026

| Hạng mục | Kết quả |
|---|---|
| GitHub | `main` ở `9d044a7`. Ba nhánh `r28/blog-icon-cms`, `cms-preview` và `r28d/d1-en-parity` cùng ở `ce42af6`. `e9fc54f` là commit bàn giao tài liệu cục bộ. |
| [PR #14](https://github.com/zireyyyy/bioagroup/pull/14) | Bản nháp, mở, hai kiểm tra `candidate-validation` và `Cloudflare Pages` đều đạt tại `ce42af6`. |
| [CMS Preview](https://cms-preview.bioagroup.pages.dev/_bioa-cms.json) | `mode: live`, commit `ce42af6508ee`, snapshot `ace6e005fffd48b5`, 38 bài Blog, `waitingEn: []`. Khách gọi `/api/chat` nhận 503 và `noindex`. |
| Production | Khách vào `https://bioagroup.vn/` nhận 503 và `noindex`. `https://www.bioagroup.vn/` chuyển 301 về tên miền chính. |
| Quyền vận hành | GitHub CLI đọc được dự án. Tài khoản đang hoạt động có `push: false`. Trước R29-B/C, kiểm tra quyền ghi của tài khoản được giao thực hiện và quyền vận hành Cloudflare Pages. |

### Chạy thử gói CMS

Chạy `tools/cms-release.mjs create` rồi `verify` trong một thư mục biệt lập, chỉ chép `cms/registry.json` của ứng viên. Công cụ ghi gói mô phỏng vào thư mục này. Giá trị `--approved-by` ghi rõ đây là mô phỏng. Dùng quyền đọc Sanity. Giữ gói mô phỏng trong thư mục tạm bên ngoài checkout và loại khỏi ZIP bàn giao.

- Gói thử `r202612170325-35d1d16f` đã qua `verify`. Snapshot `ace6e005fffd48b5` khớp Preview. SHA-256 `35d1d16fecb40086b6fab31c4f8945749b47df4a768c6149f56094936d2608f6`.
- Gói có 6 trang nội dung, 38 bài Blog, 3 mục tuyển dụng, 9 trang SEO và 0 ô ảnh có ảnh thay thế. Preview vẫn hiển thị ảnh có sẵn trong website.
- Hai bản ghi Privacy/Cookie của Sanity thiếu dấu duyệt hợp lệ cho nội dung hiện tại. Công cụ giữ bản đã duyệt trong mã nguồn. So sánh cả VI/EN trước khi mở website.
- `previous: null` vì đây sẽ là lần đầu ghim nội dung CMS. Mốc quay lui là bản Production đang chạy trước R29.
- Mô phỏng `CF_PAGES_BRANCH=main` đã giải nén gói khi chặn mạng ở bước đọc CMS. Build hoàn tất và `npm run test:content` báo 0 lỗi trên 55 cặp nội dung, 33 mục kiểm tra dữ kiện và 27 mục kiểm tra số liệu. Lượt build đầu thiếu dependency ở thư mục mô phỏng, đã chạy lại thành công với bộ dependency cục bộ.

## R29-A — Chốt nội dung với chủ dự án

1. Chủ dự án đăng ảnh thay thế trong Studio, đợi Preview cập nhật, rồi kiểm tra đúng vị trí và tỷ lệ trên máy tính, máy tính bảng và điện thoại, ở cả VI và EN.
2. Chủ dự án trả lời [phiếu xác nhận nhà máy](../r28d/OWNER_FACTORY_FACT_CHECK.md). Ưu tiên B1–B8 và phần C còn lại sau D1, đặc biệt là GMP, HACCP, số liệu, phạm vi sản xuất, kiểm nghiệm và câu kỹ thuật đang hiện công khai trên Preview. Xử lý E1–E5 theo lựa chọn của chủ dự án. Giữ phần EN đã duyệt ở D1 làm mốc đối chiếu.
3. Với các mục được duyệt, sửa VI trước rồi cập nhật EN theo VI đã chốt. Chạy `npm run test:content`, tái tạo registry bằng `node tools/cms-registry.mjs dist --measure` và kiểm tra khung chữ bằng `tests/r28d-d1-layout-qa.mjs` và `tests/r28d-d1-layout-compare.mjs`.
4. Nếu cần đồng bộ ô nội dung, sao lưu và ghi nhận revision, chạy `node tools/cms-sync-slots.mjs --from <commit-trước-khi-sửa>` ở chế độ mô phỏng, gửi danh sách thay đổi để chủ dự án duyệt rồi thêm `--apply`. Đối chiếu trước/sau và kiểm tra Preview cập nhật. Dữ liệu nhà máy còn thiếu xác nhận giữ nguyên trong giai đoạn chuẩn bị và cần chủ dự án chốt trước khi mở website.
5. Studio dùng cách nhập VI/EN thủ công. Sau khi gộp Ảnh 3 và 4 ở Trang chủ, có 40 vị trí ảnh có thể sửa, trong đó Trang chủ có 18 vị trí. Dùng **Ảnh 3 — Mỹ phẩm** cho cả điện thoại, máy tính bảng và máy tính.

### Thứ tự ưu tiên thay ảnh

Đối chiếu Sanity đã xuất bản ngày 18/12/2026. Chủ dự án đã duyệt ảnh đầu Trang chủ trên mobile ở bản `83ae48b`. Hai vị trí ảnh số 1 của Gia Công Mỹ Phẩm và Dịch Vụ Khác đã có ảnh BIO-A mặc định.

| Đợt | Vị trí trong Studio | Số vị trí |
|---|---|---:|
| 1. Ảnh dễ gây hiểu nhầm và ảnh doanh nghiệp | Trang chủ **11** (hũ mỹ phẩm); Về Chúng Tôi **2** (Câu Chuyện Bio-A, đang dùng ảnh đầu trang Merywood cũ), **1** (ảnh đầu trang) và **3** (đội ngũ R&D và sản xuất) | 4 |
| 2. Năng Lực & Dịch Vụ và danh mục bao bì | Trang chủ **2–3**, **10**, **12–14**; Gia Công Mỹ Phẩm **2–5** | 10 |
| 3. Quy trình và dịch vụ | Trang chủ **5–9**, **15–19**; Gia Công Mỹ Phẩm **6–9**; Dịch Vụ Khác **2–6** | 19 |
| 4. Hoạt động và tuyển dụng | Về Chúng Tôi **4–6**; Tuyển Dụng **1** | 4 |

Ảnh mới nên đúng công đoạn, sản phẩm hoặc bao bì đang mô tả. Với ảnh doanh nghiệp, dùng hình của nhà máy, dây chuyền hoặc đội ngũ BIO-A. Số ảnh tính riêng theo từng trang. [Bản đồ khung và kích thước](../r26/MEDIA_REPLACEMENT_MAP.md).

### Chọn ảnh theo thiết bị

Trong Studio, vào **Ảnh website → tên trang → vị trí ảnh**. Tải một tệp vào **Ảnh mới (BIO-A)**. Mỗi vị trí có một ô ảnh. Khi xuất bản, website tạo các tệp từ cùng ảnh theo các khung có sẵn trong danh mục. Ảnh mặc định của website được dùng khi ô còn trống.

Với hero Trang chủ, trình duyệt chọn tệp điện thoại ở 768 px trở xuống theo thẻ ảnh tham chiếu. Tablet và máy tính dùng bản ngang đã duyệt. Khi có ảnh tải lên trong CMS, hero mobile có chiều cao theo nội dung và kích thước màn hình. Phần mô tả kết thúc trước khi ảnh bắt đầu. Khi tìm thấy khoảng nền an toàn, bản mobile dành chỗ cho nút ở chân ảnh bằng cách co phần nền trên và nới phần nền thật dưới ảnh. Phần giữa chứa chủ thể giữ tỷ lệ. Với ảnh không xác định được khoảng nền, hero giữ trọn ảnh và bố trí nút ở hàng bên dưới trong cùng khung. Các vị trí khác tiếp tục dùng khung riêng, chẳng hạn ảnh Quy Trình tỷ lệ 295:315 và ảnh lộ trình vuông ở mobile.

Nhập mô tả VI/EN, xuất bản trong Studio và kiểm tra trên CMS Preview ở 390 hoặc 402 px, 834 px và 1440 px. Cơ chế tự căn giữ phần giữa hoặc điểm lấy nét sẵn có theo bố cục nguồn. Khi thay ảnh, kiểm tra các chi tiết quan trọng ở gần mép. Dữ liệu ảnh chính hiện có tiếp tục được sử dụng.

### Kiểm tra phát hành song song với thay ảnh — 18/12/2026

| Hạng mục | Kết quả |
|---|---|
| CMS Preview | Commit `83ae48b`, snapshot `8072378a7e6aaac2`, `waitingEn: []`. PR #14 vẫn là bản nháp và hai kiểm tra đều đạt. |
| Đường dẫn và SEO | 100 URL sitemap trả 200 trên Preview. Có 38 bài Blog mỗi ngôn ngữ. 26 URL cũ trả 301 đúng đích. Canonical và cặp VI/EN đúng trên 12 trang đã kiểm tra. |
| Bảo trì | Website chính trả 503 + `noindex`, `www` trả 301 giữ path/query. API khách của Preview vẫn trả 503. Bộ test cục bộ cho bảo trì, `www` và Turnstile đạt 17/17. |
| Mô phỏng bản ghim | Gói cục bộ `r202612180156-9fa5f9fe` khớp snapshot trên, có một ô ảnh CMS và 38 bài Blog. Kiểm tra gói, giải nén khi chặn mạng, build mô phỏng và kiểm tra nội dung đều đạt. Bộ Blog đạt 402/402. Gói mô phỏng được để ngoài repo và ZIP bàn giao. |

Mốc mô phỏng được chụp trong lúc chủ dự án thay ảnh. Khi chốt R29-B, lấy lại snapshot đúng nội dung đã duyệt. Kiểm tra riêng ảnh mới cùng nội dung B1–B8 trước khi ghim. Phiếu nhà máy ưu tiên B1/B2 vì trang Về Chúng Tôi đang nêu GMP/HACCP và còn câu “nội dung nguồn Bio-A”, sau đó là B3 vì Trang chủ đang ghi 10.000.000 sản phẩm/năm. B4–B8 vẫn chờ xác nhận. [Phiếu xác nhận nhà máy](../r28d/OWNER_FACTORY_FACT_CHECK.md)

## R29-B — Ghim nội dung đã duyệt

Chủ dự án duyệt đúng nội dung đang hiển thị trên CMS Preview. Ghi lại thời điểm, commit, `snapshotSha`, 38 bài Blog và `waitingEn: []`. Kiểm tra riêng các ảnh vừa thay và bản Privacy/Cookie kế thừa từ mã nguồn. Nếu CMS thay đổi sau lần duyệt, đối chiếu và xin duyệt lại nội dung thay đổi trước khi ghim.

Tại checkout của nhánh ứng viên PR #14, sau khi nạp quyền đọc Sanity vào phiên làm việc, chạy các lệnh sau. Dùng tên người duyệt thực tế và mã snapshot đã duyệt.

```powershell
node tools/cms-release.mjs create --approved-by '<tên người duyệt>' --note 'R29: Preview snapshot <sha đã duyệt>'
node tools/cms-release.mjs verify
git diff --check
```

Đối chiếu `cms/release/current.json` với snapshot đã duyệt. Kiểm tra nội dung công khai trong archive trước khi đưa lên kho mã công khai. Dừng khi snapshot lệch hoặc còn mục chờ EN. Commit đúng `current.json` và archive `.json.gz` vào nhánh ứng viên. Giả lập build `main` với bundle nguồn riêng bằng lệnh dưới đây trong một checkout kiểm thử. Log cần ghi `CMS mode: release`, dùng đúng gói đã ghim và không đọc Sanity.

```powershell
. D:\BIOA_WORKSPACE\bioa-env.ps1
$env:CF_PAGES_BRANCH = 'main'
npm run build
npm run test:content
```

Cập nhật đầu PR #14 sau khi được duyệt phát hành gói. Kiểm tra lại GitHub Actions và Cloudflare Pages trên đúng SHA mới. Xác minh Cloudflare Production chọn `main`, tự triển khai khi `main` thay đổi, dùng Functions fail closed, `BIOA_DEPLOY_ENV=production`, `BIOA_SITE_MODE=maintenance` và chỉ đọc dữ liệu CMS từ gói ghim. Lưu ID đầy đủ của bản Production đang chạy và xác nhận có thể chọn quay lui trong Dashboard. Dừng R29-B sau khi chốt ứng viên sẵn sàng hợp nhất.

## R29-C — Hợp nhất, xác minh khi bảo trì, rồi mở website

1. **Chủ dự án duyệt hợp nhất PR #14.** Xác thực nhánh đích `main`, SHA ứng viên được duyệt, kết quả kiểm tra và khả năng fast-forward từ `cms-preview` vào đầu `main` mới. Khi dùng GitHub Merge, giữ lịch sử ứng viên để workflow `Sync CMS preview branch` có thể fast-forward. Dùng merge commit nếu chính sách kho mã cho phép. Nếu chỉ cho squash/rebase, chốt phương án đồng bộ Preview trước khi hợp nhất. Trong GitHub, chuyển PR sang Ready for review rồi Merge đúng SHA. Có thể dùng `gh pr ready 14 --repo zireyyyy/bioagroup` và `gh pr merge 14 --repo zireyyyy/bioagroup --merge --match-head-commit <sha-ứng-viên>` nếu tài khoản và chính sách kho mã cho phép.
2. **Kỹ thuật xác minh bản Production mới khi còn bảo trì.** Đợi **Cloudflare Production** báo triển khai thành công từ đúng SHA trên `main` và log xác nhận gói CMS đã duyệt. Xác minh `Sync CMS preview branch` thành công. Khách kiểm tra `/`, `/en/`, `/api/lead/config`, trang gốc `bioagroup.pages.dev` và URL triển khai Production mới đều 503 + `noindex`. `/robots.txt` chặn thu thập. `www` chuyển 301 và giữ đường dẫn/tham số. Người có quyền xem riêng mở VI/EN, kiểm tra ảnh và thanh điều hướng. Dừng ở đây nếu build, bản ghim hoặc cơ chế bảo trì lệch.
3. **Chủ dự án duyệt chuyển `BIOA_SITE_MODE` sang `public`.** Trong Cloudflare → Workers & Pages → `bioagroup` → Settings → Variables and secrets → Production, đặt `BIOA_SITE_MODE=public`, sau đó redeploy đúng SHA `main` đã xác minh ở bước 2. Ghi lại SHA, ID triển khai và giờ mở. Giữ quyền xem riêng và cấu hình fail closed.
4. **Kỹ thuật kiểm tra sau mở.** Từ phiên khách mới, kiểm tra `/`, `/en/`, Giới thiệu, Gia công Mỹ phẩm, Blog và Liên hệ ở khoảng 1440/834/390 px, bằng VI và EN. Kiểm tra ảnh/CSS/JS tải đủ, các trang lập chỉ mục trả 200, có canonical/hreflang và hết `noindex`. Soát `robots.txt`, `sitemap.xml`, 38 bài ở mỗi ngôn ngữ, 13 slug cũ × 2 ngôn ngữ trả 301 đúng trang mới 200, và `www` giữ path/query. Các trang chủ động để `noindex` như Privacy/Cookie, mẫu tuyển dụng và các host Preview vẫn giữ quy tắc tương ứng.
5. **Kỹ thuật và chủ dự án kiểm tra tương tác.** Gửi thử nội dung giả lập trong khung chat và thấy trả lời tại chỗ, một đường dẫn Zalo ở VI hoặc Telegram ở EN. Xác minh Turnstile nạp được, yêu cầu thiếu xác thực bị từ chối và chỉ gửi một biểu mẫu liên hệ có nhãn QA khi chủ dự án cho phép. Kiểm tra một bản ghi tương ứng ở D1/Google Sheets bằng tài khoản vận hành. Giữ hồ sơ QA đã được chỉ định trong bàn giao. Ghi kết quả theo thiết bị và ngôn ngữ, tách kết quả kỹ thuật khỏi xác nhận của chủ dự án.

### Quay lui khi lỗi

Chốt quyền quay lui khẩn cấp cùng đợt duyệt mở website. Kích hoạt khi cổng bảo trì sai, mở nhầm nội dung, mất chức năng liên hệ, hoặc có lỗi nghiêm trọng ở website/SEO.

1. Với lỗi sau khi mở, đưa cấu hình Production về `BIOA_SITE_MODE=maintenance`. Nếu cần đóng site ngay, dùng Cloudflare → Deployments → bản Production **đã xác minh ở chế độ maintenance** → **Rollback to this deployment**. Nếu lỗi do ứng viên R29, chọn bản trước R29 ở `9d044a7` (ID tiền tố ghi nhận `d187b3a4`, đối chiếu ID đầy đủ trước khi chuyển). [Cloudflare Pages Rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/)
2. Kiểm tra khách nhận lại 503 + `noindex` ở tên miền chính, URL Production và API. Xác minh `www` vẫn 301. Kiểm tra cả URL cố định của bản vừa mở; nếu nó vẫn phục vụ công khai, báo chủ dự án và xử lý riêng trên Cloudflare trong phạm vi quyền đã duyệt.
3. Sau khi dịch vụ đã an toàn, sửa lịch sử theo hướng tiến bằng PR revert có phê duyệt. Nếu chỉ lỗi nội dung ghim và có gói cũ được duyệt, chạy `node tools/cms-release.mjs pin <archive-cũ> --approved-by '<tên người duyệt>'`, rồi `verify` và triển khai theo quy trình bảo trì. Lần đầu ghim chưa có archive cũ, nên hoàn tác commit phát hành để build dùng nội dung trong mã nguồn. Giữ đợt khôi phục Sanity độc lập với việc quay lui Production.

R30 bắt đầu sau khi R29 hoàn tất. Dịch tự động vẫn hoãn và AI live cần quyết định riêng của chủ dự án.
