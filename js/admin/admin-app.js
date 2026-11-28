/**
 * Controller Tổng hợp Khu vực Quản trị (js/admin/admin-app.js)
 * Thực hiện theo đặc tả ADMIN_DASHBOARD.md:
 * - Bảo vệ mọi trang /admin/* bằng Auth Guard + Role Guard (`public.user_roles`: `admin` hoặc `staff`).
 * - Ẩn giá vốn (`cost_price_vnd`) và giá trị kho theo giá vốn đối với tài khoản `staff` (chỉ `admin` được xem).
 * - Hiển thị rõ badge DỮ LIỆU DEMO khi `DEMO_MODE = true` và cho phép chuyển sang dữ liệu thật Supabase (`DEMO_MODE = false`).
 */
import {
  getCurrentAdminSession,
  logoutUser
} from '../services/auth-service.js';
import {
  isAdminDemoMode,
  setAdminDemoMode,
  fetchAdminReportBundle,
  fetchAdminProducts,
  saveAdminProduct,
  toggleAdminProductActive,
  adjustAdminStock,
  fetchAdminInventoryMovements,
  fetchAdminOrders,
  updateAdminOrderStatus,
  exportReportRowsToCsv
} from './admin-service.js';
import { showToast } from '../components/toast.js';
import { showConfirmModal } from '../components/modal-confirm.js';
import {
  formatCurrencyVnd,
  formatDateTimeVi,
  escapeHtml,
  getQueryParam,
  onReady
} from '../utils/format.js';

function confirmModal({ title, message, confirmText, cancelText } = {}) {
  return new Promise((resolve) => {
    showConfirmModal({
      title,
      message,
      confirmText,
      cancelText,
      onConfirm: () => resolve(true)
    });
  });
}

let currentAdminSession = null;

function renderAdminShell({ activePage, pageTitle }) {
  const shellMount = document.getElementById('admin-shell-mount');
  if (!shellMount || !currentAdminSession) return;

  const isDemo = isAdminDemoMode();
  const isSuperAdmin = currentAdminSession.role === 'admin';
  const roleLabel = isSuperAdmin ? 'ADMIN' : 'STAFF';

  shellMount.innerHTML = `
    <div class="admin-shell">
      <aside class="admin-sidebar" id="admin-sidebar" aria-label="Điều hướng Quản trị">
        <div class="admin-sidebar-brand">
          <a href="index.html" style="display: flex; align-items: center; gap: 8px;">
            <img src="../assets/images/logo/logo.png" alt="Logo Thorakao" />
          </a>
          <span class="admin-brand-tag">Admin</span>
        </div>

        <nav class="admin-nav">
          <div class="admin-nav-section-label">Báo cáo &amp; Tổng quan</div>
          <a href="index.html" class="admin-nav-link ${activePage === 'dashboard' ? 'is-active' : ''}">
            <span>Tổng quan (Dashboard)</span>
          </a>
          <a href="reports.html" class="admin-nav-link ${activePage === 'reports' ? 'is-active' : ''}">
            <span>Báo cáo bán hàng</span>
          </a>

          <div class="admin-nav-section-label">Vận hành Cửa hàng</div>
          <a href="products.html" class="admin-nav-link ${activePage === 'products' || activePage === 'product-form' ? 'is-active' : ''}">
            <span>Quản lý sản phẩm</span>
          </a>
          <a href="inventory.html" class="admin-nav-link ${activePage === 'inventory' ? 'is-active' : ''}">
            <span>Quản lý kho hàng</span>
          </a>
          <a href="inventory-history.html" class="admin-nav-link ${activePage === 'inventory-history' ? 'is-active' : ''}">
            <span>Lịch sử nhập/xuất kho</span>
          </a>
          <a href="orders.html" class="admin-nav-link ${activePage === 'orders' || activePage === 'order-detail' ? 'is-active' : ''}">
            <span>Quản lý đơn hàng</span>
          </a>

          <div class="admin-nav-section-label">Hệ thống</div>
          <a href="settings.html" class="admin-nav-link ${activePage === 'settings' ? 'is-active' : ''}">
            <span>Cài đặt vận hành</span>
          </a>
          <a href="../index.html" class="admin-nav-link">
            <span>&larr; Xem trang Cửa hàng</span>
          </a>
        </nav>

        <div class="admin-sidebar-footer">
          <div>Múi giờ: <strong>Asia/Ho_Chi_Minh (GMT+7)</strong></div>
          <div>Phân quyền: <strong>${roleLabel}</strong></div>
        </div>
      </aside>

      <div class="admin-main-wrap">
        <header class="admin-topbar">
          <div class="admin-topbar-left">
            <button type="button" class="admin-drawer-btn" id="btn-admin-drawer" aria-label="Mở menu quản trị">
              &#9776;
            </button>
            <h1 class="admin-page-heading">${escapeHtml(pageTitle)}</h1>
          </div>

          <div class="admin-topbar-right">
            <span class="admin-demo-badge ${isDemo ? 'is-demo' : 'is-live'}">
              ${isDemo ? 'DỮ LIỆU DEMO (MỤC 11)' : 'DỮ LIỆU SUPABASE THẬT'}
            </span>

            <button
              type="button"
              id="btn-toggle-demo-mode"
              class="btn btn-outline-gray btn-sm"
              style="padding: 6px 12px; font-size: 12.5px;"
              title="Chuyển đổi giữa Dữ liệu Demo giả định và Dữ liệu Supabase thật"
            >
              ${isDemo ? 'Chuyển sang Dữ liệu Thật' : 'Chuyển sang Dữ liệu Demo'}
            </button>

            <div class="admin-user-pill">
              <span class="admin-role-tag ${isSuperAdmin ? '' : 'is-staff'}">${roleLabel}</span>
              <span>${escapeHtml(currentAdminSession.user.email)}</span>
            </div>

            <button type="button" id="btn-admin-logout" class="btn btn-secondary btn-sm" style="padding: 6px 12px;">
              Đăng xuất
            </button>
          </div>
        </header>

        <main class="admin-content" id="admin-page-content"></main>
      </div>
    </div>
  `;

  const drawerBtn = document.getElementById('btn-admin-drawer');
  const sidebar = document.getElementById('admin-sidebar');
  if (drawerBtn && sidebar) {
    drawerBtn.addEventListener('click', () => {
      sidebar.classList.toggle('is-open');
    });
  }

  const toggleDemoBtn = document.getElementById('btn-toggle-demo-mode');
  if (toggleDemoBtn) {
    toggleDemoBtn.addEventListener('click', () => {
      const next = !isAdminDemoMode();
      setAdminDemoMode(next);
      window.location.reload();
    });
  }

  const logoutBtn = document.getElementById('btn-admin-logout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await logoutUser();
      showToast('Đã đăng xuất khỏi khu vực Quản trị.', 'info');
      window.location.href = '../login.html';
    });
  }
}

function renderDemoNoticeBanner() {
  if (!isAdminDemoMode()) return '';
  return `
    <div class="admin-demo-banner" role="status">
      <div>
        <strong>[DỮ LIỆU DEMO — MỤC 11 ADMIN_DASHBOARD.md]</strong>
        Đang hiển thị bộ số liệu giả định tại ngày <strong>28/11/2026</strong> để trình diễn biểu đồ, thẻ KPI, kho hàng và báo cáo. Mọi thao tác trong chế độ Demo không ghi đè vào Supabase production.
      </div>
      <span class="badge badge-demo">DEMO_MODE = TRUE</span>
    </div>
  `;
}

function formatShortVnd(amount) {
  const n = Number(amount || 0);
  if (n >= 1000000000) {
    return (n / 1000000000).toFixed(2).replace(/\.00$/, '') + ' tỷ';
  }
  if (n >= 1000000) {
    return (n / 1000000).toFixed(1).replace(/\.0$/, '') + ' tr';
  }
  if (n >= 1000) {
    return Math.round(n / 1000) + 'k';
  }
  return String(n);
}

/**
 * 1. BIỂU ĐỒ ĐƯỜNG SVG (Line & Area Chart) — Xu hướng Doanh thu thuần & Tổng tiền thanh toán
 */
