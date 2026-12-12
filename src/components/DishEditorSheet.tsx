import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import type { AddonOption, Category, MenuItem } from '../types';
import { FoodImage } from './FoodImage';

interface DishEditorSheetProps {
  isOpen: boolean;
  editingItem: MenuItem | null;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    name: string;
    price: number;
    category: Category;
    desc: string;
    image?: string;
    addons: AddonOption[];
  }) => void | Promise<boolean>;
  onDelete?: (id: string) => void;
}

const CATEGORIES: Category[] = ['Rice & Jollof', 'Grills', 'Burgers', 'Drinks'];

interface PhotoSearchResult {
  id: string;
  thumb: string;
  full: string;
  alt: string;
}

export function DishEditorSheet({
  isOpen,
  editingItem,
  onClose,
  onSave,
  onDelete,
}: DishEditorSheetProps) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState<Category>('Rice & Jollof');
  const [desc, setDesc] = useState('');
  const [addons, setAddons] = useState<AddonOption[]>([]);
  const [newAddonName, setNewAddonName] = useState('');
  const [newAddonPrice, setNewAddonPrice] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [photoLabel, setPhotoLabel] = useState('Tap to upload dish photo');
  const [photoResults, setPhotoResults] = useState<PhotoSearchResult[]>([]);
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
  const [isSearchingPhotos, setIsSearchingPhotos] = useState(false);
  const [photoSearchError, setPhotoSearchError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setPhotoResults([]);
      setSelectedPhotoId(null);
      setPhotoSearchError('');
      setNewAddonName('');
      setNewAddonPrice('');
      if (editingItem) {
        setName(editingItem.name);
        setPrice(editingItem.price.toFixed(2));
        setCategory(editingItem.category);
        setDesc(editingItem.desc);
        setAddons(editingItem.addons || []);
        setPhotoPreview(editingItem.image);
        setPhotoLabel('Tap to change photo');
      } else {
        setName('');
        setPrice('');
        setCategory('Rice & Jollof');
        setDesc('');
        setAddons([]);
        setPhotoPreview('');
        setPhotoLabel('Tap to upload dish photo');
      }
    }
  }, [isOpen, editingItem]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedPhotoId(null);
    setPhotoLabel(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAutoFindPhoto = async () => {
    const query = name.trim();
    if (!query) {
      setPhotoSearchError('Enter a dish name first.');
      return;
    }

    setIsSearchingPhotos(true);
    setPhotoResults([]);
    setPhotoSearchError('');
    try {
      const response = await fetch(`/api/photos/search?q=${encodeURIComponent(query)}`);
      const result = await response.json() as PhotoSearchResult[] | { error?: string };
      if (!response.ok) {
        throw new Error(!Array.isArray(result) ? result.error : 'Photo search failed.');
      }
      const photos = Array.isArray(result) ? result : [];
      setPhotoResults(photos);
      if (photos.length === 0) setPhotoSearchError('No photos found. Try a different dish name.');
    } catch (cause) {
      setPhotoSearchError(cause instanceof Error ? cause.message : 'Could not search for photos.');
    } finally {
      setIsSearchingPhotos(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;
    const parsedPrice = parseFloat(price) || 45.0;

    const saved = await onSave({
      id: editingItem?.id,
      name: trimmedName,
      price: parsedPrice,
      category,
      desc: desc.trim(),
      image: photoPreview || undefined,
      addons,
    });
    if (saved !== false) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-charcoal/50 flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="meal-editor-title"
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

        <header className="flex items-center justify-between px-5 pt-2 pb-3 border-b border-light-outline-variant">
          <h2
            id="meal-editor-title"
            className="font-headline text-[20px] leading-[26px] tracking-[-0.15px] text-light-on-surface"
          >
            {editingItem ? 'Edit Dish' : 'Add New Dish'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dish editor"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-light-surface text-light-on-surface transition-transform duration-150 active:scale-95"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-4">
          <div>
            <span className="block font-label text-[12px] font-semibold text-light-on-surface mb-1.5">
              Meal Photo
            </span>
            <label className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-light-outline bg-light-surface px-4 py-4 cursor-pointer hover:bg-light-surface-container-low transition-colors">
              {photoPreview ? (
                <FoodImage
                  src={photoPreview}
                  alt="Dish photo preview"
                  className="h-20 w-20 rounded-xl object-cover"
                />
              ) : (
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-apricot text-light-on-primary-container">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    add_a_photo
                  </span>
                </span>
              )}
              <span className="font-body text-[12px] text-light-on-surface-variant text-center truncate max-w-full">
                {photoLabel}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="sr-only"
              />
            </label>
          </div>

          <div>
            <label
              htmlFor="dish-name-input"
              className="mb-1 block font-label text-[12px] font-semibold text-light-on-surface"
            >
              Dish Name
            </label>
            <div className="flex items-center gap-2">
              <input
                id="dish-name-input"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Assorted Fried Rice & Chicken"
                className="min-w-0 flex-1 rounded-xl border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-[14px] text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              />
              <button
                type="button"
                onClick={handleAutoFindPhoto}
                disabled={isSearchingPhotos || !name.trim()}
                className="shrink-0 rounded-full bg-light-primary px-3 py-2.5 font-label text-[11px] font-bold text-light-on-primary transition-transform duration-150 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSearchingPhotos ? 'Searching...' : 'Auto-Find Photo'}
              </button>
            </div>
            {(photoResults.length > 0 || photoSearchError) && (
              <div className="mt-3">
                {photoResults.length > 0 && (
                  <div className="grid grid-cols-3 gap-2" aria-label="Photo search results">
                    {photoResults.map((photo) => (
                      <button
                        key={photo.id}
                        type="button"
                        onClick={() => {
                          setPhotoPreview(photo.full);
                          setPhotoLabel('Photo selected from Unsplash');
                          setSelectedPhotoId(photo.id);
                        }}
                        aria-label={`Select ${photo.alt || 'food photo'}`}
                        aria-pressed={selectedPhotoId === photo.id}
                        className={`aspect-square overflow-hidden rounded-xl border-2 bg-light-surface transition-colors ${selectedPhotoId === photo.id ? 'border-light-primary' : 'border-transparent'}`}
                      >
                        <img
                          src={photo.thumb}
                          alt={photo.alt}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      </button>
                    ))}
                  </div>
                )}
                {photoSearchError && (
                  <p role="status" className="mt-2 font-body text-[12px] text-light-error">
                    {photoSearchError}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="dish-price-input"
                className="block font-label text-[12px] font-semibold text-light-on-surface mb-1"
              >
                Price (GHS)
              </label>
              <input
                id="dish-price-input"
                type="number"
                step="0.50"
                min="1"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="45.00"
                className="w-full rounded-xl border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-[14px] text-light-on-surface tabular-nums placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <div>
              <label
                htmlFor="dish-category-input"
                className="block font-label text-[12px] font-semibold text-light-on-surface mb-1"
              >
                Category
              </label>
              <select
                id="dish-category-input"
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                className="w-full rounded-xl border border-light-outline-variant bg-light-surface px-3 py-2.5 font-body text-[14px] text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="dish-desc-input"
              className="block font-label text-[12px] font-semibold text-light-on-surface mb-1"
            >
              Description
            </label>
            <textarea
              id="dish-desc-input"
              rows={2}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Short description shown to customers..."
              className="w-full rounded-xl border border-light-outline-variant bg-light-surface px-3.5 py-2 font-body text-[14px] text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary resize-none"
            />
          </div>

          <section className="space-y-2.5 border-t border-light-outline-variant pt-3" aria-label="Dish extras">
            <h3 className="font-title text-[14px] leading-[19px] font-bold text-light-on-surface">Add Extras</h3>
            {addons.map((addon, index) => (
              <div key={`${addon.name}-${index}`} className="flex items-center gap-2 rounded-xl bg-light-surface px-3 py-2.5">
                <span className="min-w-0 flex-1 truncate font-body text-[14px] text-light-on-surface">{addon.name}</span>
                <span className="font-label text-[12px] font-semibold text-light-on-surface-variant tabular-nums">+{`GHS ${addon.price.toFixed(2)}`}</span>
                <button type="button" onClick={() => setAddons((current) => current.filter((_, currentIndex) => currentIndex !== index))} aria-label={`Remove ${addon.name}`} className="inline-flex h-8 w-8 items-center justify-center rounded-full text-light-error transition-colors hover:bg-light-surface-container-low">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
                </button>
              </div>
            ))}
            <div className="grid grid-cols-[minmax(0,1fr)_92px_auto] items-center gap-2">
              <input value={newAddonName} onChange={(event) => setNewAddonName(event.target.value)} maxLength={60} placeholder="Extra name" aria-label="Extra name" className="min-w-0 rounded-xl border border-light-outline-variant bg-light-surface px-3 py-2.5 font-body text-[13px] text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary" />
              <input type="number" min="0" max="10000" step="0.5" value={newAddonPrice} onChange={(event) => setNewAddonPrice(event.target.value)} placeholder="Price" aria-label="Extra price in Ghana cedis" className="w-full rounded-xl border border-light-outline-variant bg-light-surface px-2 py-2.5 font-body text-[13px] tabular-nums text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary" />
              <button type="button" disabled={!newAddonName.trim() || newAddonPrice === ''} onClick={() => {
                const name = newAddonName.trim();
                const price = Number(newAddonPrice);
                if (!name || !Number.isFinite(price) || price < 0 || addons.some((addon) => addon.name.toLocaleLowerCase() === name.toLocaleLowerCase())) return;
                setAddons((current) => [...current, { name, price }]);
                setNewAddonName('');
                setNewAddonPrice('');
              }} className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-light-primary text-light-on-primary shadow-sm transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-50" aria-label="Add extra">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
              </button>
            </div>
          </section>

          <div className="pt-2 flex flex-col gap-2">
            <button
              type="submit"
              className="w-full rounded-full bg-light-primary px-5 py-3.5 text-light-on-primary shadow-sm flex items-center justify-center transition-transform duration-150 ease-out active:scale-[0.98]"
            >
              <span className="font-label text-[14px] font-bold">Save Dish</span>
            </button>

            {editingItem && onDelete && (
              <button
                type="button"
                onClick={() => {
                  onDelete(editingItem.id);
                  onClose();
                }}
                className="w-full rounded-full bg-light-surface px-5 py-2.5 text-light-error font-label text-[13px] font-semibold hover:bg-light-surface-container-low transition-colors"
              >
                Remove Dish
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
