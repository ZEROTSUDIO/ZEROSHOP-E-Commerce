-- ============================================================================
-- ZeroShop — Idempotent Seed Data
-- File: supabase/seed.sql
-- Safe to re-run: uses ON CONFLICT DO NOTHING and slug/code lookups.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Drops
-- ----------------------------------------------------------------------------
insert into public.drops (slug, name, description, status, starts_at, ends_at, total_units, sold_units)
values
  (
    'drop-01-autumn-winter',
    'DROP 01 // AUTUMN-WINTER CAPSULE',
    'Heavyweight 280gsm tees, 460gsm brushed fleece hoodies, and studio keychains in Midnight Ink, Electric Violet, and Neon Lilac.',
    'live',
    now() - interval '5 days',
    now() + interval '14 days',
    500,
    342
  ),
  (
    'drop-02-desk-edition',
    'DROP 02 // DESK EDITION',
    'Precision stitched micro-weave desk mats and anodized accessories built for late-night shipping.',
    'scheduled',
    now() + interval '10 days',
    now() + interval '35 days',
    300,
    0
  ),
  (
    'archive-restock',
    'ARCHIVE RESTOCK',
    'Limited vault re-issue of classic ZeroStudios studio essentials.',
    'draft',
    now() + interval '30 days',
    now() + interval '60 days',
    200,
    0
  )
on conflict (slug) do nothing;

