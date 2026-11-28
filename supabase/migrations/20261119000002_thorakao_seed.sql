-- =============================================================================
-- THORAKAO E-COMMERCE — SEED DATA FROM THORAKAO.COM (12 REAL PRODUCTS & 3 BANNERS)
-- =============================================================================

insert into public.shipping_settings (id, free_shipping_threshold_vnd, standard_shipping_fee_vnd)
values (1, 200000, 35000)
on conflict (id) do update set
  free_shipping_threshold_vnd = excluded.free_shipping_threshold_vnd,
  standard_shipping_fee_vnd = excluded.standard_shipping_fee_vnd,
  updated_at = now();

insert into public.categories (id, name, slug, description, is_active, sort_order)
values
  ('11111111-1111-4111-8111-111111111101', 'Chăm sóc cơ thể', 'cham-soc-co-the', 'Kem massage gừng, kem ngừa nứt gót chân và kem dưỡng da tay Thorakao.', true, 1),
  ('11111111-1111-4111-8111-111111111102', 'Chăm sóc da mặt', 'cham-soc-da-mat', 'Kem nghệ truyền thống, kem nghệ Leyna, kem sâm, kem gấc và dưỡng trắng sữa dê ngọc trai.', true, 2),
  ('11111111-1111-4111-8111-111111111103', 'Chăm sóc tóc', 'cham-soc-toc', 'Dầu gội hoa bưởi, bồ kết, hà thủ ô và lotion tinh dầu bưởi dưỡng tóc truyền thống.', true, 3),
  ('11111111-1111-4111-8111-111111111104', 'Sữa rửa mặt & Làm sạch', 'lam-sach-rua-mat', 'Sữa rửa mặt hạt nghệ sáng da, ngừa mụn dịu nhẹ từ thiên nhiên.', true, 4)
on conflict (id) do update set
  name = excluded.name,
  slug = excluded.slug,
  description = excluded.description,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order;
