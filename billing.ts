import { FocusPrefs } from './focusPrefs';
import { FocusNative, isNative, type BillingState } from './native';

/**
 * Subscription helper. On Android it talks to Google Play Billing through the native bridge.
 * In a browser there is nothing to buy, so purchases simply report "not available".
 *
 * Play Console setup: one subscription "focus_premium" with base plans
 *   - "monthly": Rs 50 / month
 *   - "yearly": Rs 200 / year
 */
const prices = { monthly: '', yearly: '' };

export const BillingManager = {
  PRODUCT_ID: 'focus_premium',
  PLAN_MONTHLY: 'monthly',
  PLAN_YEARLY: 'yearly',

  priceText(plan: string): string {
    if (plan === this.PLAN_YEARLY) return prices.yearly || '\u20B9200';
    return prices.monthly || '\u20B950';
  },

  /** Takes the latest state from Google Play (via the native bridge). */
  applyState(state: BillingState): void {
    prices.monthly = state.monthly;
    prices.yearly = state.yearly;
    // Only trust "not premium" once Google Play has actually answered
    if (state.queried) FocusPrefs.setPremium(state.premium);
  },

  /** Opens Google's payment sheet. Resolves false if purchases aren't available here. */
  async launchPurchase(plan: string): Promise<boolean> {
    if (!isNative) return false;
    try {
      const result = await FocusNative.purchase({ plan });
      return result.started;
    } catch {
      return false;
    }
  },
};
