import { useEffect, useState } from 'react';
import { StorefrontView } from './components/StorefrontView';
import { VendorDashboardView } from './components/VendorDashboardView';
import { OrderTrackerView } from './components/OrderTrackerView';
import { VendorPinGate } from './components/VendorPinGate';
import { useKitchenStore } from './hooks/useKitchenStore';
import type { OrderRecord } from './types';

type Route = { view: 'storefront' | 'vendor' | 'tracker'; shopSlug: string; orderCode?: string };

function routeFromPath(pathname: string): Route {
  const parts = pathname.split('/').filter(Boolean);
  if (parts.length === 0) return { view: 'storefront', shopSlug: 'chopbox' };
  if (parts[1] === 'manage') return { view: 'vendor', shopSlug: parts[0] };
  if (parts[1] === 'order' && parts[2]) return { view: 'tracker', shopSlug: parts[0], orderCode: parts[2] };
  return { view: 'storefront', shopSlug: parts[0] };
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const result = await response.json() as { error?: string } & T;
  if (!response.ok) throw new Error(result.error || 'Request failed.');
  return result;
}

export default function App() {
  const [route, setRoute] = useState<Route>(() => routeFromPath(window.location.pathname));
  const [vendorUnlocked, setVendorUnlocked] = useState(false);
  const store = useKitchenStore(route.shopSlug);

  const navigate = (path: string) => {
    window.history.pushState({}, '', path);
    setRoute(routeFromPath(path));
    if (!path.endsWith('/manage')) setVendorUnlocked(false);
  };

  useEffect(() => {
    const onPopState = () => setRoute(routeFromPath(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (route.view !== 'vendor') return;
    let active = true;
    fetch('/api/shops/' + encodeURIComponent(route.shopSlug) + '/manage/summary', { credentials: 'same-origin' })
      .then((response) => { if (active && response.ok) { setVendorUnlocked(true); void store.refreshSummary(); } })
      .catch(() => undefined);
    return () => { active = false; };
  }, [route.view, route.shopSlug, store.refreshSummary]);

  const unlockVendor = async (pin: string) => {
    await postJson('/api/shops/' + encodeURIComponent(route.shopSlug) + '/manage/unlock', { pin });
    setVendorUnlocked(true);
    await store.refreshSummary();
  };

  const handleTrackOrder = (order: OrderRecord) => {
    navigate('/' + encodeURIComponent(route.shopSlug) + '/order/' + encodeURIComponent(order.id));
  };

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface">
      {route.view === 'storefront' ? (
        <StorefrontView
          shopName={store.shopName}
          logoUrl={store.logoUrl}
          menuItems={store.menuItems}
          shopOpen={store.shopOpen}
          special={store.special}
          cart={store.cart}
          onAddToCart={store.addToCart}
          onUpdateCartQty={store.updateCartItemQty}
          onPlaceOrder={store.placeOrder}
          onTrackOrder={handleTrackOrder}
        />
      ) : route.view === 'tracker' ? (
        <OrderTrackerView shopSlug={route.shopSlug} orderCode={route.orderCode || ''} onBack={() => navigate('/' + encodeURIComponent(route.shopSlug))} />
      ) : !vendorUnlocked ? (
        <VendorPinGate shopName={store.shopName} onUnlock={unlockVendor} onBack={() => navigate('/' + encodeURIComponent(route.shopSlug))} />
      ) : (
        <VendorDashboardView
          shopName={store.shopName}
          logoUrl={store.logoUrl}
          menuItems={store.menuItems}
          shopOpen={store.shopOpen}
          special={store.special}
          ordersCount={store.ordersCount}
          totalSales={store.totalSales}
          onSwitchToStorefront={() => navigate('/' + encodeURIComponent(route.shopSlug))}
          onToggleShopOpen={store.toggleShopOpen}
          onSaveSpecial={store.saveSpecial}
          onToggleItemStock={store.toggleItemStock}
          onSaveDish={store.saveDish}
          onDeleteDish={store.deleteDish}
          onRefresh={store.refreshSummary}
        />
      )}
      {store.error && <div role="alert" className="fixed bottom-3 left-3 right-3 z-[70] mx-auto max-w-md rounded-xl bg-light-surface-container-lowest px-4 py-3 font-body text-[13px] text-light-error shadow-[0_4px_16px_rgba(28,25,23,0.12)]">{store.error}<button type="button" onClick={store.clearError} aria-label="Dismiss message" className="float-right ml-3 font-bold text-light-on-surface">×</button></div>}
    </div>
  );
}