-- ----------------------------------------------------------------------------
-- 2. Products (11 ZeroShop Catalog Items)
-- ----------------------------------------------------------------------------
with drop_lookup as (
  select slug, id from public.drops
)
insert into public.products (
  slug, sku, name, category, description, details,
  price_cents, compare_at_cents, status, badge, featured,
  drop_id, tags, image_urls, rating, reviews_count
)
values
  (
    'logo-tee-black',
    'ZS-TEE-001',
    'Logo Tee — Black',
    'tees',
    'Boxy heavyweight studio tee cut from 280gsm combed cotton with puff-ink ZeroShop chest insignia and woven hem spec label.',
    array['280gsm 100% combed ring-spun cotton', 'Relaxed boxy silhouette with dropped shoulders', 'High-density screen print front & back', 'Pre-shrunk and enzyme washed'],
    2800, null, 'active', 'new', true,
    (select id from drop_lookup where slug = 'drop-01-autumn-winter'),
    array['drop-01', 'heavyweight', 'bestseller', 'black'],
    array['/images/placeholder-tee-black.svg'],
    4.9, 64
  ),
  (
    'logo-tee-white',
    'ZS-TEE-002',
    'Logo Tee — White',
    'tees',
    'Crisp canvas-paper white 280gsm studio tee featuring Midnight Ink technical dossier graphics across the back.',
    array['280gsm 100% combed ring-spun cotton', 'Relaxed boxy fit', 'Midnight Ink water-based discharge print', 'Ribbed 1.25" mock-neck collar'],
    2800, null, 'active', null, false,
    (select id from drop_lookup where slug = 'drop-01-autumn-winter'),
    array['drop-01', 'heavyweight', 'white'],
    array['/images/placeholder-tee-white.svg'],
    4.8, 41
  ),
  (
    'grid-tee-violet',
    'ZS-TEE-003',
    'Grid Tee — Violet',
    'tees',
    'Limited Electric Violet garment-dyed tee with blueprint registration grid artwork and numbered capsule neck print.',
    array['280gsm garment-dyed cotton jersey', 'Custom Electric Violet dye lot', 'Architectural registration grid print', 'Numbered Drop 01 neck label'],
    3000, null, 'active', 'limited', true,
    (select id from drop_lookup where slug = 'drop-01-autumn-winter'),
    array['drop-01', 'limited', 'violet'],
    array['/images/placeholder-tee-violet.svg'],
    5.0, 29
  ),
  (
    'zero-hoodie-black',
    'ZS-HDY-001',
    'Zero Hoodie — Black',
    'hoodies',
    'Architectural 460gsm heavyweight French terry pullover hoodie in Midnight Ink with double-lined hood and tonal embroidered crest.',
    array['460gsm heavyweight French terry (100% cotton)', 'Double-lined structured hood, no drawcord', 'Kangaroo pocket with hidden stash zip', 'Reinforced 2x2 ribbed cuffs and hem'],
    6400, null, 'active', 'new', true,
    (select id from drop_lookup where slug = 'drop-01-autumn-winter'),
    array['drop-01', 'heavyweight', 'bestseller', 'black'],
    array['/images/placeholder-hoodie-black.svg'],
    4.9, 87
  ),
  (
    'zip-hoodie-lilac',
    'ZS-HDY-002',
    'Zip Hoodie — Lilac',
    'hoodies',
    'Neon Orchid lilac full-zip studio hoodie with matte black two-way YKK metal zipper and contrast Midnight Ink sleeve telemetry.',
    array['440gsm brushed fleece interior', 'Matte black two-way YKK metal zipper', 'Oversized boxy studio drape', 'Midnight Ink chest & sleeve prints'],
    5400, 6800, 'active', 'sale', true,
    (select id from drop_lookup where slug = 'drop-01-autumn-winter'),
    array['drop-01', 'sale', 'lilac', 'bestseller'],
    array['/images/placeholder-hoodie-lilac.svg'],
    4.8, 52
  ),
  (
    'studio-hoodie-grey',
    'ZS-HDY-003',
    'Studio Hoodie — Grey',
    'hoodies',
    'Heather concrete heavyweight studio hoodie from the first capsule run. Currently sold out — join the newsletter for Archive Restock alerts.',
    array['460gsm heather grey French terry', 'Tonal violet bar-tack pocket reinforcements', 'Woven interior dossier care tag'],
    6400, null, 'active', 'sold_out', false,
    (select id from drop_lookup where slug = 'drop-01-autumn-winter'),
    array['drop-01', 'sold-out', 'grey'],
    array['/images/placeholder-hoodie-grey.svg'],
    4.9, 38
  ),
  (
    'desk-mousepad-xl',
    'ZS-PAD-001',
    'Desk Mousepad XL',
    'mousepads',
    'Extended 900x400mm technical blueprint desk mat with low-friction micro-weave surface, 4mm high-density rubber base, and violet stitched edges.',
    array['900mm x 400mm x 4mm extended footprint', 'Speed-control micro-weave cloth top', 'Anti-fray Electric Violet stitched border', 'Non-slip natural rubber base'],
    3600, null, 'active', 'new', true,
    (select id from drop_lookup where slug = 'drop-02-desk-edition'),
    array['desk', 'bestseller', 'xl'],
    array['/images/placeholder-mousepad-xl.svg'],
    4.9, 73
  ),
  (
    'mousepad-m',
    'ZS-PAD-002',
    'Mousepad M',
    'mousepads',
    'Compact 450x400mm square gaming & design mousepad with high-contrast monochrome Zerotsudios grid print.',
    array['450mm x 400mm x 4mm precision surface', 'Water-resistant coated micro-weave', 'Low-profile stitched edge'],
    2200, null, 'active', null, false,
    (select id from drop_lookup where slug = 'drop-02-desk-edition'),
    array['desk', 'compact'],
    array['/images/placeholder-mousepad-m.svg'],
    4.7, 31
  ),
  (
    'acrylic-keychain',
    'ZS-KEY-001',
    'Acrylic Keychain',
    'keychains',
    'Double-sided 4mm laser-cut clear acrylic emblem keychain with matte black lobster clasp and lilac accent core.',
    array['4mm UV-printed double-sided acrylic', 'Matte black anodized zinc lobster clasp', 'Scratch-resistant epoxy top coat'],
    900, null, 'active', null, false,
    (select id from drop_lookup where slug = 'drop-01-autumn-winter'),
    array['drop-01', 'accessories'],
    array['/images/placeholder-keychain-acrylic.svg'],
    4.8, 45
  ),
  (
    'metal-keychain',
    'ZS-KEY-002',
    'Metal Keychain',
    'keychains',
    'CNC-milled solid zinc alloy ZeroStudios monogram keychain finished in obsidian enamel with recessed violet fill.',
    array['Heavyweight CNC-milled zinc alloy', 'Obsidian matte powder coat + enamel fill', 'Custom split ring & stamped serial mark'],
    1200, null, 'active', null, true,
    (select id from drop_lookup where slug = 'drop-01-autumn-winter'),
    array['drop-01', 'accessories', 'bestseller'],
    array['/images/placeholder-keychain-metal.svg'],
    4.9, 58
  ),
  (
    'pixel-keychain-set',
    'ZS-KEY-003',
    'Pixel Keychain Set',
    'keychains',
    'Collector 3-pack of retro arcade pixel enamel charms (Terminal, Bolt, Crown) mounted on a numbered brutalist backing card.',
    array['Set of 3 hard-enamel pixel charms', 'Midnight Ink + Electric Violet + Lilac palette', 'Individually numbered blister backing card'],
    1800, null, 'active', 'low_stock', false,
    (select id from drop_lookup where slug = 'drop-01-autumn-winter'),
    array['drop-01', 'accessories', 'limited'],
    array['/images/placeholder-keychain-pixel.svg'],
    5.0, 24
  )
