import { useCallback, useEffect, useState } from 'react';
import { INITIAL_MENU_ITEMS } from '../data/initialData';
import type { AddonOption, CartItem, Category, MenuItem, OrderRecord, PaymentMethod, ShopSpecial } from '../types';

const CART_KEY = 'chopbox_cart_v2';
const CUSTOMER_KEY = 'chopbox_customer_v1';
const SHOP_SLUG = 'chopbox';

interface ShopState {
  shopName: string;
  logoUrl: string;
  menuItems: MenuItem[];
  shopOpen: boolean;
  special: ShopSpecial;
  cart: CartItem[];
  ordersCount: number;
  totalSales: number;
  recentOrders: OrderRecord[];
}

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json', ...init?.headers },
  });
  const result = await response.json().catch(() => ({})) as { error?: string } & T;
  if (!response.ok) throw new Error(result.error || 'Request failed (' + response.status + ').');
  return result;
}

function loadCart(): CartItem[] {
  try {
    const cart = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    return Array.isArray(cart) ? cart : [];
  } catch {
    return [];
  }
}

export function useKitchenStore(shopSlug = SHOP_SLUG) {
  const [cartRestored, setCartRestored] = useState(false);
  const [state, setState] = useState<ShopState>(() => ({
    menuItems: INITIAL_MENU_ITEMS,
    shopName: 'ChopBox Kitchen',
    logoUrl: '',
    shopOpen: true,
    special: { enabled: true, title: 'Jollof Combo Deals', minimumOrder: 100, image: '/images/jollof.jpg' },
    cart: [],
    ordersCount: 0,
    totalSales: 0,
    recentOrders: [],
  }));
  const [error, setError] = useState('');

  useEffect(() => {
    setState((prev) => ({ ...prev, cart: loadCart() }));
    setCartRestored(true);
  }, []);

  const refreshShop = useCallback(async () => {
    try {
      const result = await api<{ shop: { name: string; logoUrl: string | null; isOpen: boolean; special: ShopSpecial }; menuItems: MenuItem[] }>('/api/shops/' + encodeURIComponent(shopSlug));
      setState((prev) => ({
        ...prev,
        shopName: result.shop.name,
        logoUrl: result.shop.logoUrl || '',
        shopOpen: result.shop.isOpen,
        special: result.shop.special,
        menuItems: result.menuItems,
        cart: prev.cart.map((entry) => {
          const menuItem = result.menuItems.find((item) => item.id === entry.id);
          if (!menuItem) return entry;
          const extraTotal = entry.addons.reduce((sum, selected) => {
            const current = menuItem.addons?.find((addon) => addon.name === selected.name);
            return sum + (current?.price ?? selected.price);
          }, 0);
          return { ...entry, name: menuItem.name, unitPrice: menuItem.price + extraTotal };
        }),
      }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load the shop.');
    }
  }, [shopSlug]);

  const refreshSummary = useCallback(async () => {
    try {
      const result = await api<Pick<ShopState, 'ordersCount' | 'totalSales' | 'recentOrders'>>(
        '/api/shops/' + encodeURIComponent(shopSlug) + '/manage/summary',
      );
      setState((prev) => ({ ...prev, ...result }));
    } catch (cause) {
      if (!(cause instanceof Error && cause.message.includes('PIN'))) {
        setError(cause instanceof Error ? cause.message : 'Could not load dashboard data.');
      }
    }
  }, [shopSlug]);

  useEffect(() => {
    void refreshShop();
  }, [refreshShop]);

  useEffect(() => {
    if (!cartRestored) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
    } catch {
      // Ignore browser storage quota errors.
    }
  }, [state.cart, cartRestored]);

  const toggleShopOpen = useCallback(async () => {
    const next = !state.shopOpen;
    try {
      await api('/api/shops/' + encodeURIComponent(shopSlug) + '/manage/status', {
        method: 'PATCH',
        body: JSON.stringify({ isOpen: next }),
      });
      setState((prev) => ({ ...prev, shopOpen: next }));
      setError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update shop status.');
    }
  }, [shopSlug, state.shopOpen]);

  const saveSpecial = useCallback(async (changes: Partial<ShopSpecial>) => {
    try {
      const result = await api<{ special: ShopSpecial }>(
        '/api/shops/' + encodeURIComponent(shopSlug) + '/manage/special',
        { method: 'PATCH', body: JSON.stringify(changes) },
      );
      setState((prev) => ({ ...prev, special: result.special }));
      setError('');
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update today’s special.');
      return false;
    }
  }, [shopSlug]);

  const toggleItemStock = useCallback(async (id: string) => {
    const item = state.menuItems.find((menuItem) => menuItem.id === id);
    if (!item) return;
    try {
      const result = await api<{ item: MenuItem }>(
        '/api/shops/' + encodeURIComponent(shopSlug) + '/manage/menu/' + encodeURIComponent(id),
        { method: 'PATCH', body: JSON.stringify({ isAvailable: !item.inStock }) },
      );
      setState((prev) => ({ ...prev, menuItems: prev.menuItems.map((entry) => entry.id === id ? result.item : entry) }));
      setError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update availability.');
    }
  }, [shopSlug, state.menuItems]);

  const saveDish = useCallback(async (payload: {
    id?: string;
    name: string;
    price: number;
    category: Category;
    desc: string;
    image?: string;
    addons: AddonOption[];
  }) => {
    try {
      const result = payload.id
        ? await api<{ item: MenuItem }>('/api/shops/' + encodeURIComponent(shopSlug) + '/manage/menu/' + encodeURIComponent(payload.id), {
            method: 'PATCH', body: JSON.stringify(payload),
          })
        : await api<{ item: MenuItem }>('/api/shops/' + encodeURIComponent(shopSlug) + '/manage/menu', {
            method: 'POST', body: JSON.stringify(payload),
          });
      setState((prev) => ({
        ...prev,
        menuItems: payload.id
          ? prev.menuItems.map((item) => item.id === payload.id ? result.item : item)
          : [result.item, ...prev.menuItems],
      }));
      setError('');
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save this dish.');
      return false;
    }
  }, [shopSlug]);

  const deleteDish = useCallback(async (id: string) => {
    try {
      await api('/api/shops/' + encodeURIComponent(shopSlug) + '/manage/menu/' + encodeURIComponent(id), { method: 'DELETE' });
      setState((prev) => ({
        ...prev,
        menuItems: prev.menuItems.filter((item) => item.id !== id),
        cart: prev.cart.filter((entry) => entry.id !== id),
      }));
      setError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not remove this dish.');
    }
  }, [shopSlug]);

  const addToCart = useCallback((item: MenuItem, qty: number, addons: AddonOption[]) => {
    if (!item.inStock || !state.shopOpen) return;
    const unitPrice = item.price + addons.reduce((sum, addon) => sum + addon.price, 0);
    const addonKey = addons.map((addon) => addon.name).sort().join(',');
    setState((prev) => {
      const existing = prev.cart.find((entry) => entry.id === item.id && entry.addonKey === addonKey);
      if (existing) {
        return { ...prev, cart: prev.cart.map((entry) => entry === existing ? { ...entry, qty: entry.qty + qty } : entry) };
      }
      return { ...prev, cart: [...prev.cart, { id: item.id, name: item.name, unitPrice, qty, addons, addonKey }] };
    });
  }, [state.shopOpen]);

  const updateCartItemQty = useCallback((id: string, addonKey: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      cart: prev.cart.map((entry) => entry.id === id && entry.addonKey === addonKey ? { ...entry, qty: entry.qty + delta } : entry).filter((entry) => entry.qty > 0),
    }));
  }, []);

  const placeOrder = useCallback(async (details: {
    customerName: string;
    customerPhone: string;
    deliveryArea: string;
    paymentMethod: PaymentMethod;
  }): Promise<OrderRecord> => {
    if (!state.shopOpen) throw new Error('ChopBox Kitchen is currently closed for orders.');
    if (state.cart.length === 0) throw new Error('Add at least one meal to place an order.');

    const quote = await api<{ items: CartItem[]; total: number }>('/api/orders/quote', {
      method: 'POST',
      body: JSON.stringify({
        shopSlug,
        items: state.cart.map(({ id, qty, addons }) => ({ id, qty, addons: addons.map((addon) => ({ name: addon.name })) })),
      }),
    });
    const localTotal = state.cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
    const quoteChanged = quote.total !== localTotal
      || quote.items.length !== state.cart.length
      || quote.items.some((item) => {
        const local = state.cart.find((entry) => entry.id === item.id && entry.addonKey === item.addonKey);
        return !local || item.unitPrice !== local.unitPrice || item.name !== local.name;
      });
    if (quoteChanged) {
      setState((prev) => ({ ...prev, cart: quote.items }));
      throw new Error('Menu prices or availability changed. Your cart has been updated; review it and place your order again.');
    }

    let paymentReference: string | undefined;
    if (details.paymentMethod === 'momo') {
      const { default: Paystack } = await import('@paystack/inline-js');
      const initialized = await api<{ access_code: string; reference: string; amount: number }>('/api/payments/initialize', {
        method: 'POST',
        body: JSON.stringify({
          shopSlug,
          customerName: details.customerName,
          customerPhone: details.customerPhone,
          deliveryArea: details.deliveryArea,
          items: state.cart.map(({ id, qty, addons }) => ({ id, qty, addons: addons.map((addon) => ({ name: addon.name })) })),
        }),
      });
      if (initialized.amount !== quote.total) {
        await refreshShop();
        throw new Error('Menu prices changed while checking out. Review your cart and try again.');
      }
      paymentReference = await new Promise<string>((resolve, reject) => {
        try {
          new Paystack().resumeTransaction(initialized.access_code, {
            onSuccess: (transaction) => {
              const reference = transaction.reference || transaction.trxref;
              if (reference && reference === initialized.reference) resolve(reference);
              else reject(new Error('Paystack did not return a payment reference.'));
            },
            onCancel: () => reject(new Error('Mobile Money payment was cancelled.')),
            onError: (cause) => reject(new Error(cause.message || 'Mobile Money checkout could not start.')),
          });
        } catch (cause) {
          reject(cause instanceof Error ? cause : new Error('Mobile Money checkout could not start.'));
        }
      });
    }

    const result = await api<{ order: OrderRecord; telegramNotified?: boolean; telegramNotificationError?: string }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify({
        shopSlug,
        customerName: details.customerName,
        customerPhone: details.customerPhone,
        deliveryArea: details.deliveryArea,
        paymentMethod: details.paymentMethod === 'cash' ? 'cod' : 'momo',
        paymentReference,
        items: state.cart.map(({ id, qty, addons }) => ({ id, qty, addons: addons.map((addon) => ({ name: addon.name })) })),
      }),
    });
    try {
      localStorage.setItem(CUSTOMER_KEY, JSON.stringify({
        customerName: details.customerName.trim(),
        customerPhone: details.customerPhone.trim(),
        deliveryArea: details.deliveryArea.trim(),
      }));
    } catch {
      // Customer details are only a convenience; order placement has already succeeded.
    }
    const confirmedOrder: OrderRecord = {
      ...result.order,
      vendorNotified: result.telegramNotified,
      notificationIssue: result.telegramNotificationError,
    };
    setState((prev) => ({ ...prev, cart: [], recentOrders: [confirmedOrder, ...prev.recentOrders].slice(0, 10) }));
    setError('');
    return confirmedOrder;
  }, [shopSlug, state.cart, state.shopOpen, refreshShop]);

  return {
    ...state,
    error,
    clearError: () => setError(''),
    refreshShop,
    refreshSummary,
    toggleShopOpen,
    saveSpecial,
    toggleItemStock,
    saveDish,
    deleteDish,
    addToCart,
    updateCartItemQty,
    placeOrder,
  };
}