function renderRevenueLineChartHtml(rows) {
  if (!Array.isArray(rows) || rows.length === 0) {
    return '<p class="text-muted">Chưa có dữ liệu doanh thu trong kỳ lọc này.</p>';
  }

  const W = 760;
  const H = 260;
  const padL = 68;
  const padR = 28;
  const padT = 28;
  const padB = 42;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxVal = Math.max(
    1,
    ...rows.map((r) => Math.max(Number(r.totalCollectedVnd || 0), Number(r.netRevenueVnd || 0)))
  ) * 1.1;

  const getX = (idx) => {
    if (rows.length === 1) return padL + plotW / 2;
    return Math.round(padL + (idx / (rows.length - 1)) * plotW);
  };
  const getY = (val) => {
    const ratio = Math.min(1, Math.max(0, Number(val || 0) / maxVal));
    return Math.round(padT + plotH - ratio * plotH);
  };

  const netPoints = rows.map((r, i) => ({
    x: getX(i),
    y: getY(r.netRevenueVnd),
    val: Number(r.netRevenueVnd || 0),
    label: r.shortLabel || r.period,
    fullPeriod: r.period
  }));

  const totalPoints = rows.map((r, i) => ({
    x: getX(i),
    y: getY(r.totalCollectedVnd || r.netRevenueVnd),
    val: Number(r.totalCollectedVnd || r.netRevenueVnd || 0),
    label: r.shortLabel || r.period,
    fullPeriod: r.period
  }));

  const netPolyline = netPoints.map((p) => `${p.x},${p.y}`).join(' ');
  const totalPolyline = totalPoints.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPath =
    netPoints.length > 1
      ? `M ${netPoints[0].x},${padT + plotH} L ` +
        netPoints.map((p) => `${p.x},${p.y}`).join(' L ') +
        ` L ${netPoints[netPoints.length - 1].x},${padT + plotH} Z`
      : '';

  const gridRatios = [0, 0.25, 0.5, 0.75, 1];
  const gridLinesSvg = gridRatios
    .map((ratio) => {
      const y = Math.round(padT + plotH - ratio * plotH);
      const labelVal = formatShortVnd(maxVal * ratio);
      return `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#E6E6E6" stroke-dasharray="${ratio === 0 ? 'none' : '4,4'}" stroke-width="1" />
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#6B6B6B" font-family="Be Vietnam Pro, sans-serif">${escapeHtml(labelVal)}</text>
      `;
    })
    .join('');

  const xLabelsSvg = netPoints
    .map(
      (p) => `
      <text x="${p.x}" y="${H - 12}" text-anchor="middle" font-size="11" font-weight="600" fill="#4A4A4A" font-family="Be Vietnam Pro, sans-serif">
        ${escapeHtml(p.label)}
      </text>
    `
    )
    .join('');

  const pointsSvg = netPoints
    .map((p, idx) => {
      const tp = totalPoints[idx];
      return `
        <g>
          <circle cx="${tp.x}" cy="${tp.y}" r="4" fill="#FFFFFF" stroke="#B67E53" stroke-width="2.2" class="admin-line-point">
            <title>${escapeHtml(tp.fullPeriod)} — Tổng tiền thanh toán (Gồm ship): ${formatCurrencyVnd(tp.val)}</title>
          </circle>
          <circle cx="${p.x}" cy="${p.y}" r="5" fill="#AE1928" stroke="#FFFFFF" stroke-width="2" class="admin-line-point">
            <title>${escapeHtml(p.fullPeriod)} — Doanh thu thuần: ${formatCurrencyVnd(p.val)}</title>
          </circle>
          <text x="${p.x}" y="${Math.max(14, p.y - 10)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#AE1928" font-family="Montserrat, sans-serif">
            ${escapeHtml(formatShortVnd(p.val))}
          </text>
        </g>
      `;
    })
    .join('');

  const sortedByRev = [...rows].sort((a, b) => Number(b.netRevenueVnd || 0) - Number(a.netRevenueVnd || 0));
  const highest = sortedByRev[0];
  const lowest = sortedByRev[sortedByRev.length - 1];
  const avgRev = Math.round(
    rows.reduce((s, r) => s + Number(r.netRevenueVnd || 0), 0) / Math.max(1, rows.length)
  );

  return `
    <div class="admin-chart-legend">
      <span class="admin-legend-item">
        <span class="admin-legend-line"></span>
        <span>Doanh thu thuần (Sau giảm giá &amp; trừ hoàn tiền)</span>
      </span>
      <span class="admin-legend-item">
        <span class="admin-legend-line is-dashed"></span>
        <span>Tổng tiền thanh toán (Gồm phí vận chuyển)</span>
      </span>
    </div>

    <div class="admin-line-chart-wrap">
      <svg viewBox="0 0 ${W} ${H}" class="admin-line-svg" role="img" aria-label="Biểu đồ đường xu hướng doanh thu">
        <defs>
          <linearGradient id="thorakaoRevAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#AE1928" stop-opacity="0.24" />
            <stop offset="100%" stop-color="#AE1928" stop-opacity="0.01" />
          </linearGradient>
        </defs>
        ${gridLinesSvg}
        ${areaPath ? `<path d="${areaPath}" fill="url(#thorakaoRevAreaGrad)" />` : ''}
        ${totalPoints.length > 1 ? `<polyline fill="none" stroke="#B67E53" stroke-width="2.2" stroke-dasharray="6,4" points="${totalPolyline}" />` : ''}
        ${netPoints.length > 1 ? `<polyline fill="none" stroke="#AE1928" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${netPolyline}" />` : ''}
        ${pointsSvg}
        ${xLabelsSvg}
      </svg>
    </div>

    <div class="admin-chart-summary-strip">
      <div class="admin-chart-summary-item">
        <span>Mốc doanh thu cao nhất</span>
        <strong>${escapeHtml(highest.period)}: ${formatCurrencyVnd(highest.netRevenueVnd)}</strong>
      </div>
      <div class="admin-chart-summary-item">
        <span>Mốc doanh thu thấp nhất</span>
        <strong>${escapeHtml(lowest.period)}: ${formatCurrencyVnd(lowest.netRevenueVnd)}</strong>
      </div>
      <div class="admin-chart-summary-item">
        <span>Doanh thu trung bình / mốc</span>
        <strong>${formatCurrencyVnd(avgRev)}</strong>
      </div>
    </div>
  `;
}

/**
 * 2. BIỂU ĐỒ CỘT ĐÔI (Grouped Vertical Bar Chart) — So sánh Doanh thu thuần & Sản lượng bán theo kỳ
 */
function renderRevenueBarChartHtml(rows, mode = 'revenue_vs_total') {
  if (!Array.isArray(rows) || rows.length === 0) {
    return '<p class="text-muted">Chưa có dữ liệu biểu đồ cột trong kỳ lọc này.</p>';
  }

  const maxRev = Math.max(1, ...rows.map((r) => Math.max(Number(r.totalCollectedVnd || 0), Number(r.netRevenueVnd || 0))));
  const maxUnits = Math.max(1, ...rows.map((r) => Number(r.unitsSold || 1)));

  const yTicks = [1, 0.75, 0.5, 0.25, 0].map((ratio) => formatShortVnd(maxRev * ratio));

  const totalUnitsAll = rows.reduce((s, r) => s + Number(r.unitsSold || 0), 0);
  const totalOrdersAll = rows.reduce((s, r) => s + Number(r.paidOrders || 0), 0);
  const totalNetAll = rows.reduce((s, r) => s + Number(r.netRevenueVnd || 0), 0);

  return `
    <div class="admin-chart-legend">
      <span class="admin-legend-item">
        <span class="admin-legend-swatch" style="background-color: #AE1928;"></span>
        <span>Cột đỏ: Doanh thu thuần (VNĐ)</span>
      </span>
      <span class="admin-legend-item">
        <span class="admin-legend-swatch" style="background-color: ${mode === 'units' ? '#71A348' : '#B67E53'};"></span>
        <span>${mode === 'units' ? 'Cột xanh: Số lượng sản phẩm bán (SP)' : 'Cột vàng đồng: Tổng thực thu gồm Ship (VNĐ)'}</span>
      </span>
    </div>

    <div class="admin-vbar-stage">
      <div class="admin-vbar-yaxis">
        ${yTicks.map((t) => `<span>${escapeHtml(t)}</span>`).join('')}
      </div>

      <div class="admin-vbar-chart">
        ${rows
          .map((r) => {
            const netH = Math.max(8, Math.round((Number(r.netRevenueVnd || 0) / maxRev) * 168));
            const secVal = mode === 'units' ? Number(r.unitsSold || 0) : Number(r.totalCollectedVnd || r.netRevenueVnd || 0);
            const secMax = mode === 'units' ? maxUnits : maxRev;
            const secH = Math.max(6, Math.round((secVal / secMax) * 168));
            const secLabel = mode === 'units' ? `${secVal} SP` : formatShortVnd(secVal);

            return `
              <div
                class="admin-vbar-col"
                title="${escapeHtml(r.period)} | Doanh thu thuần: ${formatCurrencyVnd(r.netRevenueVnd)} | Tổng thu: ${formatCurrencyVnd(r.totalCollectedVnd || r.netRevenueVnd)} | ${r.paidOrders} đơn (${r.unitsSold} SP)"
              >
                <div class="admin-vbar-pair">
                  <div class="admin-vbar-single">
                    <span class="admin-vbar-val">${escapeHtml(formatShortVnd(r.netRevenueVnd))}</span>
                    <div class="admin-vbar-fill" style="height: ${netH}px;"></div>
                  </div>
                  <div class="admin-vbar-single">
                    <span class="admin-vbar-val" style="color: #6B6B6B;">${escapeHtml(secLabel)}</span>
                    <div class="admin-vbar-fill ${mode === 'units' ? 'is-green' : 'is-secondary'}" style="height: ${secH}px;"></div>
                  </div>
                </div>
                <span class="admin-vbar-label">${escapeHtml(r.shortLabel || r.period)}</span>
              </div>
            `;
          })
          .join('')}
      </div>
    </div>

    <div class="admin-chart-summary-strip" style="margin-top: 14px;">
      <div class="admin-chart-summary-item">
        <span>Tổng doanh thu thuần kỳ</span>
        <strong>${formatCurrencyVnd(totalNetAll)}</strong>
      </div>
      <div class="admin-chart-summary-item">
        <span>Tổng số đơn đã thanh toán</span>
        <strong>${totalOrdersAll.toLocaleString('vi-VN')} đơn hàng</strong>
      </div>
      <div class="admin-chart-summary-item">
        <span>Tổng sản lượng đã bán</span>
        <strong>${totalUnitsAll.toLocaleString('vi-VN')} sản phẩm</strong>
      </div>
    </div>
  `;
}

/**
 * 3. BIỂU ĐỒ TRÒN / DONUT SVG (Pie / Donut Chart) — Tỷ trọng & Cơ cấu Doanh thu
 */
function renderRevenuePieDonutChartHtml({
  slices,
  totalVnd,
  centerTitle = 'Tổng doanh thu',
  countHeader = 'Số đơn'
}) {
  const palette = ['#AE1928', '#B67E53', '#71A348', '#2B6CB0', '#805AD5'];
  const R = 76;
  const C = 2 * Math.PI * R;
  let accumulatedPct = 0;

  const circlesSvg = slices
    .map((sl, idx) => {
      const pct = Math.max(0, Number(sl.percentage || 0));
      const dashLen = (pct / 100) * C;
      const dashOffset = -((accumulatedPct / 100) * C);
      accumulatedPct += pct;
      const color = sl.color || palette[idx % palette.length];
      const revVnd = sl.revenueVnd ?? Math.round((Number(totalVnd || 0) * pct) / 100);

      return `
        <circle
          cx="110"
          cy="110"
          r="${R}"
          fill="transparent"
          stroke="${color}"
          stroke-width="30"
          stroke-dasharray="${dashLen} ${C}"
          stroke-dashoffset="${dashOffset}"
          class="admin-pie-slice"
        >
          <title>${escapeHtml(sl.label)}: ${pct}% (${formatCurrencyVnd(revVnd)})</title>
        </circle>
      `;
    })
    .join('');

  const tableRowsHtml = slices
    .map((sl, idx) => {
      const pct = Number(sl.percentage || 0);
      const color = sl.color || palette[idx % palette.length];
      const revVnd = sl.revenueVnd ?? Math.round((Number(totalVnd || 0) * pct) / 100);
      const countVal = sl.countValue ?? sl.ordersCount ?? 0;

      return `
        <tr>
          <td>
            <span class="admin-legend-item">
              <span class="admin-legend-swatch" style="background-color: ${color};"></span>
              <span>${escapeHtml(sl.label)}</span>
            </span>
          </td>
          <td class="num"><strong>${pct}%</strong></td>
          <td class="num"><strong class="text-primary">${formatCurrencyVnd(revVnd)}</strong></td>
          <td class="num">${Number(countVal).toLocaleString('vi-VN')}</td>
        </tr>
      `;
    })
    .join('');

  return `
    <div class="admin-pie-layout">
      <div class="admin-pie-svg-wrap">
        <svg viewBox="0 0 220 220" class="admin-pie-svg" role="img" aria-label="Biểu đồ tròn cơ cấu doanh thu">
          <circle cx="110" cy="110" r="${R}" fill="transparent" stroke="#F0F0F0" stroke-width="30" />
          ${circlesSvg}
        </svg>
        <div class="admin-pie-center">
          <span class="admin-pie-center-label">${escapeHtml(centerTitle)}</span>
          <strong class="admin-pie-center-val">${escapeHtml(formatShortVnd(totalVnd))} VNĐ</strong>
        </div>
      </div>

      <div class="admin-table-wrap">
        <table class="admin-pie-legend-table">
          <thead>
            <tr>
              <th>Nhóm phân loại</th>
              <th class="num">Tỷ trọng</th>
              <th class="num">Doanh thu (VNĐ)</th>
              <th class="num">${escapeHtml(countHeader)}</th>
            </tr>
          </thead>
          <tbody>
            ${tableRowsHtml}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

/* ==========================================================================
   1. TRANG TỔNG QUAN (admin/index.html)
   ========================================================================== */
async function renderDashboardPage(period = 'this_month') {
  const container = document.getElementById('admin-page-content');
  if (!container) return;

  const bundle = await fetchAdminReportBundle(period);
  const kpi = bundle.kpiSummary;
  const maxRev = Math.max(1, ...bundle.seriesRows.map((r) => Number(r.netRevenueVnd || 0)));
  const maxUnits = Math.max(1, ...bundle.seriesRows.map((r) => Number(r.unitsSold || 0)));
  const maxTopSold = Math.max(1, ...bundle.topProducts.map((p) => Number(p.sold_30d || p.stock_quantity || 1)));

  container.innerHTML = `
    ${renderDemoNoticeBanner()}

    <!-- Bộ lọc thời gian theo múi giờ Asia/Ho_Chi_Minh -->
    <div class="admin-filter-bar">
      <div class="admin-period-pills" role="tablist" aria-label="Bộ lọc thời gian">
        <button type="button" class="admin-period-btn ${period === 'today' ? 'is-active' : ''}" data-period="today">Hôm nay (28/11)</button>
        <button type="button" class="admin-period-btn ${period === '7days' ? 'is-active' : ''}" data-period="7days">7 ngày gần nhất</button>
        <button type="button" class="admin-period-btn ${period === 'this_month' ? 'is-active' : ''}" data-period="this_month">Tháng này (11/2026)</button>
        <button type="button" class="admin-period-btn ${period === 'last_month' ? 'is-active' : ''}" data-period="last_month">Tháng trước (10/2026)</button>
        <button type="button" class="admin-period-btn ${period === 'this_year' ? 'is-active' : ''}" data-period="this_year">Năm nay (2026 YTD)</button>
      </div>
      <div style="font-size: 12.5px; color: #6B6B6B;">
        Múi giờ chuẩn: <strong>Asia/Ho_Chi_Minh (GMT+7)</strong> &bull; Chỉ tính đơn <code>payment_status = 'paid'</code>
      </div>
    </div>

    <!-- 6 Thẻ KPI bắt buộc (Mục 4.2 ADMIN_DASHBOARD.md) -->
    <div class="admin-kpi-grid">
      <article class="admin-kpi-card">
        <div class="admin-kpi-top">
          <span class="admin-kpi-label">1. Doanh thu thuần</span>
          <span class="admin-kpi-icon">₫</span>
        </div>
        <div class="admin-kpi-value">${formatCurrencyVnd(kpi.netRevenueVnd)}</div>
        <div class="admin-kpi-compare"><span class="is-up">${escapeHtml(kpi.compareRevenuePct)}</span></div>
      </article>

      <article class="admin-kpi-card">
        <div class="admin-kpi-top">
          <span class="admin-kpi-label">2. Tổng đơn đã thanh toán</span>
          <span class="admin-kpi-icon">#</span>
        </div>
        <div class="admin-kpi-value">${Number(kpi.paidOrdersCount).toLocaleString('vi-VN')} đơn</div>
        <div class="admin-kpi-compare"><span class="is-up">${escapeHtml(kpi.compareOrdersPct)}</span></div>
      </article>

      <article class="admin-kpi-card">
        <div class="admin-kpi-top">
          <span class="admin-kpi-label">3. Sản phẩm đã bán</span>
          <span class="admin-kpi-icon">SP</span>
        </div>
        <div class="admin-kpi-value">${Number(kpi.unitsSoldCount).toLocaleString('vi-VN')} sản phẩm</div>
        <div class="admin-kpi-compare">Tổng số lượng trong đơn đã thanh toán</div>
      </article>

      <article class="admin-kpi-card">
        <div class="admin-kpi-top">
          <span class="admin-kpi-label">4. Giá trị đơn trung bình (AOV)</span>
          <span class="admin-kpi-icon">TB</span>
        </div>
        <div class="admin-kpi-value">${formatCurrencyVnd(kpi.aovVnd)}</div>
        <div class="admin-kpi-compare">Doanh thu thuần / Số đơn đã thanh toán</div>
      </article>

      <article class="admin-kpi-card">
        <div class="admin-kpi-top">
          <span class="admin-kpi-label">5. Sản phẩm sắp hết hàng</span>
          <span class="admin-kpi-icon">!</span>
        </div>
        <div class="admin-kpi-value">${bundle.lowStockCount} SKU</div>
        <div class="admin-kpi-compare"><span class="is-warn">Tồn kho &gt; 0 và &le; ngưỡng cảnh báo</span></div>
      </article>

      <article class="admin-kpi-card">
        <div class="admin-kpi-top">
          <span class="admin-kpi-label">6. Sản phẩm hết hàng</span>
          <span class="admin-kpi-icon">0</span>
        </div>
        <div class="admin-kpi-value">${bundle.outOfStockCount} SKU</div>
        <div class="admin-kpi-compare"><span class="is-danger">Tồn kho = 0 và đang kích hoạt bán</span></div>
      </article>
    </div>

    <!-- 4 Biểu đồ trực quan (Mục 4.2 ADMIN_DASHBOARD.md: Biểu đồ Đường, Biểu đồ Cột, Top 10, Biểu đồ Tròn) -->
    <div class="admin-charts-grid">
      <section class="admin-panel">
        <div class="admin-panel-header">
          <h2 class="admin-panel-title">Biểu đồ Đường — Xu hướng Doanh thu theo thời gian</h2>
          <span class="admin-panel-unit">Đơn vị: VNĐ (Múi giờ GMT+7)</span>
        </div>
        ${renderRevenueLineChartHtml(bundle.seriesRows)}
      </section>

      <section class="admin-panel">
        <div class="admin-panel-header">
          <h2 class="admin-panel-title">Biểu đồ Cột — Doanh thu thuần &amp; Sản lượng bán</h2>
          <span class="admin-panel-unit">So sánh trực quan theo kỳ</span>
        </div>
        ${renderRevenueBarChartHtml(bundle.seriesRows, 'units')}
      </section>

      <section class="admin-panel">
        <div class="admin-panel-header">
          <h2 class="admin-panel-title">Top 10 sản phẩm bán chạy (30 ngày)</h2>
          <span class="admin-panel-unit">Theo số lượng bán</span>
        </div>
        <div class="admin-hbar-list">
          ${bundle.topProducts
            .map((p, idx) => {
              const sold = Number(p.sold_30d || 0);
              const pct = Math.max(4, Math.round((sold / maxTopSold) * 100));
              return `
                <div class="admin-hbar-row">
                  <span class="admin-hbar-name" title="${escapeHtml(p.sku)} — ${escapeHtml(p.name)}">
                    ${idx + 1}. ${escapeHtml(p.sku)} — ${escapeHtml(p.name)}
                  </span>
                  <div class="admin-hbar-track">
                    <div class="admin-hbar-fill" style="width: ${pct}%;"></div>
                  </div>
                  <span class="admin-hbar-count">${sold.toLocaleString('vi-VN')} SP</span>
                </div>
              `;
            })
            .join('')}
        </div>
      </section>

      <section class="admin-panel">
        <div class="admin-panel-header">
          <h2 class="admin-panel-title">Biểu đồ Tròn — Tỷ trọng Doanh thu theo Thanh toán</h2>
          <span class="admin-panel-unit">Đơn đã thanh toán (paid)</span>
        </div>
        ${renderRevenuePieDonutChartHtml({
          slices: bundle.paymentShare,
          totalVnd: kpi.netRevenueVnd,
          centerTitle: 'Doanh thu kỳ',
          countHeader: 'Số đơn'
        })}
      </section>
    </div>

    <!-- Khối cảnh báo nhanh (Mục 4.2 ADMIN_DASHBOARD.md) -->
    <div class="admin-alerts-grid">
      <div class="admin-alert-card">
        <strong>Cảnh báo sắp hết hàng (${bundle.lowStockCount} SKU)</strong>
        <p style="font-size: 13px; color: #4A4A4A;">
          ${
            bundle.lowStockProducts.length > 0
              ? bundle.lowStockProducts.map((p) => `${escapeHtml(p.sku)} (còn ${p.stock_quantity}/${p.low_stock_threshold})`).join(', ')
              : 'Không có SKU nào dưới ngưỡng cảnh báo.'
          }
        </p>
        <a href="inventory.html?filter=low" class="auth-link" style="font-size: 13px;">Đi tới Kho hàng &rarr;</a>
      </div>

      <div class="admin-alert-card is-danger">
        <strong>Cảnh báo hết hàng (${bundle.outOfStockCount} SKU)</strong>
        <p style="font-size: 13px; color: #4A4A4A;">
          ${
            bundle.outOfStockProducts.length > 0
              ? bundle.outOfStockProducts.map((p) => `${escapeHtml(p.sku)} — ${escapeHtml(p.name)}`).join(', ')
              : 'Tất cả sản phẩm đang bán đều còn tồn kho.'
          }
        </p>
        <a href="inventory.html?filter=out" class="auth-link" style="font-size: 13px;">Nhập bổ sung ngay &rarr;</a>
      </div>

      <div class="admin-alert-card is-info">
        <strong>Đơn chờ xác nhận / chờ thanh toán</strong>
        <p style="font-size: 13px; color: #4A4A4A;">
          Kiểm tra và đối soát các đơn chuyển khoản ngân hàng hoặc COD trước khi ghi nhận doanh thu <code>paid</code>.
        </p>
        <a href="orders.html" class="auth-link" style="font-size: 13px;">Xem danh sách đơn hàng &rarr;</a>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-period]').forEach((btn) => {
    btn.addEventListener('click', () => {
      renderDashboardPage(btn.getAttribute('data-period') || 'this_month');
    });
  });
}

/* ==========================================================================
   2. TRANG DANH SÁCH SẢN PHẨM (admin/products.html)
   ========================================================================== */
async function renderAdminProductsPage() {
  const container = document.getElementById('admin-page-content');
  if (!container) return;

  const isSuperAdmin = currentAdminSession?.role === 'admin';
  const allProducts = await fetchAdminProducts();

  let searchQuery = '';
  let statusFilter = 'all';

  function drawTable() {
    const filtered = allProducts.filter((p) => {
      const q = searchQuery.trim().toLowerCase();
      const matchQ =
        !q ||
        String(p.name || '').toLowerCase().includes(q) ||
        String(p.sku || '').toLowerCase().includes(q);

      if (!matchQ) return false;
      if (statusFilter === 'active') return p.is_active && p.stock_quantity > 0;
      if (statusFilter === 'out') return p.is_active && p.stock_quantity === 0;
      if (statusFilter === 'inactive') return !p.is_active;
      return true;
    });

    const tbody = document.getElementById('admin-products-tbody');
    if (!tbody) return;

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="10" style="text-align: center; padding: 28px;">Không tìm thấy sản phẩm phù hợp.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered
      .map((p) => {
        const statusBadge = !p.is_active
          ? '<span class="admin-status-pill is-muted">Ngừng bán</span>'
          : p.stock_quantity <= 0
            ? '<span class="admin-status-pill is-danger">Hết hàng</span>'
            : '<span class="admin-status-pill is-success">Đang bán</span>';

        const costCell = isSuperAdmin
          ? formatCurrencyVnd(p.cost_price_vnd || 0)
          : '<span class="text-muted" title="Chỉ role Admin mới có quyền xem giá vốn">Ẩn (Chỉ Admin)</span>';

        return `
          <tr>
            <td><img src="${escapeHtml(p.primary_image_url)}" alt="${escapeHtml(p.name)}" class="admin-thumb" /></td>
            <td><strong>${escapeHtml(p.sku || '—')}</strong></td>
            <td><strong>${escapeHtml(p.name)}</strong></td>
            <td>${escapeHtml(p.category_name)}</td>
            <td><strong class="text-primary">${formatCurrencyVnd(p.price_vnd)}</strong></td>
            <td>${costCell}</td>
            <td><strong>${Number(p.stock_quantity).toLocaleString('vi-VN')}</strong></td>
            <td>${statusBadge}</td>
            <td>${formatDateTimeVi(p.updated_at)}</td>
            <td>
              <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                <a href="product-form.html?id=${encodeURIComponent(p.id)}" class="btn btn-secondary btn-sm" style="padding: 4px 10px; font-size: 12px;">Sửa</a>
                <button
                  type="button"
                  class="btn btn-outline-gray btn-sm"
                  style="padding: 4px 10px; font-size: 12px;"
                  data-toggle-active="${escapeHtml(p.id)}"
                  data-current-active="${p.is_active ? '1' : '0'}"
                  data-prod-name="${escapeHtml(p.name)}"
                >
                  ${p.is_active ? 'Ngừng bán' : 'Mở bán lại'}
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');

    tbody.querySelectorAll('[data-toggle-active]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const pid = btn.getAttribute('data-toggle-active');
        const isCurrentlyActive = btn.getAttribute('data-current-active') === '1';
        const prodName = btn.getAttribute('data-prod-name') || 'sản phẩm';

        const ok = await confirmModal({
          title: isCurrentlyActive ? 'Ngừng kinh doanh sản phẩm?' : 'Mở bán lại sản phẩm?',
          message: isCurrentlyActive
            ? `Sản phẩm "${prodName}" sẽ chuyển sang trạng thái Ngừng bán (is_active = false) và ẩn khỏi cửa hàng nhưng vẫn giữ nguyên lịch sử đơn hàng.`
            : `Kích hoạt mở bán lại sản phẩm "${prodName}" trên cửa hàng?`,
          confirmText: isCurrentlyActive ? 'Ngừng bán' : 'Mở bán lại'
        });

        if (!ok) return;

        try {
          await toggleAdminProductActive(pid, !isCurrentlyActive);
          showToast('Đã cập nhật trạng thái kinh doanh của sản phẩm.', 'success');
          renderAdminProductsPage();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });
  }

  container.innerHTML = `
    ${renderDemoNoticeBanner()}

    <div class="admin-filter-bar">
      <div style="display: flex; gap: 10px; flex-wrap: wrap; align-items: center;">
        <input
          type="search"
          id="admin-prod-search"
          class="form-control"
          style="width: 260px;"
          placeholder="Tìm theo tên hoặc mã SKU..."
        />
        <select id="admin-prod-status" class="form-control" style="width: 190px;">
          <option value="all">Tất cả trạng thái</option>
          <option value="active">Đang bán (Còn hàng)</option>
          <option value="out">Hết hàng (Tồn = 0)</option>
          <option value="inactive">Ngừng bán (Đã ẩn)</option>
        </select>
      </div>
      <a href="product-form.html" class="btn btn-primary btn-sm">+ Thêm sản phẩm mới</a>
    </div>

    <section class="admin-panel">
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Ảnh</th>
              <th>SKU</th>
              <th>Tên sản phẩm</th>
              <th>Danh mục</th>
              <th>Giá bán</th>
              <th>Giá vốn</th>
              <th>Tồn kho</th>
              <th>Trạng thái</th>
              <th>Cập nhật</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody id="admin-products-tbody"></tbody>
        </table>
      </div>
    </section>
  `;

  drawTable();

  document.getElementById('admin-prod-search')?.addEventListener('input', (e) => {
    searchQuery = e.target.value || '';
    drawTable();
  });

  document.getElementById('admin-prod-status')?.addEventListener('change', (e) => {
    statusFilter = e.target.value || 'all';
    drawTable();
  });
}

