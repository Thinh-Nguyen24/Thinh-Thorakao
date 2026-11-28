/**
 * Module Dịch vụ Sản phẩm, Danh mục, Banner & Phí ship (js/services/product-service.js)
 * Đọc dữ liệu trực tiếp từ Supabase Database, kèm lớp dự phòng thông minh từ dữ liệu sản phẩm thật Thorakao.
 */
import { supabase } from '../supabase-client.js';
import {
  FALLBACK_BANNERS,
  FALLBACK_CATEGORIES,
  FALLBACK_PRODUCTS,
  FALLBACK_SHIPPING_SETTINGS
} from '../utils/demo-data.js';

let cachedShippingSettings = null;

export function normalizeProduct(row) {
  const images = Array.isArray(row.product_images)
    ? [...row.product_images].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
    : [];
  const primaryImage =
    images.find((img) => img.is_primary) ||
    images[0] || {
      image_url: 'assets/images/products/kem-nghe-7g.jpg',
      alt_text: row.name
    };

  return {
    ...row,
    price_vnd: Number(row.price_vnd || 0),
    compare_at_price_vnd:
      row.compare_at_price_vnd !== null && row.compare_at_price_vnd !== undefined
        ? Number(row.compare_at_price_vnd)
        : null,
    stock_quantity: Number(row.stock_quantity || 0),
    images,
    primary_image_url: primaryImage.image_url,
    primary_image_alt: primaryImage.alt_text || row.name,
    category_name: row.categories?.name || 'Mỹ phẩm Thorakao',
    category_slug: row.categories?.slug || ''
  };
}

function queryFallbackProducts({
  categorySlug = '',
  search = '',
  sort = 'default',
  featuredOnly = false,
  page = 1,
  pageSize = 8
} = {}) {
  let list = FALLBACK_PRODUCTS.map(normalizeProduct);

  if (categorySlug) {
    list = list.filter((p) => p.category_slug === categorySlug);
  }
  if (featuredOnly) {
    list = list.filter((p) => p.is_featured);
  }
  const cleanSearch = String(search || '').trim().toLowerCase();
  if (cleanSearch) {
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(cleanSearch) ||
        (p.short_description || '').toLowerCase().includes(cleanSearch)
    );
  }

  if (sort === 'price_asc') {
    list.sort((a, b) => a.price_vnd - b.price_vnd);
  } else if (sort === 'price_desc') {
    list.sort((a, b) => b.price_vnd - a.price_vnd);
  }

  const totalCount = list.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const from = (page - 1) * pageSize;
  const products = list.slice(from, from + pageSize);

  return { products, totalCount, page, pageSize, totalPages };
}

export async function getShippingSettings() {
  if (cachedShippingSettings) return cachedShippingSettings;
  if (!supabase) return FALLBACK_SHIPPING_SETTINGS;

  try {
    const { data, error } = await supabase
      .from('shipping_settings')
      .select('free_shipping_threshold_vnd, standard_shipping_fee_vnd')
      .eq('id', 1)
      .single();

    if (error || !data) return FALLBACK_SHIPPING_SETTINGS;

    cachedShippingSettings = {
      free_shipping_threshold_vnd: Number(data.free_shipping_threshold_vnd ?? 200000),
      standard_shipping_fee_vnd: Number(data.standard_shipping_fee_vnd ?? 35000)
    };
    return cachedShippingSettings;
  } catch {
    return FALLBACK_SHIPPING_SETTINGS;
  }
}

export async function getCategories() {
  if (!supabase) return FALLBACK_CATEGORIES;

  try {
    const { data, error } = await supabase
      .from('categories')
      .select('id, name, slug, description, sort_order')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    if (error || !data || data.length === 0) {
      return FALLBACK_CATEGORIES;
    }
    return data;
  } catch {
    return FALLBACK_CATEGORIES;
  }
}

export async function getBanners() {
  if (!supabase) return FALLBACK_BANNERS;

  try {
    const { data, error } = await supabase
      .from('banners')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    if (error || !data || data.length === 0) {
      return FALLBACK_BANNERS;
    }
    return data;
  } catch {
    return FALLBACK_BANNERS;
  }
}

