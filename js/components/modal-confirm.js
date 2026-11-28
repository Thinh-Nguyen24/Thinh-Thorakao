/**
 * Component ModalConfirm (js/components/modal-confirm.js)
 * Hộp thoại xác nhận hỗ trợ thao tác bàn phím (ESC để đóng, Focus trap cơ bản).
 */
import { escapeHtml } from '../utils/format.js';

export function showConfirmModal({
  title = 'Xác nhận thao tác',
  message = 'Bạn có chắc chắn muốn thực hiện thao tác này?',
  confirmText = 'Đồng ý',
  cancelText = 'Hủy bỏ',
  onConfirm = () => {}
} = {}) {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-labelledby', 'thorakao-modal-title');

  backdrop.innerHTML = `
    <div class="modal-dialog">
      <h3 id="thorakao-modal-title" class="modal-title">${escapeHtml(title)}</h3>
      <p class="modal-body">${escapeHtml(message)}</p>
      <div class="modal-actions">
        <button type="button" class="btn btn-outline-gray" data-modal-cancel>${escapeHtml(cancelText)}</button>
        <button type="button" class="btn btn-primary" data-modal-confirm>${escapeHtml(confirmText)}</button>
      </div>
    </div>
  `;

  const closeModal = () => {
    document.removeEventListener('keydown', onKeyDown);
    if (backdrop.parentNode) {
      backdrop.parentNode.removeChild(backdrop);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      closeModal();
    }
  };

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal();
  });

  const cancelBtn = backdrop.querySelector('[data-modal-cancel]');
  const confirmBtn = backdrop.querySelector('[data-modal-confirm]');

  cancelBtn.addEventListener('click', closeModal);
  confirmBtn.addEventListener('click', async () => {
    closeModal();
    await onConfirm();
  });

  document.addEventListener('keydown', onKeyDown);
  document.body.appendChild(backdrop);
  confirmBtn.focus();
}
