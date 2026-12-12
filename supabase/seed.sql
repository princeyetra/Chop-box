insert into public.shops (slug, name, logo_url, is_open, telegram_chat_id, pin_code, whatsapp_phone, delivery_fee)
values (
  'chopbox',
  'ChopBox Kitchen',
  '/images/chopbox-logo.png',
  true,
  'CONFIGURE_TELEGRAM_CHAT_ID',
  '1234',
  null,
  15
)
on conflict (slug) do update set name = excluded.name, logo_url = excluded.logo_url;

with shop as (select id from public.shops where slug = 'chopbox')
insert into public.menu_items (shop_id, name, description, price, category, image_url, addons, is_available)
select shop.id, item.name, item.description, item.price, item.category, item.image_url, item.addons::jsonb, true
from shop
cross join (values
  ('Assorted Jollof', 'Smoky Ghanaian party jollof served with grilled chicken, sausage, and sweet plantain.', 65.00::numeric, 'Food', '/images/jollof.jpg', '[{"name":"Extra Chicken","price":20},{"name":"Fried Plantain","price":10}]'),
  ('Waakye Special', 'Sorghum leaf rice and beans with beef, egg, gari, spaghetti, and shito.', 55.00::numeric, 'Food', '/images/waakye.jpg', '[{"name":"Extra Beef","price":15},{"name":"Fried Plantain","price":10}]'),
  ('Grilled Tilapia & Banku', 'Whole charcoal-grilled tilapia with two banku dumplings and fresh pepper.', 85.00::numeric, 'Food', '/images/tilapia.jpg', '[{"name":"Extra Banku","price":8},{"name":"Fresh Pepper","price":5}]'),
  ('Spicy Chicken Wings', 'Crispy wings tossed in house shito glaze with a side of yam fries.', 48.00::numeric, 'Food', '/images/chicken-wings.jpg', '[{"name":"Extra Wings","price":18},{"name":"Yam Fries","price":12}]'),
  ('Kelewele', 'Ginger-spiced fried plantain cubes with roasted groundnuts.', 20.00::numeric, 'Snacks', '/images/kelewele.jpg', '[{"name":"Extra Groundnuts","price":5}]'),
  ('Chilled Sobolo', 'House-brewed hibiscus drink infused with fresh ginger, cloves, and pineapple.', 15.00::numeric, 'Drinks', '/images/sobolo.jpg', '[{"name":"Extra Ginger","price":3}]')
) as item(name, description, price, category, image_url, addons)
where not exists (
  select 1 from public.menu_items existing
  where existing.shop_id = shop.id and existing.name = item.name
);

update public.menu_items
set category = case
  when category in ('Rice & Jollof', 'Grills', 'Burgers') then 'Food'
  when category = 'Sides' then 'Snacks'
  else category
end
where shop_id = (select id from public.shops where slug = 'chopbox')
  and category in ('Rice & Jollof', 'Grills', 'Burgers', 'Sides');

update public.menu_items as menu_item
set image_url = image.image_url
from (values
  ('Assorted Jollof', '/images/jollof.jpg'),
  ('Waakye Special', '/images/waakye.jpg'),
  ('Grilled Tilapia & Banku', '/images/tilapia.jpg'),
  ('Spicy Chicken Wings', '/images/chicken-wings.jpg'),
  ('Kelewele', '/images/kelewele.jpg'),
  ('Chilled Sobolo', '/images/sobolo.jpg')
) as image(name, image_url)
where menu_item.shop_id = (select id from public.shops where slug = 'chopbox')
  and menu_item.name = image.name;
