'use client';

import { useParams, useRouter } from 'next/navigation';
import { StorefrontView } from '../../src/components/StorefrontView';
import { useKitchenStore } from '../../src/hooks/useKitchenStore';

export default function ShopPage() {
  const { shopSlug } = useParams<{ shopSlug: string }>();
  const router = useRouter();
  const store = useKitchenStore(shopSlug);
  return <StorefrontView shopName={store.shopName} logoUrl={store.logoUrl} menuItems={store.menuItems} shopOpen={store.shopOpen} special={store.special} cart={store.cart} onAddToCart={store.addToCart} onUpdateCartQty={store.updateCartItemQty} onPlaceOrder={store.placeOrder} onTrackOrder={(order) => router.push(`/${encodeURIComponent(shopSlug)}/order/${encodeURIComponent(order.id)}`)} />;
}
