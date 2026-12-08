/**
 * =================================================================
 * GLOBAL SITE CONFIGURATION
 * =================================================================
 * This file contains global settings for the entire application.
 *
 */

/**
 * GLOBAL_DISCOUNT
 * -----------------------------------------------------------------
 * Set the sale percentage for perfume products.
 * - The product price is the original price shown with a strikethrough.
 * - The customer price is reduced by this percentage.
 * - Accessories are excluded; individual product discounts can override this value.
 *
 * Example:
 * - To show a 10% sale on perfumes and perfume oils, set:
 *   export const GLOBAL_DISCOUNT = 10;
 *
 * - To turn off the global sale, set:
 *   export const GLOBAL_DISCOUNT = 0;
 */
export const GLOBAL_DISCOUNT = 10;
