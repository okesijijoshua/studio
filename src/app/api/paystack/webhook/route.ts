import { createHmac, timingSafeEqual } from 'crypto';
import { after, NextResponse } from 'next/server';
import { z } from 'zod';
import { confirmPaidOrder, sendConfirmedOrderNotification } from '@/lib/server/order-payment';

export const runtime = 'nodejs';

const MAX_BODY_BYTES = 256_000;
const TIMESTAMP_TOLERANCE_SECONDS = 300;

const WebhookSchema = z.object({
  event: z.string(),
  data: z.object({
    reference: z.string().min(1).max(100).regex(/^order_[a-f0-9-]+$/i),
    amount: z.number().int().nonnegative(),
    status: z.string(),
    currency: z.string(),
  }).passthrough(),
}).passthrough();

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: 'Request is too large' }, { status: 413 });
  }

  let rawBody: Buffer;
  try {
    rawBody = await readRawBody(request);
  } catch {
    return NextResponse.json({ error: 'Request is too large' }, { status: 413 });
  }

  if (!isValidPaystackSignature(request.headers, rawBody)) {
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawBody.toString('utf8'));
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = WebhookSchema.safeParse(parsedBody);
  if (!parsed.success) {
    // A signed ping or unrelated event has no order payload to process.
    const event = (parsedBody as { event?: unknown })?.event;
    if (event === 'ping') return NextResponse.json({ received: true });
    return NextResponse.json({ error: 'Invalid webhook payload' }, { status: 400 });
  }

  const { event, data } = parsed.data;
  if (event !== 'charge.success') {
    return NextResponse.json({ received: true, ignored: true });
  }

  try {
    const confirmation = await confirmPaidOrder(data.reference, data, { deferNotification: true });
    if (!confirmation.ok) {
      if (confirmation.reason === 'order_not_found') {
        // Retry can recover if the order write is briefly delayed.
        return NextResponse.json({ error: 'Order not found yet' }, { status: 503 });
      }
      console.error('Paystack webhook payment did not match its order', data.reference);
      // A signed event with mismatched payment details won't become valid on retry.
      return NextResponse.json({ received: true, ignored: true });
    }

    if (confirmation.notification) {
      after(() => sendConfirmedOrderNotification(data.reference, confirmation.notification!));
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Paystack webhook processing error:', error);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}

async function readRawBody(request: Request): Promise<Buffer> {
  if (!request.body) return Buffer.alloc(0);

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > MAX_BODY_BYTES) {
      await reader.cancel();
      throw new Error('Request is too large');
    }
    chunks.push(value);
  }

  return Buffer.concat(chunks, totalBytes);
}

function isValidPaystackSignature(headers: Headers, rawBody: Buffer): boolean {
  const timestampedSignature = headers.get('paystack-signature');
  const webhookSecret = process.env.PAYSTACK_WEBHOOK_SECRET;
  if (timestampedSignature && webhookSecret
    && verifyTimestampedSignature(rawBody, timestampedSignature, webhookSecret)) {
    return true;
  }

  // Paystack continues sending this legacy signature while a signing secret is active.
  const legacySignature = headers.get('x-paystack-signature');
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  return Boolean(legacySignature && secretKey
    && verifyLegacySignature(rawBody, legacySignature, secretKey));
}

function verifyLegacySignature(rawBody: Buffer, signature: string, secret: string): boolean {
  if (!/^[0-9a-f]{128}$/i.test(signature)) return false;
  const expected = createHmac('sha512', secret).update(rawBody).digest();
  return timingSafeEqual(expected, Buffer.from(signature, 'hex'));
}

function verifyTimestampedSignature(rawBody: Buffer, header: string, secret: string): boolean {
  let timestamp: number | undefined;
  const signatures: string[] = [];

  for (const part of header.split(',')) {
    const separator = part.indexOf('=');
    if (separator < 0) continue;
    const name = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();

    if (name === 't') {
      if (timestamp !== undefined || !/^\d+$/.test(value)) return false;
      timestamp = Number(value);
    } else if (name === 'v1') {
      const colon = value.indexOf(':');
      if (colon >= 0) signatures.push(value.slice(colon + 1));
    }
  }

  if (timestamp === undefined || signatures.length === 0
    || Math.abs(Math.floor(Date.now() / 1000) - timestamp) > TIMESTAMP_TOLERANCE_SECONDS) {
    return false;
  }

  const expected = createHmac('sha512', secret)
    .update(`${timestamp}.`)
    .update(rawBody)
    .digest();

  return signatures.some((signature) => {
    if (!/^[0-9a-f]{128}$/i.test(signature)) return false;
    return timingSafeEqual(expected, Buffer.from(signature, 'hex'));
  });
}
