import type { AddonOption, CartItem, CategoryFilter, MenuItem } from '../types';

export const BRAND_LOGO_URL = '/images/chopbox-logo.png';

export const PROMO_JOLLOF_IMAGE_URL = '/images/jollof.jpg';

export const INITIAL_MENU_ITEMS: MenuItem[] = [
  {
    id: 'jollof-chicken',
    name: 'Smoky Party Jollof & Chicken',
    category: 'Rice & Jollof',
    price: 45.0,
    image: '/images/jollof.jpg',
    desc: 'Firewood-style smoky Ghanaian Jollof rice served with spiced grilled chicken, crisp slaw, and sweet plantain.',
    inStock: true,
  },
  {
    id: 'waakye-special',
    name: 'Waakye Special & Beef',
    category: 'Rice & Jollof',
    price: 50.0,
    image: '/images/waakye.jpg',
    desc: 'Slow-cooked sorghum leaf rice & beans with tender stewed beef, boiled egg, gari, and golden plantain.',
    inStock: true,
  },
  {
    id: 'suya-skewers',
    name: 'Spicy Beef Suya & Yam Fries',
    category: 'Grills',
    price: 55.0,
    image: '/images/chicken-wings.jpg',
    desc: 'Flame-charred beef skewers dusted in toasted peanut yaji spice with red onions and crisp yam fries.',
    inStock: true,
  },
  {
    id: 'tilapia-banku',
    name: 'Grilled Tilapia & Banku',
    category: 'Grills',
    price: 75.0,
    image: '/images/tilapia.jpg',
    desc: 'Whole charcoal-grilled tilapia paired with smooth banku dumplings and fresh green kpapkpo shito.',
    inStock: false,
  },
  {
    id: 'crispy-burger',
    name: 'Crispy Shito Chicken Burger',
    category: 'Burgers',
    price: 45.0,
    image:
      'https://images.unsplash.com/photo-1632203171982-cc0df6e9ceb4?auto=format&fit=crop&w=800&q=80',
    desc: 'Crunchy buttermilk chicken fillet with aged cheddar, crisp lettuce, and smoky shito mayo on toasted brioche.',
    inStock: true,
  },
  {
    id: 'sobolo-chill',
    name: 'Chilled Hibiscus Sobolo',
    category: 'Drinks',
    price: 18.0,
    image: '/images/sobolo.jpg',
    desc: 'House-brewed ruby hibiscus iced tea infused with fresh ginger, cloves, and sweet pineapple.',
    inStock: true,
  },
];

export const INITIAL_CART: CartItem[] = [];

export const CATEGORY_FILTERS: { label: CategoryFilter; icon: string }[] = [
  { label: 'All', icon: 'restaurant' },
  { label: 'Rice & Jollof', icon: 'rice_bowl' },
  { label: 'Grills', icon: 'outdoor_grill' },
  { label: 'Burgers', icon: 'lunch_dining' },
  { label: 'Drinks', icon: 'local_bar' },
];

export const ADDON_OPTIONS: AddonOption[] = [
  { name: 'Extra Chicken', price: 20 },
  { name: 'Fried Plantain', price: 10 },
  { name: 'Extra Shito', price: 5 },
];

export const INITIAL_STATS = {
  ordersCount: 0,
  totalSales: 0,
};

export function formatGHS(num: number): string {
  return `GHS ${Number(num).toFixed(2)}`;
}

export function formatWholeGHS(num: number): string {
  const rounded = Math.round(num);
  return `GHS ${rounded.toLocaleString('en-US')}`;
}
