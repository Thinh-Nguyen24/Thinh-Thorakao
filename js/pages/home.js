/**
 * Controller Trang chủ (js/pages/home.js)
 * - Hero Slider thiết kế giống 100% bố cục Banner của https://sacdep24.monamedia.net/
 *   (wdt-home-slider-style-1 + 2 nút CTA #B67E53 / #86B85E + Mũi tên Chevron SVG lớn +
 *   Huy hiệu tròn xoay 360 độ góc phải dưới + Thanh dọc động SCROLL DOWN góc trái dưới)
 * - Giữ nguyên 3 hình Banner-1.png, Banner-2.png, Banner-3.png của người dùng làm nền full-width.
 */
import { initSiteHeader } from '../components/header.js?v=5';
import { initSiteFooter } from '../components/footer.js';
import {
  renderLoadingState,
  renderEmptyState,
  renderErrorState
} from '../components/loading.js';
import {
  renderProductGrid,
  bindProductCardEvents
} from '../components/product-card.js?v=2';
import {
  getBanners,
  getProducts
} from '../services/product-service.js';
import { escapeHtml, onReady } from '../utils/format.js';

let allHomeProducts = [];
let heroSlideIndex = 0;
let heroIntervalId = null;

function renderHeroSlider(banners) {
  const heroMount = document.getElementById('hero-banner-mount');
  if (!heroMount) return;

  const b1 = banners.find((b) => b.placement === 'hero') || banners[0] || {};
  const b2 = banners.find((b) => b.placement === 'middle') || banners[1] || {};
  const b3 = banners.find((b) => b.placement === 'promotion') || banners[2] || {};

  const slides = [
    {
      titleLine1: 'Sản Phẩm',
      titleLine2: 'Từ Thiên Nhiên',
      btn1Text: 'Mua Ngay',
      btn1Url: b1.target_url || 'products.html?category=cham-soc-toc',
      btn2Text: 'Liên hệ ngay',
      btn2Url: '#site-footer',
      bgImage: 'assets/images/banners/Banner-1.png'
    },
    {
      titleLine1: 'Làm Đẹp Tự Nhiên',
      titleLine2: 'Được Chứng Nhận',
      btn1Text: 'Mua Ngay',
      btn1Url: b2.target_url || 'products.html?category=lam-sach-rua-mat',
      btn2Text: 'Miễn Ship 200K',
      btn2Url: 'products.html',
      bgImage: 'assets/images/banners/Banner-2.png'
    },
    {
      titleLine1: 'Tinh Chất',
      titleLine2: 'Tự Nhiên',
      btn1Text: 'Mua Sắm Ngay',
      btn1Url: b3.target_url || 'products.html?category=cham-soc-da-mat',
      btn2Text: '100% Thảo Mộc',
      btn2Url: '#home_ii_down_page',
      bgImage: 'assets/images/banners/Banner-3.png'
    }
  ];

  heroMount.innerHTML = `
    <div class="wdt-hero-slider-holder">
      <!-- Nút mũi tên Chevron lớn bên trái (Trước) giống sacdep24.monamedia.net -->
      <button
        type="button"
        class="wdt-hero-arrow wdt-hero-arrow--prev"
        id="hero-prev-btn"
        aria-label="Trước"
        title="Trước"
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true">
          <path d="M74.5,97L25.5,50L74.5,3" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"></path>
        </svg>
      </button>

      <!-- Nút mũi tên Chevron lớn bên phải (Sau) giống sacdep24.monamedia.net -->
      <button
        type="button"
        class="wdt-hero-arrow wdt-hero-arrow--next"
        id="hero-next-btn"
        aria-label="Sau"
        title="Sau"
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true">
          <path d="M25.5,3l49.1,47L25.5,97" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"></path>
        </svg>
      </button>

      <!-- 3 Slides lấy hình Banner-1.png, Banner-2.png, Banner-3.png làm nền full-width -->
      ${slides
        .map(
          (sl, idx) => `
        <div
          class="wdt-hero-slide ${idx === 0 ? 'is-active' : ''}"
          data-hero-slide="${idx}"
          style="background-image: url('${escapeHtml(sl.bgImage)}');"
        >
          <div class="wdt-hero-overlay"></div>
          <div class="wdt-hero-inner-container">
            <div class="wdt-hero-left-col">
              <div class="wdt-heading-holder">
                <h2 class="wdt-heading-title-wrapper">
                  <span class="wdt-heading-title">${escapeHtml(sl.titleLine1)}</span>
                </h2>
                <div class="wdt-heading-content-wrapper">${escapeHtml(sl.titleLine2)}</div>
              </div>
              <div class="wdt-hero-btn-row">
                <a href="${escapeHtml(sl.btn1Url)}" class="wdt-hero-btn wdt-hero-btn--primary">
                  <span>${escapeHtml(sl.btn1Text)}</span>
                </a>
                <a href="${escapeHtml(sl.btn2Url)}" class="wdt-hero-btn wdt-hero-btn--secondary">
                  <span>${escapeHtml(sl.btn2Text)}</span>
                </a>
              </div>
            </div>
            <div></div>
          </div>
        </div>
      `
        )
        .join('')}

      <!-- Huy hiệu tròn xoay 360 độ góc phải dưới (wdt-rotate-image-style-1 của sacdep24.monamedia.net) -->
      <div class="wdt-rotate-image-style-1" aria-hidden="true">
        <div class="wdt-rotate-image-container">
          <div class="wdt-rotate-ring">
            <svg viewBox="0 0 200 200" width="190" height="190">
              <defs>
                <path id="thorakaoCirclePath" d="M 100, 100 m -74, 0 a 74,74 0 1,1 148,0 a 74,74 0 1,1 -148,0" />
              </defs>
              <circle cx="100" cy="100" r="88" fill="rgba(24, 24, 24, 0.55)" stroke="rgba(255, 255, 255, 0.45)" stroke-width="1.5" />
              <text fill="#FFFFFF" font-size="12.2" font-weight="700" letter-spacing="3.1px">
                <textPath href="#thorakaoCirclePath" startOffset="0%">
                  THORAKAO VIETNAM &bull; 100% THẢO MỘC TỰ NHIÊN &bull;
                </textPath>
              </text>
            </svg>
          </div>
          <div class="wdt-rotate-center">
            <img src="assets/images/logo/logo.png" alt="Thorakao Emblem" />
          </div>
        </div>
      </div>

      <!-- Thanh dọc động Scroll Down góc trái dưới (wdt-scrol-down-arrow-style của sacdep24.monamedia.net) -->
      <div class="wdt-scrol-down-arrow-style">
        <a href="#home_ii_down_page" class="wdt-scrol-down-link">
          <span class="wdt-scrol-down-text">Scroll Down</span>
        </a>
      </div>

      <!-- Chấm chuyển slide -->
      <div class="wdt-hero-dots" role="tablist" aria-label="Chọn slide banner">
        ${slides
          .map(
            (_, idx) => `
          <button
            type="button"
            class="wdt-hero-dot ${idx === 0 ? 'is-active' : ''}"
            data-hero-dot="${idx}"
            aria-label="Banner ${idx + 1}"
          ></button>
        `
          )
          .join('')}
      </div>
    </div>
  `;

  const setSlide = (nextIdx) => {
    heroSlideIndex = (nextIdx + slides.length) % slides.length;
    heroMount.querySelectorAll('[data-hero-slide]').forEach((el, idx) => {
      el.classList.toggle('is-active', idx === heroSlideIndex);
    });
    heroMount.querySelectorAll('[data-hero-dot]').forEach((dot, idx) => {
      dot.classList.toggle('is-active', idx === heroSlideIndex);
    });
  };

  const prevBtn = document.getElementById('hero-prev-btn');
  const nextBtn = document.getElementById('hero-next-btn');

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      setSlide(heroSlideIndex - 1);
      restartTimer();
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      setSlide(heroSlideIndex + 1);
      restartTimer();
    });
  }

  heroMount.querySelectorAll('[data-hero-dot]').forEach((dot) => {
    dot.addEventListener('click', () => {
      setSlide(Number(dot.getAttribute('data-hero-dot') || 0));
      restartTimer();
    });
  });

  function restartTimer() {
    if (heroIntervalId) clearInterval(heroIntervalId);
    heroIntervalId = setInterval(() => {
      setSlide(heroSlideIndex + 1);
    }, 6000);
  }
  restartTimer();
}

