# Google Play Privacy & Compliance Audit — Stamup

Audit date: 21 December 2026

App/package: Stamup Business / `fr.sbmarketing.stamup.merchant`

Developer shown in the project: SB MARKETING SOLUTIONS LTD (company no. 17600677)

Privacy contact shown in the project: `contact@sbmarketing.fr`

## Executive status

This repository is **not yet fully ready for a compliance attestation or guaranteed Google Play approval**. The client-side privacy, legal-navigation and permission-prompt issues found here have been corrected. The principal remaining blocker is that the Supabase migrations, RLS policies and Edge Functions are not in this repository; therefore tenant isolation, deletion execution, OAuth revocation, storage policies and retention jobs could not be verified or changed. The README says those resources live in the separate shared SbMarketing repository.

## Issues and fixes

| Risk | Finding | Result |
|---|---|---|
| Critical | No verifiable account-deletion backend or destructive deletion RPC/Edge Function in this checkout. | Public and in-app request paths added, but backend deletion, session revocation, token removal and OAuth cleanup remain unverified and must be implemented/audited in the Supabase repository. |
| Critical | RLS, storage bucket policies and merchant isolation cannot be audited from this checkout. Browser queries filter by merchant IDs, but client filters are not a security boundary. | Not claimed fixed. Obtain the backend repository and run two-tenant negative tests before release. |
| High | Native notification permission was requested automatically about 1.5 seconds after dashboard load. | Automatic registration removed. Permission is requested only after an explicit settings/test action and an in-app disclosure. |
| High | No complete in-app Privacy & Legal section. | Added Privacy Policy, Terms, permission guidance, notification preferences, data-access request, account deletion and privacy-support actions under Settings. |
| High | Play account-deletion URL pointed to a privacy-policy anchor rather than a dedicated deletion resource. | Added `https://stamup.app/delete-account/` with consequences, personal-account/workspace distinction, explicit confirmation and identity-verification instructions. |
| Medium | Privacy links were present at registration but not clearly on the login screen. | Added persistent unauthenticated FR/EN Privacy, Terms and Delete Account links. |
| Medium | Location prompt lacked a complete prominent disclosure immediately before the Android prompt. | Added a disclosure before each merchant precise-location request, describing collection, storage, purpose and no background tracking. |
| Medium | Existing policy did not explicitly cover child audience, policy updates, security limits, device/push identifiers, or the absence of camera/NFC access in the merchant app. | Added verified FR/EN disclosures. |
| Medium | Play Store guide under-declares collected data (only email and precise location). | Corrected answers are supplied below; the guide must be updated in Play Console manually. |
| Low | `android:allowBackup="true"` permits platform backup of app/WebView data. | Not changed without device testing; review whether authentication/local storage is excluded or set `allowBackup=false` before release. |

## Verified implementation and data flows

- Merchant account creation uses Supabase Auth and collects business name, email, required phone and city/location text (`docs/loyalty/assets/auth.js`, `docs/loyalty/index.html`).
- The dashboard reads merchant profile, programme, customer memberships, visits, rewards, staff, support messages, content, SEO/social/ads metrics and related workspace records from Supabase (`docs/loyalty/assets/client.js`).
- Authentication sessions and UI preferences persist in WebView/browser local or session storage. The native bridge also stores the FCM/APNs token and OTA version locally.
- Merchant location is accessed only after the user presses a detect button. Coordinates can be stored in `butcher_profiles`; reverse/forward geocoding calls BigDataCloud. There is no background-location code or permission.
- Customer geolocation is used by the hosted loyalty-card flow for optional on-site fraud checks; the policy states exact coordinates are not retained, while a rejected distance may be logged. Backend verification is still required.
- Native push uses Capacitor Push Notifications/Firebase Messaging. After consent, the token, platform and authenticated user are sent through `register_my_merchant_device`. Push registration is no longer automatic.
- QR codes are generated/displayed. The merchant Android app does not declare or invoke camera permission. NFC is marketing/link functionality; the app declares no NFC permission and contains no NFC API.
- Firebase is used for Cloud Messaging. No Firebase Analytics, Crashlytics or Ads dependency/use was found.
- No ad SDK, advertising-ID permission, audience analytics tag, camera API, microphone API, contacts, SMS, call-log, health data or files/media permission was found in the merchant Android app.
- Optional Google Business Profile functionality, Wallet, Resend email, browser/web push, Supabase, GitHub Pages and BigDataCloud are disclosed in the privacy policy. Google OAuth token storage/revocation is described by the UI/policy but requires backend verification.
- Paid packs and optional products are described, but no Google Play Billing SDK or in-app native checkout was found. Financial transaction data is therefore not evidenced as collected by this Android binary; verify any external ordering/payment flow separately.

## Android permissions

The source manifest targets SDK 36. The most recent locally generated merged manifest available was for an older build (version 1.0.1), so a fresh CI merged-manifest check is mandatory.

