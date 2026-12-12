import { useEffect, useState } from 'react';
import { ADDON_OPTIONS, formatGHS } from '../data/initialData';
import type { AddonOption, MenuItem } from '../types';
import { FoodImage } from './FoodImage';

interface MealSheetProps {
  meal: MenuItem | null;
  shopOpen: boolean;
  onClose: () => void;
  onAddToCart: (meal: MenuItem, qty: number, addons: AddonOption[]) => void;
}

export function MealSheet({
  meal,
  shopOpen,
  onClose,
  onAddToCart,
}: MealSheetProps) {
  const [qty, setQty] = useState(1);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);

  useEffect(() => {
    if (meal) {
      setQty(1);
      setSelectedAddons([]);
    }
  }, [meal]);

  useEffect(() => {
    if (!meal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [meal, onClose]);

  if (!meal) return null;

  const availableAddons = meal.addons ?? ADDON_OPTIONS;
  const chosenAddonObjects = availableAddons.filter((opt) =>
    selectedAddons.includes(opt.name)
  );
  const addonSum = chosenAddonObjects.reduce((s, a) => s + a.price, 0);
  const total = (meal.price + addonSum) * qty;

  const toggleAddon = (name: string) => {
    setSelectedAddons((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const handleConfirm = () => {
    if (!meal.inStock || !shopOpen) return;
    onAddToCart(meal, qty, chosenAddonObjects);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-charcoal/50 flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sheet-meal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sheet-animate w-full max-w-md rounded-t-3xl bg-light-surface-container-lowest text-light-on-surface shadow-[0_-8px_32px_rgba(28,25,23,0.18)] max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex justify-center pt-3 pb-1">
          <span
            className="h-1 w-10 rounded-full bg-light-surface-container"
            aria-hidden="true"
          />
        </div>

        <div className="overflow-y-auto px-5 pt-2 pb-4 space-y-4">
          <div className="relative flex items-center justify-center rounded-2xl bg-light-surface p-4">
            <FoodImage
              src={meal.image}
              alt={meal.name}
              className="h-44 w-44 rounded-2xl object-cover"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close meal customization"
              className="absolute top-3 right-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-light-surface-container-lowest text-light-on-surface shadow-sm transition-transform duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-light-primary"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          <div className="flex items-start justify-between gap-3">
            <h2
              id="sheet-meal-title"
              className="font-headline text-[20px] leading-[26px] tracking-[-0.15px] text-light-on-surface"
            >
              {meal.name}
            </h2>
            <span className="font-title text-[16px] leading-[22px] font-bold text-light-on-surface tabular-nums shrink-0">
              {formatGHS(meal.price)}
            </span>
          </div>

          <p className="font-body text-[14px] leading-[20px] text-light-on-surface-variant text-pretty">
            {meal.desc}
          </p>

          <div className="space-y-2.5 pt-2 border-t border-light-outline-variant">
            <h3 className="font-title text-[14px] leading-[19px] font-bold text-light-on-surface">
              Add Extras
            </h3>
            {availableAddons.map((addon) => {
              const checked = selectedAddons.includes(addon.name);
              return (
                <label
                  key={addon.name}
                  className="flex items-center justify-between rounded-xl bg-light-surface px-3.5 py-3 cursor-pointer min-h-[48px] transition-colors hover:bg-light-surface-container-low"
                >
                  <span className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleAddon(addon.name)}
                      className="h-5 w-5 rounded border-light-outline text-light-primary accent-[#F97316] focus:ring-light-primary"
                    />
                    <span className="font-body text-[14px] leading-[20px] text-light-on-surface">
                      {addon.name}
                    </span>
                  </span>
                  <span className="font-label text-[12px] leading-[16px] font-semibold text-light-on-surface-variant tabular-nums">
                    +{formatGHS(addon.price)}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="border-t border-light-outline-variant bg-light-surface-container-lowest px-5 py-4 flex items-center gap-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-light-surface p-1">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              disabled={qty <= 1}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-light-surface-container-lowest text-light-on-surface shadow-sm disabled:opacity-40 transition-transform duration-150 active:scale-95"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                remove
              </span>
            </button>
            <span className="w-6 text-center font-title text-[14px] font-bold text-light-on-surface tabular-nums">
              {qty}
            </span>
            <button
              type="button"
              onClick={() => setQty((q) => q + 1)}
              aria-label="Increase quantity"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-light-surface-container-lowest text-light-on-surface shadow-sm transition-transform duration-150 active:scale-95"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                add
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={!meal.inStock || !shopOpen}
            className="flex-1 rounded-full bg-light-primary px-5 py-3.5 text-light-on-primary shadow-sm flex items-center justify-center gap-2 transition-transform duration-150 ease-out active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <span className="font-label text-[14px] leading-[20px] font-bold tabular-nums">
              {!meal.inStock
                ? 'Sold Out'
                : !shopOpen
                  ? 'Kitchen Closed'
                  : `Add to Cart • ${formatGHS(total)}`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
