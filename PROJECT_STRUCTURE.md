# Cấu trúc thư mục đề xuất

```text
thorakao/
├── index.html
├── products.html
├── product.html
├── cart.html
├── checkout.html
├── order-success.html
├── login.html
├── admin/
│   ├── login.html
│   ├── index.html
│   ├── products.html
│   ├── product-form.html
│   ├── orders.html
│   ├── order-detail.html
│   ├── reports.html
│   ├── inventory.html
│   ├── inventory-history.html
│   └── settings.html
├── assets/
│   ├── images/
│   │   ├── banners/
│   │   ├── products/
│   │   └── logo/
│   └── icons/
├── css/
│   ├── reset.css
│   ├── variables.css
│   ├── global.css
│   ├── layout.css
│   ├── components.css
│   └── pages/
│       ├── home.css
│       ├── products.css
│       ├── product-detail.css
│       ├── cart.css
│       ├── checkout.css
│       ├── auth.css
│       └── admin.css
├── js/
│   ├── config.example.js
│   ├── supabase-client.js
│   ├── services/
│   │   ├── product-service.js
│   │   ├── auth-service.js
│   │   ├── cart-service.js
│   │   └── order-service.js
│   ├── admin/
│   │   ├── mock-data.js
│   │   ├── admin-service.js
│   │   └── admin-app.js
│   ├── components/
│   │   ├── header.js
│   │   ├── footer.js
│   │   ├── product-card.js
│   │   ├── toast.js
│   │   └── loading.js
│   └── pages/
│       ├── home.js
│       ├── products.js
│       ├── product-detail.js
│       ├── cart.js
│       ├── checkout.js
│       └── login.js
├── supabase/
│   ├── migrations/
│   └── functions/
│       ├── create-order/
│       ├── send-customer-email/
│       ├── create-payment/
│       └── payment-webhook/
├── docs/
│   └── (các file đặc tả Markdown)
├── .env.example
├── .gitignore
└── README.md
```

## Lưu ý cấu hình frontend thuần

Trình duyệt không tự đọc file `.env`. Nếu không dùng bundler, Antigravity cần tạo `js/config.js` từ `config.example.js` để chứa Supabase URL và public anon/publishable key. Chỉ chứa thông tin public. Không commit file cấu hình local nếu nó chứa thông tin môi trường riêng.

Có thể chạy static site bằng Live Server hoặc một static development server. Các Edge Functions được deploy riêng lên Supabase.
