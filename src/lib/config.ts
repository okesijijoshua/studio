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
 * Set a store-wide sale percentage for all products.
 * - Set to 0 to disable the global discount.
 * - Any value greater than 0 shows a crossed-out former price above the
 *   entered product price. The entered product price remains the amount charged.
 * - Individual product discounts will override this global setting.
 *
 * Example:
 * - To show a 10% sale on all products, set:
 *   export const GLOBAL_DISCOUNT = 10;
 *
 * - To turn off the global sale, set:
 *   export const GLOBAL_DISCOUNT = 0;
 */
export const GLOBAL_DISCOUNT = 10;
