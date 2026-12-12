import { handleExpressApi } from '../../../lib/express-api-handler';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const dispatch = handleExpressApi;

export const GET = dispatch;
export const HEAD = dispatch;
export const POST = dispatch;
export const PATCH = dispatch;
export const PUT = dispatch;
export const DELETE = dispatch;
export const OPTIONS = dispatch;
