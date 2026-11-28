/**
 * Component SiteHeader & Cascading Category Menu (js/components/header.js)
 * - Thanh điều hướng (.site-header) luôn cố định ở đầu trang (position: fixed top: 0) khi lăn chuột.
 * - Bỏ nút "Trang chủ" riêng lẻ (click vào Logo Thorakao đã quay về trang chủ).
 * - Gom 5 mục: Giới thiệu, Sản phẩm, Ưu đãi, Tin tức và Liên hệ vào 1 nút "Danh mục" duy nhất.
 * - Icon cân đối với nút, bỏ khung viền ngoài.
 * - Các mục con hiển thị khi hover (flyout) không để icon ở đầu.
 */
import { getCartTotalQuantity } from '../services/cart-service.js';
import { getCurrentAdminSession } from '../services/auth-service.js';
import { APP_CONFIG } from '../config.js';
import { escapeHtml, getQueryParam } from '../utils/format.js';

export async function initSiteHeader(activeNav = '') {
  const headerMount = document.getElementById('site-header-mount');
  if (!headerMount) return;

  const currentQuery = getQueryParam('q') || '';
  const cartQty = getCartTotalQuantity();
  const hotline = APP_CONFIG?.CONTACT_INFO?.hotline || '(028) 3832 5946';
  const supportEmail = APP_CONFIG?.CONTACT_INFO?.supportEmail || 'huuthinhit2203@gmail.com';

  headerMount.innerHTML = `
    <!-- Tầng 1: Mona Dark Topbar -->
    <div class="mona-header-top" id="mona-header-top">
      <div class="container mona-header-top-inner">
        <div class="mona-top-contact-list">
          <a href="tel:02838325946" class="mona-top-contact-item">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
            </svg>
            <span>(+84) ${escapeHtml(hotline)}</span>
          </a>
          <span class="mona-top-divider" aria-hidden="true"></span>
          <a href="mailto:${escapeHtml(supportEmail)}" class="mona-top-contact-item">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
              <polyline points="22,6 12,13 2,6"></polyline>
            </svg>
            <span>${escapeHtml(supportEmail)}</span>
          </a>
          <span class="mona-top-divider" aria-hidden="true"></span>
          <span>Miễn phí giao hàng toàn quốc cho đơn từ <strong style="color: #F5D061;">200.000 ₫</strong></span>
        </div>

        <div class="mona-top-right-list">
          <span class="mona-currency-badge">VND, ₫</span>
          <span class="mona-top-divider" aria-hidden="true"></span>
          <a href="login.html" id="top-auth-link" class="mona-top-link">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
            </svg>
            <span id="top-auth-label">Quản trị</span>
          </a>
          <span class="mona-top-divider" aria-hidden="true"></span>
          <a href="cart.html" class="mona-top-link">
            <span>Giỏ hàng (<span id="top-cart-count">${cartQty}</span>)</span>
          </a>
        </div>
      </div>
    </div>

    <!-- Khoảng đệm giữ chỗ khi thanh Header chuyển sang position: fixed lúc cuộn trang -->
    <div class="site-header-placeholder" id="site-header-placeholder"></div>

    <!-- Tầng 2: Thanh Điều Hướng Chính luôn cố định ở đầu trang khi lăn chuột -->
    <header class="site-header" id="site-header">
      <div class="container header-inner">
        <a href="index.html" class="brand-logo" aria-label="Về trang chủ Thorakao" title="Về trang chủ Thorakao">
          <img src="assets/images/logo/logo.png" alt="Logo Thorakao" width="170" height="46" />
        </a>

        <!-- Nút "Danh mục" duy nhất gom Giới thiệu, Sản phẩm, Ưu đãi, Tin tức và Liên hệ -->
        <nav class="main-nav" aria-label="Điều hướng chính">
          <div class="nav-category-wrap" id="nav-category-wrap">
            <button
              type="button"
              class="nav-category-btn ${activeNav === 'products' ? 'is-active' : ''}"
              id="nav-category-btn"
              aria-expanded="false"
              aria-haspopup="true"
              aria-controls="nav-category-dropdown"
            >
              <svg class="nav-category-grid-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="3" y="3" width="7" height="7" rx="1.5"></rect>
                <rect x="14" y="3" width="7" height="7" rx="1.5"></rect>
                <rect x="14" y="14" width="7" height="7" rx="1.5"></rect>
                <rect x="3" y="14" width="7" height="7" rx="1.5"></rect>
              </svg>
              <span>Danh mục</span>
              <svg class="nav-category-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="6 9 12 15 18 9"></polyline>
              </svg>
            </button>

            <div class="nav-category-dropdown" id="nav-category-dropdown" role="menu" aria-label="Menu Danh mục">
              <div class="mega-col-title">Danh mục điều hướng</div>
              <ul class="nav-cat-primary-list">
                <!-- 1. GIỚI THIỆU -->
                <li class="nav-cat-item">
                  <a href="index.html#home_ii_down_page" class="nav-cat-primary-link" data-close-cat-menu>
                    <span class="nav-cat-icon" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"></path>
                        <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"></path>
                      </svg>
                    </span>
                    <div class="nav-cat-text">
                      <strong>Giới thiệu</strong>
                      <span>Thương hiệu thảo mộc từ 1961</span>
                    </div>
                    <svg class="nav-cat-arrow" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <polyline points="9 18 15 12 9 6"></polyline>
                    </svg>
                  </a>

                  <!-- Flyout khi hover vào "Giới thiệu" (Không có icon ở đầu các nút con) -->
                  <div class="nav-cat-flyout" aria-label="Chi tiết mục Giới thiệu">
                    <div class="nav-flyout-main">
                      <h3 class="mega-col-title">Về thương hiệu Thorakao</h3>
                      <ul class="nav-flyout-list">
                        <li>
                          <a href="index.html#home_ii_down_page" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Câu chuyện thương hiệu Thorakao</strong>
                            <span>Hơn 60 năm gìn giữ tinh hoa mỹ phẩm thảo dược Việt Nam</span>
                          </a>
                        </li>
                        <li>
                          <a href="index.html#heading-herbal-benefits" class="nav-flyout-link" data-close-cat-menu>
                            <strong>8 Lợi ích tinh chất thảo mộc</strong>
                            <span>100% chiết xuất thực vật, không Corticoid, không Paraben</span>
                          </a>
                        </li>
                        <li>
                          <a href="index.html#heading-testimonials" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Khách hàng nói gì về Thorakao</strong>
                            <span>Cảm nhận thực tế từ các thế hệ khách hàng thân thiết</span>
                          </a>
                        </li>
                      </ul>
                    </div>

                    <div class="mega-promo-card">
                      <img src="assets/images/banners/nature-product-overlap.png" alt="Tinh hoa thảo mộc Thorakao" />
                      <strong style="font-size: 13.5px;">Giải Pháp Thảo Mộc Tự Nhiên</strong>
                      <span class="text-muted" style="font-size: 12px; line-height: 1.4;">An toàn, lành tính và phù hợp với làn da người Việt.</span>
                      <a href="index.html#home_ii_down_page" class="btn btn-primary btn-sm" data-close-cat-menu>Tìm hiểu ngay</a>
                    </div>
                  </div>
                </li>

                <!-- 2. SẢN PHẨM -->
                <li class="nav-cat-item">
                  <a href="products.html" class="nav-cat-primary-link ${activeNav === 'products' ? 'is-active' : ''}" data-close-cat-menu>
                    <span class="nav-cat-icon" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path>
                        <path d="M3 6h18"></path>
                        <path d="M16 10a4 4 0 0 1-8 0"></path>
                      </svg>
                    </span>
                    <div class="nav-cat-text">
                      <strong>Sản phẩm</strong>
                      <span>Các dòng mỹ phẩm chính hãng</span>
                    </div>
                    <svg class="nav-cat-arrow" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <polyline points="9 18 15 12 9 6"></polyline>
                    </svg>
                  </a>

                  <!-- Flyout khi hover vào "Sản phẩm": Hiển thị các dòng sản phẩm (Không có icon ở đầu) -->
                  <div class="nav-cat-flyout" aria-label="Các dòng sản phẩm Thorakao">
                    <div class="nav-flyout-main">
                      <h3 class="mega-col-title">Các dòng sản phẩm</h3>
                      <ul class="nav-flyout-list">
                        <li>
                          <a href="products.html" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Tất cả sản phẩm Thorakao</strong>
                            <span>Khám phá trọn bộ danh mục mỹ phẩm thảo dược chính hãng</span>
                          </a>
                        </li>
                        <li>
                          <a href="products.html?category=cham-soc-da-mat" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Chăm sóc da mặt</strong>
                            <span>Kem nghệ Leyna, Kem Sâm, Kem dưỡng trắng Sữa dê &amp; Ngọc trai</span>
                          </a>
                        </li>
                        <li>
                          <a href="products.html?category=cham-soc-toc" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Chăm sóc tóc</strong>
                            <span>Dầu gội Hoa Bưởi, Bồ kết, Tỏi &amp; Lotion xịt dưỡng tóc vỏ bưởi</span>
                          </a>
                        </li>
                        <li>
                          <a href="products.html?category=cham-soc-co-the" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Chăm sóc cơ thể</strong>
                            <span>Kem Massage Gừng Tảo Nâu &amp; Kem Ngừa Nứt Gót Chân Mù U</span>
                          </a>
                        </li>
                        <li>
                          <a href="products.html?category=lam-sach-rua-mat" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Làm sạch &amp; Sữa rửa mặt</strong>
                            <span>Sữa rửa mặt hạt nghệ ngừa mụn, Sữa bò tươi &amp; Dưa leo</span>
                          </a>
                        </li>
                      </ul>
                    </div>

                    <div class="mega-promo-card">
                      <img src="assets/images/products/kem-nghe-7g.jpg" alt="Kem Nghệ Thorakao 7g" />
                      <strong style="font-size: 13.5px;">Biểu tượng Kem Nghệ 7g</strong>
                      <span class="text-primary" style="font-weight: 800; font-size: 15px;">47.000 ₫</span>
                      <a href="product.html?id=22222222-2222-4222-8222-222222222203" class="btn btn-primary btn-sm" data-close-cat-menu>Xem ngay</a>
                    </div>
                  </div>
                </li>

                <!-- 3. ƯU ĐÃI -->
                <li class="nav-cat-item">
                  <a href="index.html#mona-sec-uu-dai" class="nav-cat-primary-link" data-close-cat-menu>
                    <span class="nav-cat-icon" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path>
                        <line x1="7" y1="7" x2="7.01" y2="7"></line>
                      </svg>
                    </span>
                    <div class="nav-cat-text">
                      <strong>Ưu đãi</strong>
                      <span>Khuyến mãi &amp; Freeship từ 200K</span>
                    </div>
                    <svg class="nav-cat-arrow" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <polyline points="9 18 15 12 9 6"></polyline>
                    </svg>
                  </a>

                  <!-- Flyout khi hover vào "Ưu đãi" (Không có icon ở đầu) -->
                  <div class="nav-cat-flyout" aria-label="Chương trình ưu đãi Thorakao">
                    <div class="nav-flyout-main">
                      <h3 class="mega-col-title">Chương trình ưu đãi nổi bật</h3>
                      <ul class="nav-flyout-list">
                        <li>
                          <a href="index.html#mona-sec-uu-dai" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Bộ sưu tập ưu đãi trong ngày</strong>
                            <span>Các sản phẩm bán chạy nhất với mức giá ưu đãi chính hãng</span>
                          </a>
                        </li>
                        <li>
                          <a href="products.html" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Miễn phí vận chuyển toàn quốc</strong>
                            <span>Áp dụng tự động cho mọi đơn hàng có giá trị từ 200.000 ₫</span>
                          </a>
                        </li>
                        <li>
                          <a href="products.html?category=cham-soc-da-mat" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Combo dưỡng sáng da thảo dược</strong>
                            <span>Kết hợp Sữa rửa mặt hạt nghệ &amp; Kem nghệ dưỡng da ban đêm</span>
                          </a>
                        </li>
                        <li>
                          <a href="products.html?category=cham-soc-toc" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Combo ngăn rụng &amp; phục hồi tóc</strong>
                            <span>Bộ đôi Dầu gội Hoa Bưởi &amp; Lotion dưỡng tóc tinh dầu vỏ bưởi</span>
                          </a>
                        </li>
                      </ul>
                    </div>

                    <div class="mega-promo-card">
                      <img src="assets/images/products/lotion-duong-toc-buoi-150ml.png" alt="Lotion Dưỡng Tóc Tinh Dầu Bưởi" />
                      <strong style="font-size: 13.5px;">Lotion Tinh Dầu Bưởi 150ml</strong>
                      <span class="text-primary" style="font-weight: 800; font-size: 15px;">142.000 ₫</span>
                      <a href="product.html?id=22222222-2222-4222-8222-222222222206" class="btn btn-primary btn-sm" data-close-cat-menu>Săn ưu đãi</a>
                    </div>
                  </div>
                </li>

                <!-- 4. TIN TỨC -->
                <li class="nav-cat-item">
                  <a href="index.html#mona-sec-blog" class="nav-cat-primary-link" data-close-cat-menu>
                    <span class="nav-cat-icon" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"></path>
                        <line x1="8" y1="7" x2="16" y2="7"></line>
                        <line x1="8" y1="11" x2="14" y2="11"></line>
                      </svg>
                    </span>
                    <div class="nav-cat-text">
                      <strong>Tin tức</strong>
                      <span>Bí quyết làm đẹp từ thảo dược</span>
                    </div>
                    <svg class="nav-cat-arrow" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <polyline points="9 18 15 12 9 6"></polyline>
                    </svg>
                  </a>

                  <!-- Flyout khi hover vào "Tin tức" (Không có icon ở đầu) -->
                  <div class="nav-cat-flyout" aria-label="Chuyên mục Tin tức và Cẩm nang">
                    <div class="nav-flyout-main">
                      <h3 class="mega-col-title">Tin tức &amp; Cẩm nang làm đẹp</h3>
                      <ul class="nav-flyout-list">
                        <li>
                          <a href="index.html#mona-sec-blog" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Tất cả bài viết Cẩm nang làm đẹp</strong>
                            <span>Tổng hợp kiến thức chăm sóc da và tóc chuẩn khoa học thảo mộc</span>
                          </a>
                        </li>
                        <li>
                          <a href="product.html?id=22222222-2222-4222-8222-222222222203" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Bí quyết dưỡng sáng da từ củ nghệ tươi</strong>
                            <span>Chu trình làm mờ thâm mụn với Sữa rửa mặt hạt nghệ &amp; Kem nghệ 7g</span>
                          </a>
                        </li>
                        <li>
                          <a href="product.html?id=22222222-2222-4222-8222-222222222206" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Phục hồi tóc khô xơ với Hoa Bưởi &amp; Bồ Kết</strong>
                            <span>Cách kết hợp dầu gội thảo mộc và lotion xịt dưỡng kích thích mọc tóc</span>
                          </a>
                        </li>
                        <li>
                          <a href="product.html?id=22222222-2222-4222-8222-222222222201" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Massage săn chắc cơ thể từ Gừng &amp; Tảo nâu</strong>
                            <span>Liệu pháp thư giãn, giữ ấm và dưỡng ẩm làn da cơ thể tại nhà</span>
                          </a>
                        </li>
                      </ul>
                    </div>

                    <div class="mega-promo-card">
                      <img src="assets/images/products/SP-KemMassage.jpg" alt="Kem Massage Gừng Tảo Nâu" />
                      <strong style="font-size: 13.5px;">Cẩm Nang Thảo Dược Việt</strong>
                      <span class="text-muted" style="font-size: 12px; line-height: 1.4;">Mẹo chăm sóc sắc đẹp tự nhiên được cập nhật mỗi tuần.</span>
                      <a href="index.html#mona-sec-blog" class="btn btn-primary btn-sm" data-close-cat-menu>Đọc bài viết</a>
                    </div>
                  </div>
                </li>

                <!-- 5. LIÊN HỆ -->
                <li class="nav-cat-item">
                  <a href="#site-footer" class="nav-cat-primary-link" data-close-cat-menu>
                    <span class="nav-cat-icon" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                      </svg>
                    </span>
                    <div class="nav-cat-text">
                      <strong>Liên hệ</strong>
                      <span>Hotline &amp; Hỗ trợ khách hàng</span>
                    </div>
                    <svg class="nav-cat-arrow" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <polyline points="9 18 15 12 9 6"></polyline>
                    </svg>
                  </a>

                  <!-- Flyout khi hover vào "Liên hệ" (Không có icon ở đầu) -->
                  <div class="nav-cat-flyout" aria-label="Thông tin liên hệ Thorakao">
                    <div class="nav-flyout-main">
                      <h3 class="mega-col-title">Kênh liên hệ &amp; Chăm sóc khách hàng</h3>
                      <ul class="nav-flyout-list">
                        <li>
                          <a href="tel:02838325946" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Tổng đài tư vấn: (+84) ${escapeHtml(hotline)}</strong>
                            <span>Hỗ trợ đặt hàng và tư vấn sản phẩm (08:00 – 17:30, Thứ 2 – Thứ 7)</span>
                          </a>
                        </li>
                        <li>
                          <a href="mailto:${escapeHtml(supportEmail)}" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Email CSKH: ${escapeHtml(supportEmail)}</strong>
                            <span>Giải đáp thắc mắc về đơn hàng, đại lý và chính sách đổi trả</span>
                          </a>
                        </li>
                        <li>
                          <a href="#site-footer" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Trụ sở chính tại TP. Hồ Chí Minh</strong>
                            <span>241Bis Cách Mạng Tháng Tám, Phường 4, Quận 3, TP. Hồ Chí Minh</span>
                          </a>
                        </li>
                      </ul>
                    </div>

                    <div class="mega-promo-card">
                      <img src="assets/images/logo/logo.png" alt="Thorakao Việt Nam" style="height: 64px; object-fit: contain;" />
                      <strong style="font-size: 13.5px;">Hỗ Trợ Trực Tuyến</strong>
                      <span class="text-muted" style="font-size: 12px; line-height: 1.4;">Cam kết sản phẩm chính hãng 100% từ Công ty Lan Hảo.</span>
                      <a href="tel:02838325946" class="btn btn-primary btn-sm" data-close-cat-menu>Gọi ngay</a>
                    </div>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </nav>

        <div class="header-actions">
          <form class="header-search-form" action="products.html" method="GET" role="search">
            <label for="header-search-input" class="sr-only">Tìm kiếm sản phẩm Thorakao</label>
            <input
              type="search"
              id="header-search-input"
              name="q"
              class="header-search-input"
              placeholder="Tìm kem nghệ, dầu gội bưởi..."
              value="${escapeHtml(currentQuery)}"
            />
            <button type="submit" class="header-search-btn" aria-label="Tìm kiếm">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
                <circle cx="11" cy="11" r="7"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
            </button>
          </form>

          <a href="login.html" id="header-account-link" class="header-icon-btn ${activeNav === 'auth' ? 'is-active' : ''}" title="Khu vực Quản trị (Admin)">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
            </svg>
            <span class="header-action-text" id="header-account-label">Quản trị</span>
          </a>

          <a href="cart.html" class="header-icon-btn header-cart-link" aria-label="Giỏ hàng">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <circle cx="9" cy="21" r="1"></circle>
              <circle cx="20" cy="21" r="1"></circle>
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
            </svg>
            <span class="header-action-text">Giỏ hàng</span>
            <span class="cart-badge" id="header-cart-badge">${cartQty}</span>
          </a>

          <button
            type="button"
            class="mobile-menu-toggle"
            id="mobile-menu-toggle"
            aria-label="Mở menu danh mục"
            aria-expanded="false"
            aria-controls="mobile-nav-drawer"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>
        </div>
      </div>

      <!-- Menu di động -->
      <div class="mobile-nav-drawer" id="mobile-nav-drawer">
        <form class="header-search-form" style="width: 100%;" action="products.html" method="GET" role="search">
          <label for="mobile-search-input" class="sr-only">Tìm kiếm sản phẩm</label>
          <input
            type="search"
            id="mobile-search-input"
            name="q"
            class="header-search-input"
            placeholder="Tìm kiếm sản phẩm Thorakao..."
            value="${escapeHtml(currentQuery)}"
          />
          <button type="submit" class="header-search-btn" aria-label="Tìm kiếm">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
              <circle cx="11" cy="11" r="7"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
          </button>
        </form>
        <nav class="mobile-nav-list" aria-label="Danh mục di động">
          <div style="font-size: 11.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: var(--color-primary); padding: 8px 12px 2px;">
            Danh mục
          </div>
          <a href="index.html#home_ii_down_page" data-close-mobile-menu>Giới thiệu</a>
          <a href="products.html" class="${activeNav === 'products' ? 'is-active' : ''}" data-close-mobile-menu>Sản phẩm</a>
          <a href="products.html?category=cham-soc-da-mat" style="padding-left: 24px; font-weight: 500;" data-close-mobile-menu>— Chăm sóc da mặt</a>
          <a href="products.html?category=cham-soc-toc" style="padding-left: 24px; font-weight: 500;" data-close-mobile-menu>— Chăm sóc tóc</a>
          <a href="products.html?category=cham-soc-co-the" style="padding-left: 24px; font-weight: 500;" data-close-mobile-menu>— Chăm sóc cơ thể</a>
          <a href="products.html?category=lam-sach-rua-mat" style="padding-left: 24px; font-weight: 500;" data-close-mobile-menu>— Sữa rửa mặt</a>
          <a href="index.html#mona-sec-uu-dai" data-close-mobile-menu>Ưu đãi</a>
          <a href="index.html#mona-sec-blog" data-close-mobile-menu>Tin tức</a>
          <a href="#site-footer" data-close-mobile-menu>Liên hệ</a>
          <a href="login.html" id="mobile-account-link" data-close-mobile-menu>Khu vực Quản trị (Admin)</a>
        </nav>
      </div>
    </header>
  `;

  // Xử lý ghim cố định thanh điều hướng (position: fixed top: 0) ngay khi lăn chuột qua thanh topbar
  const siteHeader = document.getElementById('site-header');
  const topBar = document.getElementById('mona-header-top');
  const placeholder = document.getElementById('site-header-placeholder');

  const onScroll = () => {
    if (!siteHeader) return;
    const threshold = topBar && topBar.offsetHeight > 0 ? topBar.offsetHeight : 1;
    if (window.scrollY >= threshold) {
      if (!siteHeader.classList.contains('is-fixed')) {
        if (placeholder) {
          placeholder.style.height = `${siteHeader.offsetHeight}px`;
          placeholder.classList.add('is-active');
        }
        siteHeader.classList.add('is-fixed', 'is-scrolled');
      }
    } else {
      if (siteHeader.classList.contains('is-fixed')) {
        siteHeader.classList.remove('is-fixed', 'is-scrolled');
        if (placeholder) {
          placeholder.style.height = '0px';
          placeholder.classList.remove('is-active');
        }
      }
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  // Xử lý đóng/mở nút "Danh mục" trên Desktop (hỗ trợ cả click lẫn hover và phím Escape)
  const catWrap = document.getElementById('nav-category-wrap');
  const catBtn = document.getElementById('nav-category-btn');
  if (catWrap && catBtn) {
    catBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = catWrap.classList.toggle('is-open');
      catBtn.setAttribute('aria-expanded', String(isOpen));
    });

    catWrap.querySelectorAll('[data-close-cat-menu]').forEach((link) => {
      link.addEventListener('click', () => {
        catWrap.classList.remove('is-open');
        catBtn.setAttribute('aria-expanded', 'false');
      });
    });

    document.addEventListener('click', (e) => {
      if (!catWrap.contains(e.target)) {
        catWrap.classList.remove('is-open');
        catBtn.setAttribute('aria-expanded', 'false');
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        catWrap.classList.remove('is-open');
        catBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // Menu drawer trên Mobile
  const toggleBtn = document.getElementById('mobile-menu-toggle');
  const drawer = document.getElementById('mobile-nav-drawer');
  if (toggleBtn && drawer) {
    toggleBtn.addEventListener('click', () => {
      const isOpen = drawer.classList.toggle('is-open');
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
    });
    drawer.querySelectorAll('[data-close-mobile-menu]').forEach((link) => {
      link.addEventListener('click', () => {
        drawer.classList.remove('is-open');
        toggleBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  window.addEventListener('thorakao:cart-updated', (e) => {
    const qty = String(e.detail?.totalQuantity ?? getCartTotalQuantity());
    const badge = document.getElementById('header-cart-badge');
    const topCount = document.getElementById('top-cart-count');
    if (badge) badge.textContent = qty;
    if (topCount) topCount.textContent = qty;
  });

  try {
    const adminSession = await getCurrentAdminSession();
    if (adminSession) {
      const isInsideAdmin = window.location.pathname.replace(/\\/g, '/').includes('/admin/');
      const adminUrl = isInsideAdmin ? 'index.html' : 'admin/index.html';
      const displayName = `Admin (${adminSession.role.toUpperCase()})`;
      const accountLink = document.getElementById('header-account-link');
      const accountLabel = document.getElementById('header-account-label');
      const topAuthLink = document.getElementById('top-auth-link');
      const topAuthLabel = document.getElementById('top-auth-label');
      const mobileLink = document.getElementById('mobile-account-link');
      if (accountLink) accountLink.href = adminUrl;
      if (accountLabel) accountLabel.textContent = displayName;
      if (topAuthLink) topAuthLink.href = adminUrl;
      if (topAuthLabel) topAuthLabel.textContent = displayName;
      if (mobileLink) mobileLink.href = adminUrl;
    }
  } catch {
    // Guest user
  }
}
