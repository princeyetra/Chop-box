import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import dotenv from 'dotenv';
import next from 'next';
import { getSupabaseAdmin } from './lib/supabase';
import { sendVendorBackupSms } from './lib/sms';
import {
  answerCallbackQuery,
  editOrderMessage,
  formatOrderTicket,
  sendOrderAlert,
} from './lib/telegram';
import type { AddonOption, CartItem, Category, OrderRecord, PaymentMethod, ShopSpecial } from './src/types';

dotenv.config({ path: '.env.local' });
dotenv.config();

export const expressApiApp = express();
const app = expressApiApp;
const port = Number(process.env.PORT || 3000);
const cookieName = 'chopbox_manage';
const pinAttempts = new Map<string, { count: number; lockedUntil: number }>();
app.use(express.json({ limit: '8mb' }));

type DbShop = {
  id: string;
  slug: string;
  name: string;
  logo_url: string | null;
  is_open: boolean;
  telegram_chat_id: string;
  pin_code: string;
  whatsapp_phone: string | null;
  delivery_fee: number;
  special_is_active: boolean;
  special_title: string;
  special_minimum_order: number;
  special_image_url: string | null;
  sms_enabled: boolean;
  owner_phone: string | null;
};

type DbMenuItem = {
  id: string;
  shop_id: string;
  name: string;
  description: string | null;
  price: number;
  category: string;
  image_url: string | null;
  addons: AddonOption[] | null;
  is_available: boolean;
};

function sendError(res: Response, error: unknown, fallback = 'Request failed.'): void {
  const message = error instanceof Error ? error.message : fallback;
  res.status(message.includes('not found') ? 404 : 400).json({ error: message || fallback });
}

async function getShop(slug: string): Promise<DbShop> {
  const { data, error } = await getSupabaseAdmin().from('shops').select('*').eq('slug', slug).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Shop not found.');
  return data as DbShop;
}

function mapMenuItem(item: DbMenuItem) {
  const legacyCategory = item.category.trim().toLowerCase();
  const category: Category = legacyCategory === 'drinks' || legacyCategory === 'drink'
    ? 'Drinks'
    : legacyCategory === 'sides' || legacyCategory === 'snacks' || legacyCategory === 'snack'
      ? 'Snacks'
      : 'Food';
  return {
    id: item.id,
    name: item.name,
    desc: item.description || '',
    price: Number(item.price),
    category,
    image: item.image_url || '',
    inStock: item.is_available,
    addons: Array.isArray(item.addons) ? item.addons : [],
  };
}

