function normalizeGhanaianPhoneNumber(phone: string): string {
  let digits = phone.replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('0') && digits.length === 10) return `233${digits.slice(1)}`;
  if (digits.startsWith('233') && digits.length === 12) return digits;
  return digits;
}

type SasuSyncSendResponse = {
  success?: boolean;
  message?: string;
  data?: {
    task_id?: string;
    job_id?: string;
    delivery_status?: string;
  };
  task_id?: string;
  job_id?: string;
  delivery_status?: string;
};

export async function sendVendorBackupSms(to: string, message: string): Promise<void> {
  try {
    const apiUrl = process.env.SASUSYNC_API_URL;
    const apiKey = process.env.SASUSYNC_API_KEY;
    if (!apiUrl || !apiKey) return;

    const formattedPhone = normalizeGhanaianPhoneNumber(to);
    if (!formattedPhone) return;
    const endpoint = new URL(apiUrl);
    if (endpoint.pathname === '/') endpoint.pathname = '/api/v1/send';
    const senderId = process.env.SASUSYNC_SENDER_ID || 'ChopBox';

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'x-api-key': apiKey,
        'content-type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender_id: senderId,
        sender: senderId,
        recipient: formattedPhone,
        to: formattedPhone,
        recipients: [formattedPhone],
        message,
      }),
      signal: AbortSignal.timeout(12_000),
    });

    if (!response.ok) {
      console.warn(`Vendor backup SMS request failed with status ${response.status}.`);
      return;
    }

    let result: SasuSyncSendResponse;
    try {
      result = (await response.json()) as SasuSyncSendResponse;
    } catch {
      console.warn('SasuSync returned an unreadable SMS response.');
      return;
    }
    if (result.success === false) {
      console.warn('SasuSync rejected the vendor backup SMS request.');
      return;
    }

    const taskId = result.data?.task_id ?? result.data?.job_id ?? result.task_id ?? result.job_id;
    const deliveryStatus = result.data?.delivery_status ?? result.delivery_status;
    if (taskId) {
      console.info(`Vendor backup SMS accepted by SasuSync; task ID ${taskId}${deliveryStatus ? `; delivery status ${deliveryStatus}` : ''}.`);
    } else {
      console.info('Vendor backup SMS request accepted by SasuSync; no task ID was returned.');
    }
  } catch {
    // Backup SMS is best effort and must never interrupt order creation.
    console.warn('Vendor backup SMS could not be sent.');
  }
}
