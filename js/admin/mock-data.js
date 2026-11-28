/**
 * Bộ Số Liệu Giả Định Cho Admin Dashboard (js/admin/mock-data.js)
 * Thực hiện đúng 100% theo Mục 11 & Mục 12 của ADMIN_DASHBOARD.md:
 * - Đây là dữ liệu demo giả định để dựng giao diện và kiểm thử, không phải số liệu thật của Thorakao.
 * - Tuyệt đối không ghi dữ liệu demo này vào Supabase production.
 */

export const ADMIN_DEMO_KPIS = {
  referenceDate: '28/11/2026',
  timezone: 'Asia/Ho_Chi_Minh',
  today: {
    netRevenueVnd: 12480000,
    paidOrdersCount: 32,
    unitsSoldCount: 67,
    aovVnd: 390000,
    compareRevenuePct: '+8.2% so với trung bình 7 ngày',
    compareOrdersPct: '+6.7% so với hôm qua'
  },
  last7Days: {
    netRevenueVnd: 77130000,
    paidOrdersCount: 198,
    unitsSoldCount: 427,
    aovVnd: Math.round(77130000 / 198),
    compareRevenuePct: '+11.4% so với 7 ngày liền trước',
    compareOrdersPct: '+9.3% so với 7 ngày liền trước'
  },
  thisMonth: {
    label: 'Tháng 11/2026 (lũy kế đến 28/11)',
    netRevenueVnd: 286450000,
    paidOrdersCount: 742,
    unitsSoldCount: 1586,
    aovVnd: Math.round(286450000 / 742),
    compareRevenuePct: '+4.16% so với tháng 10/2026 (275.000.000 ₫)',
    compareOrdersPct: '+15.94% so với tháng 10/2026 (640 đơn)'
  },
  lastMonth: {
    label: 'Tháng 10/2026',
    netRevenueVnd: 275000000,
    paidOrdersCount: 640,
    unitsSoldCount: 1420,
    aovVnd: Math.round(275000000 / 640),
    compareRevenuePct: '+9.13% so với tháng 09/2026 (252.000.000 ₫)',
    compareOrdersPct: '+10.34% so với tháng 09/2026 (580 đơn)'
  },
  thisYear: {
    label: 'Năm 2026 YTD (01/01–28/11/2026)',
    netRevenueVnd: 2373450000,
    paidOrdersCount: 5764,
    unitsSoldCount: 12646,
    aovVnd: Math.round(2373450000 / 5764),
    compareRevenuePct: 'YTD lũy kế đến 28/11/2026 (2025 cả năm: 2.080.000.000 ₫)',
    compareOrdersPct: 'Lũy kế 11 tháng đầu năm 2026'
  },
  inventorySummary: {
    totalSkus: 10,
    totalUnitsInStock: 528,
    lowStockSkusCount: 3,
    outOfStockSkusCount: 1,
    totalCostValueVnd: 23217000,
    totalRetailValueVnd: 48996000
  }
};

// Mục 11.2: Dữ liệu bán hàng theo ngày — 7 ngày mẫu (22/11/2026 - 28/11/2026)
export const ADMIN_DEMO_DAILY_7DAYS = [
  { period: '22/11/2026', shortLabel: '22/11', netRevenueVnd: 8950000, shippingFeeVnd: 315000, totalCollectedVnd: 9265000, paidOrders: 23, unitsSold: 51 },
  { period: '23/11/2026', shortLabel: '23/11', netRevenueVnd: 10200000, shippingFeeVnd: 350000, totalCollectedVnd: 10550000, paidOrders: 26, unitsSold: 60 },
  { period: '24/11/2026', shortLabel: '24/11', netRevenueVnd: 9650000, shippingFeeVnd: 280000, totalCollectedVnd: 9930000, paidOrders: 25, unitsSold: 54 },
  { period: '25/11/2026', shortLabel: '25/11', netRevenueVnd: 11400000, shippingFeeVnd: 385000, totalCollectedVnd: 11785000, paidOrders: 29, unitsSold: 63 },
  { period: '26/11/2026', shortLabel: '26/11', netRevenueVnd: 10850000, shippingFeeVnd: 315000, totalCollectedVnd: 11165000, paidOrders: 28, unitsSold: 58 },
  { period: '27/11/2026', shortLabel: '27/11', netRevenueVnd: 13600000, shippingFeeVnd: 420000, totalCollectedVnd: 14020000, paidOrders: 35, unitsSold: 74 },
  { period: '28/11/2026', shortLabel: '28/11', netRevenueVnd: 12480000, shippingFeeVnd: 385000, totalCollectedVnd: 12865000, paidOrders: 32, unitsSold: 67 }
];