function mapShopSpecial(shop: DbShop): ShopSpecial {
  return {
    enabled: shop.special_is_active ?? true,
    title: shop.special_title || 'Jollof Combo Deals',
    minimumOrder: Number(shop.special_minimum_order ?? 100),
    image: shop.special_image_url || '/images/jollof.jpg',
  };
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function signingSecret(): string {
  const secret = process.env.MANAGE_SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error('Set SUPABASE_SERVICE_ROLE_KEY before enabling vendor access.');
  return secret;
}

function makeManageToken(slug: string, expires: number): string {
  const value = `${slug}.${expires}`;
  const signature = crypto.createHmac('sha256', signingSecret()).update(value).digest('hex');
  return `${value}.${signature}`;
}

function hasManageAccess(req: Request, slug: string): boolean {
  const cookieHeader = req.headers.cookie || '';
  const encoded = cookieHeader.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
  if (!encoded) return false;
  let token = '';
  try { token = decodeURIComponent(encoded); } catch { return false; }
  const [tokenSlug, expiresText, signature] = token.split('.');
  const expires = Number(expiresText);
  if (!tokenSlug || !signature || tokenSlug !== slug || !Number.isFinite(expires) || expires < Date.now()) return false;
  const expected = makeManageToken(tokenSlug, expires).split('.').at(-1) || '';
  return safeEqual(signature, expected);
}

function requireManage(req: Request, res: Response, next: NextFunction): void {
  const slug = String(req.params.slug || '');
  try {
    if (!hasManageAccess(req, slug)) {
      res.status(401).json({ error: 'Enter the vendor PIN to continue.' });
      return;
    }
    next();
  } catch (error) {
    sendError(res, error, 'Vendor access is not configured.');
  }
}

function requiredText(value: unknown, label: string, max = 200): string {
  if (typeof value !== 'string') throw new Error(`${label} is required.`);
  const result = value.trim();
  if (!result || result.length > max) throw new Error(`${label} is invalid.`);
  return result;
}

function normalizePaymentMethod(value: unknown): 'momo' | 'cod' {
  if (value === 'momo') return 'momo';
  if (value === 'cod' || value === 'cash') return 'cod';
  throw new Error('Choose Mobile Money or Cash on Delivery.');
}

type RequestedCartLine = { id: string; qty: number; addons?: { name: string }[] };

async function priceCart(shopId: string, requested: unknown, special: ShopSpecial): Promise<{ items: CartItem[]; total: number }> {
  if (!Array.isArray(requested) || requested.length === 0 || requested.length > 50) {
    throw new Error('Your cart is empty or contains too many items.');
  }
  const ids = [...new Set(requested.map((line) => (line as RequestedCartLine)?.id).filter((id): id is string => typeof id === 'string'))];
  if (!ids.length) throw new Error('Your cart could not be validated.');
  const { data, error } = await getSupabaseAdmin().from('menu_items').select('*').eq('shop_id', shopId).in('id', ids);
  if (error) throw error;
  const menu = new Map((data as DbMenuItem[]).map((item) => [item.id, item]));
  const items: CartItem[] = requested.map((raw) => {
    const line = raw as RequestedCartLine;
    const menuItem = menu.get(line.id);
    const qty = Number(line.qty);
    if (!menuItem || !menuItem.is_available) throw new Error('A meal in your cart is no longer available.');
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) throw new Error('Item quantity is invalid.');
    const requestedAddonNames = Array.isArray(line.addons) ? line.addons.map((a) => String(a.name)) : [];
    const availableAddons = Array.isArray(menuItem.addons) ? menuItem.addons : [];
    const addons = requestedAddonNames.map((name) => {
      const found = availableAddons.find((addon) => addon.name === name);
      if (!found) throw new Error(`The selected extra for ${menuItem.name} is no longer available.`);
      return found;
    });
    const addonKey = addons.map((a) => a.name).sort().join(',');
    const unitPrice = Number(menuItem.price) + addons.reduce((sum, addon) => sum + Number(addon.price), 0);
    return { id: menuItem.id, name: menuItem.name, unitPrice, qty, addons, addonKey };
  });
  const total = items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  if (special.enabled && total >= special.minimumOrder) {
    const { data: drink } = await getSupabaseAdmin().from('menu_items').select('*').eq('shop_id', shopId).eq('category', 'Drinks').eq('is_available', true).order('price').limit(1).maybeSingle();
    if (drink) {
      const freeDrink = drink as DbMenuItem;
      items.push({ id: freeDrink.id, name: freeDrink.name + ' (Complimentary)', unitPrice: 0, qty: 1, addons: [], addonKey: '' });
    }
  }
  return { items, total };
}

function orderCode(): string {
  return `CB-${crypto.randomInt(100000, 1000000)}`;
}

function mapOrder(row: Record<string, unknown>): OrderRecord {
  return {
    id: String(row.order_code),
    databaseId: String(row.id),
    customerName: String(row.customer_name),
    customerPhone: String(row.customer_phone),
    deliveryArea: String(row.delivery_landmark),
    paymentMethod: row.payment_method === 'momo' ? 'momo' : 'cash',
    items: (row.items as CartItem[]) || [],
    total: Number(row.total_amount),
    freeDrinkIncluded: Array.isArray(row.items) && (row.items as CartItem[]).some((item) => item.name.endsWith(' (Complimentary)')),
    createdAt: String(row.created_at),
    orderStatus: String(row.order_status || 'received') as OrderRecord['orderStatus'],
    paymentStatus: String(row.payment_status || 'pending') as OrderRecord['paymentStatus'],
  };
}

