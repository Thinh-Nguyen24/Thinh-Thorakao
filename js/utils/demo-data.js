/**
 * Dữ liệu sản phẩm, danh mục & banner thực tế từ thorakao.com (js/utils/demo-data.js)
 * Đồng bộ 100% với dữ liệu đã seed trên Supabase Database, dùng làm lớp dữ liệu tức thời / dự phòng.
 */

export const FALLBACK_SHIPPING_SETTINGS = {
  id: 1,
  free_shipping_threshold_vnd: 200000,
  standard_shipping_fee_vnd: 35000
};

export const FALLBACK_CATEGORIES = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    name: 'Chăm sóc cơ thể',
    slug: 'cham-soc-co-the',
    description: 'Kem massage gừng, kem ngừa nứt gót chân và kem dưỡng da tay Thorakao.',
    is_active: true,
    sort_order: 1
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    name: 'Chăm sóc da mặt',
    slug: 'cham-soc-da-mat',
    description: 'Kem nghệ truyền thống, kem nghệ Leyna, kem sâm, kem gấc và dưỡng trắng sữa dê ngọc trai.',
    is_active: true,
    sort_order: 2
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    name: 'Chăm sóc tóc',
    slug: 'cham-soc-toc',
    description: 'Dầu gội hoa bưởi, bồ kết, hà thủ ô và lotion tinh dầu bưởi dưỡng tóc truyền thống.',
    is_active: true,
    sort_order: 3
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    name: 'Sữa rửa mặt & Làm sạch',
    slug: 'lam-sach-rua-mat',
    description: 'Sữa rửa mặt hạt nghệ sáng da, ngừa mụn dịu nhẹ từ thiên nhiên.',
    is_active: true,
    sort_order: 4
  }
];

export const FALLBACK_BANNERS = [
  {
    id: '44444444-4444-4444-8444-444444444401',
    title: 'Một Diện Mạo Mới Cho Những Điều Quen Thuộc — Dầu Gội 2in1 500ml',
    subtitle: 'Bộ sưu tập Dầu gội 2in1 Thảo Dược, Hà Thủ Ô Đỏ, Hoa Tỏi và Thanh Mát Chanh Sả Bạc Hà giúp nuôi dưỡng mái tóc chắc khỏe, bồng bềnh.',
    cta_text: 'Khám phá dòng Dầu gội',
    image_url: 'assets/images/banners/Banner-1.png',
    alt_text: 'Banner Thorakao - Một diện mạo mới cho những điều quen thuộc Dầu gội 2in1 500ml',
    target_url: 'products.html?category=cham-soc-toc',
    placement: 'hero',
    is_active: true,
    is_demo: false
  },
  {
    id: '44444444-4444-4444-8444-444444444402',
    title: 'Ra Mắt Sữa Rửa Mặt Mầm Gạo — Vitamin B3 & Vitamin B5',
    subtitle: 'Thành phần chứa cám gạo lên men (Rice Bran Ferment), Vitamin B3 (Niacinamide) và Vitamin B5 (Panthenol) — Chăm sóc làn da ngay từ bước rửa mặt.',
    cta_text: 'Xem dòng Sữa rửa mặt',
    image_url: 'assets/images/banners/Banner-2.png',
    alt_text: 'Banner Thorakao - Ra mắt Sữa Rửa Mặt Mầm Gạo 120g',
    target_url: 'products.html?category=lam-sach-rua-mat',
    placement: 'middle',
    is_active: true,
    is_demo: false
  },
  {
    id: '44444444-4444-4444-8444-444444444403',
    title: 'Ra Mắt Kem Chống Nắng UV Shield Sunscreen SPF 50+ PA++++',
    subtitle: 'Bảo vệ da toàn diện với một bước duy nhất — Kết hợp ưu đãi miễn phí vận chuyển toàn quốc cho đơn hàng từ 200.000 ₫.',
    cta_text: 'Khám phá Chăm sóc da mặt',
    image_url: 'assets/images/banners/Banner-3.png',
    alt_text: 'Banner Thorakao - Ra mắt sản phẩm mới Kem Chống Nắng UV Shield Sunscreen 30ml',
    target_url: 'products.html?category=cham-soc-da-mat',
    placement: 'promotion',
    is_active: true,
    is_demo: false
  }
];

