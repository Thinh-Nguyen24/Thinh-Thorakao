/**
 * Component SiteHeader & MegaMenu (js/components/header.js)
 * Thiết kế theo bố cục 2 tầng của https://sacdep24.monamedia.net/:
 * - Tầng 1 (mona-header-top): Hotline, Email, Tiền tệ VND ₫, Đăng nhập, Giỏ hàng
 * - Tầng 2 (mona-header-main sticky): Logo, Menu chính + Mega Menu 4 cột, Tìm kiếm, Giỏ hàng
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
    <!-- Tầng 1: Mona Dark Topbar (SEC 1 của sacdep24.monamedia.net) -->
    <div class="mona-header-top">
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

    <!-- Tầng 2: Sticky Main Header kèm Mega Menu (SEC 2-4 của sacdep24.monamedia.net) -->
    <header class="site-header" id="site-header">
      <div class="container header-inner">
        <a href="index.html" class="brand-logo" aria-label="Trang chủ Thorakao">
          <img src="assets/images/logo/logo.png" alt="Logo Thorakao" width="170" height="46" />
        </a>

        <nav class="main-nav" aria-label="Điều hướng chính">
          <div class="nav-item">
            <a href="index.html" class="nav-link ${activeNav === 'home' ? 'is-active' : ''}">Trang chủ</a>
          </div>
          <div class="nav-item">
            <a href="index.html#home_ii_down_page" class="nav-link">Giới thiệu</a>
          </div>
          <div class="nav-item nav-item--has-mega">
            <a href="products.html" class="nav-link ${activeNav === 'products' ? 'is-active' : ''}">
              <span>Sản phẩm</span>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
                <polyline points="6 9 12 15 18 9"></polyline>
              </svg>
            </a>

            <!-- Mega Menu Dropdown 4 cột giống sacdep24.monamedia.net -->
            <div class="mega-menu" role="region" aria-label="Danh mục sản phẩm chi tiết">
              <div>
                <h3 class="mega-col-title">Chăm sóc da mặt</h3>
                <ul class="mega-col-list">
                  <li><a href="products.html?category=cham-soc-da-mat">Kem nghệ truyền thống 7g</a></li>
                  <li><a href="products.html?category=cham-soc-da-mat">Kem nghệ đa sinh tố Leyna</a></li>
                  <li><a href="products.html?category=cham-soc-da-mat">Kem Sâm dưỡng da Thorakao</a></li>
                  <li><a href="products.html?category=cham-soc-da-mat">Kem dưỡng trắng Sữa Dê &amp; Ngọc Trai</a></li>
                  <li><a href="products.html?category=lam-sach-rua-mat">Sữa rửa mặt hạt nghệ ngừa mụn</a></li>
                  <li><a href="products.html?category=lam-sach-rua-mat">Sữa rửa mặt hạt nghệ sáng da</a></li>
                </ul>
              </div>

              <div>
                <h3 class="mega-col-title">Chăm sóc tóc &amp; Cơ thể</h3>
                <ul class="mega-col-list">
                  <li><a href="products.html?category=cham-soc-toc">Dầu gội xả 2in1 Hoa Bưởi 400ml</a></li>
                  <li><a href="products.html?category=cham-soc-toc">Dầu gội xả 2in1 Bồ Kết 400ml</a></li>
                  <li><a href="products.html?category=cham-soc-toc">Lotion xịt dưỡng tóc tinh dầu Bưởi</a></li>
                  <li><a href="products.html?category=cham-soc-co-the">Kem Massage Gừng tươi 200g</a></li>
                  <li><a href="products.html?category=cham-soc-co-the">Kem Ngừa Nứt Gót Chân 50g</a></li>
                  <li><a href="products.html?category=cham-soc-co-the">Kem Thoa Tay dưỡng ẩm 80g</a></li>
                </ul>
              </div>

              <div>
                <h3 class="mega-col-title">Vấn đề da &amp; Tóc</h3>
                <ul class="mega-col-list">
                  <li><a href="products.html?q=nghệ">Mụn thâm &amp; sẹo mụn</a></li>
                  <li><a href="products.html?q=sữa+dê">Da khô &amp; thiếu ẩm</a></li>
                  <li><a href="products.html?q=bưởi">Tóc gãy rụng &amp; thưa mỏng</a></li>
                  <li><a href="products.html?q=bồ+kết">Tóc khô xơ &amp; nhiều gàu</a></li>
                  <li><a href="products.html?q=nứt+gót">Gót chân khô ráp, nứt nẻ</a></li>
                  <li><a href="products.html?q=massage">Săn chắc vùng da cơ thể</a></li>
                </ul>
              </div>

              <div class="mega-promo-card">
                <img src="assets/images/products/kem-nghe-7g.jpg" alt="Kem Nghệ Thorakao 7g" />
                <strong style="font-size: 14px;">Biểu tượng Kem Nghệ Thorakao</strong>
                <span class="text-primary" style="font-weight: 800; font-size: 15px;">47.000 ₫</span>
                <a href="product.html?id=22222222-2222-4222-8222-222222222203" class="btn btn-primary btn-sm">Mua ngay</a>
              </div>
            </div>
          </div>
          <div class="nav-item">
            <a href="index.html#mona-sec-uu-dai" class="nav-link">Ưu đãi</a>
          </div>
          <div class="nav-item">
            <a href="index.html#mona-sec-blog" class="nav-link">Tin tức</a>
          </div>
          <div class="nav-item">
            <a href="#site-footer" class="nav-link">Liên hệ</a>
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
            aria-label="Mở menu điều hướng"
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
        <nav class="mobile-nav-list" aria-label="Điều hướng di động">
          <a href="index.html" class="${activeNav === 'home' ? 'is-active' : ''}">Trang chủ</a>
          <a href="products.html" class="${activeNav === 'products' ? 'is-active' : ''}">Tất cả sản phẩm</a>
          <a href="products.html?category=cham-soc-da-mat">— Chăm sóc da mặt</a>
          <a href="products.html?category=cham-soc-toc">— Chăm sóc tóc</a>
          <a href="products.html?category=cham-soc-co-the">— Chăm sóc cơ thể</a>
          <a href="products.html?category=lam-sach-rua-mat">— Sữa rửa mặt</a>
          <a href="cart.html" class="${activeNav === 'cart' ? 'is-active' : ''}">Giỏ hàng</a>
          <a href="login.html" id="mobile-account-link">Khu vực Quản trị (Admin)</a>
          <a href="#site-footer">Liên hệ</a>
        </nav>
      </div>
    </header>
  `;

  const siteHeader = document.getElementById('site-header');
  const onScroll = () => {
    if (!siteHeader) return;
    if (window.scrollY > 10) {
      siteHeader.classList.add('is-scrolled');
    } else {
      siteHeader.classList.remove('is-scrolled');
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const toggleBtn = document.getElementById('mobile-menu-toggle');
  const drawer = document.getElementById('mobile-nav-drawer');
  if (toggleBtn && drawer) {
    toggleBtn.addEventListener('click', () => {
      const isOpen = drawer.classList.toggle('is-open');
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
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