| Permission | Source | Use / sensitivity | Runtime | Decision |
|---|---|---|---|---|
| `INTERNET` | App | HTTPS access to Stamup, Supabase, OTA and providers; may transmit user data. | No | Retain. |
| `ACCESS_NETWORK_STATE` | App | Connectivity awareness by the WebView/native libraries. | No | Retain pending device regression test. |
| `POST_NOTIFICATIONS` | App | Optional merchant alerts. Push token is a device identifier. | Yes, Android 13+ | Retain; now requested only after disclosure and user action. |
| `ACCESS_COARSE_LOCATION` | App | Supports the optional merchant location flow. Sensitive location. | Yes | Retain while precise location remains available; user may refuse and type/search an address. |
| `ACCESS_FINE_LOCATION` | App | Optional one-time precise merchant location used to store shop coordinates. Sensitive location. | Yes | Retain; requested in context after disclosure. |
| `WAKE_LOCK`, `com.google.android.c2dm.permission.RECEIVE` | Firebase Messaging merge | Delivery of opted-in push messages. | No | Retain while native push exists. |
| `RECEIVE_BOOT_COMPLETED`, `FOREGROUND_SERVICE` | WorkManager merge (Capgo updater dependency) | Library scheduling/update infrastructure. | No | Verify actual need with current merged manifest; remove the originating dependency only if OTA is removed. |

Not present: background location, camera, NFC, storage/media, microphone, contacts, phone, SMS/call log, Bluetooth, health, biometric, installed-app inventory or advertising ID.

## Google Play Data Safety answers

“Shared” below follows Google Play’s definition. Transfers to processors acting on the developer’s behalf are not normally declared as sharing, but Google Business/Wallet user-directed transfers and provider terms must be rechecked by the Play Console owner.

| Google category / type | Collected | Shared | Ephemeral | Required | Purpose and storage | Retention/deletion | Evidence |
|---|---:|---:|---:|---|---|---|---|
| Personal info — name | Yes | No evidenced | No | Merchant business/contact name may be required; customer name required for card | Account/loyalty functionality; Supabase | Account/card lifetime and deletion process; exact backend execution unverified | Auth form; memberships/profile queries |
| Personal info — email | Yes | No evidenced | No | Required for merchant auth and customer card | Account management, communication, loyalty; Supabase/Resend | Policy schedule; deletion request available | Auth, policy, email features |
| Personal info — phone | Yes | No evidenced | No | Required in current merchant registration; optional for loyalty customers | Account/loyalty functionality; Supabase | Policy schedule; deletion request | Registration and profile code |
| Personal info — address / city | Yes | No evidenced | No | City required; exact merchant coordinates optional | Business profile, fraud protection; Supabase | Account/workspace lifetime; deletion request | Auth and position settings |
| Personal info — user IDs | Yes | No evidenced | No | Required | Supabase Auth/account management | Deleted with verified account request; backend unverified | Supabase sessions/profile IDs |
| Location — precise | Yes, optional | No evidenced | No when merchant confirms storage | Optional | Save shop coordinates/fraud protection; Supabase. Customer check should be transient except rejected distance. | Merchant coordinates until changed/account deletion; customer backend behavior unverified | `getCurrentPosition`, profile update, policy |
| Location — approximate | Yes, optional | No evidenced | May be transient during geocoding | Optional | City/address discovery; BigDataCloud and Supabase if confirmed | Confirmed city kept with profile | Auth/position geocoding |
| App activity — app interactions | Yes | No evidenced | No | Required for core loyalty records | Visits, rewards, scans, settings, messages; Supabase | Programme/account retention; deletion backend unverified | Dashboard queries/RPCs |
| App activity — search history | No evidence | No evidence | N/A | N/A | Address/search UI does not evidence a stored search history | N/A | Source review |
| App activity — installed apps / other user content | No evidence of installed-app inventory. Support/content messages and uploads: Yes | No evidenced | No | Optional | Support, content calendar and workspace files; Supabase Storage/database | Workspace/account retention; deletion backend unverified | Client/support/media code |
| App info and performance — crash logs/diagnostics | No app SDK evidence | No evidence | N/A | N/A | No Crashlytics/Sentry found. Hosting/provider operational logs remain unverified. | Provider-controlled | Dependency/source review |
| Device or other IDs — push token | Yes, optional | No under processor interpretation | No | Optional | Push delivery; Supabase plus FCM/APNs | Must be removed on logout/account deletion; backend removal unverified | Mobile bridge RPC/local storage |
| Device or other IDs — advertising ID | No evidence | No evidence | N/A | N/A | No ads SDK or AD_ID permission | N/A | Dependencies and manifest |
| Photos/videos/files | Yes, optional for workspace uploads | No evidenced | No | Optional | Logos, content-calendar media and attachments; Supabase Storage | Workspace/account retention; storage deletion unverified | Storage upload code |
| Messages — other in-app messages | Yes, optional | No evidenced | No | Optional | Merchant/support and customer/business messages; Supabase | Policy says customer messages delete with card; backend unverified | Support/chat queries/RPCs |
| Financial info — payment/purchase history | No evidence in Android app | No evidence | N/A | N/A | No billing/payment SDK found | N/A | Dependencies/source review |
| Web browsing history | No evidence | No evidence | N/A | N/A | External links open in browser; no browsing history collection found | N/A | Mobile bridge |
| Audio, contacts, calendar, health/fitness | No evidence | No evidence | N/A | N/A | No permissions or APIs found | N/A | Manifest/source review |

