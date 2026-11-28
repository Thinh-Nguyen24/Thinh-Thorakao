/**
 * Component ShippingNotice (js/components/shipping-notice.js)
 * Hiển thị điều kiện miễn phí vận chuyển từ 200.000 VNĐ và mức phí tiêu chuẩn 35.000 VNĐ dưới ngưỡng.
 */
import { formatCurrencyVnd } from '../utils/format.js';

export function renderShippingNotice({
  subtotalVnd = 0,
  freeShippingThresholdVnd = 200000,
  standardShippingFeeVnd = 35000
} = {}) {
  const isFree = subtotalVnd >= freeShippingThresholdVnd;
  const remaining = Math.max(0, freeShippingThresholdVnd - subtotalVnd);
  const progressPercent = Math.min(
    100,
    Math.round((subtotalVnd / Math.max(1, freeShippingThresholdVnd)) * 100)
  );

  const textHtml = isFree
    ? `Đơn hàng của bạn đủ điều kiện <strong>Miễn phí vận chuyển (0 ₫)</strong> (đạt mốc từ ${formatCurrencyVnd(freeShippingThresholdVnd)}).`
    : subtotalVnd > 0
      ? `Mua thêm <strong>${formatCurrencyVnd(remaining)}</strong> để được <strong>Miễn phí vận chuyển</strong> (đơn dưới ${formatCurrencyVnd(freeShippingThresholdVnd)} phí giao hàng tiêu chuẩn là ${formatCurrencyVnd(standardShippingFeeVnd)}).`
      : `Miễn phí vận chuyển cho đơn hàng từ <strong>${formatCurrencyVnd(freeShippingThresholdVnd)}</strong>. Đơn dưới ngưỡng áp dụng phí vận chuyển ${formatCurrencyVnd(standardShippingFeeVnd)}.`;

  return `
    <div class="shipping-notice ${isFree ? 'is-free' : ''}">
      <div class="shipping-notice-text">${textHtml}</div>
      <div class="shipping-progress-track" role="progressbar" aria-valuenow="${progressPercent}" aria-valuemin="0" aria-valuemax="100">
        <div class="shipping-progress-bar" style="width: ${progressPercent}%"></div>
      </div>
    </div>
  `;
}