async function verifyPaystack(reference: string, amount: number): Promise<void> {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) throw new Error('Mobile Money payments are not configured yet.');
  const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { authorization: `Bearer ${secret}` },
  });
  const body = await response.json() as { status: boolean; message?: string; data?: { status: string; amount: number; currency: string; reference: string } };
  if (!response.ok || !body.status || !body.data || body.data.status !== 'success' || body.data.currency !== 'GHS' || body.data.amount !== Math.round(amount * 100) || body.data.reference !== reference) {
    throw new Error(body.message || 'Mobile Money payment could not be verified.');
  }
}

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.get('/api/shops/:slug', async (req, res) => {
  try {
    const shop = await getShop(req.params.slug);
    const { data, error } = await getSupabaseAdmin().from('menu_items').select('*').eq('shop_id', shop.id).order('name');
    if (error) throw error;
    res.json({
      shop: { id: shop.id, slug: shop.slug, name: shop.name, logoUrl: shop.logo_url, isOpen: shop.is_open, deliveryFee: Number(shop.delivery_fee), whatsappPhone: shop.whatsapp_phone, special: mapShopSpecial(shop) },
      menuItems: ((data || []) as DbMenuItem[]).map(mapMenuItem),
    });
  } catch (error) { sendError(res, error, 'Could not load this shop.'); }
});

app.post('/api/shops/:slug/manage/unlock', async (req, res) => {
  try {
    const address = req.ip || req.socket.remoteAddress || 'unknown';
    const attempt = pinAttempts.get(address);
    if (attempt && attempt.lockedUntil > Date.now()) {
      res.status(429).json({ error: 'Too many incorrect PIN attempts. Try again in 15 minutes.' });
      return;
    }
    const shop = await getShop(req.params.slug);
    if (typeof req.body.pin !== 'string' || !safeEqual(req.body.pin, shop.pin_code || '1234')) {
      const failures = attempt && attempt.lockedUntil <= Date.now() ? { count: 0, lockedUntil: 0 } : attempt || { count: 0, lockedUntil: 0 };
      failures.count += 1;
      if (failures.count >= 5) failures.lockedUntil = Date.now() + 15 * 60 * 1000;
      pinAttempts.set(address, failures);
      res.status(401).json({ error: 'That PIN is not correct.' });
      return;
    }
    pinAttempts.delete(address);
    const expires = Date.now() + 8 * 60 * 60 * 1000;
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    res.setHeader('Set-Cookie', `${cookieName}=${encodeURIComponent(makeManageToken(shop.slug, expires))}; Path=/api/shops/${encodeURIComponent(shop.slug)}/manage; HttpOnly; SameSite=Lax; Max-Age=28800${secure}`);
    res.json({ ok: true });
  } catch (error) { sendError(res, error, 'Could not verify the vendor PIN.'); }
});

app.post('/api/shops/:slug/manage/lock', (_req, res) => {
  res.setHeader('Set-Cookie', `${cookieName}=; Path=/api/shops; HttpOnly; SameSite=Lax; Max-Age=0`);
  res.json({ ok: true });
});

app.get('/api/shops/:slug/manage/summary', requireManage, async (req, res) => {
  try {
    const shop = await getShop(req.params.slug);
    const supabase = getSupabaseAdmin();
    const todayInAccra = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Accra', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    const startOfDay = new Date(`${todayInAccra}T00:00:00+00:00`).toISOString();
    const [{ data: todayRows, error: todayError }, { data: recentRows, error: recentError }] = await Promise.all([
      supabase.from('orders').select('total_amount,payment_status,payment_method').eq('shop_id', shop.id).gte('created_at', startOfDay),
      supabase.from('orders').select('*').eq('shop_id', shop.id).order('created_at', { ascending: false }).limit(10),
    ]);
    if (todayError) throw todayError;
    if (recentError) throw recentError;
    const rows = (todayRows || []) as { total_amount: number; payment_status: string; payment_method: string }[];
    res.json({ ordersCount: rows.length, totalSales: rows.filter((r) => r.payment_status === 'paid' || r.payment_method === 'cod').reduce((sum, r) => sum + Number(r.total_amount), 0), recentOrders: ((recentRows || []) as Record<string, unknown>[]).map(mapOrder) });
  } catch (error) { sendError(res, error, 'Could not load today’s dashboard data.'); }
});

