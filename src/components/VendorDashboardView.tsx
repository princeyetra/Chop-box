import { useEffect, useState } from 'react';
import { BRAND_LOGO_URL, formatGHS, formatWholeGHS } from '../data/initialData';
import type { Category, MenuItem, ShopSpecial } from '../types';
import { DishEditorSheet } from './DishEditorSheet';
import { FoodImage } from './FoodImage';
import { SpecialEditorSheet } from './SpecialEditorSheet';

interface VendorDashboardViewProps {
  shopName: string;
  logoUrl: string;
  menuItems: MenuItem[];
  shopOpen: boolean;
  special: ShopSpecial;
  ordersCount: number;
  totalSales: number;
  onSwitchToStorefront: () => void;
  onToggleShopOpen: () => void;
  onToggleItemStock: (id: string) => void;
  onSaveDish: (payload: {
    id?: string;
    name: string;
    price: number;
    category: Category;
    desc: string;
    image?: string;
    addons: NonNullable<MenuItem['addons']>;
  }) => void;
  onSaveSpecial: (changes: Partial<ShopSpecial>) => boolean | Promise<boolean>;
  onDeleteDish: (id: string) => void;
  onRefresh: () => void;
}

export function VendorDashboardView({
  shopName,
  logoUrl,
  menuItems,
  shopOpen,
  special,
  ordersCount,
  totalSales,
  onSwitchToStorefront,
  onToggleShopOpen,
  onSaveSpecial,
  onToggleItemStock,
  onSaveDish,
  onDeleteDish,
  onRefresh,
}: VendorDashboardViewProps) {
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [specialEditorOpen, setSpecialEditorOpen] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(onRefresh, 8000);
    return () => window.clearInterval(timer);
  }, [onRefresh]);

  const openAddModal = () => {
    setEditingItem(null);
    setEditorOpen(true);
  };

  const openEditModal = (item: MenuItem) => {
    setEditingItem(item);
    setEditorOpen(true);
  };

  return (
    <div className="min-h-screen w-full max-w-md mx-auto bg-light-surface flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-light-surface px-page-margin pt-4 pb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <FoodImage
            src={logoUrl || BRAND_LOGO_URL}
            alt={shopName + ' logo'}
            className="h-10 w-10 rounded-full object-cover shrink-0 shadow-sm bg-light-surface-container-lowest"
            fallbackIcon="storefront"
          />
          <h1 className="font-headline text-[20px] leading-[26px] tracking-[-0.15px] text-light-on-surface truncate">
            {shopName}
          </h1>
        </div>

        <button
          type="button"
          onClick={onSwitchToStorefront}
          className="inline-flex items-center gap-1 rounded-full bg-light-surface-container-lowest px-3.5 py-2 text-light-on-surface shadow-[0_2px_8px_rgba(28,25,23,0.06)] shrink-0 transition-colors duration-150 hover:bg-light-surface-container-low whitespace-nowrap min-h-[40px]"
        >
          <span className="font-label text-[12px] font-semibold">View Live Store</span>
          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
            north_east
          </span>
        </button>
      </header>

      {/* Main Dashboard Content */}
      <main className="flex flex-col gap-gutter-lg px-page-margin pb-10">
        {/* Master Shop Status Card */}
        <section aria-label="Master shop status">
          <article className="w-full rounded-2xl bg-light-surface-container-lowest p-4 shadow-[0_4px_16px_rgba(28,25,23,0.06)] flex items-center justify-between gap-3">
            <div className="flex flex-col items-start gap-1.5 min-w-0">
              {shopOpen ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-status-open-container px-3 py-1 text-on-status-open-container">
                  <span
                    className="h-2 w-2 rounded-full bg-status-open"
                    aria-hidden="true"
                  />
                  <span className="font-label text-[12px] leading-[16px] font-bold">
                    Shop is OPEN
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-light-surface-container px-3 py-1 text-light-on-surface-variant">
                  <span
                    className="h-2 w-2 rounded-full bg-light-outline"
                    aria-hidden="true"
                  />
                  <span className="font-label text-[12px] leading-[16px] font-bold">
                    Shop is CLOSED
                  </span>
                </span>
              )}
              <p className="font-body text-[12px] leading-[17px] text-light-on-surface-variant">
                {shopOpen
                  ? 'Accepting new web orders'
                  : 'Paused — not taking new orders'}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={shopOpen}
              aria-label="Toggle shop open status"
              onClick={onToggleShopOpen}
              className={`relative inline-flex h-9 w-16 shrink-0 cursor-pointer items-center rounded-full p-1 transition-colors duration-150 ease-out ${
                shopOpen ? 'bg-status-open' : 'bg-light-surface-container'
              }`}
            >
              <span
                className={`inline-block h-7 w-7 rounded-full bg-light-surface-container-lowest shadow-sm transition-transform duration-150 ease-out ${
                  shopOpen ? 'translate-x-7' : 'translate-x-0'
                }`}
              />
            </button>
          </article>
        </section>

        {/* Today's Quick Stats Strip */}
        <section
          aria-label="Today's quick stats"
          className="grid grid-cols-2 gap-gutter-md items-stretch"
        >
          <article className="rounded-2xl bg-light-surface-container-lowest p-4 shadow-[0_4px_16px_rgba(28,25,23,0.06)] flex flex-col justify-between gap-1 h-full">
            <span className="font-body text-[12px] leading-[17px] text-light-on-surface-variant">
              Today&apos;s Orders
            </span>
            <span className="font-headline text-[24px] leading-[30px] text-light-on-surface tabular-nums">
              {ordersCount}
            </span>
          </article>

          <article className="rounded-2xl bg-light-surface-container-lowest p-4 shadow-[0_4px_16px_rgba(28,25,23,0.06)] flex flex-col justify-between gap-1 h-full">
            <span className="font-body text-[12px] leading-[17px] text-light-on-surface-variant">
              Today&apos;s Sales
            </span>
            <span className="font-headline text-[24px] leading-[30px] text-light-on-surface tabular-nums">
              {formatWholeGHS(totalSales)}
            </span>
          </article>
        </section>

        <section aria-label="Today’s special">
          <article className="w-full rounded-2xl bg-light-surface-container-lowest p-4 shadow-[0_4px_16px_rgba(28,25,23,0.06)] flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <FoodImage src={special.image} alt={special.title} className="h-14 w-14 rounded-xl object-cover shrink-0 bg-light-surface" />
              <div className="min-w-0">
                <span className="font-body text-[12px] leading-[17px] text-light-on-surface-variant">Today&apos;s Special</span>
                <p className="truncate font-title text-[14px] leading-[19px] font-bold text-light-on-surface">{special.title}</p>
                <p className="font-body text-[12px] leading-[17px] text-light-on-surface-variant">Free drink from GHS {special.minimumOrder.toFixed(2)}</p>
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-2">
              <button type="button" role="switch" aria-checked={special.enabled} aria-label="Toggle today’s special" onClick={() => { void onSaveSpecial({ enabled: !special.enabled }); }} className={`relative inline-flex h-7 w-12 cursor-pointer items-center rounded-full p-1 transition-colors duration-150 ease-out ${special.enabled ? 'bg-light-primary' : 'bg-light-surface-container'}`}>
                <span className={`inline-block h-5 w-5 rounded-full bg-light-surface-container-lowest shadow-sm transition-transform duration-150 ease-out ${special.enabled ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
              <button type="button" onClick={() => setSpecialEditorOpen(true)} className="font-label text-[12px] font-semibold text-light-on-surface-variant underline decoration-light-outline-variant underline-offset-2">Edit Special</button>
            </div>
          </article>
        </section>

        {/* Menu Stock Control List */}
        <section aria-label="Menu availability" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-[20px] leading-[26px] tracking-[-0.15px] text-light-on-surface">
              Menu Availability
            </h2>

            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1 rounded-full bg-light-primary px-3.5 py-2 text-light-on-primary shadow-sm transition-transform duration-150 active:scale-95 min-h-[40px] whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                add
              </span>
              <span className="font-label text-[12px] leading-[16px] font-bold">
                Add Item
              </span>
            </button>
          </div>

          <ul className="grid grid-cols-1 gap-3">
            {menuItems.map((item) => (
              <li
                key={item.id}
                className="rounded-2xl bg-light-surface-container-lowest p-3 shadow-[0_4px_16px_rgba(28,25,23,0.06)] flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => openEditModal(item)}
                  className="flex items-center gap-3 min-w-0 flex-1 text-left rounded-xl focus-visible:outline-2 focus-visible:outline-light-primary"
                >
                  <FoodImage
                    src={item.image}
                    alt={item.name}
                    className="h-14 w-14 rounded-xl object-cover shrink-0 bg-light-surface"
                  />
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-title text-[14px] leading-[19px] font-bold text-light-on-surface truncate">
                      {item.name}
                    </p>
                    <p className="font-body text-[12px] leading-[17px] text-light-on-surface-variant tabular-nums">
                      {formatGHS(item.price)}
                    </p>
                  </div>
                </button>

                <div className="flex flex-col items-end gap-1 shrink-0">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={item.inStock}
                    aria-label={`Toggle stock for ${item.name}`}
                    onClick={() => onToggleItemStock(item.id)}
                    className={`relative inline-flex h-7 w-12 cursor-pointer items-center rounded-full p-1 transition-colors duration-150 ease-out ${
                      item.inStock ? 'bg-light-primary' : 'bg-light-surface-container'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 rounded-full bg-light-surface-container-lowest shadow-sm transition-transform duration-150 ease-out ${
                        item.inStock ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                  <span
                    className={`font-label text-[12px] leading-[16px] font-semibold ${
                      item.inStock
                        ? 'text-light-on-primary-container'
                        : 'text-light-on-surface-variant'
                    }`}
                  >
                    {item.inStock ? 'In Stock' : 'Sold Out'}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>

      </main>

      {/* Add / Edit Dish Sheet */}
      <DishEditorSheet
        isOpen={editorOpen}
        editingItem={editingItem}
        onClose={() => setEditorOpen(false)}
        onSave={onSaveDish}
        onDelete={onDeleteDish}
      />
      <SpecialEditorSheet special={special} isOpen={specialEditorOpen} onClose={() => setSpecialEditorOpen(false)} onSave={onSaveSpecial} />
    </div>
  );
}