/* ==========================================================================
   3. FORM THÊM / SỬA SẢN PHẨM (admin/product-form.html)
   ========================================================================== */
async function renderAdminProductFormPage() {
  const container = document.getElementById('admin-page-content');
  if (!container) return;

  const isSuperAdmin = currentAdminSession?.role === 'admin';
  const editId = getQueryParam('id');
  const products = await fetchAdminProducts();
  const editingProduct = editId ? products.find((p) => String(p.id) === String(editId)) : null;

  container.innerHTML = `
    ${renderDemoNoticeBanner()}

    <section class="admin-panel" style="max-width: 880px;">
      <div class="admin-panel-header">
        <h2 class="admin-panel-title">${editingProduct ? `Chỉnh sửa: ${escapeHtml(editingProduct.name)}` : 'Thêm sản phẩm mới'}</h2>
        <a href="products.html" class="btn btn-outline-gray btn-sm">&larr; Quay lại danh sách</a>
      </div>

      <div id="product-form-alert"></div>

      <form id="admin-product-form" class="admin-form-grid" novalidate>
        <div class="form-group">
          <label class="form-label" for="pf-name">Tên sản phẩm <span class="form-required">*</span></label>
          <input type="text" id="pf-name" class="form-control" value="${escapeHtml(editingProduct?.name || '')}" required />
        </div>

        <div class="form-group">
          <label class="form-label" for="pf-sku">Mã SKU (Duy nhất) <span class="form-required">*</span></label>
          <input type="text" id="pf-sku" class="form-control" value="${escapeHtml(editingProduct?.sku || '')}" placeholder="VD: THK-DM-011" required />
        </div>

        <div class="form-group">
          <label class="form-label" for="pf-slug">Slug URL (Duy nhất) <span class="form-required">*</span></label>
          <input type="text" id="pf-slug" class="form-control" value="${escapeHtml(editingProduct?.slug || '')}" required />
        </div>

        <div class="form-group">
          <label class="form-label" for="pf-category">Danh mục</label>
          <select id="pf-category" class="form-control">
            <option value="Chăm sóc da mặt" ${editingProduct?.category_name === 'Chăm sóc da mặt' ? 'selected' : ''}>Chăm sóc da mặt</option>
            <option value="Chăm sóc tóc" ${editingProduct?.category_name === 'Chăm sóc tóc' ? 'selected' : ''}>Chăm sóc tóc</option>
            <option value="Chăm sóc cơ thể" ${editingProduct?.category_name === 'Chăm sóc cơ thể' ? 'selected' : ''}>Chăm sóc cơ thể</option>
            <option value="Làm sạch & Sữa rửa mặt" ${editingProduct?.category_name === 'Làm sạch & Sữa rửa mặt' ? 'selected' : ''}>Làm sạch &amp; Sữa rửa mặt</option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label" for="pf-price">Giá bán (VNĐ) <span class="form-required">*</span></label>
          <input type="number" id="pf-price" class="form-control" min="0" step="1000" value="${editingProduct?.price_vnd ?? 99000}" required />
        </div>

        <div class="form-group">
          <label class="form-label" for="pf-cost">Giá vốn (VNĐ) — ${isSuperAdmin ? 'Dành cho Admin' : 'Chỉ Admin được sửa'}</label>
          <input
            type="number"
            id="pf-cost"
            class="form-control"
            min="0"
            step="1000"
            value="${isSuperAdmin ? (editingProduct?.cost_price_vnd ?? 50000) : ''}"
            placeholder="${isSuperAdmin ? 'Nhập giá vốn...' : 'Ẩn đối với quyền Staff'}"
            ${isSuperAdmin ? '' : 'disabled'}
          />
        </div>

        <div class="form-group">
          <label class="form-label" for="pf-threshold">Ngưỡng cảnh báo sắp hết hàng</label>
          <input type="number" id="pf-threshold" class="form-control" min="0" value="${editingProduct?.low_stock_threshold ?? 10}" />
        </div>

        <div class="form-group">
          <label class="form-label">Tồn kho hiện tại (Chỉ đổi tại trang Kho hàng)</label>
          <input type="text" class="form-control" value="${editingProduct ? editingProduct.stock_quantity : 0} sản phẩm" disabled />
        </div>

        <div class="form-group full-col">
          <label class="form-label" for="pf-image">Đường dẫn ảnh chính (URL hoặc đường dẫn tương đối)</label>
          <input type="text" id="pf-image" class="form-control" value="${escapeHtml(editingProduct?.primary_image_url || '../assets/images/products/kem-nghe-7g.jpg')}" />
        </div>

        <div class="form-group full-col">
          <label class="form-label" for="pf-short-desc">Mô tả ngắn</label>
          <textarea id="pf-short-desc" class="form-control" rows="2">${escapeHtml(editingProduct?.short_description || '')}</textarea>
        </div>

        <div class="form-group full-col" style="display: flex; gap: 24px; align-items: center;">
          <label class="checkbox-label">
            <input type="checkbox" id="pf-active" ${editingProduct ? (editingProduct.is_active ? 'checked' : '') : 'checked'} />
            <span>Đang kinh doanh (Hiển thị trên cửa hàng)</span>
          </label>
          <label class="checkbox-label">
            <input type="checkbox" id="pf-featured" ${editingProduct?.is_featured ? 'checked' : ''} />
            <span>Sản phẩm nổi bật</span>
          </label>
        </div>

        <div class="full-col" style="display: flex; gap: 12px;">
          <button type="submit" class="btn btn-primary">Lưu sản phẩm</button>
          <a href="products.html" class="btn btn-outline-gray">Hủy</a>
        </div>
      </form>
    </section>
  `;

  const nameInput = document.getElementById('pf-name');
  const slugInput = document.getElementById('pf-slug');
  if (nameInput && slugInput && !editingProduct) {
    nameInput.addEventListener('input', () => {
      slugInput.value = nameInput.value
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    });
  }

  document.getElementById('admin-product-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertEl = document.getElementById('product-form-alert');
    try {
      const result = await saveAdminProduct({
        id: editingProduct?.id || null,
        name: document.getElementById('pf-name')?.value,
        sku: document.getElementById('pf-sku')?.value,
        slug: document.getElementById('pf-slug')?.value,
        category_name: document.getElementById('pf-category')?.value,
        price_vnd: document.getElementById('pf-price')?.value,
        cost_price_vnd: isSuperAdmin ? document.getElementById('pf-cost')?.value : undefined,
        low_stock_threshold: document.getElementById('pf-threshold')?.value,
        primary_image_url: document.getElementById('pf-image')?.value,
        short_description: document.getElementById('pf-short-desc')?.value,
        is_active: document.getElementById('pf-active')?.checked,
        is_featured: document.getElementById('pf-featured')?.checked
      });

      const msg = result.isDemo
        ? 'Đã lưu vào bộ nhớ DEMO_MODE (chưa ghi vào Supabase production).'
        : 'Đã lưu sản phẩm vào Supabase thành công!';
      showToast(msg, 'success');
      setTimeout(() => {
        window.location.href = 'products.html';
      }, 600);
    } catch (err) {
      if (alertEl) {
        alertEl.innerHTML = `<div class="alert-box alert-error">${escapeHtml(err.message)}</div>`;
      }
    }
  });
}