// Mục 11.3: Dữ liệu bán hàng theo tháng — năm 2026 (Lũy kế đến 28/11/2026)
export const ADMIN_DEMO_MONTHLY_2026 = [
  { period: '01/2026', shortLabel: 'T01', netRevenueVnd: 155000000, shippingFeeVnd: 4550000, totalCollectedVnd: 159550000, paidOrders: 410, unitsSold: 900 },
  { period: '02/2026', shortLabel: 'T02', netRevenueVnd: 142000000, shippingFeeVnd: 4200000, totalCollectedVnd: 146200000, paidOrders: 380, unitsSold: 820 },
  { period: '03/2026', shortLabel: 'T03', netRevenueVnd: 188000000, shippingFeeVnd: 5110000, totalCollectedVnd: 193110000, paidOrders: 462, unitsSold: 990 },
  { period: '04/2026', shortLabel: 'T04', netRevenueVnd: 176000000, shippingFeeVnd: 4900000, totalCollectedVnd: 180900000, paidOrders: 440, unitsSold: 930 },
  { period: '05/2026', shortLabel: 'T05', netRevenueVnd: 205000000, shippingFeeVnd: 5425000, totalCollectedVnd: 210425000, paidOrders: 490, unitsSold: 1060 },
  { period: '06/2026', shortLabel: 'T06', netRevenueVnd: 218000000, shippingFeeVnd: 5775000, totalCollectedVnd: 223775000, paidOrders: 515, unitsSold: 1150 },
  { period: '07/2026', shortLabel: 'T07', netRevenueVnd: 231000000, shippingFeeVnd: 6125000, totalCollectedVnd: 237125000, paidOrders: 540, unitsSold: 1210 },
  { period: '08/2026', shortLabel: 'T08', netRevenueVnd: 245000000, shippingFeeVnd: 6475000, totalCollectedVnd: 251475000, paidOrders: 565, unitsSold: 1270 },
  { period: '09/2026', shortLabel: 'T09', netRevenueVnd: 252000000, shippingFeeVnd: 6650000, totalCollectedVnd: 258650000, paidOrders: 580, unitsSold: 1310 },
  { period: '10/2026', shortLabel: 'T10', netRevenueVnd: 275000000, shippingFeeVnd: 7350000, totalCollectedVnd: 282350000, paidOrders: 640, unitsSold: 1420 },
  { period: '11/2026 (đến 28/11)', shortLabel: 'T11*', netRevenueVnd: 286450000, shippingFeeVnd: 8400000, totalCollectedVnd: 294850000, paidOrders: 742, unitsSold: 1586 }
];

// Mục 11.4: So sánh doanh thu theo năm
export const ADMIN_DEMO_YEARLY = [
  { period: '2024 (Cả năm)', shortLabel: '2024', netRevenueVnd: 1650000000, shippingFeeVnd: 48300000, totalCollectedVnd: 1698300000, paidOrders: 4120, unitsSold: 9150, note: 'Cả năm' },
  { period: '2025 (Cả năm)', shortLabel: '2025', netRevenueVnd: 2080000000, shippingFeeVnd: 59500000, totalCollectedVnd: 2139500000, paidOrders: 5180, unitsSold: 11420, note: 'Cả năm' },
  { period: '2026 (YTD 01/01–28/11/2026)', shortLabel: '2026 YTD', netRevenueVnd: 2373450000, shippingFeeVnd: 64960000, totalCollectedVnd: 2438410000, paidOrders: 5764, unitsSold: 12646, note: 'Lũy kế đến 28/11/2026' }
];

