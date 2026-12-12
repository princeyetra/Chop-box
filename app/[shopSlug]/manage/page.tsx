'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { VendorDashboardView } from '../../../src/components/VendorDashboardView';
import { VendorPinGate } from '../../../src/components/VendorPinGate';
import { useKitchenStore } from '../../../src/hooks/useKitchenStore';

export default function ManagePage() {
  const { shopSlug } = useParams<{ shopSlug: string }>();
  const router = useRouter();
  const store = useKitchenStore(shopSlug);
  const [unlocked, setUnlocked] = useState(false);
  useEffect(() => {
    let active = true;
    fetch(`/api/shops/${encodeURIComponent(shopSlug)}/manage/summary`, { credentials: 'same-origin' })
      .then((response) => { if (active && response.ok) { setUnlocked(true); void store.refreshSummary(); } })
      .catch(() => undefined);
    return () => { active = false; };
  }, [shopSlug, store.refreshSummary]);
  const unlock = async (pin: string) => {
    const response = await fetch(`/api/shops/${encodeURIComponent(shopSlug)}/manage/unlock`, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ pin }) });
    const result = await response.json() as { error?: string };
    if (!response.ok) throw new Error(result.error || 'Could not verify the vendor PIN.');
    setUnlocked(true);
    await store.refreshSummary();
  };
  return unlocked
    ? <VendorDashboardView shopName={store.shopName} logoUrl={store.logoUrl} menuItems={store.menuItems} shopOpen={store.shopOpen} special={store.special} ordersCount={store.ordersCount} totalSales={store.totalSales} onSwitchToStorefront={() => router.push(`/${encodeURIComponent(shopSlug)}`)} onToggleShopOpen={store.toggleShopOpen} onSaveSpecial={store.saveSpecial} onToggleItemStock={store.toggleItemStock} onSaveDish={store.saveDish} onDeleteDish={store.deleteDish} onRefresh={store.refreshSummary} />
    : <VendorPinGate shopName={store.shopName} onUnlock={unlock} onBack={() => router.push(`/${encodeURIComponent(shopSlug)}`)} />;
}
