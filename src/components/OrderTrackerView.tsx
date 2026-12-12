import { useEffect, useState } from 'react';
import { formatGHS } from '../data/initialData';
import type { OrderRecord } from '../types';

interface TrackedOrder extends OrderRecord {
  shopName: string;
  whatsappPhone: string;
}

interface OrderTrackerViewProps {
  shopSlug: string;
  orderCode: string;
  onBack: () => void;
}

const STEPS: { key: NonNullable<OrderRecord['orderStatus']>; label: string; detail: string; icon: string }[] = [
  { key: 'received', label: 'Order received', detail: 'The kitchen has your order.', icon: 'receipt_long' },
  { key: 'preparing', label: 'Preparing your meal', detail: 'Fresh food is being made for you.', icon: 'skillet' },
  { key: 'out_for_delivery', label: 'On the way', detail: 'Your order is with the delivery driver.', icon: 'delivery_dining' },
  { key: 'delivered', label: 'Delivered', detail: 'Enjoy your meal!', icon: 'check_circle' },
];

export function OrderTrackerView({ shopSlug, orderCode, onBack }: OrderTrackerViewProps) {
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const response = await fetch('/api/orders/' + encodeURIComponent(orderCode));
        const payload = await response.json() as { order?: TrackedOrder; error?: string };
        if (!response.ok || !payload.order) throw new Error(payload.error || 'Could not load this order.');
        if (active) { setOrder(payload.order); setError(''); }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not load this order.');
      }
    };
    void refresh();
    const timer = window.setInterval(() => { void refresh(); }, 8000);
    return () => { active = false; window.clearInterval(timer); };
  }, [orderCode]);

  const statusIndex = Math.max(0, STEPS.findIndex((step) => step.key === order?.orderStatus));
  const supportUrl = order?.whatsappPhone
    ? 'https://wa.me/' + order.whatsappPhone.replace(/\D/g, '') + '?text=' + encodeURIComponent('Hi ' + (order.shopName || 'ChopBox Kitchen') + ', I need help with order ' + orderCode + '.')
    : '';

  return (
    <div className="min-h-screen w-full max-w-md mx-auto bg-light-surface flex flex-col pb-8">
      <header className="sticky top-0 z-20 bg-light-surface/95 backdrop-blur-sm px-4 pt-4 pb-3 flex items-center gap-3">
        <button type="button" onClick={onBack} aria-label="Back to menu" className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-light-surface-container-lowest text-light-on-surface shadow-sm">
          <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>
        </button>
        <div>
          <p className="font-headline text-[20px] leading-[26px] text-light-on-surface">Order status</p>
          <p className="font-label text-[12px] font-semibold text-light-on-surface-variant">{orderCode}</p>
        </div>
      </header>

      <main className="flex flex-col gap-4 px-4">
        {error && !order && <p role="alert" className="rounded-2xl bg-light-surface-container-low px-4 py-3 font-body text-[13px] text-light-error">{error}</p>}
        <section className="rounded-2xl bg-light-surface-container-lowest p-5 shadow-[0_4px_16px_rgba(28,25,23,0.06)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-title text-[14px] font-bold text-light-on-surface">{order?.shopName || 'ChopBox Kitchen'}</p>
              <p className="mt-1 font-body text-[12px] text-light-on-surface-variant">{order ? 'We’ll keep this page updated.' : 'Loading your latest order status…'}</p>
            </div>
            <span className="rounded-full bg-status-open-container px-3 py-1 font-label text-[11px] font-bold text-on-status-open-container">{order?.orderStatus?.replaceAll('_', ' ') || 'Loading'}</span>
          </div>

          <ol className="mt-6 space-y-5">
            {STEPS.map((step, index) => {
              const complete = index <= statusIndex;
              const current = index === statusIndex;
              return (
                <li key={step.key} className="relative flex items-start gap-3">
                  {index < STEPS.length - 1 && <span className={'absolute left-5 top-10 h-8 w-0.5 ' + (index < statusIndex ? 'bg-status-open' : 'bg-light-outline-variant')} aria-hidden="true" />}
                  <span className={'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full ' + (complete ? 'bg-status-open-container text-on-status-open-container' : 'bg-light-surface-container text-light-on-surface-variant')}>
                    <span className="material-symbols-outlined" aria-hidden="true">{step.icon}</span>
                  </span>
                  <div className="pt-0.5">
                    <p className={'font-title text-[14px] font-bold ' + (complete ? 'text-light-on-surface' : 'text-light-on-surface-variant')}>{step.label}{current ? ' · Current' : ''}</p>
                    <p className="mt-0.5 font-body text-[12px] text-light-on-surface-variant">{step.detail}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        {order && (
          <>
            <section className="rounded-2xl bg-light-surface-container-lowest p-4 shadow-[0_4px_16px_rgba(28,25,23,0.06)]">
              <h2 className="font-title text-[14px] font-bold text-light-on-surface">Delivery details</h2>
              <p className="mt-2 font-body text-[13px] text-light-on-surface">{order.customerName}</p>
              <p className="font-body text-[13px] text-light-on-surface-variant">{order.customerPhone}</p>
              <p className="mt-1 font-body text-[13px] text-light-on-surface-variant">{order.deliveryArea}</p>
            </section>

            <section className="rounded-2xl bg-light-surface-container-lowest p-4 shadow-[0_4px_16px_rgba(28,25,23,0.06)]">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-title text-[14px] font-bold text-light-on-surface">Your receipt</h2>
                <span className="font-label text-[12px] font-semibold text-light-on-surface-variant">{order.paymentMethod === 'momo' ? 'Mobile Money' : 'Cash on Delivery'}</span>
              </div>
              <ul className="mt-3 space-y-2 border-b border-light-outline-variant pb-3">
                {order.items.map((item, index) => (
                  <li key={item.id + '-' + index} className="flex justify-between gap-3 font-body text-[12px] text-light-on-surface">
                    <span>{item.qty} × {item.name}{item.addons.length ? ' (' + item.addons.map((addon) => addon.name).join(', ') + ')' : ''}</span>
                    <span className="shrink-0 tabular-nums">{formatGHS(item.unitPrice * item.qty)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex justify-between font-title text-[14px] font-bold text-light-on-surface">
                <span>Total</span><span className="tabular-nums">{formatGHS(order.total)}</span>
              </div>
            </section>

            {supportUrl && <a href={supportUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-light-primary px-5 py-3 font-label text-[14px] font-bold text-light-on-primary shadow-sm">
              <span className="material-symbols-outlined" aria-hidden="true">chat</span> WhatsApp Support
            </a>}
          </>
        )}
      </main>
    </div>
  );
}