app.patch('/api/shops/:slug/manage/status', requireManage, async (req, res) => {
  try {
    if (typeof req.body.isOpen !== 'boolean') throw new Error('Shop status is invalid.');
    const shop = await getShop(req.params.slug);
    const { error } = await getSupabaseAdmin().from('shops').update({ is_open: req.body.isOpen }).eq('id', shop.id);
    if (error) throw error;
    res.json({ isOpen: req.body.isOpen });
  } catch (error) { sendError(res, error, 'Could not update shop status.'); }
});

app.patch('/api/shops/:slug/manage/special', requireManage, async (req, res) => {
  try {
    const shop = await getShop(req.params.slug);
    const changes: Record<string, unknown> = {};
    if (req.body.enabled !== undefined) {
      if (typeof req.body.enabled !== 'boolean') throw new Error('Special status is invalid.');
      changes.special_is_active = req.body.enabled;
    }
    if (req.body.title !== undefined) changes.special_title = requiredText(req.body.title, 'Special title', 80);
    if (req.body.minimumOrder !== undefined) {
      const minimumOrder = Number(req.body.minimumOrder);
      if (!Number.isFinite(minimumOrder) || minimumOrder < 0 || minimumOrder > 100000) throw new Error('Enter a valid minimum order amount.');
      changes.special_minimum_order = minimumOrder;
    }
    if (req.body.image !== undefined) changes.special_image_url = await uploadMenuImage(shop, req.body.image);
    if (Object.keys(changes).length === 0) throw new Error('There are no special changes to save.');
    const { data, error } = await getSupabaseAdmin().from('shops').update(changes).eq('id', shop.id).select('*').single();
    if (error) throw error;
    res.json({ special: mapShopSpecial(data as DbShop) });
  } catch (error) { sendError(res, error, 'Could not update today’s special.'); }
});

