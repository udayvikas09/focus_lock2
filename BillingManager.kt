package com.focuslock.app

import android.app.Activity
import android.content.Context
import com.android.billingclient.api.AcknowledgePurchaseParams
import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.ProductDetails
import com.android.billingclient.api.Purchase
import com.android.billingclient.api.PurchasesUpdatedListener
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams

/**
 * Handles the subscription through Google Play Billing.
 * In Play Console create ONE subscription with the product ID below and TWO base plans:
 *   base plan ID "monthly"  -> Rs 50 every month
 *   base plan ID "yearly"   -> Rs 200 every year
 */
class BillingManager(
    context: Context,
    private val onChange: () -> Unit
) : PurchasesUpdatedListener {

    companion object {
        const val PRODUCT_ID = "focus_premium"
        const val PLAN_MONTHLY = "monthly"
        const val PLAN_YEARLY = "yearly"
    }

    private val appContext = context.applicationContext
    private var connecting = false

    var productDetails: ProductDetails? = null
        private set

    /** True once Google Play has answered about this user's subscriptions. */
    var queried: Boolean = false
        private set

    /** True if Google Play says an active subscription exists. Only meaningful if queried. */
    var premiumActive: Boolean = false
        private set

    private val client: BillingClient = BillingClient.newBuilder(appContext)
        .setListener(this)
        .enablePendingPurchases()
        .build()

    private fun offerFor(plan: String): ProductDetails.SubscriptionOfferDetails? =
        productDetails?.subscriptionOfferDetails
            ?.firstOrNull { it.basePlanId == plan && it.offerId == null }
            ?: productDetails?.subscriptionOfferDetails?.firstOrNull { it.basePlanId == plan }

    /** Price text from Play for a base plan (for example "Rs 50.00"), or null if not loaded. */
    fun priceText(plan: String): String? =
        offerFor(plan)?.pricingPhases?.pricingPhaseList?.lastOrNull()?.formattedPrice

    fun start() {
        connect {
            loadProduct()
            refreshPurchases()
        }
    }

    fun end() {
        if (client.isReady) client.endConnection()
    }

    private fun connect(then: () -> Unit) {
        if (client.isReady) {
            then()
            return
        }
        if (connecting) return
        connecting = true
        client.startConnection(object : BillingClientStateListener {
            override fun onBillingSetupFinished(result: BillingResult) {
                connecting = false
                if (result.responseCode == BillingClient.BillingResponseCode.OK) then() else onChange()
            }

            override fun onBillingServiceDisconnected() {
                connecting = false
            }
        })
    }

    private fun loadProduct() {
        val product = QueryProductDetailsParams.Product.newBuilder()
            .setProductId(PRODUCT_ID)
            .setProductType(BillingClient.ProductType.SUBS)
            .build()
        val params = QueryProductDetailsParams.newBuilder()
            .setProductList(listOf(product))
            .build()
        client.queryProductDetailsAsync(params) { result, details ->
            if (result.responseCode == BillingClient.BillingResponseCode.OK) {
                productDetails = details.firstOrNull()
            }
            onChange()
        }
    }

    /** Re-checks with Google Play whether the subscription is active. */
    fun refreshPurchases() {
        connect {
            val params = QueryPurchasesParams.newBuilder()
                .setProductType(BillingClient.ProductType.SUBS)
                .build()
            client.queryPurchasesAsync(params) { result, purchases ->
                if (result.responseCode == BillingClient.BillingResponseCode.OK) {
                    handle(purchases)
                }
            }
        }
    }

    /** Opens Google's payment sheet for the monthly or yearly plan. False if not available. */
    fun launchPurchase(activity: Activity, plan: String): Boolean {
        val details = productDetails ?: return false
        val offer = offerFor(plan) ?: return false
        val productParams = BillingFlowParams.ProductDetailsParams.newBuilder()
            .setProductDetails(details)
            .setOfferToken(offer.offerToken)
            .build()
        val flow = BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(listOf(productParams))
            .build()
        client.launchBillingFlow(activity, flow)
        return true
    }

    override fun onPurchasesUpdated(result: BillingResult, purchases: MutableList<Purchase>?) {
        if (result.responseCode == BillingClient.BillingResponseCode.OK && purchases != null) {
            handle(purchases)
        } else {
            onChange()
        }
    }

    private fun handle(purchases: List<Purchase>) {
        var active = false
        for (p in purchases) {
            if (p.purchaseState == Purchase.PurchaseState.PURCHASED && PRODUCT_ID in p.products) {
                active = true
                if (!p.isAcknowledged) {
                    val ack = AcknowledgePurchaseParams.newBuilder()
                        .setPurchaseToken(p.purchaseToken)
                        .build()
                    client.acknowledgePurchase(ack) { }
                }
            }
        }
        queried = true
        premiumActive = active
        FocusPrefs.setPremium(appContext, active)
        onChange()
    }
}