on conflict (slug) do nothing;

-- ----------------------------------------------------------------------------
-- 3. Product Variants (Sizes & Stock Matrix)
-- ----------------------------------------------------------------------------
do $$
declare
  v_pid bigint;
begin
  -- Logo Tee — Black
  select id into v_pid from public.products where slug = 'logo-tee-black';
  if v_pid is not null then
    insert into public.product_variants (product_id, sku, color_name, color_hex, size, variant_label, stock_on_hand)
    values
      (v_pid, 'ZS-TEE-001-BLK-XS',  'Midnight Ink', '#0A090D', 'XS',  'Midnight Ink / XS',  14),
      (v_pid, 'ZS-TEE-001-BLK-S',   'Midnight Ink', '#0A090D', 'S',   'Midnight Ink / S',   28),
      (v_pid, 'ZS-TEE-001-BLK-M',   'Midnight Ink', '#0A090D', 'M',   'Midnight Ink / M',   42),
      (v_pid, 'ZS-TEE-001-BLK-L',   'Midnight Ink', '#0A090D', 'L',   'Midnight Ink / L',   36),
      (v_pid, 'ZS-TEE-001-BLK-XL',  'Midnight Ink', '#0A090D', 'XL',  'Midnight Ink / XL',  19),
      (v_pid, 'ZS-TEE-001-BLK-XXL', 'Midnight Ink', '#0A090D', 'XXL', 'Midnight Ink / XXL',  6)
    on conflict (sku) do nothing;
  end if;

  -- Logo Tee — White
  select id into v_pid from public.products where slug = 'logo-tee-white';
  if v_pid is not null then
    insert into public.product_variants (product_id, sku, color_name, color_hex, size, variant_label, stock_on_hand)
    values
      (v_pid, 'ZS-TEE-002-WHT-XS',  'Canvas Paper', '#FFFFFF', 'XS',  'Canvas Paper / XS',  10),
      (v_pid, 'ZS-TEE-002-WHT-S',   'Canvas Paper', '#FFFFFF', 'S',   'Canvas Paper / S',   22),
      (v_pid, 'ZS-TEE-002-WHT-M',   'Canvas Paper', '#FFFFFF', 'M',   'Canvas Paper / M',   30),
      (v_pid, 'ZS-TEE-002-WHT-L',   'Canvas Paper', '#FFFFFF', 'L',   'Canvas Paper / L',   25),
      (v_pid, 'ZS-TEE-002-WHT-XL',  'Canvas Paper', '#FFFFFF', 'XL',  'Canvas Paper / XL',  15),
      (v_pid, 'ZS-TEE-002-WHT-XXL', 'Canvas Paper', '#FFFFFF', 'XXL', 'Canvas Paper / XXL',  8)
    on conflict (sku) do nothing;
  end if;

  -- Grid Tee — Violet
  select id into v_pid from public.products where slug = 'grid-tee-violet';
  if v_pid is not null then
    insert into public.product_variants (product_id, sku, color_name, color_hex, size, variant_label, stock_on_hand)
    values
      (v_pid, 'ZS-TEE-003-VLT-XS',  'Electric Violet', '#7C3AED', 'XS',  'Electric Violet / XS',  5),
      (v_pid, 'ZS-TEE-003-VLT-S',   'Electric Violet', '#7C3AED', 'S',   'Electric Violet / S',  14),
      (v_pid, 'ZS-TEE-003-VLT-M',   'Electric Violet', '#7C3AED', 'M',   'Electric Violet / M',  20),
      (v_pid, 'ZS-TEE-003-VLT-L',   'Electric Violet', '#7C3AED', 'L',   'Electric Violet / L',  16),
      (v_pid, 'ZS-TEE-003-VLT-XL',  'Electric Violet', '#7C3AED', 'XL',  'Electric Violet / XL',  7),
      (v_pid, 'ZS-TEE-003-VLT-XXL', 'Electric Violet', '#7C3AED', 'XXL', 'Electric Violet / XXL', 3)
    on conflict (sku) do nothing;
  end if;

  -- Zero Hoodie — Black
  select id into v_pid from public.products where slug = 'zero-hoodie-black';
  if v_pid is not null then
    insert into public.product_variants (product_id, sku, color_name, color_hex, size, variant_label, stock_on_hand)
    values
      (v_pid, 'ZS-HDY-001-BLK-XS',  'Midnight Ink', '#0A090D', 'XS',  'Midnight Ink / XS',   8),
      (v_pid, 'ZS-HDY-001-BLK-S',   'Midnight Ink', '#0A090D', 'S',   'Midnight Ink / S',   18),
      (v_pid, 'ZS-HDY-001-BLK-M',   'Midnight Ink', '#0A090D', 'M',   'Midnight Ink / M',   26),
      (v_pid, 'ZS-HDY-001-BLK-L',   'Midnight Ink', '#0A090D', 'L',   'Midnight Ink / L',   21),
      (v_pid, 'ZS-HDY-001-BLK-XL',  'Midnight Ink', '#0A090D', 'XL',  'Midnight Ink / XL',  12),
      (v_pid, 'ZS-HDY-001-BLK-XXL', 'Midnight Ink', '#0A090D', 'XXL', 'Midnight Ink / XXL',  4)
    on conflict (sku) do nothing;
  end if;

  -- Zip Hoodie — Lilac
  select id into v_pid from public.products where slug = 'zip-hoodie-lilac';
  if v_pid is not null then
    insert into public.product_variants (product_id, sku, color_name, color_hex, size, variant_label, stock_on_hand)
    values
      (v_pid, 'ZS-HDY-002-LLC-XS',  'Neon Lilac', '#C06BF0', 'XS',  'Neon Lilac / XS',   6),
      (v_pid, 'ZS-HDY-002-LLC-S',   'Neon Lilac', '#C06BF0', 'S',   'Neon Lilac / S',   15),
      (v_pid, 'ZS-HDY-002-LLC-M',   'Neon Lilac', '#C06BF0', 'M',   'Neon Lilac / M',   22),
      (v_pid, 'ZS-HDY-002-LLC-L',   'Neon Lilac', '#C06BF0', 'L',   'Neon Lilac / L',   17),
      (v_pid, 'ZS-HDY-002-LLC-XL',  'Neon Lilac', '#C06BF0', 'XL',  'Neon Lilac / XL',   9),
      (v_pid, 'ZS-HDY-002-LLC-XXL', 'Neon Lilac', '#C06BF0', 'XXL', 'Neon Lilac / XXL',  3)
    on conflict (sku) do nothing;
  end if;

  -- Studio Hoodie — Grey (Sold Out)
  select id into v_pid from public.products where slug = 'studio-hoodie-grey';
  if v_pid is not null then
    insert into public.product_variants (product_id, sku, color_name, color_hex, size, variant_label, stock_on_hand)
    values
      (v_pid, 'ZS-HDY-003-GRY-XS',  'Concrete Grey', '#9CA3AF', 'XS',  'Concrete Grey / XS',  0),
      (v_pid, 'ZS-HDY-003-GRY-S',   'Concrete Grey', '#9CA3AF', 'S',   'Concrete Grey / S',   0),
      (v_pid, 'ZS-HDY-003-GRY-M',   'Concrete Grey', '#9CA3AF', 'M',   'Concrete Grey / M',   0),
      (v_pid, 'ZS-HDY-003-GRY-L',   'Concrete Grey', '#9CA3AF', 'L',   'Concrete Grey / L',   0),
      (v_pid, 'ZS-HDY-003-GRY-XL',  'Concrete Grey', '#9CA3AF', 'XL',  'Concrete Grey / XL',  0),
      (v_pid, 'ZS-HDY-003-GRY-XXL', 'Concrete Grey', '#9CA3AF', 'XXL', 'Concrete Grey / XXL', 0)
    on conflict (sku) do nothing;
  end if;

  -- Desk Mousepad XL
  select id into v_pid from public.products where slug = 'desk-mousepad-xl';
  if v_pid is not null then
    insert into public.product_variants (product_id, sku, color_name, color_hex, size, variant_label, stock_on_hand)
    values
      (v_pid, 'ZS-PAD-001-OBS-XL', 'Obsidian Grid', '#0A0812', 'XL (900x400mm)', 'Obsidian Grid / XL', 34),
      (v_pid, 'ZS-PAD-001-VLT-XL', 'Violet Stitch', '#7C3AED', 'XL (900x400mm)', 'Violet Stitch / XL', 21)
    on conflict (sku) do nothing;
  end if;

  -- Mousepad M
  select id into v_pid from public.products where slug = 'mousepad-m';
  if v_pid is not null then
    insert into public.product_variants (product_id, sku, color_name, color_hex, size, variant_label, stock_on_hand)
    values
      (v_pid, 'ZS-PAD-002-OBS-M', 'Obsidian Grid', '#0A0812', 'M (450x400mm)', 'Obsidian Grid / M', 29)
    on conflict (sku) do nothing;
  end if;

  -- Acrylic Keychain
  select id into v_pid from public.products where slug = 'acrylic-keychain';
  if v_pid is not null then
    insert into public.product_variants (product_id, sku, color_name, color_hex, size, variant_label, stock_on_hand)
    values
      (v_pid, 'ZS-KEY-001-CLR-OS', 'Clear / Lilac', '#C06BF0', 'One Size', 'Clear / Lilac', 48)
    on conflict (sku) do nothing;
  end if;

  -- Metal Keychain
  select id into v_pid from public.products where slug = 'metal-keychain';
  if v_pid is not null then
    insert into public.product_variants (product_id, sku, color_name, color_hex, size, variant_label, stock_on_hand)
    values
      (v_pid, 'ZS-KEY-002-OBS-OS', 'Obsidian Enamel', '#0A090D', 'One Size', 'Obsidian Enamel', 31)
    on conflict (sku) do nothing;
  end if;

  -- Pixel Keychain Set (Low Stock)
  select id into v_pid from public.products where slug = 'pixel-keychain-set';
  if v_pid is not null then
    insert into public.product_variants (product_id, sku, color_name, color_hex, size, variant_label, stock_on_hand)
    values
      (v_pid, 'ZS-KEY-003-MIX-OS', 'Capsule 3-Pack', '#7C3AED', 'One Size', 'Capsule 3-Pack', 4)
    on conflict (sku) do nothing;
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 4. Promos
-- ----------------------------------------------------------------------------
insert into public.promos (
  code, description, discount_type, discount_value,
  min_order_cents, max_uses, uses_count, vip_only, status, expires_at
)
values
  (
    'ZERO10',
    '10% off any storefront order',
    'percent', 10, 0, 500, 42, false, 'active',
    now() + interval '60 days'
  ),
  (
    'DROP01VIP',
    '$15 off orders $75+ for Drop 01 VIP members',
    'fixed', 1500, 7500, 150, 19, true, 'active',
    now() + interval '30 days'
  ),
  (
    'FREESHIP',
    'Free Standard Shipping on all orders (upcoming weekend promo)',
    'free_shipping', 0, 0, 300, 0, false, 'scheduled',
    now() + interval '45 days'
  )