function renderDealBanner() {
  const promoMount = document.getElementById('promotion-banner-mount');
  if (!promoMount) return;

  promoMount.innerHTML = `
    <div class="mona-deal-banner-split">
      <div>
        <span class="sec-eyebrow">Ưu Đãi Trong Ngày</span>
        <h2 class="section-title">Miễn Phí Vận Chuyển Toàn Quốc Cho Đơn Từ 200.000 ₫</h2>
        <p>
          Đặt mua trực tuyến các sản phẩm chăm sóc da, tóc và cơ thể chính hãng Thorakao. Đơn hàng từ 200.000 ₫ được miễn phí giao hàng toàn quốc (đơn dưới 200.000 ₫ phí ship tiêu chuẩn 35.000 ₫).
        </p>
        <div style="display: flex; gap: 12px; flex-wrap: wrap;">
          <a href="products.html" class="btn btn-gold">Mua Sắm Ngay</a>
          <a href="cart.html" class="btn btn-secondary">Kiểm tra giỏ hàng</a>
        </div>
      </div>
      <div style="display: flex; justify-content: center;">
        <img
          src="assets/images/banners/arch-trio-3.png"
          alt="Bộ sản phẩm ưu đãi Thorakao"
          style="max-height: 250px; width: auto; object-fit: contain; filter: drop-shadow(0 14px 26px rgba(0, 0, 0, 0.32));"
          loading="lazy"
        />
      </div>
    </div>
  `;
}

