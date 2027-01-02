package ca.senttech.games;

import android.content.Context;
import android.os.Bundle;
import android.os.Parcelable;

import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.Purchase;
import com.google.androidbrowserhelper.playbilling.digitalgoods.ConnectedBillingWrapper;
import com.google.androidbrowserhelper.playbilling.digitalgoods.DigitalGoodsCallback;
import com.google.androidbrowserhelper.playbilling.digitalgoods.DigitalGoodsConverter;
import com.google.androidbrowserhelper.playbilling.digitalgoods.DigitalGoodsRequestHandler;
import com.google.androidbrowserhelper.playbilling.digitalgoods.LegacyPurchaseDetails;
import com.google.androidbrowserhelper.playbilling.digitalgoods.ListPurchasesCall;
import com.google.androidbrowserhelper.playbilling.provider.BillingWrapperFactory;
import com.google.androidbrowserhelper.trusted.DelegationService;

/** Exposes the one non-consumable through the browser helper's verified TWA delegation. */
public final class FlipperBillingService extends DelegationService {
    private static final String SKU = "flipper_all_tables";
    private static final int OK = BillingClient.BillingResponseCode.OK;

    @Override
    public void onCreate() {
        super.onCreate();
        registerExtraCommandHandler(new FlipperGoods(getApplicationContext()));
    }

    private static final class FlipperGoods extends DigitalGoodsRequestHandler {
        private final ConnectedBillingWrapper billing;

        FlipperGoods(Context context) {
            super(context);
            billing = new ConnectedBillingWrapper(BillingWrapperFactory.get(context, (result, token) -> {}));
        }

        @Override
        public boolean handle(String command, Bundle args, DigitalGoodsCallback callback) {
            if (ListPurchasesCall.COMMAND_NAME.equals(command)) {
                if (callback == null) return false;
                // Only INAPP is relevant. The helper merges INAPP with subscriptions and can mask an error.
                billing.queryPurchases(BillingClient.ProductType.INAPP, (result, purchases) -> {
                    if (result.getResponseCode() != OK || purchases == null) {
                        respond(callback, false, null);
                        return;
                    }
                    for (Purchase purchase : purchases) {
                        if (purchase == null || purchase.getProducts().isEmpty()) {
                            respond(callback, false, null);
                            return;
                        }
                        if (!purchase.getProducts().contains(SKU)) continue;
                        if (purchase.getProducts().size() != 1 ||
                                purchase.getPurchaseState() != Purchase.PurchaseState.PURCHASED ||
                                purchase.getPurchaseToken() == null || purchase.getPurchaseToken().isEmpty()) {
                            respond(callback, false, null);
                        } else if (purchase.isAcknowledged()) {
                            respond(callback, true, purchase);
                        } else {
                            billing.acknowledge(purchase.getPurchaseToken(), acknowledged ->
                                respond(callback, acknowledged.getResponseCode() == OK, purchase));
                        }
                        return;
                    }
                    respond(callback, true, null);
                });
                return true;
            }
            // The unlock can never be consumed or restored from purchase history.
            return "getDetails".equals(command) && super.handle(command, args, callback);
        }

        private void respond(DigitalGoodsCallback callback, boolean complete, Purchase purchase) {
            Bundle response = new Bundle();
            response.putInt("listPurchases.responseCode", complete
                    ? DigitalGoodsConverter.CHROMIUM_RESULT_OK : DigitalGoodsConverter.CHROMIUM_RESULT_ERROR);
            // An empty list is a definitive result only on success.
            response.putParcelableArray("listPurchases.purchasesList", !complete || purchase == null
                    ? new Parcelable[0] : new Parcelable[] { LegacyPurchaseDetails.create(purchase).toBundle() });
            callback.run("listPurchases.response", response);
        }
    }
}
