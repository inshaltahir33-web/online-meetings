## 8. Subscriptions and paywall (Microsoft Store)

### 8.1 Products (create in Partner Center → the app → Add-ons)

| Plan | Add-on type | Product ID (in-app offer token) | Period | Trial | Notes |
|---|---|---|---|---|---|
| **Monthly** | Subscription | `pro_monthly` | 1 month | **None** | |
| **Yearly** | Subscription | `pro_yearly` | 1 year | **1 week (7 days) free** | Highlighted / default selection |
| **Lifetime** | Durable | `pro_lifetime` | Product lifetime: **Forever** | n/a | One-time payment |

- Each is set with **manual per-market prices**. The owner sets these; don't rely only on auto-conversion.
- All three unlock the same entitlement: **`isPro = true`**.
- No other plans or tabs. **Do not build Weekly.**

### 8.2 StoreBridge (C# helper) commands

```
getProducts      -> [{ id, storeId, title, formattedPrice, formattedBasePrice, isOnSale,
                       currencyCode, isSubscription, period, hasTrial, trialDays }]
getEntitlement   -> { isPro, activePlan, expiresAt, isTrialActive }
purchase {id, useTrialSku} -> { status: Succeeded|AlreadyPurchased|NotPurchased|NetworkError|ServerError, entitlement }
restore          -> same as getEntitlement (forces license refresh)
```

Implementation notes:
- `StoreContext.GetDefault()`. In a desktop (Win32) app you **must** call `WinRT.Interop.InitializeWithWindow.Initialize(storeContext, hwnd)` before `RequestPurchaseAsync`, or the purchase dialog fails. Pass the Electron main window HWND (`win.getNativeWindowHandle()`) to the helper.
- Products: `GetAssociatedStoreProductsAsync(new[] { "Durable" })`. Subscriptions are durables whose `StoreSku.IsSubscription == true`.
- Trial: on `pro_yearly`, find the SKU where `sku.IsSubscription && sku.SubscriptionInfo.HasTrialPeriod`. `trialDays` comes from `TrialPeriod` / `TrialPeriodUnit`.
- Entitlement: `GetAppLicenseAsync()` → `AddOnLicenses`. Match by `InAppOfferToken` and check `IsActive` and `ExpirationDate`.
- Listen to `OfflineLicensesChanged` and push entitlement updates to the renderer.
- Cache the last entitlement in the DB (with a timestamp) so Pro works offline. Re-verify on launch and every 6 hours.
- Optional, matching the owner's other apps: server-side verification via the Microsoft Store collections/purchase API with an Entra ID service principal. This is not required for v1 because there is no paid API cost.

### 8.3 Paywall UI

Based on screenshot 1, simplified.

- Full-window modal with a soft blurred collage background at the top and ✕ at top-right.
- **Title:** "Meet Smarter, Look Better"
- **Subtitle:** "Join meetings instantly, sync all your calendars and unlock every premium background."
- **3 benefit chips** in a row with blue checks:
  - "Unlimited meeting joins & calendar sync"
  - "Unlimited tasks & reminders"
  - "All premium backgrounds unlocked"
- **3 plan cards** in a row (no tabs). **Yearly is selected by default and in the middle.**

| Card | Top badge | Name | Price line (from Store) | Sub-line |
|---|---|---|---|---|
| Monthly | "Basic" (grey) | Monthly | `{formattedPrice}` | "Billed monthly" |
| **Yearly** (selected style: blue fill, white text, glow) | **"7-Day Free Trial"** (gold) when trial is available, else "Best Value" | Yearly | `{formattedPrice}` | "≈ {price/12}/month" + "Save X%" vs monthly |
| Lifetime | "Pay Once" (grey). Show **"X% Off"** only if the Store reports `isOnSale` | Lifetime | `{formattedPrice}` | "One-time payment". If on sale, show "Before ~~{formattedBasePrice}~~" in red |