function renderDealTabProducts(categorySlug = '') {
  const dealProductsMount = document.getElementById('deal-tab-products-mount');
  if (!dealProductsMount) return;

  const filtered = categorySlug
    ? allHomeProducts.filter((p) => p.category_slug === categorySlug)
    : allHomeProducts;

  const displayList = filtered.slice(0, 4);
  if (displayList.length === 0) {
    dealProductsMount.innerHTML = renderEmptyState({
      title: 'Chưa có sản phẩm trong nhóm này',
      description: 'Vui lòng chọn tab danh mục khác.',
      ctaText: 'Xem tất cả sản phẩm',
      ctaHref: 'products.html'
    });
    return;
  }

  dealProductsMount.innerHTML = renderProductGrid(displayList);
  bindProductCardEvents(dealProductsMount);
}

function initDealTabs() {
  const tabsWrap = document.getElementById('home-deal-tabs');
  if (!tabsWrap) return;

  tabsWrap.querySelectorAll('[data-deal-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      tabsWrap.querySelectorAll('[data-deal-cat]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      const catSlug = btn.getAttribute('data-deal-cat') || '';
      renderDealTabProducts(catSlug);
    });
  });
}

async function loadHomePageData() {
  const productsMount = document.getElementById('featured-products-mount');

  if (productsMount) {
    productsMount.innerHTML = renderLoadingState('Đang tải bộ sưu tập mỹ phẩm Thorakao...');
  }

  try {
    const [banners, productResult] = await Promise.all([
      getBanners(),
      getProducts({ featuredOnly: false, page: 1, pageSize: 12 })
    ]);

    allHomeProducts = productResult.products || [];

    // 1. Render Full-Width Hero Slider chuẩn sacdep24.monamedia.net với Banner-1, Banner-2, Banner-3
    renderHeroSlider(banners);

    // 2. Render Promotion / Daily Deal Banner (SEC 16)
    renderDealBanner();

    // 3. Render Featured Products Grid (8 items = 2 rows of 4 columns on desktop)
    if (productsMount) {
      const featuredList = allHomeProducts.slice(0, 8);
      if (featuredList.length === 0) {
        productsMount.innerHTML = renderEmptyState({
          title: 'Chưa có sản phẩm nổi bật',
          description: 'Danh mục sản phẩm đang được cập nhật.',
          ctaText: 'Xem tất cả sản phẩm',
          ctaHref: 'products.html'
        });
      } else {
        productsMount.innerHTML = renderProductGrid(featuredList);
        bindProductCardEvents(productsMount);
      }
    }

    // 4. Render Deal Tabbed Products (SEC 17-19)
    renderDealTabProducts('');
    initDealTabs();
  } catch (err) {
    if (productsMount) {
      productsMount.innerHTML = renderErrorState({
        title: 'Không thể tải danh sách sản phẩm',
        description: err.message || 'Vui lòng kiểm tra kết nối và thử lại.',
        retryButtonId: 'btn-retry-home-products'
      });
      const retryBtn = document.getElementById('btn-retry-home-products');
      if (retryBtn) {
        retryBtn.addEventListener('click', loadHomePageData);
      }
    }
  }
}

onReady(() => {
  initSiteHeader('home');
  initSiteFooter();
  loadHomePageData();
});