export const FALLBACK_PRODUCTS = [
  {
    id: '22222222-2222-4222-8222-222222222201',
    category_id: '11111111-1111-4111-8111-111111111101',
    name: 'Kem Massage Gừng Thorakao 200g',
    slug: 'kem-massage-gung-thorakao',
    sku: 'THO-BODY-001',
    short_description: 'Kem massage chiết xuất từ Gừng tươi và Tảo nâu giúp massage làm mịn da, giữ ấm và hỗ trợ săn chắc vùng da cơ thể.',
    description: 'Kem Massage Gừng Thorakao 200g kết hợp chiết xuất tinh dầu gừng tươi (Ginger Essential Oil) và chiết xuất tảo nâu (Plankton Extract), hỗ trợ massage vùng da cơ thể, giúp da mịn màng và săn chắc.',
    benefits: '- Dùng massage da giúp săn chắc da.\n- Làm mịn da và giữ ấm trên da.\n- Phù hợp cho mọi loại da.',
    features: '- Kết cấu kem mịn, dễ thoa và massage đều trên da.\n- Kết hợp chiết xuất Gừng tươi và Tảo nâu.\n- Dùng được với thao tác massage bằng tay hoặc máy massage.',
    ingredients: 'Chiết xuất từ Gừng tươi (Ginger Essential Oil), Chiết xuất Tảo nâu (Plankton Extract) và hệ nền kem dưỡng theo công bố của Thorakao.',
    usage_instructions: 'Lấy một lượng kem vừa đủ thoa đều lên vùng da mong muốn, dùng tay hoặc máy massage giúp kem thẩm thấu vào da. Khuyên dùng đều đặn mỗi ngày để đạt hiệu quả săn chắc da.',
    caution_notes: 'Không thoa lên mắt, mặt, vùng da mỏng hoặc vết thương hở. Sản phẩm không dùng cho phụ nữ mang thai và đang cho con bú. Bảo quản nơi khô ráo, thoáng mát.',
    price_vnd: 146000,
    compare_at_price_vnd: null,
    stock_quantity: 45,
    is_active: true,
    is_featured: true,
    is_demo: false,
    categories: { id: '11111111-1111-4111-8111-111111111101', name: 'Chăm sóc cơ thể', slug: 'cham-soc-co-the' },
    product_images: [
      { image_url: 'assets/images/products/SP-KemMassage.jpg', alt_text: 'Kem Massage Gừng Thorakao 200g', sort_order: 1, is_primary: true },
      { image_url: 'assets/images/products/SP-KemMassage-2.png', alt_text: 'Kem Massage Gừng Thorakao - Sử dụng massage', sort_order: 2, is_primary: false },
      { image_url: 'assets/images/products/SP-KemMassage-3.png', alt_text: 'Kem Massage Gừng Thorakao - Chiết xuất Gừng và Tảo nâu', sort_order: 3, is_primary: false }
    ]
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    category_id: '11111111-1111-4111-8111-111111111101',
    name: 'Kem Ngừa Nứt Gót Chân Thorakao 50g',
    slug: 'kem-ngua-nut-got-chan-thorakao-50g',
    sku: 'THO-BODY-002',
    short_description: 'Kem chăm sóc gót chân chứa Tinh dầu Mù U giúp dưỡng ẩm sâu, làm mềm và phục hồi vùng da gót chân khô ráp, nứt nẻ.',
    description: 'Kem Ngừa Nứt Gót Chân Thorakao (50g) là sự lựa chọn chăm sóc cho gót chân láng mịn khỏi nứt nẻ. Công thức chứa Tinh dầu Mù U hỗ trợ dưỡng ẩm sâu, làm dịu cảm giác khô rát và tạo lớp bảo vệ ngăn ngừa nứt gót trở lại.',
    benefits: '- Hỗ trợ làm lành các vết nứt, trả lại sự mềm mại tự nhiên.\n- Làm dịu các vết nứt khó chịu, mang lại cảm giác dễ chịu ngay khi thoa.\n- Dưỡng ẩm sâu, làm mềm da thô ráp.\n- Tạo lớp bảo vệ, ngăn ngừa nứt gót trở lại.',
    features: '- Tuýp 50g nhỏ gọn, tiện lợi mang theo và sử dụng hàng ngày.\n- Chứa Tinh dầu Mù U dưỡng ẩm chuyên sâu cho vùng da gót chân.',
    ingredients: 'Tinh dầu Mù U và các thành phần dưỡng ẩm theo công bố trên bao bì sản phẩm Thorakao.',
    usage_instructions: 'Rửa sạch và lau khô vùng da gót chân, thoa một lượng kem vừa đủ lên vùng da khô hoặc nứt nẻ và massage nhẹ nhàng. Sử dụng đều đặn hàng ngày, đặc biệt là buổi tối trước khi đi ngủ.',
    caution_notes: 'Chỉ dùng ngoài da. Tránh tiếp xúc với mắt hoặc vết thương hở sâu. Bảo quản nơi khô mát.',
    price_vnd: 48000,
    compare_at_price_vnd: null,
    stock_quantity: 60,
    is_active: true,
    is_featured: true,
    is_demo: false,
    categories: { id: '11111111-1111-4111-8111-111111111101', name: 'Chăm sóc cơ thể', slug: 'cham-soc-co-the' },
    product_images: [
      { image_url: 'assets/images/products/SP-kemnutgot.jpg', alt_text: 'Kem Ngừa Nứt Gót Chân Thorakao 50g', sort_order: 1, is_primary: true },
      { image_url: 'assets/images/products/SP-kemnutgot-2.png', alt_text: 'Kem Ngừa Nứt Gót Chân Thorakao - Tinh dầu Mù U', sort_order: 2, is_primary: false },
      { image_url: 'assets/images/products/SP-kemnutgot-3.png', alt_text: 'Kem Ngừa Nứt Gót Chân Thorakao - Phục hồi gót chân', sort_order: 3, is_primary: false }
    ]
  },
  {
    id: '22222222-2222-4222-8222-222222222203',
    category_id: '11111111-1111-4111-8111-111111111102',
    name: 'Kem Nghệ Thorakao 7g',
    slug: 'kem-nghe-thorakao-7g',
    sku: 'THO-FACE-001',
    short_description: 'Sản phẩm kem nghệ truyền thống nổi tiếng của Thorakao chiết xuất từ củ nghệ tươi, hỗ trợ làm mờ vết thâm và dưỡng da mềm mịn.',
    description: 'Kem Nghệ Thorakao 7g là dòng sản phẩm biểu tượng gắn liền với thương hiệu mỹ phẩm thiên nhiên Thorakao, chiết xuất từ tinh chất củ nghệ tươi nguyên chất giúp chăm sóc làn da mụn, thâm và dưỡng da mịn màng.',
    benefits: '- Hỗ trợ làm mờ các vết thâm trên da.\n- Làm dịu và chăm sóc vùng da sau mụn.\n- Dưỡng ẩm nhẹ nhàng, giúp da mềm mại và đều màu.',
    features: '- Hũ 7g nhỏ gọn, tiện lợi chấm lên từng vùng da cần chăm sóc.\n- Hương nghệ dịu nhẹ truyền thống.',
    ingredients: 'Chiết xuất tinh chất củ nghệ tươi (Curcuma Longa Root Extract) và nền kem dưỡng theo công bố chính thức của Thorakao.',
    usage_instructions: 'Rửa mặt sạch, lau khô và thoa một lớp kem nghệ mỏng lên vùng da cần chăm sóc hoặc chấm lên các vết thâm. Để khoảng 2–3 giờ hoặc qua đêm rồi rửa sạch bằng sữa rửa mặt.',
    caution_notes: 'Chỉ dùng ngoài da. Bảo quản nơi thoáng mát, tránh ánh nắng trực tiếp.',
    price_vnd: 47000,
    compare_at_price_vnd: null,
    stock_quantity: 80,
    is_active: true,
    is_featured: true,
    is_demo: false,
    categories: { id: '11111111-1111-4111-8111-111111111102', name: 'Chăm sóc da mặt', slug: 'cham-soc-da-mat' },
    product_images: [
      { image_url: 'assets/images/products/kem-nghe-7g.jpg', alt_text: 'Kem Nghệ Thorakao 7g chính hãng', sort_order: 1, is_primary: true }
    ]
  },
  {
    id: '22222222-2222-4222-8222-222222222204',
    category_id: '11111111-1111-4111-8111-111111111104',
    name: 'Sữa Rửa Mặt Hạt Nghệ Ngừa Mụn Thorakao 100g',
    slug: 'sua-rua-mat-hat-nghe-ngua-mun-100g',
    sku: 'THO-CLEAN-001',
    short_description: 'Sữa rửa mặt chiết xuất nghệ tươi kết hợp hạt nghệ nhỏ mịn giúp làm sạch bụi bẩn, bã nhờn và hỗ trợ ngăn ngừa mụn.',
    description: 'Sữa Rửa Mặt Hạt Nghệ Ngừa Mụn Thorakao 100g với công thức từ tinh chất nghệ thiên nhiên và các hạt nghệ li ti giúp lấy đi bụi bẩn, bã nhờn sâu trong lỗ chân lông mà không làm khô da.',
    benefits: '- Làm sạch sâu bụi bẩn và bã nhờn trên da mặt.\n- Hỗ trợ ngăn ngừa mụn và làm mờ vết thâm.\n- Giữ ẩm dịu nhẹ, giúp da tươi sáng tự nhiên sau khi rửa.',
    features: '- Chứa các hạt nghệ nhỏ mịn giúp massage nhẹ nhàng khi rửa mặt.\n- Tuýp 100g sử dụng tiết kiệm.',
    ingredients: 'Chiết xuất củ nghệ tươi (Turmeric Extract) và hệ làm sạch dịu nhẹ theo công bố của Thorakao.',
    usage_instructions: 'Làm ướt da mặt, lấy một lượng sữa rửa mặt vừa đủ ra lòng bàn tay, tạo bọt và massage nhẹ nhàng khắp mặt trong 1–2 phút, sau đó rửa sạch lại với nước.',
    caution_notes: 'Tránh để sản phẩm tiếp xúc trực tiếp vào mắt. Nếu dính vào mắt, rửa kỹ bằng nước sạch.',
    price_vnd: 79000,
    compare_at_price_vnd: null,
    stock_quantity: 50,
    is_active: true,
    is_featured: true,
    is_demo: false,
    categories: { id: '11111111-1111-4111-8111-111111111104', name: 'Sữa rửa mặt & Làm sạch', slug: 'lam-sach-rua-mat' },
    product_images: [
      { image_url: 'assets/images/products/srm-hat-nghe-ngua-mun-100g.jpg', alt_text: 'Sữa Rửa Mặt Hạt Nghệ Ngừa Mụn Thorakao 100g', sort_order: 1, is_primary: true }
    ]
  },
  {
    id: '22222222-2222-4222-8222-222222222205',
    category_id: '11111111-1111-4111-8111-111111111103',
    name: 'Dầu Gội Xả 2in1 Hoa Bưởi Thorakao 400ml',
    slug: 'dau-goi-xa-2in1-hoa-buoi-400ml',
    sku: 'THO-HAIR-001',
    short_description: 'Dầu gội kết hợp xả chiết xuất từ tinh dầu hoa và vỏ bưởi thiên nhiên giúp làm sạch tóc, dưỡng tóc suôn mượt và hỗ trợ giảm gãy rụng.',
    description: 'Dầu Gội Xả 2in1 Hoa Bưởi Thorakao 400ml được chiết xuất từ tinh dầu hoa và vỏ bưởi tươi, mang lại giải pháp làm sạch da đầu dịu nhẹ đồng thời cung cấp dưỡng chất cho mái tóc chắc khỏe, mềm mượt.',
    benefits: '- Làm sạch tóc và da đầu, mang lại cảm giác sảng khoái.\n- Hỗ trợ nuôi dưỡng chân tóc, giảm tình trạng tóc khô xơ và gãy rụng.\n- Tích hợp 2 trong 1 (gội và xả) tiện lợi.',
    features: '- Hương hoa bưởi thiên nhiên thanh mát, thư giãn.\n- Chai 400ml thiết kế vòi/nắp tiện dụng.',
    ingredients: 'Tinh dầu vỏ bưởi và hoa bưởi (Citrus Grandis Peel Oil) cùng các dưỡng chất chăm sóc tóc theo công bố của Thorakao.',
    usage_instructions: 'Làm ướt tóc, lấy một lượng dầu gội vừa đủ thoa lên tóc và massage nhẹ nhàng da đầu, sau đó xả sạch lại với nước. Không cần dùng thêm dầu xả.',
    caution_notes: 'Tránh tiếp xúc với mắt. Bảo quản nơi khô mát.',
    price_vnd: 104000,
    compare_at_price_vnd: null,
    stock_quantity: 40,
    is_active: true,
    is_featured: true,
    is_demo: false,
    categories: { id: '11111111-1111-4111-8111-111111111103', name: 'Chăm sóc tóc', slug: 'cham-soc-toc' },
    product_images: [
      { image_url: 'assets/images/products/dau-goi-hoa-buoi-400ml.png', alt_text: 'Dầu Gội Xả 2in1 Hoa Bưởi Thorakao 400ml', sort_order: 1, is_primary: true }
    ]
  },
  {
    id: '22222222-2222-4222-8222-222222222206',
    category_id: '11111111-1111-4111-8111-111111111103',
    name: 'Lotion Dưỡng Tóc Tinh Dầu Bưởi Thorakao 150ml',
    slug: 'lotion-duong-toc-tinh-dau-buoi-150ml',
    sku: 'THO-HAIR-002',
    short_description: 'Lotion xịt dưỡng tóc chiết xuất tinh dầu vỏ bưởi cô đặc giúp nuôi dưỡng da đầu, hỗ trợ giảm rụng tóc và chăm sóc mái tóc dày mượt.',
    description: 'Lotion Dưỡng Tóc Tinh Dầu Bưởi Thorakao 150ml là dòng sản phẩm chăm sóc tóc chuyên sâu từ tinh dầu bưởi truyền thống, được nhiều thế hệ người tiêu dùng Việt tin dùng để nuôi dưỡng mái tóc khỏe đẹp từ gốc.',
    benefits: '- Cung cấp dưỡng chất trực tiếp cho da đầu và nang tóc.\n- Hỗ trợ giảm gãy rụng tóc và giúp tóc trông dày, bồng bềnh hơn.\n- Mang lại hương bưởi tự nhiên dễ chịu.',
    features: '- Thiết kế chai xịt 150ml tiện lợi, thẩm thấu nhanh, không gây bết dính.\n- Kết hợp hiệu quả cùng Dầu gội Hoa Bưởi Thorakao.',
    ingredients: 'Tinh dầu vỏ bưởi thiên nhiên và các hoạt chất dưỡng tóc theo công bố của Thorakao.',
    usage_instructions: 'Lắc đều chai trước khi dùng. Xịt trực tiếp lotion lên da đầu và chân tóc (khi tóc khô hoặc sau khi gội sạch và lau ẩm), dùng các đầu ngón tay massage nhẹ nhàng để dưỡng chất thẩm thấu. Không cần xả lại với nước.',
    caution_notes: 'Chỉ dùng ngoài da đầu. Tránh xịt vào mắt.',
    price_vnd: 343000,
    compare_at_price_vnd: null,
    stock_quantity: 25,
    is_active: true,
    is_featured: true,
    is_demo: false,
    categories: { id: '11111111-1111-4111-8111-111111111103', name: 'Chăm sóc tóc', slug: 'cham-soc-toc' },
    product_images: [
      { image_url: 'assets/images/products/lotion-duong-toc-buoi-150ml.png', alt_text: 'Lotion Dưỡng Tóc Tinh Dầu Bưởi Thorakao 150ml', sort_order: 1, is_primary: true }
    ]
  },
  {
    id: '22222222-2222-4222-8222-222222222207',
    category_id: '11111111-1111-4111-8111-111111111102',
    name: 'Kem Nghệ Đa Sinh Tố Leyna Thorakao 25g',
    slug: 'kem-nghe-leyna-thorakao-25g',
    sku: 'THO-FACE-002',
    short_description: 'Kem nghệ đa sinh tố Leyna kết hợp chiết xuất nghệ và vitamin giúp dưỡng ẩm, làm sáng da và hỗ trợ làm mờ vết thâm.',
    description: 'Kem Nghệ Đa Sinh Tố Leyna Thorakao 25g là sự kết hợp giữa tinh chất nghệ truyền thống cùng các sinh tố dưỡng da, có màu kem sáng nhẹ dễ sử dụng hàng ngày để chăm sóc làn da mềm mịn, tươi tắn.',
    benefits: '- Dưỡng ẩm và làm mềm da mặt mỗi ngày.\n- Hỗ trợ làm mờ vết thâm và giúp da đều màu, tươi sáng.\n- Chất kem mỏng mịn, hạn chế để lại màu vàng đậm trên da.',
    features: '- Hũ 25g dùng được lâu dài.\n- Phù hợp sử dụng làm kem dưỡng da ban đêm.',
    ingredients: 'Chiết xuất nghệ và phức hợp đa sinh tố dưỡng da theo công bố của Thorakao.',
    usage_instructions: 'Rửa mặt sạch, thoa một lớp mỏng Kem Nghệ Leyna đều khắp mặt hoặc vùng da cần dưỡng vào buổi tối trước khi đi ngủ.',
    caution_notes: 'Bảo quản nơi khô mát, đậy nắp kín sau khi sử dụng.',
    price_vnd: 55000,
    compare_at_price_vnd: null,
    stock_quantity: 35,
    is_active: true,
    is_featured: true,
    is_demo: false,
    categories: { id: '11111111-1111-4111-8111-111111111102', name: 'Chăm sóc da mặt', slug: 'cham-soc-da-mat' },
    product_images: [
      { image_url: 'assets/images/products/kem-nghe-leyna-25g.jpg', alt_text: 'Kem Nghệ Đa Sinh Tố Leyna Thorakao 25g', sort_order: 1, is_primary: true }
    ]
  },
  {
    id: '22222222-2222-4222-8222-222222222208',
    category_id: '11111111-1111-4111-8111-111111111104',
    name: 'Sữa Rửa Mặt Hạt Nghệ Sáng Da Thorakao 100g',
    slug: 'sua-rua-mat-hat-nghe-sang-da-100g',
    sku: 'THO-CLEAN-002',
    short_description: 'Sữa rửa mặt hạt nghệ sáng da giúp làm sạch tế bào chết nhẹ nhàng, loại bỏ bụi bẩn và nuôi dưỡng làn da rạng rỡ.',
    description: 'Sữa Rửa Mặt Hạt Nghệ Sáng Da Thorakao 100g giúp làm sạch da mặt hàng ngày với chiết xuất từ củ nghệ tươi và sữa dưỡng ẩm, đem lại làn da sạch thoáng, sáng mịn.',
    benefits: '- Làm sạch bụi bẩn và tế bào chết bề mặt da.\n- Hỗ trợ dưỡng sáng da và duy trì độ ẩm tự nhiên.\n- Phù hợp sử dụng hàng ngày.',
    features: '- Hạt nghệ mịn nhẹ nhàng làm sạch mà không gây rát da.\n- Hương thơm dịu nhẹ.',
    ingredients: 'Chiết xuất củ nghệ tươi và các thành phần dưỡng ẩm làm sạch theo công bố của Thorakao.',
    usage_instructions: 'Làm ướt mặt, lấy lượng kem vừa đủ tạo bọt với nước, massage đều lên mặt rồi rửa sạch lại bằng nước.',
    caution_notes: 'Sản phẩm hiện đang tạm hết hàng trong kho để minh họa trạng thái kiểm soát tồn kho.',
    price_vnd: 84000,
    compare_at_price_vnd: null,
    stock_quantity: 0,
    is_active: true,
    is_featured: true,
    is_demo: false,
    categories: { id: '11111111-1111-4111-8111-111111111104', name: 'Sữa rửa mặt & Làm sạch', slug: 'lam-sach-rua-mat' },
    product_images: [
      { image_url: 'assets/images/products/srm-hat-nghe-sang-da-100g.jpg', alt_text: 'Sữa Rửa Mặt Hạt Nghệ Sáng Da Thorakao 100g', sort_order: 1, is_primary: true }
    ]
  },
  {
    id: '22222222-2222-4222-8222-222222222209',
    category_id: '11111111-1111-4111-8111-111111111102',
    name: 'Kem Sâm Thorakao 7g',
    slug: 'kem-sam-thorakao-7g',
    sku: 'THO-FACE-003',
    short_description: 'Kem dưỡng da chiết xuất từ nhân sâm giúp nuôi dưỡng làn da mịn màng, tươi trẻ và giữ ẩm hiệu quả.',
    description: 'Kem Sâm Thorakao 7g ứng dụng chiết xuất nhân sâm thiên nhiên giúp cung cấp độ ẩm, dưỡng da sáng mịn và hỗ trợ chăm sóc làn da khô, thiếu sức sống.',
    benefits: '- Dưỡng ẩm và làm mềm mịn da mặt.\n- Hỗ trợ dưỡng sáng da tự nhiên.\n- Có thể dùng làm lớp lót dưỡng nhẹ.',
    features: '- Hũ 7g truyền thống, tiện lợi mang theo.',
    ingredients: 'Chiết xuất nhân sâm (Panax Ginseng Root Extract) và nền kem dưỡng theo công bố của Thorakao.',
    usage_instructions: 'Rửa mặt sạch, thoa một lượng kem mỏng đều lên da mặt vào buổi sáng hoặc tối.',
    caution_notes: 'Bảo quản nơi khô thoáng, tránh ánh nắng trực tiếp.',
    price_vnd: 45000,
    compare_at_price_vnd: null,
    stock_quantity: 55,
    is_active: true,
    is_featured: true,
    is_demo: false,
    categories: { id: '11111111-1111-4111-8111-111111111102', name: 'Chăm sóc da mặt', slug: 'cham-soc-da-mat' },
    product_images: [
      { image_url: 'assets/images/products/kem-sam-7g.png', alt_text: 'Kem Sâm Thorakao 7g', sort_order: 1, is_primary: true }
    ]
  },
  {
    id: '22222222-2222-4222-8222-222222222210',
    category_id: '11111111-1111-4111-8111-111111111102',
    name: 'Kem Dưỡng Da White Sữa Dê & Ngọc Trai Thorakao 30g',
    slug: 'kem-duong-da-sua-de-ngoc-trai-30g',
    sku: 'THO-FACE-004',
    short_description: 'Kem dưỡng da cao cấp kết hợp chiết xuất Sữa dê và Bột ngọc trai giúp dưỡng ẩm chuyên sâu và làm sáng mịn làn da.',
    description: 'Kem Dưỡng Da White Sữa Dê & Ngọc Trai Thorakao 30g cung cấp nguồn dưỡng chất dồi dào từ sữa dê và ngọc trai tự nhiên, giúp làn da mềm mại, ẩm mượt và rạng rỡ.',
    benefits: '- Cung cấp độ ẩm sâu, cải thiện làn da khô ráp.\n- Hỗ trợ dưỡng trắng sáng và làm đều màu da.\n- Nuôi dưỡng làn da mềm mịn, căng bóng.',
    features: '- Hũ 30g sang trọng, chất kem mềm mịn thẩm thấu nhanh.',
    ingredients: 'Chiết xuất Sữa dê (Goat Milk Extract), Bột ngọc trai (Pearl Powder) theo công bố của Thorakao.',
    usage_instructions: 'Thoa đều một lớp kem mỏng lên vùng da mặt và cổ đã được làm sạch vào mỗi buổi tối (hoặc sáng).',
    caution_notes: 'Đậy kín nắp sau khi dùng. Bảo quản nơi thoáng mát.',
    price_vnd: 326000,
    compare_at_price_vnd: null,
    stock_quantity: 22,
    is_active: true,
    is_featured: true,
    is_demo: false,
    categories: { id: '11111111-1111-4111-8111-111111111102', name: 'Chăm sóc da mặt', slug: 'cham-soc-da-mat' },
    product_images: [
      { image_url: 'assets/images/products/kem-sua-de-ngoc-trai-30g.jpg', alt_text: 'Kem Dưỡng Da White Sữa Dê & Ngọc Trai Thorakao 30g', sort_order: 1, is_primary: true }
    ]
  },
  {
    id: '22222222-2222-4222-8222-222222222211',
    category_id: '11111111-1111-4111-8111-111111111103',
    name: 'Dầu Gội Xả 2in1 Bồ Kết Thorakao 400ml',
    slug: 'dau-goi-xa-2in1-bo-ket-400ml',
    sku: 'THO-HAIR-003',
    short_description: 'Dầu gội chiết xuất trái bồ kết truyền thống giúp mái tóc đen mượt, sạch gàu và chắc khỏe tự nhiên.',
    description: 'Dầu Gội Xả 2in1 Bồ Kết Thorakao 400ml kế thừa bí quyết gội đầu bằng trái bồ kết của phụ nữ Việt Nam, kết hợp công nghệ hiện đại giúp làm sạch da đầu và dưỡng tóc bóng mượt.',
    benefits: '- Làm sạch tóc và gàu, giúp da đầu thông thoáng.\n- Nuôi dưỡng mái tóc đen bóng, mềm mượt.\n- Tích hợp dưỡng xả 2 trong 1 tiện lợi.',
    features: '- Chiết xuất bồ kết thiên nhiên lành tính.\n- Dung tích 400ml.',
    ingredients: 'Chiết xuất trái bồ kết (Gleditsia Australis Fruit Extract) và hệ dưỡng tóc theo công bố của Thorakao.',
    usage_instructions: 'Làm ướt tóc, thoa dầu gội và massage nhẹ nhàng, sau đó xả sạch với nước.',
    caution_notes: 'Tránh để dầu gội dính vào mắt.',
    price_vnd: 104000,
    compare_at_price_vnd: null,
    stock_quantity: 38,
    is_active: true,
    is_featured: true,
    is_demo: false,
    categories: { id: '11111111-1111-4111-8111-111111111103', name: 'Chăm sóc tóc', slug: 'cham-soc-toc' },
    product_images: [
      { image_url: 'assets/images/products/dau-goi-bo-ket-400ml.png', alt_text: 'Dầu Gội Xả 2in1 Bồ Kết Thorakao 400ml', sort_order: 1, is_primary: true }
    ]
  },
  {
    id: '22222222-2222-4222-8222-222222222212',
    category_id: '11111111-1111-4111-8111-111111111101',
    name: 'Kem Thoa Tay Thorakao 80g',
    slug: 'kem-thoa-tay-thorakao-80g',
    sku: 'THO-BODY-003',
    short_description: 'Kem dưỡng da tay giúp cung cấp độ ẩm, làm mềm vùng da bàn tay và ngón tay khô ráp do làm việc hoặc thời tiết.',
    description: 'Kem Thoa Tay Thorakao 80g với công thức giàu dưỡng chất giữ ẩm giúp chăm sóc đôi bàn tay luôn mềm mại, mịn màng và không bị khô nứt.',
    benefits: '- Dưỡng ẩm tức thì cho vùng da bàn tay.\n- Làm mềm lớp biểu bì quanh móng và vùng da khô ráp.\n- Thẩm thấu nhanh, không gây nhờn rít.',
    features: '- Tuýp 80g tiện lợi đặt tại bàn làm việc hoặc mang theo túi xách.',
    ingredients: 'Các hoạt chất dưỡng ẩm và làm mềm da theo công bố của Thorakao.',
    usage_instructions: 'Rửa sạch và lau khô tay, lấy một lượng kem vừa đủ thoa đều lên hai bàn tay và các ngón tay. Có thể dùng nhiều lần trong ngày.',
    caution_notes: 'Chỉ dùng ngoài da.',
    price_vnd: 62000,
    compare_at_price_vnd: null,
    stock_quantity: 42,
    is_active: true,
    is_featured: true,
    is_demo: false,
    categories: { id: '11111111-1111-4111-8111-111111111101', name: 'Chăm sóc cơ thể', slug: 'cham-soc-co-the' },
    product_images: [
      { image_url: 'assets/images/products/kem-thoa-tay-80g.png', alt_text: 'Kem Thoa Tay Thorakao 80g', sort_order: 1, is_primary: true }
    ]
  }
];
