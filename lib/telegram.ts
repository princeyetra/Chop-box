import type { CartItem, OrderRecord } from '../src/types';

const TELEGRAM_API = 'https://api.telegram.org';

export function formatGHS(value: number): string {
  return `GHS ${Number(value).toFixed(2)}`;
}

export function formatOrderTicket(order: OrderRecord): string {
  const lines = order.items.map((item: CartItem) => {
    const extras = item.addons?.length ? ` (${item.addons.map((a) => a.name).join(', ')})` : '';
    return `${item.qty} × ${item.name}${extras} — ${formatGHS(item.unitPrice * item.qty)}`;
  });
  return [
    `🍽️ New order ${order.id}`,
    '',
    ...lines,
    '',
    `Total: ${formatGHS(order.total)}`,
    `Payment: ${order.paymentMethod === 'momo' ? 'Mobile Money' : 'Cash on Delivery'}`,
    `Customer: ${order.customerName}`,
    `Phone: ${order.customerPhone}`,
    `Landmark: ${order.deliveryArea}`,
    `Status: ${order.orderStatus ?? 'received'}`,
  ].join('\n');
}

async function telegramCall<T>(token: string, method: string, body: unknown): Promise<T> {
  const response = await fetch(`${TELEGRAM_API}/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const result = (await response.json()) as { ok: boolean; description?: string; result: T };
  if (!response.ok || !result.ok) throw new Error(result.description ?? `Telegram ${method} failed.`);
  return result.result;
}

export function sendOrderAlert(chatId: string, order: OrderRecord): Promise<{ message_id: number }> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error('TELEGRAM_BOT_TOKEN is not configured.');
  return telegramCall(token, 'sendMessage', {
    chat_id: chatId,
    text: formatOrderTicket(order),
    reply_markup: {
      inline_keyboard: [
        [
          { text: '✅ Accept & Cook', callback_data: `status:preparing:${order.id}` },
          { text: '🛵 Out for Delivery', callback_data: `status:out_for_delivery:${order.id}` },
        ],
        [{ text: '🎉 Delivered', callback_data: `status:delivered:${order.id}` }],
      ],
    },
  });
}

export async function answerCallbackQuery(token: string, callbackQueryId: string, text: string): Promise<void> {
  await telegramCall(token, 'answerCallbackQuery', { callback_query_id: callbackQueryId, text });
}

export async function editOrderMessage(
  token: string,
  chatId: string | number,
  messageId: number,
  text: string,
): Promise<void> {
  await telegramCall(token, 'editMessageText', {
    chat_id: chatId,
    message_id: messageId,
    text,
  });
}
