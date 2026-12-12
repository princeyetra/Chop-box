import serverless from 'serverless-http';
import { expressApiApp } from '../../../server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const handleExpress = serverless(expressApiApp, { provider: 'aws' });

async function dispatch(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const method = request.method.toUpperCase();
  const body = method === 'GET' || method === 'HEAD' ? '' : await request.text();
  const headers = Object.fromEntries(request.headers.entries());
  const cookie = request.headers.get('cookie');
  const event = {
    version: '2.0',
    routeKey: '$default',
    rawPath: url.pathname,
    rawQueryString: url.search.slice(1),
    headers,
    cookies: cookie ? [cookie] : undefined,
    body,
    isBase64Encoded: false,
    requestContext: {
      requestId: crypto.randomUUID(),
      http: {
        method,
        path: url.pathname,
        protocol: 'HTTP/1.1',
        sourceIp: '127.0.0.1',
        userAgent: request.headers.get('user-agent') || '',
      },
    },
  };

  const result = await handleExpress(event, {});
  const response = result as {
    statusCode?: number;
    headers?: Record<string, string | number | undefined>;
    cookies?: string[];
    body?: string;
    isBase64Encoded?: boolean;
  };
  const responseHeaders = new Headers();
  for (const [name, value] of Object.entries(response.headers || {})) {
    if (value !== undefined) responseHeaders.set(name, String(value));
  }
  for (const value of response.cookies || []) responseHeaders.append('set-cookie', value);

  const responseBody = response.isBase64Encoded
    ? Buffer.from(response.body || '', 'base64')
    : response.body || null;
  return new Response(responseBody, {
    status: response.statusCode || 200,
    headers: responseHeaders,
  });
}

export const GET = dispatch;
export const HEAD = dispatch;
export const POST = dispatch;
export const PATCH = dispatch;
export const PUT = dispatch;
export const DELETE = dispatch;
export const OPTIONS = dispatch;
