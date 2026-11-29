import type { Product } from '@/lib/types';
import { GLOBAL_DISCOUNT } from '@/lib/config';

/**
 * Product prices are the prices customers pay. A discount only determines
 * whether to display a higher former price alongside that sale price.
 */
export function getProductPricing(product: Pick<Product, 'price' | 'discount'>) {
  const discount = product.discount ?? GLOBAL_DISCOUNT;

  return {
    discount,
    salePrice: product.price,
    formerPrice: discount > 0 ? Math.round(product.price * (1 + discount / 100)) : null,
  };
}
