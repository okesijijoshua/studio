import { NextResponse } from 'next/server';
import { z } from 'zod';
import { confirmPaidOrder } from '@/lib/server/order-payment';

const ConfirmSchema = z.object({
  reference: z.string().min(1).max(100).regex(/^order_[a-f0-9-]+$/i),
}).strict();

export async function POST(request: Request) {
  try {
    const body = await request.text();
    if (body.length > 4_000) {
      return NextResponse.json({ error: 'Request is too large' }, { status: 413 });
    }
    const { reference } = ConfirmSchema.parse(JSON.parse(body));
    const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY;
    if (!PAYSTACK_SECRET) throw new Error('PAYSTACK_SECRET_KEY missing');

    const verifyRes = await fetch(`https://api.paystack.co/transaction/verify/${reference}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${PAYSTACK_SECRET}` },
    });
    const verifyData = await verifyRes.json();
    if (!verifyRes.ok || verifyData.status !== true || !verifyData.data?.status) {
      throw new Error(verifyData.message || 'Paystack verification failed');
    }
    const confirmation = await confirmPaidOrder(reference, verifyData.data);
    if (!confirmation.ok) {
      return new NextResponse(
        confirmation.reason === 'order_not_found' ? 'Order not found' : 'Payment verification failed',
        { status: confirmation.reason === 'order_not_found' ? 404 : 400 },
      );
    }

    return NextResponse.json({ message: 'Payment verified and order marked as paid', reference });
  } catch (err) {
    console.error('Confirm error', err);
    if (err instanceof z.ZodError || err instanceof SyntaxError) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }
    return NextResponse.json({ error: 'Unable to confirm payment' }, { status: 500 });
  }
}