Data is transmitted over HTTPS (`cleartext=false`, HTTPS Supabase and Stamup endpoints). Do not answer “data deletion available” as fully automated: a public and in-app request path exists, but backend fulfillment still requires verification.

## Public URLs

- Privacy policy: `https://stamup.app/privacy-policy/` (canonical English copy: `https://stamup.app/en/privacy/`; French: `https://stamup.app/confidentialite/`)
- Account deletion: `https://stamup.app/delete-account/`

At audit time the deployed privacy URL returned HTTP 200 over HTTPS. The new deletion URL returned 404 because this commit had not yet been deployed; it must return 200 after GitHub Pages publishes the push.

## Test results

- `python3 scripts/build-legal.py`: pass; generated FR/EN privacy, alias and deletion pages.
- `python3 scripts/seo.py`: pass.
- JavaScript syntax checks for auth, client and native bridge: pass.
- `npm test`: pass, 50/50 tests.
- `npm run ota`: pass; generated the mobile web/OTA bundle.
- Existing privacy URL HTTPS/HTTP check: pass (200).
- New deletion URL pre-deployment check: expected 404; recheck after publishing.
- Android release/merged-manifest rebuild: blocked locally because no working JDK is installed. Use CI or install JDK 21, then run `./gradlew :app:processReleaseMainManifest :app:bundleRelease`.
- Permission acceptance/refusal on physical Android: not run; requires a device/emulator.
- Dedicated test-account deletion: not run; no deletion backend is available in this repository and destructive production operations were prohibited.
- Two-merchant isolation: not run; RLS/backend source and safe test credentials are unavailable.
- Loyalty regression: automated suite passed; physical end-to-end scan/reward test not run.

## Google Play review readiness / manual actions

1. Audit the separate Supabase repository: RLS on every exposed table/view, storage buckets, security-definer RPCs, Edge Function JWT/role checks, service-role secrets, logs and retention jobs.
2. Implement or verify an authenticated deletion function that handles personal-vs-workspace authority, cascades personal data, revokes all Supabase sessions, removes merchant device tokens, revokes connected OAuth grants where applicable, records only a minimal compliance status, and is idempotent. Connect the in-app action to it.
3. Use dedicated merchant A and B test accounts to prove cross-tenant reads/writes/uploads fail, including staff and public-token routes.
4. Build a fresh signed AAB in CI; inspect the current merged manifest and Play SDK Index declarations. Confirm version code/name and upload signing.
5. Test Android 13+ notification grant/deny/don’t-ask-again and precise/approximate/deny location paths. Confirm no permission appears at startup.
6. After deployment, verify both public URLs worldwide, without login/cookies, on desktop/mobile and confirm HTTP 200.
7. Update Play Console Data Safety using this report; do not reuse the incomplete answers in `PLAY_STORE_GUIDE.md`.
8. Declare **Ads: No** only if the release AAB still has no ad SDK/content. Financial features: no native financial feature was found; verify external purchase/order flows before answering.
9. Target audience: adults/business users. Complete IARC based on actual messaging/content features; do not copy an assumed rating.
10. Supply durable reviewer credentials and exact navigation instructions for restricted features, including optional modules. Never place credentials in Git.
11. Confirm Play developer identity matches SB MARKETING SOLUTIONS LTD and that the store listing accurately says merchant-only, account-required, optional location and push.
12. Confirm legally approved retention periods, company/privacy contact, Supabase region, international-transfer safeguards and processor contracts. Existing exact periods were not verifiable from backend configuration.
13. Review `android:allowBackup` and either disable it or add tested backup-exclusion rules for WebView/auth data.

## Files changed

- `scripts/build-legal.py` and generated legal pages under `docs/`
- `docs/delete-account/index.html`
- `docs/loyalty/index.html`
- `docs/loyalty/assets/auth.js`
- `docs/loyalty/assets/client.js`
- `mobile/stamup-merchant/src/mobile-bridge.js`
- generated `mobile/stamup-merchant/www/` and `docs/app-update/` bundle outputs

## Official policy basis

- Google Play User Data policy: https://support.google.com/googleplay/android-developer/answer/10144311
- Data Safety guidance: https://support.google.com/googleplay/android-developer/answer/10787469
- Account deletion requirements: https://support.google.com/googleplay/android-developer/answer/13327111
- App review preparation: https://support.google.com/googleplay/android-developer/answer/9859455
