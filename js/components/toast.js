/**
 * Component Toast Notification (js/components/toast.js)
 * Hiển thị thông báo không gây cản trở thao tác của người dùng.
 */
import { escapeHtml } from '../utils/format.js';

let containerEl = null;

function ensureContainer() {
  if (containerEl && document.body.contains(containerEl)) {
    return containerEl;
  }
  containerEl = document.createElement('div');
  containerEl.className = 'toast-container';
  containerEl.setAttribute('aria-live', 'polite');
  containerEl.setAttribute('role', 'status');
  document.body.appendChild(containerEl);
  return containerEl;
}

/**
 * @param {string} message Nội dung thông báo
 * @param {'info'|'success'|'error'} type Loại thông báo
 * @param {number} durationMs Thời gian tự đóng (ms)
 */
export function showToast(message, type = 'info', durationMs = 3800) {
  const container = ensureContainer();
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;

  toast.innerHTML = `
    <div class="toast-message">${escapeHtml(message)}</div>
    <button type="button" class="toast-close" aria-label="Đóng thông báo">&times;</button>
  `;

  const closeBtn = toast.querySelector('.toast-close');
  const removeToast = () => {
    if (toast.parentNode) {
      toast.parentNode.removeChild(toast);
    }
  };

  closeBtn.addEventListener('click', removeToast);
  container.appendChild(toast);

  if (durationMs > 0) {
    setTimeout(removeToast, durationMs);
  }
}