// Mục 11.5 & 11.6: Danh sách 10 SKU sản phẩm và tồn kho giả định
export const ADMIN_DEMO_PRODUCTS = [
  {
    id: 'demo-sku-01',
    sku: 'THK-DM-001',
    name: 'Kem dưỡng da Demo 01',
    slug: 'kem-duong-da-demo-01',
    category_name: 'Chăm sóc da mặt',
    category_slug: 'cham-soc-da-mat',
    price_vnd: 129000,
    compare_at_price_vnd: null,
    cost_price_vnd: 75000,
    stock_quantity: 45,
    low_stock_threshold: 10,
    sold_30d: 125,
    is_active: true,
    is_featured: true,
    updated_at: '2026-11-28T09:30:00+07:00',
    primary_image_url: '../assets/images/products/kem-nghe-7g.jpg'
  },
  {
    id: 'demo-sku-02',
    sku: 'THK-DM-002',
    name: 'Serum dưỡng da Demo 02',
    slug: 'serum-duong-da-demo-02',
    category_name: 'Chăm sóc da mặt',
    category_slug: 'cham-soc-da-mat',
    price_vnd: 189000,
    compare_at_price_vnd: null,
    cost_price_vnd: 105000,
    stock_quantity: 8,
    low_stock_threshold: 12,
    sold_30d: 96,
    is_active: true,
    is_featured: true,
    updated_at: '2026-11-28T10:15:00+07:00',
    primary_image_url: '../assets/images/products/kem-nghe-leyna-25g.jpg'
  },
  {
    id: 'demo-sku-03',
    sku: 'THK-DM-003',
    name: 'Son dưỡng Demo 03',
    slug: 'son-duong-demo-03',
    category_name: 'Chăm sóc da mặt',
    category_slug: 'cham-soc-da-mat',
    price_vnd: 99000,
    compare_at_price_vnd: null,
    cost_price_vnd: 45000,
    stock_quantity: 120,
    low_stock_threshold: 20,
    sold_30d: 240,
    is_active: true,
    is_featured: true,
    updated_at: '2026-11-27T16:20:00+07:00',
    primary_image_url: '../assets/images/products/kem-duong-da-gac-3g.jpg'
  },
  {
    id: 'demo-sku-04',
    sku: 'THK-DM-004',
    name: 'Sữa rửa mặt Demo 04',
    slug: 'sua-rua-mat-demo-04',
    category_name: 'Làm sạch & Sữa rửa mặt',
    category_slug: 'lam-sach-rua-mat',
    price_vnd: 115000,
    compare_at_price_vnd: null,
    cost_price_vnd: 62000,
    stock_quantity: 14,
    low_stock_threshold: 15,
    sold_30d: 82,
    is_active: true,
    is_featured: false,
    updated_at: '2026-11-28T08:45:00+07:00',
    primary_image_url: '../assets/images/products/srm-hat-nghe-ngua-mun-100g.jpg'
  },
  {
    id: 'demo-sku-05',
    sku: 'THK-DM-005',
    name: 'Mặt nạ dưỡng da Demo 05',
    slug: 'mat-na-duong-da-demo-05',
    category_name: 'Chăm sóc da mặt',
    category_slug: 'cham-soc-da-mat',
    price_vnd: 79000,
    compare_at_price_vnd: null,
    cost_price_vnd: 36000,
    stock_quantity: 6,
    low_stock_threshold: 15,
    sold_30d: 68,
    is_active: true,
    is_featured: false,
    updated_at: '2026-11-28T11:00:00+07:00',
    primary_image_url: '../assets/images/products/kem-sam-7g.png'
  },
  {
    id: 'demo-sku-06',
    sku: 'THK-DM-006',
    name: 'Toner Demo 06',
    slug: 'toner-demo-06',
    category_name: 'Chăm sóc da mặt',
    category_slug: 'cham-soc-da-mat',
    price_vnd: 149000,
    compare_at_price_vnd: null,
    cost_price_vnd: 85000,
    stock_quantity: 32,
    low_stock_threshold: 10,
    sold_30d: 54,
    is_active: true,
    is_featured: false,
    updated_at: '2026-11-26T14:10:00+07:00',
    primary_image_url: '../assets/images/products/kem-sua-de-ngoc-trai-30g.jpg'
  },
  {
    id: 'demo-sku-07',
    sku: 'THK-DM-007',
    name: 'Sữa dưỡng thể Demo 07',
    slug: 'sua-duong-the-demo-07',
    category_name: 'Chăm sóc cơ thể',
    category_slug: 'cham-soc-co-the',
    price_vnd: 159000,
    compare_at_price_vnd: null,
    cost_price_vnd: 92000,
    stock_quantity: 0,
    low_stock_threshold: 10,
    sold_30d: 90,
    is_active: true,
    is_featured: true,
    updated_at: '2026-11-28T12:00:00+07:00',
    primary_image_url: '../assets/images/products/SP-KemMassage.jpg'
  },
  {
    id: 'demo-sku-08',
    sku: 'THK-DM-008',
    name: 'Dầu gội Demo 08',
    slug: 'dau-goi-demo-08',
    category_name: 'Chăm sóc tóc',
    category_slug: 'cham-soc-toc',
    price_vnd: 89000,
    compare_at_price_vnd: null,
    cost_price_vnd: 40000,
    stock_quantity: 75,
    low_stock_threshold: 15,
    sold_30d: 110,
    is_active: true,
    is_featured: true,
    updated_at: '2026-11-25T15:30:00+07:00',
    primary_image_url: '../assets/images/products/dau-goi-hoa-buoi-400ml.png'
  },
  {
    id: 'demo-sku-09',
    sku: 'THK-DM-009',
    name: 'Nước hoa hồng Demo 09',
    slug: 'nuoc-hoa-hong-demo-09',
    category_name: 'Chăm sóc da mặt',
    category_slug: 'cham-soc-da-mat',
    price_vnd: 69000,
    compare_at_price_vnd: null,
    cost_price_vnd: 28000,
    stock_quantity: 210,
    low_stock_threshold: 30,
    sold_30d: 300,
    is_active: true,
    is_featured: true,
    updated_at: '2026-11-28T07:50:00+07:00',
    primary_image_url: '../assets/images/products/lotion-duong-toc-buoi-150ml.png'
  },
  {
    id: 'demo-sku-10',
    sku: 'THK-DM-010',
    name: 'Bộ chăm sóc da Demo 10',
    slug: 'bo-cham-soc-da-demo-10',
    category_name: 'Chăm sóc cơ thể',
    category_slug: 'cham-soc-co-the',
    price_vnd: 99000,
    compare_at_price_vnd: null,
    cost_price_vnd: 51000,
    stock_quantity: 18,
    low_stock_threshold: 10,
    sold_30d: 43,
    is_active: true,
    is_featured: false,
    updated_at: '2026-11-24T17:00:00+07:00',
    primary_image_url: '../assets/images/products/SP-kemnutgot.jpg'
  }
];

