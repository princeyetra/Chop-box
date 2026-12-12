import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'esbuild';

const buildResult = await build({
  entryPoints: ['lib/sms.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
});
const helperUrl = `data:text/javascript;base64,${Buffer.from(buildResult.outputFiles[0].contents).toString('base64')}`;
const { sendVendorBackupSms } = await import(helperUrl);

const envKeys = ['SASUSYNC_API_URL', 'SASUSYNC_API_KEY', 'SASUSYNC_SENDER_ID'];
const originalEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));
const originalFetch = globalThis.fetch;
const originalWarn = console.warn;

function configureEnv() {
  process.env.SASUSYNC_API_URL = 'https://sms.test';
  process.env.SASUSYNC_API_KEY = 'test-key';
  process.env.SASUSYNC_SENDER_ID = 'TestSender';
}

async function isolated(run) {
  configureEnv();
  try {
    await run();
  } finally {
    globalThis.fetch = originalFetch;
    console.warn = originalWarn;
    for (const key of envKeys) {
      if (originalEnv[key] === undefined) delete process.env[key];
      else process.env[key] = originalEnv[key];
    }
  }
}

test('posts documented SasuSync fields and normalizes a Ghana local number', async () => {
  await isolated(async () => {
    let request;
    globalThis.fetch = async (url, init) => {
      request = { url: String(url), init };
      return new Response('{"success":true}', { status: 200 });
    };

    await sendVendorBackupSms('050 357 7164', 'Test order');

    assert.equal(request.url, 'https://sms.test/api/v1/send');
    assert.equal(request.init.method, 'POST');
    const headers = new Headers(request.init.headers);
    assert.equal(headers.get('authorization'), 'Bearer test-key');
    assert.equal(headers.get('x-api-key'), 'test-key');
    assert.deepEqual(JSON.parse(request.init.body), {
      sender_id: 'TestSender',
      sender: 'TestSender',
      recipient: '233503577164',
      to: '233503577164',
      recipients: ['233503577164'],
      message: 'Test order',
    });
  });
});

test('normalizes an international Ghana number and supports a sandbox endpoint', async () => {
  await isolated(async () => {
    process.env.SASUSYNC_API_URL = 'https://sms.test/smssandbox/v1/send';
    let request;
    globalThis.fetch = async (url, init) => {
      request = { url: String(url), init };
      return new Response('{"success":true}', { status: 200 });
    };

    await sendVendorBackupSms('+233 50 357 7164', 'Sandbox test');

    assert.equal(request.url, 'https://sms.test/smssandbox/v1/send');
    assert.equal(JSON.parse(request.init.body).recipients[0], '233503577164');
  });
});

test('uses ChopBox when the sender ID is not configured', async () => {
  await isolated(async () => {
    process.env.SASUSYNC_SENDER_ID = '';
    let requestBody;
    globalThis.fetch = async (_url, init) => {
      requestBody = JSON.parse(init.body);
      return new Response('{"success":true}', { status: 200 });
    };

    await sendVendorBackupSms('0503577164', 'Fallback sender');
    assert.equal(requestBody.sender_id, 'ChopBox');
    assert.equal(requestBody.sender, 'ChopBox');
  });
});

test('skips sending if credentials are missing', async () => {
  await isolated(async () => {
    process.env.SASUSYNC_API_KEY = '';
    let called = false;
    globalThis.fetch = async () => {
      called = true;
      return new Response('{}', { status: 200 });
    };

    await assert.doesNotReject(() => sendVendorBackupSms('0503577164', 'No key'));
    assert.equal(called, false);
  });
});

test('does not throw when the SMS provider request fails', async () => {
  await isolated(async () => {
    console.warn = () => {};
    globalThis.fetch = async () => { throw new Error('network failure'); };
    await assert.doesNotReject(() => sendVendorBackupSms('0503577164', 'Network failure'));

    globalThis.fetch = async () => new Response('{}', { status: 403 });
    await assert.doesNotReject(() => sendVendorBackupSms('0503577164', 'Provider rejection'));
  });
});
