update public.menu_items
set category = case
  when category in ('Rice & Jollof', 'Grills', 'Burgers') then 'Food'
  when category = 'Sides' then 'Snacks'
  else category
end
where category in ('Rice & Jollof', 'Grills', 'Burgers', 'Sides');