- **Prices always come from `getProducts()`. Never hardcode** (the Store localizes currency per market).
- "≈/month" and "Save X%": parse numbers from the formatted prices (respect the locale's decimal separator). **If parsing fails, hide those lines.** Never show wrong numbers.
- **Do not show a fake "Before" price.** Only show it during a real Store sale, because fake reference prices break Store policy.
- **Dynamic helper line above the CTA:**
  - Yearly + trial available: "7-day free trial, then {yearlyPrice}/year. Cancel anytime."
  - Yearly, no trial: "{yearlyPrice}/year, auto-renews. Cancel anytime."
  - Monthly: "{monthlyPrice}/month, auto-renews. Cancel anytime."
  - Lifetime: "One-time payment of {lifetimePrice}. Yours forever."

### 8.4 CTA button logic (owner requirement)

```ts
const trialAvailable =
  selectedPlan === 'pro_yearly' &&
  yearlyProduct?.hasTrial === true &&
  !userHasEverSubscribed;            // see note below

ctaLabel = trialAvailable ? 'START FOR FREE' : 'CONTINUE';
```

- `userHasEverSubscribed`: true if any Pro add-on license was ever seen on this Microsoft account (store a flag in the DB when a license is observed) or if the user is currently Pro. The Store itself decides final trial eligibility in the purchase dialog. This flag just avoids promising a trial to returning users.
- The button is full width, blue, with a » chevron. Show a spinner during purchase and disable the button.
- **Results:**
  - Succeeded / AlreadyPurchased: close the paywall, show a confetti toast "Welcome to Pro!", unlock instantly.
  - NotPurchased (user cancelled): stay on the paywall quietly.
  - Network/Server error: toast "Couldn't reach Microsoft Store. Try again."
- If the user is already Pro, the paywall shows a "You're Pro ✓" state with the plan and renewal date and a "Manage subscription" link. Lifetime users see "Lifetime ✓".

### 8.5 Restore

`restore` → refresh licenses. Show "Purchases restored, you're Pro" or "No active purchases found for this Microsoft account."

### 8.6 Legal footer (Microsoft wording, replaces Apple's text)

> Subscriptions renew automatically unless cancelled at least 24 hours before the end of the current period. Payment is charged to your Microsoft account at confirmation of purchase. If you start the free trial, you will be charged when the trial ends unless you cancel before then. You can manage or cancel your subscription anytime at account.microsoft.com/services. The Lifetime plan is a one-time purchase.

Then the links: **RESTORE PURCHASE • PRIVACY POLICY • TERMS OF USE**

### 8.7 When the paywall appears

- After onboarding.
- On "Upgrade to Pro" (sidebar card).
- When a free limit is hit (Section 9).
- When a crown background is clicked.
- Once per day max on app launch for free users (after the 3rd launch). Make this configurable.

### 8.8 Acceptance criteria

- [ ] All 3 plans load with real localized Store prices. In a market without a trial, the yearly card shows "Best Value" and the CTA says CONTINUE.
- [ ] Yearly + eligible → "START FOR FREE". Monthly/Lifetime → "CONTINUE". A returning subscriber selecting Yearly → "CONTINUE".
- [ ] A purchase in the Store sandbox/test (flight the app to a test group) unlocks Pro instantly. Pro survives restart and works offline.
- [ ] Restore works on a second PC with the same Microsoft account.
- [ ] A cancelled or expired subscription removes Pro after expiry.

---

## 9. Free vs Pro

Values come from remote config (`/config.json`) with these defaults:

| Feature | Free | Pro |
|---|---|---|
| Meeting joins (in-app webview) | **3 per day** | Unlimited |
| Calendar accounts connected | **1 account** (any provider) | Unlimited |
| View synced events + Join from calendar | ✓ (counts toward joins) | ✓ |
| Schedule meetings | ✗ (paywall) | ✓ |
| Active tasks | **5** | Unlimited |
| Active reminders | **3** | Unlimited |
| Meeting reminder toasts | ✓ | ✓ |
| Backgrounds | **2 images + 2 videos** | All |
| Dark mode | ✓ | ✓ |

When a limit is hit, show a small dialog ("You've used 3 of 3 free joins today. Go Pro for unlimited.") with **See plans** (opens the paywall) and **Not now**.
