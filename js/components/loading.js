/**
 * Component LoadingState, EmptyState & ErrorState (js/components/loading.js)
 */
import { escapeHtml } from '../utils/format.js';

export function renderLoadingState(message = 'Đang tải dữ liệu...') {
  return `
    <div class="state-box" role="status" aria-live="polite">
      <div class="spinner" aria-hidden="true"></div>
      <div class="state-box-title">${escapeHtml(message)}</div>
      <p class="state-box-desc">Vui lòng chờ trong giây lát.</p>
    </div>
  `;
}

export function renderEmptyState({
  title = 'Không tìm thấy dữ liệu',
  description = 'Hiện chưa có mục nào phù hợp với tiêu chí của bạn.',
  ctaText = '',
  ctaHref = ''
} = {}) {
  const ctaHtml =
    ctaText && ctaHref
      ? `<a href="${escapeHtml(ctaHref)}" class="btn btn-primary">${escapeHtml(ctaText)}</a>`
      : '';

  return `
    <div class="state-box">
      <div class="state-box-title">${escapeHtml(title)}</div>
      <p class="state-box-desc">${escapeHtml(description)}</p>
      ${ctaHtml}
    </div>
  `;
}

export function renderErrorState({
  title = 'Không thể tải dữ liệu',
  description = 'Đã xảy ra lỗi khi kết nối dịch vụ dữ liệu. Vui lòng kiểm tra kết nối và thử lại.',
  retryButtonId = ''
} = {}) {
  const retryHtml = retryButtonId
    ? `<button type="button" id="${escapeHtml(retryButtonId)}" class="btn btn-secondary">Thử lại</button>`
    : '';

  return `
    <div class="state-box" role="alert">
      <div class="state-box-title text-error">${escapeHtml(title)}</div>
      <p class="state-box-desc">${escapeHtml(description)}</p>
      ${retryHtml}
    </div>
  `;
}
