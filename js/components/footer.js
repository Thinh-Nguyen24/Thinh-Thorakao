/**
 * Component SiteFooter (js/components/footer.js)
 * Bố cục theo SEC 22, SEC 23 & SEC 25-29 của https://sacdep24.monamedia.net/:
 * 1. Dải 4 Cam kết Dịch vụ (Giao hàng nhanh, Hỗ trợ 24/7, Thanh toán an toàn, Đổi trả / Chính hãng)
 * 2. Dải 6 Hình ảnh sản phẩm Visual Showcase (Instagram/Product Gallery Strip)
 * 3. Footer 4 cột nền tối sang trọng (Thương hiệu, Danh mục, Hỗ trợ khách hàng, Liên hệ)
 */
import { APP_CONFIG } from '../config.js';
import { escapeHtml } from '../utils/format.js';

export function initSiteFooter() {
  const footerMount = document.getElementById('site-footer-mount');
  if (!footerMount) return;

  const hotline = APP_CONFIG?.CONTACT_INFO?.hotline || '(028) 3832 5946';
  const supportEmail = APP_CONFIG?.CONTACT_INFO?.supportEmail || 'huuthinhit2203@gmail.com';
  const address =
    APP_CONFIG?.CONTACT_INFO?.address ||
    '241bis Cách Mạng Tháng Tám, Phường 4, Quận 3, TP. Hồ Chí Minh';

  footerMount.innerHTML = `
    <!-- SEC 22: 4 Cam kết dịch vụ trước Footer -->
    <section class="service-guarantees-strip" aria-label="Cam kết dịch vụ Thorakao">
      <div class="container service-guarantees-grid">
        <div class="service-guarantee-card">
          <div class="service-guarantee-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="1" y="3" width="15" height="13"></rect>
              <polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon>
              <circle cx="5.5" cy="18.5" r="2.5"></circle>
              <circle cx="18.5" cy="18.5" r="2.5"></circle>
            </svg>
          </div>
          <div>
            <h3 class="service-guarantee-title">Giao Hàng Nhanh Chóng</h3>
            <p class="service-guarantee-desc">Miễn phí vận chuyển cho đơn từ 200.000 ₫. Đơn dưới 200.000 ₫ phí ship tiêu chuẩn 35.000 ₫.</p>
          </div>
        </div>

        <div class="service-guarantee-card">
          <div class="service-guarantee-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
            </svg>
          </div>
          <div>
            <h3 class="service-guarantee-title">Hỗ Trợ Khách Hàng 24/7</h3>
            <p class="service-guarantee-desc">Đội ngũ tư vấn luôn sẵn sàng giải đáp thắc mắc về cách chăm sóc da và tóc thảo mộc.</p>
          </div>
        </div>

        <div class="service-guarantee-card">
          <div class="service-guarantee-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
            </svg>
          </div>
          <div>
            <h3 class="service-guarantee-title">Thanh Toán An Toàn 100%</h3>
            <p class="service-guarantee-desc">Giá bán, tồn kho và phí giao hàng được xác minh tự động phía máy chủ với Supabase RLS.</p>
          </div>
        </div>

        <div class="service-guarantee-card">
          <div class="service-guarantee-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
            </svg>
          </div>
          <div>
            <h3 class="service-guarantee-title">100% Chính Hãng Thorakao</h3>
            <p class="service-guarantee-desc">Sản phẩm thảo mộc truyền thống Việt Nam đã được kiểm nghiệm chất lượng an toàn cho làn da.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- SEC 23: Visual Gallery Strip 6 cột giống Instagram Strip của sacdep24.monamedia.net -->
    <div class="insta-gallery-strip" aria-label="Bộ sưu tập hình ảnh sản phẩm Thorakao">
      <a href="product.html?id=22222222-2222-4222-8222-222222222203" class="insta-gallery-item">
        <img src="assets/images/products/kem-nghe-7g.jpg" alt="Kem Nghệ Thorakao 7g" loading="lazy" />
        <div class="insta-gallery-overlay"><span>Kem Nghệ Thorakao 7g</span></div>
      </a>
      <a href="product.html?id=22222222-2222-4222-8222-222222222205" class="insta-gallery-item">
        <img src="assets/images/products/dau-goi-hoa-buoi-400ml.png" alt="Dầu Gội Hoa Bưởi 400ml" loading="lazy" />
        <div class="insta-gallery-overlay"><span>Dầu Gội Hoa Bưởi 400ml</span></div>
      </a>
      <a href="product.html?id=22222222-2222-4222-8222-222222222201" class="insta-gallery-item">
        <img src="assets/images/products/SP-KemMassage.jpg" alt="Kem Massage Gừng 200g" loading="lazy" />
        <div class="insta-gallery-overlay"><span>Kem Massage Gừng 200g</span></div>
      </a>
      <a href="product.html?id=22222222-2222-4222-8222-222222222202" class="insta-gallery-item">
        <img src="assets/images/products/SP-kemnutgot.jpg" alt="Kem Ngừa Nứt Gót Chân 50g" loading="lazy" />
        <div class="insta-gallery-overlay"><span>Kem Ngừa Nứt Gót Chân 50g</span></div>
      </a>
      <a href="product.html?id=22222222-2222-4222-8222-222222222206" class="insta-gallery-item">
        <img src="assets/images/products/lotion-duong-toc-buoi-150ml.png" alt="Lotion Tinh Dầu Bưởi 150ml" loading="lazy" />
        <div class="insta-gallery-overlay"><span>Lotion Tinh Dầu Bưởi 150ml</span></div>
      </a>
      <a href="product.html?id=22222222-2222-4222-8222-222222222210" class="insta-gallery-item">
        <img src="assets/images/products/kem-sua-de-ngoc-trai-30g.jpg" alt="Kem Dưỡng Sữa Dê & Ngọc Trai" loading="lazy" />
        <div class="insta-gallery-overlay"><span>Kem Dưỡng Sữa Dê &amp; Ngọc Trai</span></div>
      </a>
    </div>

    <!-- SEC 25-29: Footer 4 cột sang trọng của sacdep24.monamedia.net -->
    <footer class="site-footer" id="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div>
            <a href="index.html" class="footer-brand-logo-box">
              <img src="assets/images/logo/logo.png" alt="Logo Thorakao" width="160" height="38" loading="lazy" />
            </a>
            <p class="footer-desc">
              Thorakao — Thương hiệu mỹ phẩm thiên nhiên truyền thống Việt Nam với hơn 65 năm đồng hành chăm sóc làn da và mái tóc từ tinh chất Nghệ tươi, Hoa Bưởi, Bồ Kết, Gừng tươi và Tinh dầu Mù U.
            </p>
          </div>

          <div>
            <h3 class="footer-heading">Danh mục</h3>
            <ul class="footer-links">
              <li><a href="index.html">Trang chủ</a></li>
              <li><a href="index.html#home_ii_down_page">Giới thiệu thương hiệu</a></li>
              <li><a href="products.html">Tất cả sản phẩm</a></li>
              <li><a href="products.html?category=cham-soc-da-mat">Chăm sóc da mặt</a></li>
              <li><a href="products.html?category=cham-soc-toc">Chăm sóc tóc thảo dược</a></li>
              <li><a href="products.html?category=cham-soc-co-the">Chăm sóc cơ thể &amp; Gót chân</a></li>
            </ul>
          </div>

          <div>
            <h3 class="footer-heading">Hỗ trợ khách hàng</h3>
            <ul class="footer-links">
              <li><a href="cart.html">Giỏ hàng &amp; Phí vận chuyển</a></li>
              <li><a href="account.html">Theo dõi đơn hàng</a></li>
              <li><a href="checkout.html">Phương thức thanh toán</a></li>
              <li><a href="register.html">Đăng ký thành viên</a></li>
              <li><span>Chính sách giao hàng: Miễn phí từ 200.000 ₫</span></li>
            </ul>
          </div>

          <div>
            <h3 class="footer-heading">Liên hệ</h3>
            <ul class="footer-links">
              <li class="footer-contact-row">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                  <circle cx="12" cy="10" r="3"></circle>
                </svg>
                <span>Địa chỉ: ${escapeHtml(address)}</span>
              </li>
              <li class="footer-contact-row">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                </svg>
                <a href="tel:02838325946">(+84) ${escapeHtml(hotline)}</a>
              </li>
              <li class="footer-contact-row">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                  <polyline points="22,6 12,13 2,6"></polyline>
                </svg>
                <a href="mailto:${escapeHtml(supportEmail)}">${escapeHtml(supportEmail)}</a>
              </li>
            </ul>
          </div>
        </div>

        <div class="footer-bottom">
          <span>&copy; ${new Date().getFullYear()} Thorakao Vietnam — Công ty TNHH Sản Xuất Mỹ Phẩm Lan Hảo.</span>
          <span>Bảo mật dữ liệu với Supabase Row Level Security (RLS) &amp; Edge Functions.</span>
        </div>
      </div>
    </footer>
  `;
}
