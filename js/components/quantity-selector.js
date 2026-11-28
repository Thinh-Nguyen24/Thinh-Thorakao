/**
 * Component QuantitySelector (js/components/quantity-selector.js)
 * Bộ chọn số lượng sản phẩm có giới hạn theo tồn kho.
 */
import { escapeHtml } from '../utils/format.js';

export function renderQuantitySelector({
  id = '',
  value = 1,
  min = 1,
  max = 99,
  disabled = false,
  productId = ''
} = {}) {
  const safeVal = Math.max(min, Math.min(Number(value) || 1, max));
  const idAttr = id ? `id="${escapeHtml(id)}"` : '';
  const pidAttr = productId ? `data-product-id="${escapeHtml(productId)}"` : '';

  return `
    <div class="quantity-selector" data-qty-selector ${pidAttr}>
      <button
        type="button"
        class="qty-btn"
        data-qty-action="decrease"
        aria-label="Giảm số lượng"
        ${disabled || safeVal <= min ? 'disabled' : ''}
      >&minus;</button>
      <input
        type="number"
        ${idAttr}
        class="qty-input"
        value="${safeVal}"
        min="${min}"
        max="${max}"
        aria-label="Số lượng sản phẩm"
        ${disabled ? 'disabled' : ''}
      />
      <button
        type="button"
        class="qty-btn"
        data-qty-action="increase"
        aria-label="Tăng số lượng"
        ${disabled || safeVal >= max ? 'disabled' : ''}
      >&#43;</button>
    </div>
  `;
}

/**
 * Gắn sự kiện tăng/giảm cho tất cả bộ chọn số lượng bên trong container
 */
export function bindQuantitySelectors(container, onChange) {
  if (!container) return;

  container.querySelectorAll('[data-qty-selector]').forEach((wrapper) => {
    const input = wrapper.querySelector('.qty-input');
    const decBtn = wrapper.querySelector('[data-qty-action="decrease"]');
    const incBtn = wrapper.querySelector('[data-qty-action="increase"]');
    const productId = wrapper.getAttribute('data-product-id') || '';

    if (!input || !decBtn || !incBtn) return;

    const min = Number(input.getAttribute('min') || 1);
    const max = Number(input.getAttribute('max') || 99);

    const updateValue = (nextVal) => {
      const clamped = Math.max(min, Math.min(Math.floor(Number(nextVal) || min), max));
      input.value = String(clamped);
      decBtn.disabled = clamped <= min;
      incBtn.disabled = clamped >= max;
      if (typeof onChange === 'function') {
        onChange({ productId, quantity: clamped, input });
      }
    };

    decBtn.addEventListener('click', () => {
      updateValue(Number(input.value) - 1);
    });

    incBtn.addEventListener('click', () => {
      updateValue(Number(input.value) + 1);
    });

    input.addEventListener('change', () => {
      updateValue(Number(input.value));
    });
  });
}
