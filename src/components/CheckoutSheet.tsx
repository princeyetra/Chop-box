import { useEffect, useState } from 'react';
import { formatGHS } from '../data/initialData';
import type { CartItem, OrderRecord, PaymentMethod } from '../types';

interface CheckoutSheetProps {
  isOpen: boolean;
  shopOpen: boolean;
  cart: CartItem[];
  onClose: () => void;
  onUpdateQty: (id: string, addonKey: string, delta: number) => void;
  onPlaceOrder: (details: {
    customerName: string;
    customerPhone: string;
    deliveryArea: string;
    paymentMethod: PaymentMethod;
  }) => Promise<OrderRecord>;
  onTrackOrder: (order: OrderRecord) => void;
}

export function CheckoutSheet({
  isOpen,
  shopOpen,
  cart,
  onClose,
  onUpdateQty,
  onPlaceOrder,
  onTrackOrder,
}: CheckoutSheetProps) {
  const [customerName, setCustomerName] = useState(() => {
    try { return JSON.parse(localStorage.getItem('chopbox_customer_v1') || '{}').customerName || ''; } catch { return ''; }
  });
  const [customerPhone, setCustomerPhone] = useState(() => {
    try { return JSON.parse(localStorage.getItem('chopbox_customer_v1') || '{}').customerPhone || ''; } catch { return ''; }
  });
  const [deliveryArea, setDeliveryArea] = useState(() => {
    try { return JSON.parse(localStorage.getItem('chopbox_customer_v1') || '{}').deliveryArea || ''; } catch { return ''; }
  });
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('momo');
  const [formError, setFormError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setConfirmedOrder(null);
      setFormError('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const totalItems = cart.reduce((sum, entry) => sum + entry.qty, 0);
  const totalAmount = cart.reduce((sum, entry) => sum + entry.unitPrice * entry.qty, 0);
  const itemLabel = totalItems === 1 ? '1 item' : `${totalItems} items`;

  const handleSubmitOrder = async () => {
    if (!shopOpen) {
      setFormError('ChopBox Kitchen is currently closed for orders.');
      return;
    }
    if (cart.length === 0) {
      setFormError('Add at least one meal to place an order.');
      return;
    }
    if (!customerName.trim() || !customerPhone.trim() || !deliveryArea.trim()) {
      setFormError('Please enter your name, phone number, and delivery landmark.');
      return;
    }
    setFormError('');
    setIsSubmitting(true);
    try {
      const order = await onPlaceOrder({ customerName, customerPhone, deliveryArea, paymentMethod });
      setConfirmedOrder(order);
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : 'Could not place your order. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-charcoal/50 flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !confirmedOrder) onClose();
      }}
    >
      <div className="sheet-animate w-full max-w-md rounded-t-3xl bg-light-surface-container-lowest text-light-on-surface shadow-[0_-8px_32px_rgba(28,25,23,0.18)] max-h-[92vh] flex flex-col overflow-hidden">
        <div className="flex justify-center pt-3 pb-1">
          <span
            className="h-1 w-10 rounded-full bg-light-surface-container"
            aria-hidden="true"
          />
        </div>

        <header className="flex items-center justify-between px-5 pt-2 pb-3 border-b border-light-outline-variant">
          <h2
            id="checkout-sheet-title"
            className="font-headline text-[20px] leading-[26px] tracking-[-0.15px] text-light-on-surface"
          >
            Checkout
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-light-surface text-light-on-surface transition-transform duration-150 active:scale-95"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        {confirmedOrder ? (
          <div role="status" aria-live="polite" className="px-5 py-8 text-center flex flex-col items-center gap-3">
            <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-status-open-container text-on-status-open-container">
              <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
                check_circle
              </span>
            </div>
            <h3 className="font-headline text-[20px] leading-[26px] text-light-on-surface">
              Order Confirmed!
            </h3>
            <p className="font-body text-[14px] leading-[20px] text-light-on-surface-variant max-w-xs text-pretty">
              Order <button type="button" onClick={() => onTrackOrder(confirmedOrder)} aria-label={`Track order ${confirmedOrder.id}`} className="text-inherit decoration-transparent focus-visible:underline">{confirmedOrder.id}</button> confirmed for {confirmedOrder.customerName}. ChopBox
              Kitchen is firing up your meal—estimated delivery in 25–35 mins.
            </p>
            <button
              type="button"
              onClick={() => onTrackOrder(confirmedOrder)}
              className="mt-2 rounded-full bg-light-primary px-6 py-3 text-light-on-primary font-label text-[14px] font-bold transition-transform duration-150 active:scale-[0.98]"
            >
              Track Order
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-light-surface-container-low px-6 py-3 text-light-on-surface font-label text-[14px] font-bold transition-transform duration-150 active:scale-[0.98]"
            >
              Back to Menu
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-y-auto px-5 py-4 space-y-4">
              {!shopOpen && (
                <div className="rounded-xl bg-light-surface-container-low px-3.5 py-2.5 text-[13px] font-medium text-light-on-surface">
                  Kitchen is currently paused. Re-open the shop in Vendor view to place new
                  orders.
                </div>
              )}

              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="customer-name"
                    className="block font-label text-[12px] font-semibold text-light-on-surface mb-1"
                  >
                    Customer Name
                  </label>
                  <input
                    id="customer-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Kwame Mensah"
                    className="w-full rounded-xl border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-[14px] text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="customer-phone"
                    className="block font-label text-[12px] font-semibold text-light-on-surface mb-1"
                  >
                    Phone Number
                  </label>
                  <input
                    id="customer-phone"
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="024 555 0192"
                    className="w-full rounded-xl border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-[14px] text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="delivery-area"
                    className="block font-label text-[12px] font-semibold text-light-on-surface mb-1"
                  >
                    Delivery Area / Landmark
                  </label>
                  <input
                    id="delivery-area"
                    type="text"
                    value={deliveryArea}
                    onChange={(e) => setDeliveryArea(e.target.value)}
                    placeholder="Osu Oxford Street, near Papaye"
                    className="w-full rounded-xl border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-[14px] text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <span className="block font-label text-[12px] font-semibold text-light-on-surface">
                  Payment Method
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    aria-pressed={paymentMethod === 'momo'}
                    onClick={() => setPaymentMethod('momo')}
                    className={`rounded-xl border px-3 py-2.5 flex items-center justify-center gap-1.5 min-h-[44px] transition-colors ${
                      paymentMethod === 'momo'
                        ? 'border-light-primary bg-light-primary-container text-light-on-primary-container font-bold'
                        : 'border-light-outline-variant bg-light-surface text-light-on-surface-variant font-semibold'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      smartphone
                    </span>
                    <span className="font-label text-[12px] leading-[16px]">
                      Mobile Money
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={paymentMethod === 'cash'}
                    onClick={() => setPaymentMethod('cash')}
                    className={`rounded-xl border px-3 py-2.5 flex items-center justify-center gap-1.5 min-h-[44px] transition-colors ${
                      paymentMethod === 'cash'
                        ? 'border-light-primary bg-light-primary-container text-light-on-primary-container font-bold'
                        : 'border-light-outline-variant bg-light-surface text-light-on-surface-variant font-semibold'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      payments
                    </span>
                    <span className="font-label text-[12px] leading-[16px]">
                      Cash on Delivery
                    </span>
                  </button>
                </div>
              </div>

              <div className="rounded-2xl bg-light-surface p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-title text-[14px] font-bold text-light-on-surface">
                    Order Summary
                  </h3>
                  <span className="font-label text-[12px] text-light-on-surface-variant tabular-nums">
                    {itemLabel}
                  </span>
                </div>

                {cart.length === 0 ? (
                  <p className="font-body text-[13px] text-light-on-surface-variant py-2">
                    Your cart is empty. Add meals from the menu to continue.
                  </p>
                ) : (
                  <ul className="space-y-2.5 divide-y divide-light-outline-variant">
                    {cart.map((entry) => {
                      const addonText =
                        entry.addons.length > 0
                          ? ` (${entry.addons.map((a) => a.name).join(', ')})`
                          : '';
                      return (
                        <li
                          key={`${entry.id}::${entry.addonKey}`}
                          className="pt-2.5 first:pt-0 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="font-body text-[13px] leading-[18px] text-light-on-surface">
                              {entry.name}
                              {addonText}
                            </p>
                            <div className="mt-1 inline-flex items-center gap-2">
                              <button
                                type="button"
                                aria-label={`Remove one ${entry.name}`}
                                onClick={() => onUpdateQty(entry.id, entry.addonKey, -1)}
                                className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-light-surface-container-lowest text-light-on-surface shadow-xs"
                              >
                                <span
                                  className="material-symbols-outlined text-[14px]"
                                  aria-hidden="true"
                                >
                                  remove
                                </span>
                              </button>
                              <span className="font-label text-[12px] font-semibold tabular-nums">
                                {entry.qty}
                              </span>
                              <button
                                type="button"
                                aria-label={`Add one ${entry.name}`}
                                onClick={() => onUpdateQty(entry.id, entry.addonKey, 1)}
                                className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-light-surface-container-lowest text-light-on-surface shadow-xs"
                              >
                                <span
                                  className="material-symbols-outlined text-[14px]"
                                  aria-hidden="true"
                                >
                                  add
                                </span>
                              </button>
                            </div>
                          </div>
                          <span className="font-label text-[12px] font-semibold text-light-on-surface tabular-nums shrink-0">
                            {formatGHS(entry.unitPrice * entry.qty)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant">
                  <span className="font-title text-[14px] font-bold text-light-on-surface">
                    Total
                  </span>
                  <span className="font-title text-[16px] font-bold text-light-on-surface tabular-nums">
                    {formatGHS(totalAmount)}
                  </span>
                </div>
              </div>

              {formError && (
                <p
                  role="alert"
                  className="font-body text-[12px] font-medium text-light-error"
                >
                  {formError}
                </p>
              )}
            </div>

            <div className="border-t border-light-outline-variant bg-light-surface-container-lowest px-5 py-4">
              <button
                type="button"
                onClick={handleSubmitOrder}
                disabled={cart.length === 0 || !shopOpen || isSubmitting}
                className="w-full rounded-full bg-light-primary px-5 py-3.5 text-light-on-primary shadow-sm flex items-center justify-center gap-2 transition-transform duration-150 ease-out active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="font-label text-[14px] leading-[20px] font-bold tabular-nums">
                  {isSubmitting ? 'Processing Order…' : `Place Order • ${formatGHS(totalAmount)}`}
                </span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