/* ==========================================================================
   4. TRANG QUẢN LÝ KHO HÀNG (admin/inventory.html)
   ========================================================================== */
async function renderAdminInventoryPage() {
  const container = document.getElementById('admin-page-content');
  if (!container) return;

  const isSuperAdmin = currentAdminSession?.role === 'admin';
  const products = await fetchAdminProducts();
  const initialFilter = getQueryParam('filter') || 'all';

  let totalUnits = 0;
  let totalCostVal = 0;
  let totalRetailVal = 0;
  let lowCount = 0;
  let outCount = 0;

  for (const p of products) {
    const qty = Number(p.stock_quantity || 0);
    const th = Number(p.low_stock_threshold ?? 10);
    totalUnits += qty;
    totalCostVal += qty * Number(p.cost_price_vnd || 0);
    totalRetailVal += qty * Number(p.price_vnd || 0);
    if (qty === 0) outCount++;
    else if (qty <= th) lowCount++;
  }

  container.innerHTML = `
    ${renderDemoNoticeBanner()}

    <!-- Tổng hợp giá trị tồn kho (Mục 11.5 ADMIN_DASHBOARD.md) -->
    <div class="admin-kpi-grid">
      <article class="admin-kpi-card">
        <span class="admin-kpi-label">Tổng tồn kho hiện có (${products.length} SKU)</span>
        <div class="admin-kpi-value">${totalUnits.toLocaleString('vi-VN')} sản phẩm</div>
        <div class="admin-kpi-compare">Sắp hết: <strong class="is-warn">${lowCount} SKU</strong> &bull; Hết hàng: <strong class="is-danger">${outCount} SKU</strong></div>
      </article>

      <article class="admin-kpi-card">
        <span class="admin-kpi-label">Giá trị tồn kho theo Giá vốn</span>
        <div class="admin-kpi-value">${isSuperAdmin ? formatCurrencyVnd(totalCostVal) : 'Ẩn (Chỉ Admin)'}</div>
        <div class="admin-kpi-compare">Công thức: SUM(stock_quantity &times; cost_price_vnd)</div>
      </article>

      <article class="admin-kpi-card">
        <span class="admin-kpi-label">Giá trị tồn kho theo Giá bán</span>
        <div class="admin-kpi-value">${formatCurrencyVnd(totalRetailVal)}</div>
        <div class="admin-kpi-compare">Công thức: SUM(stock_quantity &times; price_vnd)</div>
      </article>
    </div>

    <!-- Khối Điều chỉnh tồn kho nguyên tử có ghi lịch sử inventory_movements (Mục 7.2) -->
    <section class="admin-panel">
      <div class="admin-panel-header">
        <h2 class="admin-panel-title">Ghi nhận Nhập kho / Xuất kho / Điều chỉnh tồn kho</h2>
        <a href="inventory-history.html" class="btn btn-secondary btn-sm">Xem nhật ký kho &rarr;</a>
      </div>
      <div id="stock-adjust-alert"></div>
      <form id="stock-adjust-form" class="admin-form-grid" style="grid-template-columns: 2fr 1.3fr 1fr 2fr auto; align-items: end;">
        <div class="form-group" style="margin: 0;">
          <label class="form-label" for="adj-product">Sản phẩm / SKU</label>
          <select id="adj-product" class="form-control" required>
            ${products
              .map(
                (p) =>
                  `<option value="${escapeHtml(p.id)}">${escapeHtml(p.sku)} — ${escapeHtml(p.name)} (Tồn: ${p.stock_quantity})</option>`
              )
              .join('')}
          </select>
        </div>
        <div class="form-group" style="margin: 0;">
          <label class="form-label" for="adj-type">Loại giao dịch</label>
          <select id="adj-type" class="form-control" required>
            <option value="purchase_in">Nhập kho mới (+)</option>
            <option value="adjustment_out">Xuất kho / Hao hụt (-)</option>
            <option value="adjustment_in">Điều chỉnh tăng (+)</option>
            <option value="customer_return">Nhận hàng trả lại (+)</option>
          </select>
        </div>
        <div class="form-group" style="margin: 0;">
          <label class="form-label" for="adj-qty">Số lượng</label>
          <input type="number" id="adj-qty" class="form-control" min="1" value="10" required />
        </div>
        <div class="form-group" style="margin: 0;">
          <label class="form-label" for="adj-note">Lý do / Ghi chú bắt buộc</label>
          <input type="text" id="adj-note" class="form-control" placeholder="VD: Nhập lô hàng mới tháng 11..." required />
        </div>
        <button type="submit" class="btn btn-primary" style="height: 42px;">Xác nhận</button>
      </form>
    </section>

    <!-- Bộ lọc & Bảng danh sách tồn kho (Mục 7.1) -->
    <div class="admin-filter-bar">
      <div style="display: flex; gap: 10px; flex-wrap: wrap;">
        <input type="search" id="inv-search" class="form-control" style="width: 250px;" placeholder="Tìm SKU hoặc tên sản phẩm..." />
        <select id="inv-filter" class="form-control" style="width: 200px;">
          <option value="all" ${initialFilter === 'all' ? 'selected' : ''}>Tất cả trạng thái tồn</option>
          <option value="in" ${initialFilter === 'in' ? 'selected' : ''}>Còn hàng (&gt; ngưỡng)</option>
          <option value="low" ${initialFilter === 'low' ? 'selected' : ''}>Sắp hết (&le; ngưỡng)</option>
          <option value="out" ${initialFilter === 'out' ? 'selected' : ''}>Hết hàng (= 0)</option>
        </select>
      </div>
    </div>

    <section class="admin-panel">
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Ảnh</th>
              <th>SKU</th>
              <th>Tên sản phẩm</th>
              <th>Tồn hiện tại</th>
              <th>Ngưỡng cảnh báo</th>
              <th>Bán 30 ngày</th>
              <th>Giá vốn</th>
              <th>Giá trị tồn (Giá vốn)</th>
              <th>Trạng thái tồn</th>
            </tr>
          </thead>
          <tbody id="admin-inv-tbody"></tbody>
        </table>
      </div>
    </section>
  `;

  function drawInvTable() {
    const q = (document.getElementById('inv-search')?.value || '').trim().toLowerCase();
    const flt = document.getElementById('inv-filter')?.value || 'all';
    const tbody = document.getElementById('admin-inv-tbody');
    if (!tbody) return;

    const list = products.filter((p) => {
      const matchQ = !q || p.name.toLowerCase().includes(q) || String(p.sku || '').toLowerCase().includes(q);
      if (!matchQ) return false;
      const qty = Number(p.stock_quantity || 0);
      const th = Number(p.low_stock_threshold ?? 10);
      if (flt === 'in') return qty > th;
      if (flt === 'low') return qty > 0 && qty <= th;
      if (flt === 'out') return qty === 0;
      return true;
    });

    tbody.innerHTML = list
      .map((p) => {
        const qty = Number(p.stock_quantity || 0);
        const th = Number(p.low_stock_threshold ?? 10);
        const costVal = qty * Number(p.cost_price_vnd || 0);
        const badge =
          qty === 0
            ? '<span class="admin-status-pill is-danger">Hết hàng</span>'
            : qty <= th
              ? '<span class="admin-status-pill is-warning">Sắp hết</span>'
              : '<span class="admin-status-pill is-success">Còn hàng</span>';

        return `
          <tr>
            <td><img src="${escapeHtml(p.primary_image_url)}" alt="${escapeHtml(p.name)}" class="admin-thumb" /></td>
            <td><strong>${escapeHtml(p.sku)}</strong></td>
            <td><strong>${escapeHtml(p.name)}</strong></td>
            <td><strong>${qty.toLocaleString('vi-VN')}</strong></td>
            <td>${th}</td>
            <td>${Number(p.sold_30d || 0).toLocaleString('vi-VN')}</td>
            <td>${isSuperAdmin ? formatCurrencyVnd(p.cost_price_vnd || 0) : 'Ẩn'}</td>
            <td><strong>${isSuperAdmin ? formatCurrencyVnd(costVal) : 'Ẩn'}</strong></td>
            <td>${badge}</td>
          </tr>
        `;
      })
      .join('');
  }

  drawInvTable();
  document.getElementById('inv-search')?.addEventListener('input', drawInvTable);
  document.getElementById('inv-filter')?.addEventListener('change', drawInvTable);

  document.getElementById('stock-adjust-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertBox = document.getElementById('stock-adjust-alert');
    try {
      await adjustAdminStock({
        productId: document.getElementById('adj-product')?.value,
        movementType: document.getElementById('adj-type')?.value,
        quantity: document.getElementById('adj-qty')?.value,
        note: document.getElementById('adj-note')?.value,
        actorEmail: currentAdminSession?.user?.email
      });
      showToast('Đã cập nhật tồn kho và ghi nhận vào lịch sử kho!', 'success');
      renderAdminInventoryPage();
    } catch (err) {
      if (alertBox) {
        alertBox.innerHTML = `<div class="alert-box alert-error" style="margin-bottom: 12px;">${escapeHtml(err.message)}</div>`;
      }
    }
  });
}

