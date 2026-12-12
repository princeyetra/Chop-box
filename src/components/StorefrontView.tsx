import { useMemo, useState } from 'react';
import {
  BRAND_LOGO_URL,
  CATEGORY_FILTERS,
  formatGHS,
} from '../data/initialData';
import type {
  AddonOption,
  CartItem,
  CategoryFilter,
  MenuItem,
  OrderRecord,
  PaymentMethod,
  ShopSpecial,
} from '../types';
import { CheckoutSheet } from './CheckoutSheet';
import { FoodImage } from './FoodImage';
import { MealSheet } from './MealSheet';

interface StorefrontViewProps {
  shopName: string;
  logoUrl: string;
  menuItems: MenuItem[];
  shopOpen: boolean;
  special: ShopSpecial;
  cart: CartItem[];
  onAddToCart: (meal: MenuItem, qty: number, addons: AddonOption[]) => void;
  onUpdateCartQty: (id: string, addonKey: string, delta: number) => void;
  onPlaceOrder: (details: {
    customerName: string;
    customerPhone: string;
    deliveryArea: string;
    paymentMethod: PaymentMethod;
  }) => Promise<OrderRecord>;
  onTrackOrder: (order: OrderRecord) => void;
}

export function StorefrontView({
  shopName,
  logoUrl,
  menuItems,
  shopOpen,
  special,
  cart,
  onAddToCart,
  onUpdateCartQty,
  onPlaceOrder,
  onTrackOrder,
}: StorefrontViewProps) {
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMeal, setSelectedMeal] = useState<MenuItem | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      const matchesCat = activeCategory === 'All' || item.category === activeCategory;
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [menuItems, activeCategory, searchQuery]);

  const totalItems = cart.reduce((sum, entry) => sum + entry.qty, 0);
  const totalPrice = cart.reduce((sum, entry) => sum + entry.unitPrice * entry.qty, 0);
  const cartSummaryLabel = totalItems === 1 ? '1 item' : `${totalItems} items`;

  const featuredPromoMeal =
    menuItems.find((m) => m.id === 'jollof-chicken' && m.inStock) ||
    menuItems.find((m) => m.inStock) ||
    menuItems[0] ||
    null;

  return (
    <div className="min-h-screen w-full max-w-md mx-auto bg-light-surface flex flex-col relative pb-28">
      {/* Compact Header */}
      <header className="sticky top-0 z-20 bg-light-surface px-page-margin pt-4 pb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <FoodImage
            src={logoUrl || BRAND_LOGO_URL}
            alt={shopName + ' logo'}
            className="h-11 w-11 rounded-full object-cover shrink-0 shadow-sm bg-light-surface-container-lowest"
            fallbackIcon="storefront"
          />
          <div className="flex flex-col items-start gap-0.5 min-w-0">
            <h1 className="font-headline text-[20px] leading-[26px] tracking-[-0.15px] text-light-on-surface truncate">
              {shopName}
            </h1>
            {shopOpen ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-status-open-container px-2.5 py-0.5 text-on-status-open-container">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-status-open"
                  aria-hidden="true"
                />
                <span className="font-label text-[12px] leading-[16px] font-semibold whitespace-nowrap">
                  Open • 25–35 mins
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-light-surface-container px-2.5 py-0.5 text-light-on-surface-variant">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-light-outline"
                  aria-hidden="true"
                />
                <span className="font-label text-[12px] leading-[16px] font-semibold whitespace-nowrap">
                  Closed • Paused
                </span>
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setCheckoutOpen(true)}
            aria-label="Open cart and checkout"
            className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-light-surface-container-lowest text-light-on-surface shadow-[0_2px_10px_rgba(28,25,23,0.06)] transition-transform duration-150 active:scale-95"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              shopping_bag
            </span>
            <span className="absolute -top-1 -right-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-light-primary px-1 font-label text-[12px] font-bold text-light-on-primary tabular-nums">
              {totalItems}
            </span>
          </button>
        </div>
      </header>

      {/* Main Storefront Content */}
      <main className="flex flex-col gap-gutter-lg px-page-margin">

        {/* Search Bar */}
        <section aria-label="Search menu">
          <form
            role="search"
            onSubmit={(e) => e.preventDefault()}
            className="flex w-full items-center gap-3 rounded-full bg-light-surface-container-lowest p-1.5 pr-4 shadow-[0_4px_16px_rgba(28,25,23,0.06)]"
          >
            <button
              type="submit"
              aria-label="Submit search"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-charcoal text-light-surface-container-lowest"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                search
              </span>
            </button>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search meals, grills, drinks"
              placeholder="Search meals, grills, drinks..."
              className="w-full border-0 bg-transparent p-0 font-body text-[14px] leading-[20px] text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:ring-0"
            />
          </form>
        </section>

        {/* Promo Banner Card */}
        {special.enabled && <section aria-label="Featured promotion">
          <article className="w-full rounded-2xl bg-apricot p-4 shadow-[0_4px_16px_rgba(28,25,23,0.05)] flex items-center justify-between gap-3">
            <div className="flex flex-col items-start gap-2.5 min-w-0">
              <div className="space-y-1">
                <h2 className="font-headline text-[20px] leading-[26px] tracking-[-0.15px] text-light-on-surface text-balance">
                  {special.title}
                </h2>
                <p className="font-body text-[12px] leading-[17px] text-light-on-primary-container text-pretty">
                  Free drink on orders of {formatGHS(special.minimumOrder)} or more
                </p>
              </div>
              <button
                type="button"
                onClick={() => featuredPromoMeal && setSelectedMeal(featuredPromoMeal)}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-light-primary px-4 py-2 text-light-on-primary shadow-sm transition-transform duration-150 ease-out active:scale-95 min-h-[40px] whitespace-nowrap"
              >
                <span className="font-label text-[12px] leading-[16px] font-bold">
                  Order Now
                </span>
              </button>
            </div>
            <FoodImage
              src={special.image}
              alt={special.title}
              className="h-28 w-28 rounded-xl object-cover shrink-0"
            />
          </article>
        </section>}

        {/* Horizontal Category Pills */}
        <nav
          aria-label="Menu categories"
          className="-mx-page-margin px-page-margin overflow-x-auto no-scrollbar"
        >
          <div className="flex items-center gap-2 py-0.5 w-max">
            {CATEGORY_FILTERS.map((cat) => {
              const isSelected = activeCategory === cat.label;
              return (
                <button
                  key={cat.label}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setActiveCategory(cat.label)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 transition-colors duration-150 whitespace-nowrap shrink-0 min-h-[40px] ${
                    isSelected
                      ? 'border border-light-primary bg-light-primary-container text-light-on-primary-container shadow-sm font-bold'
                      : 'bg-light-surface-container-lowest text-light-on-surface-variant shadow-[0_2px_8px_rgba(28,25,23,0.05)] font-semibold hover:text-light-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {cat.icon}
                  </span>
                  <span className="font-label text-[12px] leading-[16px]">{cat.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Menu Grid */}
        <section aria-label="Menu items">
          {filteredMenu.length === 0 ? (
            <div className="py-12 text-center flex flex-col items-center gap-2">
              <span
                className="material-symbols-outlined text-[36px] text-light-on-surface-variant"
                aria-hidden="true"
              >
                search_off
              </span>
              <p className="font-title text-[14px] font-bold text-light-on-surface">
                No meals match your search
              </p>
              <p className="font-body text-[12px] text-light-on-surface-variant">
                Try another keyword or switch category.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('All');
                  setSearchQuery('');
                }}
                className="mt-2 rounded-full bg-light-surface-container-lowest px-4 py-2 font-label text-[12px] font-semibold text-light-on-surface shadow-sm"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-gutter-md items-stretch">
              {filteredMenu.map((item) => {
                const disabled = !item.inStock;
                return (
                  <article
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedMeal(item)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedMeal(item);
                      }
                    }}
                    className={`rounded-2xl bg-light-surface-container-lowest p-3 shadow-[0_4px_16px_rgba(28,25,23,0.06)] flex flex-col justify-between gap-2 cursor-pointer transition-transform duration-150 ease-out active:scale-[0.98] hover:-translate-y-0.5 h-full ${
                      disabled ? 'opacity-65' : ''
                    }`}
                  >
                    <header className="flex items-center justify-between gap-1">
                      <span className="font-label text-[14px] leading-[20px] font-bold text-light-on-surface tabular-nums">
                        {formatGHS(item.price)}
                      </span>
                      {item.inStock ? (
                        <button
                          type="button"
                          disabled={!shopOpen}
                          aria-label={`Quick add ${item.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onAddToCart(item, 1, []);
                          }}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-light-primary text-light-on-primary shadow-sm transition-transform duration-150 active:scale-90 disabled:opacity-40"
                        >
                          <span
                            className="material-symbols-outlined text-[18px]"
                            aria-hidden="true"
                          >
                            add
                          </span>
                        </button>
                      ) : (
                        <span className="font-label text-[11px] font-semibold text-light-on-surface-variant">
                          Sold Out
                        </span>
                      )}
                    </header>

                    <div className="flex items-center justify-center py-1">
                      <FoodImage
                        src={item.image}
                        alt={item.name}
                        className="h-28 w-28 rounded-xl object-cover"
                      />
                    </div>

                    <footer>
                      <h3 className="font-title text-[14px] leading-[19px] font-bold text-light-on-surface line-clamp-2 text-center">
                        {item.name}
                      </h3>
                    </footer>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Sticky Bottom Checkout Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 mx-auto w-full max-w-md px-page-margin pb-5 pt-2 pointer-events-none">
        <button
          type="button"
          onClick={() => setCheckoutOpen(true)}
          className="pointer-events-auto w-full rounded-full bg-light-primary px-5 py-4 text-light-on-primary shadow-[0_10px_28px_rgba(249,115,22,0.35)] flex items-center justify-between gap-3 transition-transform duration-150 ease-out active:scale-[0.98]"
        >
          <span className="font-label text-[14px] leading-[20px] font-bold tabular-nums whitespace-nowrap">
            {cartSummaryLabel} • {formatGHS(totalPrice)}
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0">
            <span className="font-label text-[14px] leading-[20px] font-bold">
              Go to Checkout
            </span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_forward
            </span>
          </span>
        </button>
      </div>

      {/* Meal Customization Sheet */}
      <MealSheet
        meal={selectedMeal}
        shopOpen={shopOpen}
        onClose={() => setSelectedMeal(null)}
        onAddToCart={onAddToCart}
      />

      {/* Checkout Sheet */}
      <CheckoutSheet
        isOpen={checkoutOpen}
        shopOpen={shopOpen}
        cart={cart}
        onClose={() => setCheckoutOpen(false)}
        onUpdateQty={onUpdateCartQty}
        onPlaceOrder={onPlaceOrder}
        onTrackOrder={onTrackOrder}
      />
    </div>
  );
}