on conflict (code) do nothing;

-- ----------------------------------------------------------------------------
-- 5. Sample Orders & Order Items (for Admin Overview, Orders & Customers)
--    Midtrans Sandbox IDR rate used for seed examples: 1 USD = 16,000 IDR
-- ----------------------------------------------------------------------------
do $$
declare
  v_oid bigint;
  v_p1 bigint; v_v1 bigint;
  v_p2 bigint; v_v2 bigint;
  v_p3 bigint; v_v3 bigint;
  v_p4 bigint; v_v4 bigint;
  v_p5 bigint; v_v5 bigint;
begin
  select id into v_p1 from public.products where slug = 'zero-hoodie-black';
  select id into v_v1 from public.product_variants where sku = 'ZS-HDY-001-BLK-L';

  select id into v_p2 from public.products where slug = 'logo-tee-black';
  select id into v_v2 from public.product_variants where sku = 'ZS-TEE-001-BLK-M';

  select id into v_p3 from public.products where slug = 'desk-mousepad-xl';
  select id into v_v3 from public.product_variants where sku = 'ZS-PAD-001-OBS-XL';

  select id into v_p4 from public.products where slug = 'zip-hoodie-lilac';
  select id into v_v4 from public.product_variants where sku = 'ZS-HDY-002-LLC-M';

  select id into v_p5 from public.products where slug = 'metal-keychain';
  select id into v_v5 from public.product_variants where sku = 'ZS-KEY-002-OBS-OS';

  -- Order #ZS-10482 (Delivered, GoPay Sandbox)
  if not exists (select 1 from public.orders where order_code = '#ZS-10482') then
    insert into public.orders (
      order_code, email, customer_name, phone, shipping_address,
      shipping_method, shipping_cents, subtotal_cents, discount_cents, promo_code, total_cents,
      payment_method, payment_type, payment_status,
      midtrans_order_id, midtrans_transaction_id, midtrans_gross_amount_idr, stock_deducted,
      status, tracking_number, carrier, created_at
    )
    values (
      '#ZS-10482', 'aria.chen@studio.dev', 'Aria Chen', '+6281234567890',
      '{"line1":"410 Brutalist Ave, Apt 4B","city":"Jakarta","state":"DKI Jakarta","postal_code":"12190","country":"ID"}'::jsonb,
      'standard', 0, 9200, 0, null, 9200,
      'midtrans_snap', 'gopay', 'paid',
      'ZS-10482-SB', 'sb-txn-10482-gopay', 1472000, true,
      'delivered', 'JNE-994810234', 'JNE Express', now() - interval '6 days'
    )
    returning id into v_oid;

    insert into public.order_items (order_id, product_id, variant_id, title, variant_label, unit_price_cents, quantity)
    values
      (v_oid, v_p1, v_v1, 'Zero Hoodie — Black', 'Midnight Ink / L', 6400, 1),
      (v_oid, v_p2, v_v2, 'Logo Tee — Black', 'Midnight Ink / M', 2800, 1);
  end if;

  -- Order #ZS-10483 (Shipped, Bank Transfer VA Sandbox)
  if not exists (select 1 from public.orders where order_code = '#ZS-10483') then
    insert into public.orders (
      order_code, email, customer_name, phone, shipping_address,
      shipping_method, shipping_cents, subtotal_cents, discount_cents, promo_code, total_cents,
      payment_method, payment_type, payment_status,
      midtrans_order_id, midtrans_transaction_id, midtrans_gross_amount_idr, stock_deducted,
      status, tracking_number, carrier, created_at
    )
    values (
      '#ZS-10483', 'kenji.tanaka@pixel.jp', 'Kenji Tanaka', '+6281198765432',
      '{"line1":"88 Kemang Raya","city":"Jakarta","state":"DKI Jakarta","postal_code":"12730","country":"ID"}'::jsonb,
      'express', 1500, 10000, 1000, 'ZERO10', 10500,
      'midtrans_snap', 'bank_transfer', 'paid',
      'ZS-10483-SB', 'sb-txn-10483-bca-va', 1680000, true,
      'shipped', 'SICEPAT-7782910', 'SiCepat', now() - interval '4 days'
    )
    returning id into v_oid;

    insert into public.order_items (order_id, product_id, variant_id, title, variant_label, unit_price_cents, quantity)
    values
      (v_oid, v_p1, v_v1, 'Zero Hoodie — Black', 'Midnight Ink / L', 6400, 1),
      (v_oid, v_p3, v_v3, 'Desk Mousepad XL', 'Obsidian Grid / XL', 3600, 1);
  end if;

  -- Order #ZS-10484 (Processing, QRIS Sandbox)
  if not exists (select 1 from public.orders where order_code = '#ZS-10484') then
    insert into public.orders (
      order_code, email, customer_name, phone, shipping_address,
      shipping_method, shipping_cents, subtotal_cents, discount_cents, promo_code, total_cents,
      payment_method, payment_type, payment_status,
      midtrans_order_id, midtrans_transaction_id, midtrans_gross_amount_idr, stock_deducted,
      status, created_at
    )
    values (
      '#ZS-10484', 'nadia.putri@craft.id', 'Nadia Putri', '+6281355501928',
      '{"line1":"Jl. Dago No. 19","city":"Bandung","state":"Jawa Barat","postal_code":"40135","country":"ID"}'::jsonb,
      'standard', 0, 6600, 660, 'ZERO10', 5940,
      'midtrans_snap', 'qris', 'paid',
      'ZS-10484-SB', 'sb-txn-10484-qris', 950400, true,
      'processing', now() - interval '3 days'
    )
    returning id into v_oid;

    insert into public.order_items (order_id, product_id, variant_id, title, variant_label, unit_price_cents, quantity)
    values
      (v_oid, v_p4, v_v4, 'Zip Hoodie — Lilac', 'Neon Lilac / M', 5400, 1),
      (v_oid, v_p5, v_v5, 'Metal Keychain', 'Obsidian Enamel', 1200, 1);
  end if;

  -- Order #ZS-10485 (Paid, Credit Card Sandbox, VIP repeat customer)
  if not exists (select 1 from public.orders where order_code = '#ZS-10485') then
    insert into public.orders (
      order_code, email, customer_name, phone, shipping_address,
      shipping_method, shipping_cents, subtotal_cents, discount_cents, promo_code, total_cents,
      payment_method, payment_type, payment_status,
      midtrans_order_id, midtrans_transaction_id, midtrans_gross_amount_idr, stock_deducted,
      status, created_at
    )
    values (
      '#ZS-10485', 'aria.chen@studio.dev', 'Aria Chen', '+6281234567890',
      '{"line1":"410 Brutalist Ave, Apt 4B","city":"Jakarta","state":"DKI Jakarta","postal_code":"12190","country":"ID"}'::jsonb,
      'standard', 0, 12600, 1500, 'DROP01VIP', 11100,
      'midtrans_snap', 'credit_card', 'paid',
      'ZS-10485-SB', 'sb-txn-10485-cc', 1776000, true,
      'paid', now() - interval '2 days'
    )
    returning id into v_oid;

    insert into public.order_items (order_id, product_id, variant_id, title, variant_label, unit_price_cents, quantity)
    values
      (v_oid, v_p4, v_v4, 'Zip Hoodie — Lilac', 'Neon Lilac / M', 5400, 1),
      (v_oid, v_p3, v_v3, 'Desk Mousepad XL', 'Obsidian Grid / XL', 3600, 2);
  end if;

  -- Order #ZS-10486 (Pending Midtrans Snap payment)
  if not exists (select 1 from public.orders where order_code = '#ZS-10486') then
    insert into public.orders (
      order_code, email, customer_name, phone, shipping_address,
      shipping_method, shipping_cents, subtotal_cents, discount_cents, promo_code, total_cents,
      payment_method, payment_type, payment_status,
      midtrans_order_id, midtrans_snap_token, midtrans_gross_amount_idr, stock_deducted,
      status, created_at
    )
    values (
      '#ZS-10486', 'dimas.pratama@zero.io', 'Dimas Pratama', '+6285712340987',
      '{"line1":"Jl. Sudirman Kav. 52","city":"Jakarta","state":"DKI Jakarta","postal_code":"12190","country":"ID"}'::jsonb,
      'standard', 500, 4000, 0, null, 4500,
      'midtrans_snap', null, 'pending',
      'ZS-10486-SB', 'sandbox-demo-snap-token-10486', 720000, false,
      'pending_payment', now() - interval '1 day'
    )
    returning id into v_oid;

    insert into public.order_items (order_id, product_id, variant_id, title, variant_label, unit_price_cents, quantity)
    values
      (v_oid, v_p2, v_v2, 'Logo Tee — Black', 'Midnight Ink / M', 2800, 1),
      (v_oid, v_p5, v_v5, 'Metal Keychain', 'Obsidian Enamel', 1200, 1);
  end if;

  -- Order #ZS-10487 (Cancelled / Expired Midtrans session)
  if not exists (select 1 from public.orders where order_code = '#ZS-10487') then
    insert into public.orders (
      order_code, email, customer_name, phone, shipping_address,
      shipping_method, shipping_cents, subtotal_cents, discount_cents, promo_code, total_cents,
      payment_method, payment_type, payment_status,
      midtrans_order_id, midtrans_gross_amount_idr, stock_deducted,
      status, created_at
    )
    values (
      '#ZS-10487', 'leo.santoso@mail.com', 'Leo Santoso', '+6287811122334',
      '{"line1":"Jl. Tunjungan No. 12","city":"Surabaya","state":"Jawa Timur","postal_code":"60275","country":"ID"}'::jsonb,
      'standard', 500, 2800, 0, null, 3300,
      'midtrans_snap', 'bank_transfer', 'expired',
      'ZS-10487-SB', 528000, false,
      'cancelled', now() - interval '12 hours'
    )
    returning id into v_oid;

    insert into public.order_items (order_id, product_id, variant_id, title, variant_label, unit_price_cents, quantity)
    values
      (v_oid, v_p2, v_v2, 'Logo Tee — Black', 'Midnight Ink / M', 2800, 1);
  end if;
end $$;
