/**
 * Controller Trang Danh sách Sản phẩm (js/pages/products.js)
 * - Đồng bộ Sidebar danh mục bên trái + Pills danh mục bên trên + Tìm kiếm + Sắp xếp + Phân trang.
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
import { getCategories, getProducts } from '../services/product-service.js';
import { escapeHtml, getQueryParam, onReady } from '../utils/format.js';

const state = {
  categorySlug: getQueryParam('category') || '',
  search: getQueryParam('q') || '',
  sort: getQueryParam('sort') || 'default',
  page: Math.max(1, Number(getQueryParam('page') || 1)),
  pageSize: 9,
  categories: []
};

function syncUrlWithState() {
  const params = new URLSearchParams();
  if (state.categorySlug) params.set('category', state.categorySlug);
  if (state.search) params.set('q', state.search);
  if (state.sort && state.sort !== 'default') params.set('sort', state.sort);
  if (state.page > 1) params.set('page', String(state.page));

  const qs = params.toString();
  const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
  try {
    window.history.replaceState({}, '', nextUrl);
  } catch {
    // Bỏ qua nếu trình duyệt hạn chế replaceState trên file://
  }
}

function renderCategoryControls() {
  const pillsMount = document.getElementById('catalog-category-pills');
  const sidebarMount = document.getElementById('sidebar-category-list');
  const titleEl = document.getElementById('catalog-page-title');
  const breadcrumbCurrent = document.getElementById('breadcrumb-current-cat');

  const activeCat = state.categories.find((c) => c.slug === state.categorySlug);
  if (titleEl) {
    titleEl.textContent = activeCat ? activeCat.name : 'Tất cả sản phẩm Thorakao';
  }
  if (breadcrumbCurrent) {
    breadcrumbCurrent.textContent = activeCat ? activeCat.name : 'Sản phẩm';
  }

  if (pillsMount) {
    pillsMount.innerHTML = `
      <button
        type="button"
        class="category-pill ${state.categorySlug === '' ? 'is-active' : ''}"
        data-cat-slug=""
      >Tất cả</button>
      ${state.categories
        .map(
          (cat) => `
        <button
          type="button"
          class="category-pill ${state.categorySlug === cat.slug ? 'is-active' : ''}"
          data-cat-slug="${escapeHtml(cat.slug)}"
        >${escapeHtml(cat.name)}</button>
      `
        )
        .join('')}
    `;
  }

  if (sidebarMount) {
    sidebarMount.innerHTML = `
      <button
        type="button"
        class="sidebar-cat-btn ${state.categorySlug === '' ? 'is-active' : ''}"
        data-cat-slug=""
      >
        <span>Tất cả sản phẩm</span>
        <span>&rarr;</span>
      </button>
      ${state.categories
        .map(
          (cat) => `
        <button
          type="button"
          class="sidebar-cat-btn ${state.categorySlug === cat.slug ? 'is-active' : ''}"
          data-cat-slug="${escapeHtml(cat.slug)}"
        >
          <span>${escapeHtml(cat.name)}</span>
          <span>&rarr;</span>
        </button>
      `
        )
        .join('')}
    `;
  }

  document.querySelectorAll('[data-cat-slug]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.categorySlug = btn.getAttribute('data-cat-slug') || '';
      state.page = 1;
      syncUrlWithState();
      renderCategoryControls();
      loadCatalogProducts();
    });
  });
}

function renderPagination(totalPages) {
  const paginationMount = document.getElementById('catalog-pagination-mount');
  if (!paginationMount) return;

  if (totalPages <= 1) {
    paginationMount.innerHTML = '';
    return;
  }

  const buttons = [];
  buttons.push(`
    <button type="button" class="page-btn" data-page="${state.page - 1}" ${state.page <= 1 ? 'disabled' : ''}>
      &laquo; Trước
    </button>
  `);

  for (let p = 1; p <= totalPages; p++) {
    buttons.push(`
      <button type="button" class="page-btn ${p === state.page ? 'is-active' : ''}" data-page="${p}">
        ${p}
      </button>
    `);
  }

  buttons.push(`
    <button type="button" class="page-btn" data-page="${state.page + 1}" ${state.page >= totalPages ? 'disabled' : ''}>
      Sau &raquo;
    </button>
  `);

  paginationMount.innerHTML = `<div class="pagination-bar">${buttons.join('')}</div>`;
  paginationMount.querySelectorAll('[data-page]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetPage = Number(btn.getAttribute('data-page'));
      if (targetPage >= 1 && targetPage <= totalPages && targetPage !== state.page) {
        state.page = targetPage;
        syncUrlWithState();
        loadCatalogProducts();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  });
}

async function loadCatalogProducts() {
  const gridMount = document.getElementById('catalog-products-mount');
  const countMount = document.getElementById('catalog-result-count');
  const paginationMount = document.getElementById('catalog-pagination-mount');

  if (!gridMount) return;
  gridMount.innerHTML = renderLoadingState('Đang tải danh sách sản phẩm...');
  if (paginationMount) paginationMount.innerHTML = '';

  try {
    const result = await getProducts({
      categorySlug: state.categorySlug,
      search: state.search,
      sort: state.sort,
      page: state.page,
      pageSize: state.pageSize
    });

    if (countMount) {
      countMount.textContent = `Hiển thị ${result.products.length} trên tổng số ${result.totalCount} sản phẩm`;
    }

    if (result.products.length === 0) {
      gridMount.innerHTML = renderEmptyState({
        title: 'Không tìm thấy sản phẩm phù hợp',
        description:
          'Không có sản phẩm nào khớp với từ khóa hoặc bộ lọc danh mục hiện tại. Vui lòng thử xóa bộ lọc.',
        ctaText: 'Xem tất cả sản phẩm',
        ctaHref: 'products.html'
      });
      return;
    }

    gridMount.innerHTML = renderProductGrid(result.products);
    bindProductCardEvents(gridMount);
    renderPagination(result.totalPages);
  } catch (err) {
    gridMount.innerHTML = renderErrorState({
      title: 'Lỗi tải danh sách sản phẩm',
      description: err.message || 'Không thể kết nối đến cơ sở dữ liệu.',
      retryButtonId: 'btn-retry-catalog'
    });
    const retryBtn = document.getElementById('btn-retry-catalog');
    if (retryBtn) retryBtn.addEventListener('click', loadCatalogProducts);
  }
}

async function initCatalogPage() {
  const searchInput = document.getElementById('catalog-search-input');
  const searchForm = document.getElementById('catalog-search-form');
  const sortSelect = document.getElementById('catalog-sort-select');

  if (searchInput) searchInput.value = state.search;
  if (sortSelect) sortSelect.value = state.sort;

  if (searchForm && searchInput) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      state.search = searchInput.value.trim();
      state.page = 1;
      syncUrlWithState();
      loadCatalogProducts();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener('change', () => {
      state.sort = sortSelect.value;
      state.page = 1;
      syncUrlWithState();
      loadCatalogProducts();
    });
  }

  state.categories = await getCategories();
  renderCategoryControls();
  await loadCatalogProducts();
}

onReady(() => {
  initSiteHeader('products');
  initSiteFooter();
  initCatalogPage();
});