export async function getProducts({
  categorySlug = '',
  search = '',
  sort = 'default',
  featuredOnly = false,
  page = 1,
  pageSize = 8
} = {}) {
  if (!supabase) {
    return queryFallbackProducts({ categorySlug, search, sort, featuredOnly, page, pageSize });
  }

  try {
    let categoryIdFilter = null;
    if (categorySlug) {
      const { data: catData } = await supabase
        .from('categories')
        .select('id')
        .eq('slug', categorySlug)
        .eq('is_active', true)
        .maybeSingle();

      if (!catData) {
        return { products: [], totalCount: 0, page, pageSize, totalPages: 0 };
      }
      categoryIdFilter = catData.id;
    }

    let query = supabase
      .from('products')
      .select(
        '*, categories(id, name, slug), product_images(id, image_url, alt_text, sort_order, is_primary)',
        { count: 'exact' }
      )
      .eq('is_active', true);

    if (categoryIdFilter) {
      query = query.eq('category_id', categoryIdFilter);
    }

    if (featuredOnly) {
      query = query.eq('is_featured', true);
    }

    const cleanSearch = String(search || '').trim();
    if (cleanSearch) {
      query = query.ilike('name', `%${cleanSearch}%`);
    }

    if (sort === 'price_asc') {
      query = query.order('price_vnd', { ascending: true });
    } else if (sort === 'price_desc') {
      query = query.order('price_vnd', { ascending: false });
    } else {
      query = query.order('created_at', { ascending: true });
    }

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    query = query.range(from, to);

    const { data, error, count } = await query;
    if (error || !data) {
      return queryFallbackProducts({ categorySlug, search, sort, featuredOnly, page, pageSize });
    }

    const products = data.map(normalizeProduct);
    const totalCount = Number(count || products.length);
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

    return {
      products,
      totalCount,
      page,
      pageSize,
      totalPages
    };
  } catch {
    return queryFallbackProducts({ categorySlug, search, sort, featuredOnly, page, pageSize });
  }
}

export async function getProductByIdOrSlug(idOrSlug) {
  if (!idOrSlug) return null;
  const clean = String(idOrSlug).trim();

  if (supabase) {
    try {
      const isUuid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(clean);

      let query = supabase
        .from('products')
        .select(
          '*, categories(id, name, slug), product_images(id, image_url, alt_text, sort_order, is_primary)'
        )
        .eq('is_active', true);

      query = isUuid ? query.eq('id', clean) : query.eq('slug', clean);

      const { data, error } = await query.maybeSingle();
      if (!error && data) {
        return normalizeProduct(data);
      }
    } catch {
      // Fallback below
    }
  }

  const found = FALLBACK_PRODUCTS.find((p) => p.id === clean || p.slug === clean);
  return found ? normalizeProduct(found) : null;
}

export async function getProductsByIds(productIds = []) {
  if (!Array.isArray(productIds) || productIds.length === 0) {
    return [];
  }

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('products')
        .select(
          '*, categories(id, name, slug), product_images(id, image_url, alt_text, sort_order, is_primary)'
        )
        .in('id', productIds)
        .eq('is_active', true);

      if (!error && data && data.length > 0) {
        return data.map(normalizeProduct);
      }
    } catch {
      // Fallback below
    }
  }

  const idSet = new Set(productIds);
  return FALLBACK_PRODUCTS.filter((p) => idSet.has(p.id)).map(normalizeProduct);
}

export async function getSuggestedProducts({ excludeIds = [], limit = 4 } = {}) {
  const excludeSet = new Set(excludeIds);

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('products')
        .select(
          '*, categories(id, name, slug), product_images(id, image_url, alt_text, sort_order, is_primary)'
        )
        .eq('is_active', true)
        .gt('stock_quantity', 0)
        .limit(limit + excludeIds.length);

      if (!error && data && data.length > 0) {
        return data
          .filter((item) => !excludeSet.has(item.id))
          .slice(0, limit)
          .map(normalizeProduct);
      }
    } catch {
      // Fallback below
    }
  }

  return FALLBACK_PRODUCTS.filter((p) => p.stock_quantity > 0 && !excludeSet.has(p.id))
    .slice(0, limit)
    .map(normalizeProduct);
}
