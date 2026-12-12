import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import type { ShopSpecial } from '../types';
import { FoodImage } from './FoodImage';

interface SpecialEditorSheetProps {
  special: ShopSpecial;
  isOpen: boolean;
  onClose: () => void;
  onSave: (changes: Partial<ShopSpecial>) => boolean | Promise<boolean>;
}

interface PhotoSearchResult {
  id: string;
  thumb: string;
  full: string;
  alt: string;
}

export function SpecialEditorSheet({ special, isOpen, onClose, onSave }: SpecialEditorSheetProps) {
  const [title, setTitle] = useState(special.title);
  const [minimumOrder, setMinimumOrder] = useState(String(special.minimumOrder));
  const [image, setImage] = useState(special.image);
  const [photos, setPhotos] = useState<PhotoSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setTitle(special.title);
    setMinimumOrder(String(special.minimumOrder));
    setImage(special.image);
    setPhotos([]);
    setError('');
  }, [isOpen, special]);

  if (!isOpen) return null;

  const handleImageFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('Choose an image smaller than 5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === 'string') setImage(reader.result); };
    reader.readAsDataURL(file);
  };

  const searchPhoto = async () => {
    const query = title.trim();
    if (!query) { setError('Enter a special title before searching for a photo.'); return; }
    setSearching(true);
    setError('');
    try {
      const response = await fetch(`/api/photos/search?q=${encodeURIComponent(query)}`);
      const result = await response.json() as PhotoSearchResult[] | { error?: string };
      if (!response.ok) throw new Error(!Array.isArray(result) ? result.error : 'Photo search failed.');
      const results = Array.isArray(result) ? result : [];
      setPhotos(results);
      if (!results.length) setError('No photos found. Try another title.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not search for photos.');
    } finally { setSearching(false); }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const parsedMinimum = Number(minimumOrder);
    if (!title.trim()) { setError('Enter a title for the special.'); return; }
    if (!Number.isFinite(parsedMinimum) || parsedMinimum < 0) { setError('Enter a valid minimum order amount.'); return; }
    setSaving(true);
    const saved = await onSave({ title: title.trim(), minimumOrder: parsedMinimum, image });
    setSaving(false);
    if (saved) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/50" role="dialog" aria-modal="true" aria-labelledby="special-editor-title" onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="sheet-animate flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-light-surface-container-lowest text-light-on-surface shadow-[0_-8px_32px_rgba(28,25,23,0.18)]">
        <div className="flex justify-center pt-3 pb-1"><span className="h-1 w-10 rounded-full bg-light-surface-container" aria-hidden="true" /></div>
        <header className="flex items-center justify-between border-b border-light-outline-variant px-5 pt-2 pb-3">
          <h2 id="special-editor-title" className="font-headline text-[20px] leading-[26px] tracking-[-0.15px]">Edit Today&apos;s Special</h2>
          <button type="button" onClick={onClose} aria-label="Close special editor" className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-light-surface"><span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span></button>
        </header>
        <form onSubmit={submit} className="space-y-4 overflow-y-auto px-5 py-4">
          <div className="flex items-center gap-3 rounded-2xl bg-light-surface p-3">
            <FoodImage src={image} alt="Special preview" className="h-16 w-16 rounded-xl object-cover" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <label className="cursor-pointer font-label text-[12px] font-semibold text-light-on-surface">Change special photo<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={handleImageFile} className="sr-only" /></label>
              <button type="button" onClick={searchPhoto} disabled={searching} className="self-start rounded-full bg-apricot px-3 py-1.5 font-label text-[11px] font-bold text-light-on-primary-container disabled:opacity-50">{searching ? 'Searching...' : 'Auto-Find Photo'}</button>
            </div>
          </div>
          {photos.length > 0 && <div className="grid grid-cols-3 gap-2" aria-label="Special photo search results">{photos.map((photo) => <button key={photo.id} type="button" aria-label={`Use ${photo.alt || 'food photo'}`} onClick={() => setImage(photo.full)} className={`aspect-square overflow-hidden rounded-xl border-2 ${image === photo.full ? 'border-light-primary' : 'border-transparent'}`}><img src={photo.thumb} alt={photo.alt} className="h-full w-full object-cover" loading="lazy" /></button>)}</div>}
          <div>
            <label htmlFor="special-title" className="mb-1 block font-label text-[12px] font-semibold">Special Title</label>
            <input id="special-title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={80} required className="w-full rounded-xl border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-[14px] focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary" />
          </div>
          <div>
            <label htmlFor="special-minimum" className="mb-1 block font-label text-[12px] font-semibold">Free Drink Minimum (GHS)</label>
            <input id="special-minimum" type="number" min="0" max="100000" step="0.5" value={minimumOrder} onChange={(event) => setMinimumOrder(event.target.value)} required className="w-full rounded-xl border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-[14px] tabular-nums focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary" />
            <p className="mt-1 font-body text-[12px] text-light-on-surface-variant">Set to 0 to include a free drink with every order.</p>
          </div>
          <p className="rounded-xl bg-apricot px-3.5 py-3 font-body text-[13px] text-light-on-primary-container">Free drink on orders above GHS {Number(minimumOrder || 0).toFixed(2)}</p>
          {error && <p role="alert" className="font-body text-[12px] text-light-error">{error}</p>}
          <button type="submit" disabled={saving} className="w-full rounded-full bg-light-primary px-5 py-3.5 font-label text-[14px] font-bold text-light-on-primary shadow-sm transition-transform active:scale-[0.98] disabled:opacity-50">{saving ? 'Saving...' : 'Save Special'}</button>
        </form>
      </div>
    </div>
  );
}