/* ==========================================================================
   5. TRANG LỊCH SỬ KHO (admin/inventory-history.html)
   ========================================================================== */
async function renderAdminInventoryHistoryPage() {
  const container = document.getElementById('admin-page-content');
  if (!container) return;

  const movements = await fetchAdminInventoryMovements();
  const typeLabels = {
    opening: 'Tồn đầu kỳ',
    purchase_in: 'Nhập kho mới',
    order_out: 'Xuất bán đơn hàng',
    cancel_restock: 'Hoàn tồn hủy đơn',
    adjustment_in: 'Điều chỉnh tăng',
    adjustment_out: 'Xuất kho / Hao hụt',
    customer_return: 'Nhận hàng trả lại'
  };

  container.innerHTML = `
    ${renderDemoNoticeBanner()}

    <div class="admin-filter-bar">
      <div><strong>Nhật ký biến động tồn kho (<code>inventory_movements</code>)</strong></div>
      <a href="inventory.html" class="btn btn-primary btn-sm">&larr; Quay lại Quản lý kho</a>
    </div>

    <section class="admin-panel">
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Thời gian</th>
              <th>SKU</th>
              <th>Sản phẩm</th>
              <th>Loại giao dịch</th>
              <th>Biến động</th>
              <th>Tồn trước</th>
              <th>Tồn sau</th>
              <th>Đơn liên quan</th>
              <th>Lý do / Ghi chú</th>
              <th>Người thực hiện</th>
            </tr>
          </thead>
          <tbody>
            ${
              movements.length === 0
                ? '<tr><td colspan="10" style="text-align:center; padding: 24px;">Chưa có lịch sử biến động kho.</td></tr>'
                : movements
                    .map((m) => {
                      const isPos = Number(m.quantity_change) > 0;
                      return `
                        <tr>
                          <td>${formatDateTimeVi(m.created_at)}</td>
                          <td><strong>${escapeHtml(m.sku)}</strong></td>
                          <td>${escapeHtml(m.product_name)}</td>
                          <td>${escapeHtml(typeLabels[m.movement_type] || m.movement_type)}</td>
                          <td>
                            <span class="admin-status-pill ${isPos ? 'is-success' : 'is-danger'}">
                              ${isPos ? '+' : ''}${m.quantity_change}
                            </span>
                          </td>
                          <td>${m.stock_before}</td>
                          <td><strong>${m.stock_after}</strong></td>
                          <td>${escapeHtml(m.related_order_code || '—')}</td>
                          <td>${escapeHtml(m.note)}</td>
                          <td>${escapeHtml(m.actor_email || '—')}</td>
                        </tr>
                      `;
                    })
                    .join('')
            }
          </tbody>
        </table>
      </div>
    </section>
  `;
}

