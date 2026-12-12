import { useState, type FormEvent } from 'react';

interface VendorPinGateProps {
  shopName: string;
  onUnlock: (pin: string) => Promise<void>;
  onBack: () => void;
  error?: string;
}

export function VendorPinGate({ shopName, onUnlock, onBack, error }: VendorPinGateProps) {
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState('');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!/^\d{4}$/.test(pin)) { setLocalError('Enter your 4-digit vendor PIN.'); return; }
    setBusy(true);
    setLocalError('');
    try { await onUnlock(pin); } catch (cause) { setLocalError(cause instanceof Error ? cause.message : 'Could not unlock the dashboard.'); }
    finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen w-full max-w-md mx-auto bg-light-surface px-4 py-8 flex flex-col justify-center">
      <div className="rounded-2xl bg-light-surface-container-lowest p-5 shadow-[0_4px_16px_rgba(28,25,23,0.06)]">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-apricot text-light-on-primary-container">
          <span className="material-symbols-outlined" aria-hidden="true">storefront</span>
        </span>
        <h1 className="mt-4 font-headline text-[20px] leading-[26px] text-light-on-surface">Vendor dashboard</h1>
        <p className="mt-1 font-body text-[13px] text-light-on-surface-variant">Enter the {shopName} PIN to manage your kitchen.</p>
        <form onSubmit={submit} className="mt-5 flex flex-col gap-3">
          <label htmlFor="vendor-pin" className="font-label text-[12px] font-semibold text-light-on-surface">4-digit PIN</label>
          <input id="vendor-pin" value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" autoComplete="one-time-code" maxLength={4} className="w-full rounded-xl border border-light-outline-variant bg-light-surface px-3.5 py-3 text-center font-title text-[22px] tracking-[0.5em] text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary" />
          {(localError || error) && <p role="alert" className="font-body text-[12px] text-light-error">{localError || error}</p>}
          <button type="submit" disabled={busy || pin.length !== 4} className="w-full rounded-full bg-light-primary px-5 py-3.5 text-light-on-primary font-label text-[14px] font-bold disabled:opacity-50">{busy ? 'Checking…' : 'Open Dashboard'}</button>
          <button type="button" onClick={onBack} className="w-full rounded-full bg-light-surface px-5 py-3 font-label text-[13px] font-semibold text-light-on-surface">Back to Store</button>
        </form>
      </div>
    </div>
  );
}