export const ADMIN_DEMO_PAYMENT_SHARE = [
  { method: 'cod', label: 'COD (Tiền mặt khi nhận hàng)', percentage: 46, ordersCount: 341 },
  { method: 'bank_transfer', label: 'Chuyển khoản ngân hàng', percentage: 28, ordersCount: 208 },
  { method: 'momo', label: 'Ví điện tử MoMo', percentage: 16, ordersCount: 119 },
  { method: 'vnpay', label: 'Cổng thanh toán VNPay', percentage: 10, ordersCount: 74 }
];

export const ADMIN_DEMO_ORDERS = [
  {
    id: 'demo-ord-01',
    order_code: 'THK-20261128-032',
    created_at: '2026-11-28T15:20:00+07:00',
    paid_at: '2026-11-28T15:22:00+07:00',
    customer_name: 'Nguyễn Minh Anh',
    customer_phone: '0909123456',
    customer_email: 'minhanh@example.com',
    shipping_address: { address_line: '241bis Cách Mạng Tháng Tám', ward: 'Phường 4', district: 'Quận 3', province: 'TP. Hồ Chí Minh' },
    items_count: 3,
    subtotal_vnd: 396000,
    discount_vnd: 0,
    refunded_amount_vnd: 0,
    shipping_fee_vnd: 0,
    total_vnd: 396000,
    payment_method: 'bank_transfer',
    order_status: 'completed',
    payment_status: 'paid',
    order_items: [
      { product_name: 'Kem dưỡng da Demo 01', sku: 'THK-DM-001', quantity: 2, unit_price_vnd: 129000, line_total_vnd: 258000 },
      { product_name: 'Nước hoa hồng Demo 09', sku: 'THK-DM-009', quantity: 2, unit_price_vnd: 69000, line_total_vnd: 138000 }
    ]
  },
  {
    id: 'demo-ord-02',
    order_code: 'THK-20261128-031',
    created_at: '2026-11-28T14:05:00+07:00',
    paid_at: '2026-11-28T16:40:00+07:00',
    customer_name: 'Trần Thanh Ngân',
    customer_phone: '0918234567',
    customer_email: 'thanhngan@example.com',
    shipping_address: { address_line: '120 Nguyễn Huệ', ward: 'Phường Bến Nghé', district: 'Quận 1', province: 'TP. Hồ Chí Minh' },
    items_count: 2,
    subtotal_vnd: 378000,
    discount_vnd: 0,
    refunded_amount_vnd: 0,
    shipping_fee_vnd: 0,
    total_vnd: 378000,
    payment_method: 'cod',
    order_status: 'completed',
    payment_status: 'paid',
    order_items: [
      { product_name: 'Serum dưỡng da Demo 02', sku: 'THK-DM-002', quantity: 2, unit_price_vnd: 189000, line_total_vnd: 378000 }
    ]
  },
  {
    id: 'demo-ord-03',
    order_code: 'THK-20261128-030',
    created_at: '2026-11-28T11:10:00+07:00',
    paid_at: null,
    customer_name: 'Lê Thu Hà',
    customer_phone: '0987654321',
    customer_email: 'thuha@example.com',
    shipping_address: { address_line: '45 Lê Lợi', ward: 'Phường Bến Thành', district: 'Quận 1', province: 'TP. Hồ Chí Minh' },
    items_count: 1,
    subtotal_vnd: 115000,
    discount_vnd: 0,
    refunded_amount_vnd: 0,
    shipping_fee_vnd: 35000,
    total_vnd: 150000,
    payment_method: 'cod',
    order_status: 'pending',
    payment_status: 'unpaid',
    order_items: [
      { product_name: 'Sữa rửa mặt Demo 04', sku: 'THK-DM-004', quantity: 1, unit_price_vnd: 115000, line_total_vnd: 115000 }
    ]
  },
  {
    id: 'demo-ord-04',
    order_code: 'THK-20261127-029',
    created_at: '2026-11-27T17:45:00+07:00',
    paid_at: null,
    customer_name: 'Phạm Hoàng Nam',
    customer_phone: '0933445566',
    customer_email: 'hoangnam@example.com',
    shipping_address: { address_line: '88 Phan Xích Long', ward: 'Phường 2', district: 'Quận Phú Nhuận', province: 'TP. Hồ Chí Minh' },
    items_count: 2,
    subtotal_vnd: 198000,
    discount_vnd: 0,
    refunded_amount_vnd: 0,
    shipping_fee_vnd: 35000,
    total_vnd: 233000,
    payment_method: 'bank_transfer',
    order_status: 'awaiting_payment',
    payment_status: 'pending',
    order_items: [
      { product_name: 'Son dưỡng Demo 03', sku: 'THK-DM-003', quantity: 2, unit_price_vnd: 99000, line_total_vnd: 198000 }
    ]
  }
];