async function uploadMenuImage(shop: DbShop, image: unknown): Promise<string | null> {
  if (typeof image !== 'string' || !image) return null;
  if (/^https:\/\//i.test(image)) return image;
  if (/^\/(?!\/)[a-z0-9/_-]+\.(?:png|jpe?g|webp|gif)$/i.test(image)) return image;
  const match = image.match(/^data:(image\/(?:png|jpeg|webp|gif));base64,([\s\S]+)$/i);
  if (!match) throw new Error('Choose a PNG, JPEG, WebP, or GIF image.');
  const buffer = Buffer.from(match[2], 'base64');
  if (!buffer.length || buffer.length > 5 * 1024 * 1024) throw new Error('Dish images must be smaller than 5 MB.');
  const ext = match[1].split('/')[1].replace('jpeg', 'jpg');
  const fileName = `${shop.id}/${crypto.randomUUID()}.${ext}`;
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.storage.from('menu-images').upload(fileName, buffer, { contentType: match[1], upsert: false });
  if (error) throw error;
  return supabase.storage.from('menu-images').getPublicUrl(fileName).data.publicUrl;
}

function normalizeAddons(value: unknown): AddonOption[] {
  if (!Array.isArray(value) || value.length > 20) throw new Error('Extras must be a list of up to 20 options.');
  const names = new Set<string>();
  return value.map((entry) => {
    const addon = entry as { name?: unknown; price?: unknown };
    const name = requiredText(addon?.name, 'Extra name', 60);
    const price = Number(addon?.price);
    if (!Number.isFinite(price) || price < 0 || price > 10000) throw new Error(`Enter a valid price for ${name}.`);
    const key = name.toLocaleLowerCase();
    if (names.has(key)) throw new Error('Extra names must be unique.');
    names.add(key);
    return { name, price };
  });
}

app.post('/api/shops/:slug/manage/menu', requireManage, async (req, res) => {
  try {
    const shop = await getShop(req.params.slug);
    const name = requiredText(req.body.name, 'Dish name');
    const category = requiredText(req.body.category, 'Category', 80);
    const price = Number(req.body.price);
    if (!Number.isFinite(price) || price <= 0) throw new Error('Enter a valid price.');
    const imageUrl = await uploadMenuImage(shop, req.body.image);
    const addons = req.body.addons === undefined ? [] : normalizeAddons(req.body.addons);
    const { data, error } = await getSupabaseAdmin().from('menu_items').insert({ shop_id: shop.id, name, description: typeof req.body.desc === 'string' ? req.body.desc.trim() : '', price, category, image_url: imageUrl, addons, is_available: true }).select('*').single();
    if (error) throw error;
    res.status(201).json({ item: mapMenuItem(data as DbMenuItem) });
  } catch (error) { sendError(res, error, 'Could not save this dish.'); }
});

app.patch('/api/shops/:slug/manage/menu/:id', requireManage, async (req, res) => {
  try {
    const shop = await getShop(req.params.slug);
    const id = requiredText(req.params.id, 'Dish ID', 80);
    const changes: Record<string, unknown> = {};
    if (typeof req.body.isAvailable === 'boolean') changes.is_available = req.body.isAvailable;
    if (req.body.name !== undefined) changes.name = requiredText(req.body.name, 'Dish name');
    if (req.body.category !== undefined) changes.category = requiredText(req.body.category, 'Category', 80);
    if (req.body.desc !== undefined) changes.description = String(req.body.desc).trim();
    if (req.body.price !== undefined) {
      const price = Number(req.body.price);
      if (!Number.isFinite(price) || price <= 0) throw new Error('Enter a valid price.');
      changes.price = price;
    }
    if (req.body.image !== undefined) changes.image_url = await uploadMenuImage(shop, req.body.image);
    if (req.body.addons !== undefined) changes.addons = normalizeAddons(req.body.addons);
    const { data, error } = await getSupabaseAdmin().from('menu_items').update(changes).eq('shop_id', shop.id).eq('id', id).select('*').maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('Dish not found.');
    res.json({ item: mapMenuItem(data as DbMenuItem) });
  } catch (error) { sendError(res, error, 'Could not update this dish.'); }
});

app.delete('/api/shops/:slug/manage/menu/:id', requireManage, async (req, res) => {
  try {
    const shop = await getShop(req.params.slug);
    const { error } = await getSupabaseAdmin().from('menu_items').delete().eq('shop_id', shop.id).eq('id', req.params.id);
    if (error) throw error;
    res.json({ ok: true });
  } catch (error) { sendError(res, error, 'Could not remove this dish.'); }
});

app.post('/api/payments/initialize', async (req, res) => {
  try {
    const shop = await getShop(requiredText(req.body.shopSlug, 'Shop'));
    if (!shop.is_open) throw new Error('This kitchen is currently closed.');
    const customerName = requiredText(req.body.customerName, 'Customer name');
    const customerPhone = requiredText(req.body.customerPhone, 'Phone number', 40);
    requiredText(req.body.deliveryArea, 'Delivery landmark');
    const suppliedEmail = typeof req.body.email === 'string' ? req.body.email.trim() : '';
    const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(suppliedEmail)
      ? suppliedEmail
      : `customer-${customerPhone.replace(/\D/g, '')}@example.com`;
    const { total } = await priceCart(shop.id, req.body.items, mapShopSpecial(shop));
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) throw new Error('Mobile Money payments are not configured yet.');
    const response = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: { authorization: `Bearer ${secret}`, 'content-type': 'application/json' },
      body: JSON.stringify({ email, amount: Math.round(total * 100), currency: 'GHS', channels: ['mobile_money'], metadata: { shop_slug: shop.slug, customer_name: customerName, customer_phone: customerPhone } }),
    });
    const result = await response.json() as { status: boolean; message?: string; data?: { access_code: string; reference: string } };
    if (!response.ok || !result.status || !result.data) throw new Error(result.message || 'Could not start Mobile Money checkout.');
    res.json({ ...result.data, amount: total });
  } catch (error) { sendError(res, error, 'Could not start Mobile Money checkout.'); }
});

