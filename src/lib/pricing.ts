import type { Product } from '@/lib/types';
import { GLOBAL_DISCOUNT } from '@/lib/config';

/**
 * Product prices are the original prices. A discount reduces the amount
 * charged and displays the original price with a strikethrough.
 */
export function getProductPricing(product: Pick<Product, 'price' | 'discount' | 'category'>) {
  const discount = product.discount ?? (product.category === 'Accessory' ? 0 : GLOBAL_DISCOUNT);
  const salePrice = Math.round(product.price * (1 - discount / 100));

  return {
    discount,
    salePrice,
    formerPrice: discount > 0 ? product.price : null,
  };
}
