export type Category = 'Rice & Jollof' | 'Grills' | 'Burgers' | 'Drinks' | 'Sides';

export type CategoryFilter = 'All' | Category;

export interface AddonOption {
  name: string;
  price: number;
}

export interface ShopSpecial {
  enabled: boolean;
  title: string;
  minimumOrder: number;
  image: string;
}

export interface MenuItem {
  id: string;
  name: string;
  category: Category;
  price: number;
  image: string;
  desc: string;
  inStock: boolean;
  addons?: AddonOption[];
}

export interface CartItem {
  id: string;
  name: string;
  unitPrice: number;
  qty: number;
  addons: AddonOption[];
  addonKey: string;
}

export type PaymentMethod = 'momo' | 'cash';

export interface OrderRecord {
  id: string;
  databaseId?: string;
  customerName: string;
  customerPhone: string;
  deliveryArea: string;
  paymentMethod: PaymentMethod;
  items: CartItem[];
  total: number;
  freeDrinkIncluded: boolean;
  createdAt: string;
  orderStatus?: 'received' | 'preparing' | 'out_for_delivery' | 'delivered';
  paymentStatus?: 'pending' | 'paid' | 'failed';
  whatsappPhone?: string;
  vendorNotified?: boolean;
  notificationIssue?: string;
}

export type AppView = 'storefront' | 'vendor';