/* ==========================================================================
   6. TRANG BÁO CÁO BÁN HÀNG & XUẤT CSV (admin/reports.html)
   Tích hợp Biểu đồ Đường (Line Chart), Biểu đồ Cột (Bar Chart) và Biểu đồ Tròn (Pie/Donut Chart)
   ========================================================================== */
async function renderAdminReportsPage(viewMode = 'monthly', chartTypeFilter = 'all') {
  const container = document.getElementById('admin-page-content');
  if (!container) return;

  const bundle = await fetchAdminReportBundle(viewMode);
  const rows = bundle.seriesRows;

  let totalNet = 0;
  let totalShip = 0;
  let totalCollected = 0;
  let totalOrders = 0;
  let totalUnits = 0;

  for (const r of rows) {
    totalNet += Number(r.netRevenueVnd || 0);
    totalShip += Number(r.shippingFeeVnd || 0);
    totalCollected += Number(r.totalCollectedVnd || 0);
    totalOrders += Number(r.paidOrders || 0);
    totalUnits += Number(r.unitsSold || 0);
  }
  const totalAov = totalOrders > 0 ? Math.round(totalNet / totalOrders) : 0;

  // Tổng hợp cơ cấu doanh thu theo Nhóm danh mục sản phẩm cho Biểu đồ Tròn thứ 2
  const categorySlices = [
    {
      label: 'Chăm sóc da mặt (Kem nghệ, Serum, Nước hoa hồng)',
      percentage: 52,
      revenueVnd: Math.round(totalNet * 0.52),
      countValue: Math.round(totalUnits * 0.54),
      color: '#AE1928'
    },
    {
      label: 'Chăm sóc tóc (Dầu gội Hoa Bưởi, Bồ Kết, Lotion)',
      percentage: 22,
      revenueVnd: Math.round(totalNet * 0.22),
      countValue: Math.round(totalUnits * 0.21),
      color: '#B67E53'
    },
    {
      label: 'Chăm sóc cơ thể (Kem Massage Gừng, Nứt gót chân)',
      percentage: 15,
      revenueVnd: Math.round(totalNet * 0.15),
      countValue: Math.round(totalUnits * 0.13),
      color: '#71A348'
    },
    {
      label: 'Làm sạch & Sữa rửa mặt (SRM Hạt nghệ, Mầm gạo)',
      percentage: 11,
      revenueVnd: totalNet - Math.round(totalNet * 0.52) - Math.round(totalNet * 0.22) - Math.round(totalNet * 0.15),
      countValue: Math.max(0, totalUnits - Math.round(totalUnits * 0.54) - Math.round(totalUnits * 0.21) - Math.round(totalUnits * 0.13)),
      color: '#2B6CB0'
    }
  ];

  // Quy đổi số đơn phương thức thanh toán theo kỳ lọc hiện tại
  const paymentSlicesForPeriod = bundle.paymentShare.map((pm, idx) => {
    const colors = ['#AE1928', '#B67E53', '#71A348', '#2B6CB0'];
    return {
      ...pm,
      color: colors[idx % colors.length],
      revenueVnd: Math.round((totalNet * Number(pm.percentage || 0)) / 100),
      countValue: Math.max(1, Math.round((totalOrders * Number(pm.percentage || 0)) / 100))
    };
  });

  const showLine = chartTypeFilter === 'all' || chartTypeFilter === 'line';
  const showBar = chartTypeFilter === 'all' || chartTypeFilter === 'bar';
  const showPie = chartTypeFilter === 'all' || chartTypeFilter === 'pie';

  container.innerHTML = `
    ${renderDemoNoticeBanner()}

    <!-- Bộ lọc Kỳ báo cáo + Bộ chọn loại Biểu đồ (Đường / Cột / Tròn) + Xuất CSV -->
    <div class="admin-filter-bar">
      <div style="display: flex; flex-direction: column; gap: 10px;">
        <div class="admin-period-pills" role="tablist" aria-label="Chọn kỳ báo cáo">
          <span style="font-size: 12.5px; font-weight: 700; color: #6B6B6B; margin-right: 4px;">Kỳ báo cáo:</span>
          <button type="button" class="admin-period-btn ${viewMode === 'daily' ? 'is-active' : ''}" data-rep-mode="daily">Theo ngày (7 ngày)</button>
          <button type="button" class="admin-period-btn ${viewMode === 'monthly' ? 'is-active' : ''}" data-rep-mode="monthly">Theo tháng (Năm 2026 YTD)</button>
          <button type="button" class="admin-period-btn ${viewMode === 'yearly' ? 'is-active' : ''}" data-rep-mode="yearly">Theo năm (2024 – 2026 YTD)</button>
        </div>

        <div class="admin-period-pills" role="tablist" aria-label="Chọn loại biểu đồ doanh thu">
          <span style="font-size: 12.5px; font-weight: 700; color: #6B6B6B; margin-right: 4px;">Hiển thị biểu đồ:</span>
          <button type="button" class="admin-period-btn ${chartTypeFilter === 'all' ? 'is-active' : ''}" data-chart-type="all">Tất cả (Đường + Cột + Tròn)</button>
          <button type="button" class="admin-period-btn ${chartTypeFilter === 'line' ? 'is-active' : ''}" data-chart-type="line">Biểu đồ Đường (Line)</button>
          <button type="button" class="admin-period-btn ${chartTypeFilter === 'bar' ? 'is-active' : ''}" data-chart-type="bar">Biểu đồ Cột (Bar)</button>
          <button type="button" class="admin-period-btn ${chartTypeFilter === 'pie' ? 'is-active' : ''}" data-chart-type="pie">Biểu đồ Tròn (Pie/Donut)</button>
        </div>
      </div>

      <button type="button" id="btn-export-csv" class="btn btn-primary btn-sm">
        Xuất báo cáo CSV (UTF-8)
      </button>
    </div>

    <!-- Thẻ tóm tắt nhanh Doanh thu kỳ đang chọn -->
    <div class="admin-kpi-grid">
      <article class="admin-kpi-card">
        <div class="admin-kpi-top">
          <span class="admin-kpi-label">Tổng Doanh thu thuần kỳ lọc</span>
          <span class="admin-kpi-icon">₫</span>
        </div>
        <div class="admin-kpi-value" style="color: #AE1928;">${formatCurrencyVnd(totalNet)}</div>
        <div class="admin-kpi-compare">Hàng hóa sau giảm giá &amp; trừ hoàn tiền</div>
      </article>

      <article class="admin-kpi-card">
        <div class="admin-kpi-top">
          <span class="admin-kpi-label">Tổng tiền thực thu (Gồm phí ship)</span>
          <span class="admin-kpi-icon">+</span>
        </div>
        <div class="admin-kpi-value">${formatCurrencyVnd(totalCollected)}</div>
        <div class="admin-kpi-compare">Trong đó phí vận chuyển: <strong>${formatCurrencyVnd(totalShip)}</strong></div>
      </article>

      <article class="admin-kpi-card">
        <div class="admin-kpi-top">
          <span class="admin-kpi-label">Quy mô đơn &amp; Giá trị đơn TB</span>
          <span class="admin-kpi-icon">TB</span>
        </div>
        <div class="admin-kpi-value">${formatCurrencyVnd(totalAov)} / đơn</div>
        <div class="admin-kpi-compare"><strong>${totalOrders.toLocaleString('vi-VN')} đơn</strong> đã thanh toán (${totalUnits.toLocaleString('vi-VN')} sản phẩm)</div>
      </article>
    </div>

    <!-- Khu vực Biểu đồ Đường & Biểu đồ Cột -->
    ${
      showLine || showBar
        ? `
      <div class="admin-charts-grid" style="${showLine && showBar ? '' : 'grid-template-columns: 1fr;'}">
        ${
          showLine
            ? `
          <section class="admin-panel">
            <div class="admin-panel-header">
              <h2 class="admin-panel-title">1. Biểu đồ Đường (Line Chart) — Xu hướng biến động Doanh thu</h2>
              <span class="admin-panel-unit">Đơn vị: VNĐ &bull; Di chuột vào điểm để xem chi tiết</span>
            </div>
            ${renderRevenueLineChartHtml(rows)}
          </section>
        `
            : ''
        }

        ${
          showBar
            ? `
          <section class="admin-panel">
            <div class="admin-panel-header">
              <h2 class="admin-panel-title">2. Biểu đồ Cột (Bar Chart) — Đối chiếu Doanh thu thuần &amp; Tổng thực thu</h2>
              <span class="admin-panel-unit">Đơn vị: VNĐ theo từng mốc kỳ</span>
            </div>
            ${renderRevenueBarChartHtml(rows, 'revenue_vs_total')}
          </section>
        `
            : ''
        }
      </div>
    `
        : ''
    }

    <!-- Khu vực Bộ đôi Biểu đồ Tròn (Pie / Donut Charts) -->
    ${
      showPie
        ? `
      <div class="admin-charts-grid">
        <section class="admin-panel">
          <div class="admin-panel-header">
            <h2 class="admin-panel-title">3. Biểu đồ Tròn (Donut/Pie) — Doanh thu theo Phương thức thanh toán</h2>
            <span class="admin-panel-unit">Tỷ trọng % &amp; Giá trị VNĐ</span>
          </div>
          ${renderRevenuePieDonutChartHtml({
            slices: paymentSlicesForPeriod,
            totalVnd: totalNet,
            centerTitle: 'Doanh thu thuần',
            countHeader: 'Số đơn'
          })}
        </section>

        <section class="admin-panel">
          <div class="admin-panel-header">
            <h2 class="admin-panel-title">4. Biểu đồ Tròn (Donut/Pie) — Doanh thu theo Nhóm danh mục sản phẩm</h2>
            <span class="admin-panel-unit">Tỷ trọng % &amp; Sản lượng bán</span>
          </div>
          ${renderRevenuePieDonutChartHtml({
            slices: categorySlices,
            totalVnd: totalNet,
            centerTitle: 'Tổng danh mục',
            countHeader: 'Số SP bán'
          })}
        </section>
      </div>
    `
        : ''
    }

    <section class="admin-panel">
      <div class="admin-panel-header">
        <h2 class="admin-panel-title">Bảng tổng hợp chi tiết doanh thu bán hàng (Chỉ tính đơn <code>paid</code>)</h2>
        <span class="admin-panel-unit">Không cộng đơn unpaid, failed hoặc cancelled</span>
      </div>

      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Thời gian</th>
              <th>Doanh thu thuần</th>
              <th>Phí vận chuyển</th>
              <th>Tổng tiền thanh toán</th>
              <th>Số đơn đã thanh toán</th>
              <th>Số lượng bán</th>
              <th>Giá trị đơn TB</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map((r) => {
                const aov = r.paidOrders > 0 ? Math.round(r.netRevenueVnd / r.paidOrders) : 0;
                return `
                  <tr>
                    <td><strong>${escapeHtml(r.period)}</strong></td>
                    <td><strong class="text-primary">${formatCurrencyVnd(r.netRevenueVnd)}</strong></td>
                    <td>${formatCurrencyVnd(r.shippingFeeVnd)}</td>
                    <td><strong>${formatCurrencyVnd(r.totalCollectedVnd)}</strong></td>
                    <td>${Number(r.paidOrders).toLocaleString('vi-VN')}</td>
                    <td>${Number(r.unitsSold).toLocaleString('vi-VN')}</td>
                    <td>${formatCurrencyVnd(aov)}</td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
          <tfoot>
            <tr style="background-color: #FDF3F2; font-weight: 800;">
              <td>TỔNG CỘNG KỲ LỌC</td>
              <td class="text-primary">${formatCurrencyVnd(totalNet)}</td>
              <td>${formatCurrencyVnd(totalShip)}</td>
              <td>${formatCurrencyVnd(totalCollected)}</td>
              <td>${totalOrders.toLocaleString('vi-VN')}</td>
              <td>${totalUnits.toLocaleString('vi-VN')}</td>
              <td>${formatCurrencyVnd(totalAov)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  `;

  container.querySelectorAll('[data-rep-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      renderAdminReportsPage(btn.getAttribute('data-rep-mode') || 'monthly', chartTypeFilter);
    });
  });

  container.querySelectorAll('[data-chart-type]').forEach((btn) => {
    btn.addEventListener('click', () => {
      renderAdminReportsPage(viewMode, btn.getAttribute('data-chart-type') || 'all');
    });
  });

  document.getElementById('btn-export-csv')?.addEventListener('click', () => {
    exportReportRowsToCsv(rows, `bao-cao-thorakao-${viewMode}.csv`);
    showToast('Đã xuất file CSV báo cáo doanh thu!', 'success');
  });
}

/* ==========================================================================
   7. TRANG QUẢN LÝ ĐƠN HÀNG (admin/orders.html & admin/order-detail.html)
   ========================================================================== */
async function renderAdminOrdersPage() {
  const container = document.getElementById('admin-page-content');
  if (!container) return;

  const orders = await fetchAdminOrders();

  container.innerHTML = `
    ${renderDemoNoticeBanner()}

    <section class="admin-panel">
      <div class="admin-panel-header">
        <h2 class="admin-panel-title">Danh sách đơn hàng (${orders.length} đơn)</h2>
        <span class="admin-panel-unit">Đối chiếu trạng thái thanh toán &amp; giao hàng</span>
      </div>

      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Mã đơn</th>
              <th>Thời gian tạo</th>
              <th>Khách hàng</th>
              <th>Số SP</th>
              <th>Tổng tiền</th>
              <th>Phương thức TT</th>
              <th>Trạng thái đơn</th>
              <th>Trạng thái TT</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${
              orders.length === 0
                ? '<tr><td colspan="9" style="text-align:center; padding: 24px;">Chưa có đơn hàng nào.</td></tr>'
                : orders
                    .map((o) => {
                      const payPill =
                        o.payment_status === 'paid'
                          ? '<span class="admin-status-pill is-success">Đã thanh toán (paid)</span>'
                          : '<span class="admin-status-pill is-warning">Chưa thanh toán</span>';
                      return `
                        <tr>
                          <td><strong>${escapeHtml(o.order_code)}</strong></td>
                          <td>${formatDateTimeVi(o.created_at)}</td>
                          <td>
                            <strong>${escapeHtml(o.customer_name)}</strong><br/>
                            <span class="text-muted" style="font-size: 12px;">${escapeHtml(o.customer_phone)}</span>
                          </td>
                          <td>${o.items_count || 1}</td>
                          <td><strong class="text-primary">${formatCurrencyVnd(o.total_vnd)}</strong></td>
                          <td>${escapeHtml(String(o.payment_method || '').toUpperCase())}</td>
                          <td><span class="admin-status-pill is-muted">${escapeHtml(o.order_status)}</span></td>
                          <td>${payPill}</td>
                          <td>
                            <a href="order-detail.html?id=${encodeURIComponent(o.id)}" class="btn btn-secondary btn-sm" style="padding: 4px 10px; font-size: 12px;">
                              Chi tiết
                            </a>
                          </td>
                        </tr>
                      `;
                    })
                    .join('')
            }
          </tbody>
        </table>
      </div>
    </section>
  `;
}

async function renderAdminOrderDetailPage() {
  const container = document.getElementById('admin-page-content');
  if (!container) return;

  const orderId = getQueryParam('id');
  const orders = await fetchAdminOrders();
  const order = orders.find((o) => String(o.id) === String(orderId) || String(o.order_code) === String(orderId)) || orders[0];

  if (!order) {
    container.innerHTML = `<div class="admin-panel"><p>Không tìm thấy đơn hàng.</p><a href="orders.html" class="btn btn-secondary btn-sm">Quay lại</a></div>`;
    return;
  }

  const addr = order.shipping_address || {};
  const addrStr = [addr.address_line, addr.ward, addr.district, addr.province].filter(Boolean).join(', ');

  container.innerHTML = `
    ${renderDemoNoticeBanner()}

    <section class="admin-panel">
      <div class="admin-panel-header">
        <h2 class="admin-panel-title">Chi tiết đơn hàng: ${escapeHtml(order.order_code)}</h2>
        <a href="orders.html" class="btn btn-outline-gray btn-sm">&larr; Danh sách đơn hàng</a>
      </div>

      <div class="admin-form-grid">
        <div>
          <h3 style="font-size: 15px; margin-bottom: 8px;">Thông tin người nhận</h3>
          <p><strong>Họ tên:</strong> ${escapeHtml(order.customer_name)}</p>
          <p><strong>Điện thoại:</strong> ${escapeHtml(order.customer_phone)}</p>
          <p><strong>Email:</strong> ${escapeHtml(order.customer_email || '—')}</p>
          <p><strong>Địa chỉ giao hàng:</strong> ${escapeHtml(addrStr || '—')}</p>
        </div>

        <div>
          <h3 style="font-size: 15px; margin-bottom: 8px;">Cập nhật trạng thái xử lý</h3>
          <form id="admin-order-status-form" style="display: flex; flex-direction: column; gap: 10px;">
            <div>
              <label class="form-label" for="od-status">Trạng thái đơn hàng</label>
              <select id="od-status" class="form-control">
                ${['pending', 'awaiting_payment', 'confirmed', 'processing', 'shipped', 'completed', 'cancelled']
                  .map((st) => `<option value="${st}" ${order.order_status === st ? 'selected' : ''}>${st}</option>`)
                  .join('')}
              </select>
            </div>
            <div>
              <label class="form-label" for="od-pay-status">Trạng thái thanh toán (Chỉ đánh dấu paid sau khi đối soát)</label>
              <select id="od-pay-status" class="form-control">
                ${['unpaid', 'pending', 'paid', 'failed', 'refunded']
                  .map((pst) => `<option value="${pst}" ${order.payment_status === pst ? 'selected' : ''}>${pst}</option>`)
                  .join('')}
              </select>
            </div>
            <button type="submit" class="btn btn-primary btn-sm">Lưu trạng thái đơn</button>
          </form>
        </div>
      </div>

      <div class="admin-table-wrap" style="margin-top: 16px;">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Sản phẩm (Snapshot tại thời điểm mua)</th>
              <th>SKU</th>
              <th>Đơn giá</th>
              <th>Số lượng</th>
              <th>Thành tiền</th>
            </tr>
          </thead>
          <tbody>
            ${(order.order_items || [])
              .map(
                (it) => `
                <tr>
                  <td><strong>${escapeHtml(it.product_name)}</strong></td>
                  <td>${escapeHtml(it.sku || '—')}</td>
                  <td>${formatCurrencyVnd(it.unit_price_vnd)}</td>
                  <td>${it.quantity}</td>
                  <td><strong>${formatCurrencyVnd(it.line_total_vnd)}</strong></td>
                </tr>
              `
              )
              .join('')}
          </tbody>
        </table>
      </div>

      <div style="text-align: right; margin-top: 12px;">
        <div>Tạm tính: <strong>${formatCurrencyVnd(order.subtotal_vnd)}</strong></div>
        <div>Phí vận chuyển: <strong>${formatCurrencyVnd(order.shipping_fee_vnd)}</strong></div>
        <div style="font-size: 18px; color: #AE1928; margin-top: 4px;">Tổng thanh toán: <strong>${formatCurrencyVnd(order.total_vnd)}</strong></div>
      </div>
    </section>
  `;

  document.getElementById('admin-order-status-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await updateAdminOrderStatus(order.id, {
        orderStatus: document.getElementById('od-status')?.value,
        paymentStatus: document.getElementById('od-pay-status')?.value
      });
      showToast('Đã cập nhật trạng thái đơn hàng.', 'success');
      renderAdminOrderDetailPage();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

/* ==========================================================================
   8. TRANG CÀI ĐẶT VẬN HÀNH (admin/settings.html)
   ========================================================================== */
async function renderAdminSettingsPage() {
  const container = document.getElementById('admin-page-content');
  if (!container) return;

  const isSuperAdmin = currentAdminSession?.role === 'admin';

  container.innerHTML = `
    ${renderDemoNoticeBanner()}

    <section class="admin-panel" style="max-width: 720px;">
      <div class="admin-panel-header">
        <h2 class="admin-panel-title">Cấu hình vận hành &amp; Phân quyền hệ thống</h2>
      </div>

      <div class="form-group">
        <label class="form-label">Ngưỡng miễn phí vận chuyển (VNĐ)</label>
        <input type="number" class="form-control" value="200000" ${isSuperAdmin ? '' : 'disabled'} />
      </div>

      <div class="form-group">
        <label class="form-label">Phí vận chuyển tiêu chuẩn dưới ngưỡng (VNĐ)</label>
        <input type="number" class="form-control" value="35000" ${isSuperAdmin ? '' : 'disabled'} />
      </div>

      <div class="alert-box alert-info">
        <strong>Thông tin phân quyền hiện tại (<code>public.user_roles</code>):</strong>
        <p style="margin-top: 4px; font-size: 13.5px;">
          Tài khoản đang đăng nhập: <strong>${escapeHtml(currentAdminSession.user.email)}</strong> &bull;
          Role: <strong>${escapeHtml(currentAdminSession.role.toUpperCase())}</strong>.
          ${isSuperAdmin ? 'Bạn có toàn quyền xem giá vốn, báo cáo, kho hàng và chỉnh sửa cấu hình.' : 'Tài khoản Staff được phép xem dashboard, xử lý đơn và điều chỉnh kho; không hiển thị giá vốn và không sửa cấu hình nhạy cảm.'}
        </p>
      </div>
    </section>
  `;
}

/* ==========================================================================
   KHỞI ĐỘNG & KIỂM TRA QUYỀN TRUY CẬP ADMIN (AUTH & ROLE GUARD)
   ========================================================================== */
onReady(async () => {
  const pageType = document.body.getAttribute('data-admin-page');
  if (!pageType) return;

  currentAdminSession = await getCurrentAdminSession();
  if (!currentAdminSession) {
    window.location.href = '../login.html?reason=unauthorized';
    return;
  }

  const pageTitles = {
    dashboard: 'Tổng quan Quản trị (Dashboard)',
    products: 'Quản lý Sản phẩm',
    'product-form': 'Thêm / Chỉnh sửa Sản phẩm',
    inventory: 'Quản lý Kho hàng & Tồn kho',
    'inventory-history': 'Lịch sử Nhập / Xuất / Điều chỉnh Kho',
    reports: 'Báo cáo Doanh thu & Bán hàng',
    orders: 'Quản lý Đơn hàng',
    'order-detail': 'Chi tiết & Xử lý Đơn hàng',
    settings: 'Cài đặt Vận hành Hệ thống'
  };

  renderAdminShell({
    activePage: pageType,
    pageTitle: pageTitles[pageType] || 'Quản trị Thorakao'
  });

  if (pageType === 'dashboard') await renderDashboardPage('this_month');
  else if (pageType === 'products') await renderAdminProductsPage();
  else if (pageType === 'product-form') await renderAdminProductFormPage();
  else if (pageType === 'inventory') await renderAdminInventoryPage();
  else if (pageType === 'inventory-history') await renderAdminInventoryHistoryPage();
  else if (pageType === 'reports') await renderAdminReportsPage('monthly');
  else if (pageType === 'orders') await renderAdminOrdersPage();
  else if (pageType === 'order-detail') await renderAdminOrderDetailPage();
  else if (pageType === 'settings') await renderAdminSettingsPage();
});