app.post('/api/orders/quote', async (req, res) => {
  try {
    const shop = await getShop(requiredText(req.body.shopSlug, 'Shop'));
    if (!shop.is_open) throw new Error('This kitchen is currently closed.');
    const quote = await priceCart(shop.id, req.body.items, mapShopSpecial(shop));
    res.json({ ...quote, items: quote.items.filter((item) => !item.name.endsWith(' (Complimentary)')) });
  } catch (error) { sendError(res, error, 'Could not check your cart.'); }
});

app.post('/api/orders', async (req, res) => {
  try {
    const shop = await getShop(requiredText(req.body.shopSlug, 'Shop'));
    if (!shop.is_open) throw new Error('This kitchen is currently closed.');
    const customerName = requiredText(req.body.customerName, 'Customer name');
    const customerPhone = requiredText(req.body.customerPhone, 'Phone number', 40);
    const deliveryArea = requiredText(req.body.deliveryArea, 'Delivery landmark');
    const paymentMethod = normalizePaymentMethod(req.body.paymentMethod);
    const { items, total } = await priceCart(shop.id, req.body.items, mapShopSpecial(shop));
    const paymentReference = typeof req.body.paymentReference === 'string' ? req.body.paymentReference.trim() : null;
    if (paymentMethod === 'momo') {
      if (!paymentReference) throw new Error('Complete the Mobile Money payment first.');
      const { data: usedReference, error: referenceError } = await getSupabaseAdmin().from('orders').select('id').eq('payment_reference', paymentReference).maybeSingle();
      if (referenceError) throw referenceError;
      if (usedReference) throw new Error('That payment has already been used for an order.');
      await verifyPaystack(paymentReference, total);
    }
    const supabase = getSupabaseAdmin();
    let row: Record<string, unknown> | null = null;
    for (let attempt = 0; attempt < 4 && !row; attempt += 1) {
      const { data, error } = await supabase.from('orders').insert({ order_code: orderCode(), shop_id: shop.id, customer_name: customerName, customer_phone: customerPhone, delivery_landmark: deliveryArea, items, total_amount: total, payment_method: paymentMethod, payment_reference: paymentReference, payment_status: paymentMethod === 'momo' ? 'paid' : 'pending' }).select('*').single();
      if (!error) row = data as Record<string, unknown>;
      else if (error.code !== '23505' || attempt === 3) throw error;
    }
    if (!row) throw new Error('Could not create the order. Please try again.');
    const order = mapOrder(row);
    const publicOrder = { ...order, whatsappPhone: shop.whatsapp_phone || undefined };
    let telegramNotified = false;
    let telegramNotificationError: string | undefined;
    try {
      if (shop.telegram_chat_id && shop.telegram_chat_id !== 'CONFIGURE_TELEGRAM_CHAT_ID') {
        await sendOrderAlert(shop.telegram_chat_id, publicOrder);
        telegramNotified = true;
      } else {
        telegramNotificationError = 'Telegram chat is not configured for this shop.';
      }
    } catch (error) {
      console.error('Telegram order notification failed:', error);
      telegramNotificationError = error instanceof Error ? error.message : 'Telegram notification failed.';
    }
    if (shop.sms_enabled && shop.owner_phone) {
      const smsMessage = `New ${shop.name} Order #${String(row.order_code)}: GHS ${Number(row.total_amount).toFixed(2)} (${String(row.payment_method).toUpperCase()}) - ${String(row.delivery_landmark)}. Open Telegram to accept.`;
      // Await the provider request so Vercel doesn't freeze the function before
      // the backup alert is handed off. The helper catches its own failures, so
      // a failed SMS never affects the already-created order.
      await sendVendorBackupSms(shop.owner_phone, smsMessage);
    }
    res.status(201).json({ order: publicOrder, telegramNotified, telegramNotificationError });
  } catch (error) { sendError(res, error, 'Could not place your order.'); }
});

