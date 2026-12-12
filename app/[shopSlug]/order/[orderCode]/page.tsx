'use client';

import { useParams, useRouter } from 'next/navigation';
import { OrderTrackerView } from '../../../../src/components/OrderTrackerView';

export default function OrderPage() {
  const { shopSlug, orderCode } = useParams<{ shopSlug: string; orderCode: string }>();
  const router = useRouter();
  return <OrderTrackerView shopSlug={shopSlug} orderCode={orderCode} onBack={() => router.push(`/${encodeURIComponent(shopSlug)}`)} />;
}
