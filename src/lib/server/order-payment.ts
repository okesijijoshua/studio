import { db } from '@/lib/server/firebaseAdmin';
import { sendOrderNotification } from '@/ai/notifications';
import type { OrderNotificationInput } from '@/ai/notifications';

type PaymentDetails = {
  reference?: unknown;
  amount?: unknown;
  status?: unknown;
  currency?: unknown;
};

type OrderData = {
  total?: unknown;
  customer?: Parameters<typeof sendOrderNotification>[0]['customer'];
  cart?: Parameters<typeof sendOrderNotification>[0]['cart'];
  shipping?: Parameters<typeof sendOrderNotification>[0]['shipping'];
  fulfillmentMethod?: 'delivery' | 'pickup';
  status?: string;
  notificationStatus?: string;
  notificationStartedAt?: string;
};

export type PaymentConfirmation =
  | { ok: true; alreadyPaid: boolean; notification?: OrderNotificationInput }
  | { ok: false; reason: 'order_not_found' | 'payment_mismatch' };

/** Validate a Paystack payment and idempotently mark its matching order paid. */
export async function confirmPaidOrder(
  reference: string,
  payment: PaymentDetails,
  options: { deferNotification?: boolean } = {},
): Promise<PaymentConfirmation> {
  const orderRef = db.collection('orders').doc(reference);
  const orderSnap = await orderRef.get();
  if (!orderSnap.exists) return { ok: false, reason: 'order_not_found' };

  const order = orderSnap.data() as OrderData | undefined;
  if (!order || !isMatchingPayment(reference, order.total, payment)) {
    return { ok: false, reason: 'payment_mismatch' };
  }

  const result = await db.runTransaction(async (transaction) => {
    const currentSnap = await transaction.get(orderRef);
    if (!currentSnap.exists) return { ok: false as const, reason: 'order_not_found' as const };

    const current = currentSnap.data() as OrderData | undefined;
    if (!current || !isMatchingPayment(reference, current.total, payment)) {
      return { ok: false as const, reason: 'payment_mismatch' as const };
    }

    const now = new Date().toISOString();
    const notificationStartedAt = Date.parse(current.notificationStartedAt || '');
    const notificationLeaseExpired = Number.isNaN(notificationStartedAt)
      || Date.now() - notificationStartedAt > 5 * 60 * 1000;

    if (current.status !== 'paid') {
      transaction.update(orderRef, {
        status: 'paid',
        paidAt: now,
        notificationStatus: 'sending',
        notificationStartedAt: now,
      });
      return { ok: true as const, alreadyPaid: false, shouldNotify: true, order: current };
    }

    if (current.notificationStatus === 'sent'
      || (current.notificationStatus === 'sending' && !notificationLeaseExpired)) {
      return { ok: true as const, alreadyPaid: true, shouldNotify: false, order: current };
    }

    transaction.update(orderRef, {
      notificationStatus: 'sending',
      notificationStartedAt: now,
    });
    return { ok: true as const, alreadyPaid: true, shouldNotify: true, order: current };
  });

  if (!result.ok) return result;

  if (!result.shouldNotify) return { ok: true, alreadyPaid: result.alreadyPaid };

  const notification: OrderNotificationInput = {
    customer: result.order.customer!,
    cart: result.order.cart!,
    total: Number(result.order.total),
    shipping: Number(result.order.shipping),
    fulfillmentMethod: result.order.fulfillmentMethod ?? 'delivery',
  };
  if (options.deferNotification) {
    return { ok: true, alreadyPaid: result.alreadyPaid, notification };
  }

  await sendConfirmedOrderNotification(reference, notification);

  return { ok: true, alreadyPaid: result.alreadyPaid };
}

/** Send order email notifications and persist their outcome after payment is confirmed. */
export async function sendConfirmedOrderNotification(
  reference: string,
  notification: OrderNotificationInput,
) {
  const orderRef = db.collection('orders').doc(reference);
  try {
    const sent = await sendOrderNotification(notification);
    await orderRef.update({ notificationStatus: sent ? 'sent' : 'failed' });
  } catch (error) {
    console.error('Order notification error:', error);
    await orderRef.update({ notificationStatus: 'failed' });
  }
}

function isMatchingPayment(reference: string, orderTotal: unknown, payment: PaymentDetails) {
  const expectedAmount = Math.round(Number(orderTotal) * 100);
  return payment.reference === reference
    && payment.status === 'success'
    && Number.isSafeInteger(expectedAmount)
    && payment.amount === expectedAmount
    && payment.currency === 'NGN';
}