app.get('/api/orders/:orderCode', async (req, res) => {
  try {
    const { data, error } = await getSupabaseAdmin().from('orders').select('*, shops(name, whatsapp_phone)').eq('order_code', req.params.orderCode).maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('Order not found.');
    const order = mapOrder(data as Record<string, unknown>);
    const shop = data.shops as { name?: string; whatsapp_phone?: string | null } | null;
    res.json({ order: { ...order, shopName: shop?.name || '', whatsappPhone: shop?.whatsapp_phone || '' } });
  } catch (error) { sendError(res, error, 'Could not load this order.'); }
});

app.post('/api/telegram-webhook', async (req, res) => {
  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!expectedSecret) {
    res.status(503).json({ error: 'TELEGRAM_WEBHOOK_SECRET is not configured.' });
    return;
  }
  if (!safeEqual(String(req.get('x-telegram-bot-api-secret-token') || ''), expectedSecret)) {
    res.status(401).json({ error: 'Invalid webhook secret.' });
    return;
  }
  const update = req.body as {
    callback_query?: { id: string; data?: string; message?: { message_id: number; chat: { id: number | string } } };
  };
  const callback = update.callback_query;
  if (!callback?.data) { res.json({ ok: true }); return; }
  const parsed = callback.data.match(/^status:(preparing|out_for_delivery|delivered):([0-9a-f-]{36})$/i);
  if (!parsed) {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (token) await answerCallbackQuery(token, callback.id, 'This order action is not valid.').catch(() => undefined);
    res.json({ ok: true });
    return;
  }
  try {
    const [, status, orderId] = parsed;
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.from('orders').select('*, shops(name)').eq('id', orderId).maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('Order not found.');
    const rank = { received: 0, preparing: 1, out_for_delivery: 2, delivered: 3 };
    const current = String(data.order_status) as keyof typeof rank;
    const next = status as keyof typeof rank;
    if (rank[next] < rank[current]) throw new Error('Order status cannot move backwards.');
    const updatedAt = new Date().toLocaleString('en-GH', { timeZone: 'Africa/Accra', dateStyle: 'medium', timeStyle: 'short' });
    const { error: updateError } = await supabase.from('orders').update({ order_status: next }).eq('id', orderId);
    if (updateError) throw updateError;
    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (token) {
      await answerCallbackQuery(token, callback.id, `Order ${String(data.order_code)} updated.`);
      if (callback.message) {
        const order = mapOrder({ ...data, order_status: next });
        const chatName = (data.shops as { name?: string } | null)?.name;
        await editOrderMessage(token, callback.message.chat.id, callback.message.message_id, `${formatOrderTicket(order)}\n\nShop: ${chatName || 'ChopBox Kitchen'}\nUpdated: ${updatedAt}`);
      }
    }
    res.json({ ok: true });
  } catch (error) {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (token) await answerCallbackQuery(token, callback.id, error instanceof Error ? error.message : 'Could not update order.').catch(() => undefined);
    sendError(res, error, 'Could not update the order.');
  }
});

const dirname = path.dirname(fileURLToPath(import.meta.url));

async function start(): Promise<void> {
  const nextApp = next({ dev: process.env.NODE_ENV !== 'production', dir: dirname });
  await nextApp.prepare();
  const handle = nextApp.getRequestHandler();
  app.use((req, res) => { void handle(req, res); });
  app.listen(port, '0.0.0.0', () => console.log(`ChopBox app listening on http://localhost:${port}`));
}

const isDirectExecution = process.argv[1]
  ? path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))
  : false;

if (isDirectExecution) {
  start().catch((error) => { console.error(error); process.exit(1); });
}