export const ADMIN_DEMO_INVENTORY_MOVEMENTS = [
  {
    id: 'mov-01',
    created_at: '2026-11-28T15:20:00+07:00',
    sku: 'THK-DM-001',
    product_name: 'Kem dưỡng da Demo 01',
    movement_type: 'order_out',
    quantity_change: -2,
    stock_before: 47,
    stock_after: 45,
    related_order_code: 'THK-20261128-032',
    note: 'Xuất bán theo đơn hàng THK-20261128-032',
    actor_email: 'huuthinhit2203@gmail.com'
  },
  {
    id: 'mov-02',
    created_at: '2026-11-28T12:00:00+07:00',
    sku: 'THK-DM-007',
    product_name: 'Sữa dưỡng thể Demo 07',
    movement_type: 'order_out',
    quantity_change: -3,
    stock_before: 3,
    stock_after: 0,
    related_order_code: 'THK-20261128-025',
    note: 'Xuất bán đơn hàng — Chạm ngưỡng hết hàng (0)',
    actor_email: 'staff@thorakao.vn'
  },
  {
    id: 'mov-03',
    created_at: '2026-11-27T09:15:00+07:00',
    sku: 'THK-DM-009',
    product_name: 'Nước hoa hồng Demo 09',
    movement_type: 'purchase_in',
    quantity_change: 100,
    stock_before: 110,
    stock_after: 210,
    related_order_code: null,
    note: 'Nhập kho lô hàng mới tháng 11/2026',
    actor_email: 'huuthinhit2203@gmail.com'
  },
  {
    id: 'mov-04',
    created_at: '2026-11-26T16:40:00+07:00',
    sku: 'THK-DM-005',
    product_name: 'Mặt nạ dưỡng da Demo 05',
    movement_type: 'adjustment_out',
    quantity_change: -2,
    stock_before: 8,
    stock_after: 6,
    related_order_code: null,
    note: 'Điều chỉnh giảm do bao bì hộp móp khi kiểm kê',
    actor_email: 'staff@thorakao.vn'
  }
];
