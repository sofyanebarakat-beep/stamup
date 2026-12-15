# Google Business Profile module: Step 1 architecture

Status, 15 December 2026: decisions C and D validated. Database, Google sign-in and choice of business are installed and published; a connection with the real Google has not been tested yet. Reviews and statistics are not synchronized yet. Current documentation: `supabase/google-business-profile.md` and `supabase/google-oauth-setup.md` in SbMarketing, which replace sections 4 and 5 where they differ.

**Conclusion.** The module fits the existing Stamup architecture: the `#reviews` page, the `google_reviews` permission, the Super Admin screens, the scheduled jobs and the secret storage can all be reused. Three things must be settled first:

1. **Google must approve API access.** Until then the quota is 0 and no real data can be read.
2. **Google limits storage of its data to 30 days** and forbids aggregating stored data. The plan therefore reads long history live from Google instead of building a permanent copy.
3. **The connection needs a Google OAuth review**, most likely including a demo video and an updated privacy policy.

The decisions to validate are in section 9.

## 1. Audit of what exists

Sources: the code in `stamup` (front end) and the migrations and Edge Functions in `SbMarketing` (shared Supabase backend). The live database could not be read during this audit, so the migrations are the reference. Compare them with the live schema before writing the first migration.

### Reusable as is

| Component | Where | Use in the module |
|---|---|---|
| `#reviews` route and page | `client.js`, `reviews()` | Becomes the six-tab page |
| Paid permission | `client_feature_access.google_reviews` | The only on/off switch |
| Server-side check | `client_has_feature(client, 'google_reviews')` | Used in every new policy and function |
| Admin check | `is_platform_admin()` | Super Admin access |
| Permission screen | `admin-workspace.js`, `renderFeatures()` | Activation per client |
| Manual statistics | `client_google_reviews_metrics` (one row per month) | Kept, shown separately from Google data |
| Review link | `butcher_profiles.google_review_url` | Kept; can be filled from Google's own review link |
| Automatic invitation | `loyalty_automation_settings`, `save_my_loyalty_features()` | Kept |
| Link setup request | `client_request_google_review_setup()` and `client_credit_requests` | Model for activation requests |
| Client notifications | `client_notifications` | New review, connection lost |
| Event log | `loyalty_audit_logs` | Review link clicks, connection and reply history |
| Scheduled jobs | `pg_cron`, `pg_net`, `x-cron-secret`, Supabase Vault | Synchronization |
| Interface | `ov-tabs`, `stat()`, `panel`, `badge`, `growthBadge()`, `enhanceChart()` | Tabs, figures and charts |

### Gaps and problems found

| Finding | Consequence | Plan |
|---|---|---|
| The admin form proposes a rating of **4.8** when none is saved | An invented rating can be saved by mistake | Leave the field empty |
| "Demander à Stamup de le faire" creates **two requests**: the RPC adds one, then `client.js` adds another with a different title | Duplicate work, and the second can cost 1 credit | Keep only the RPC request |
| Review link clicks are not recorded | "Click tracking" does not exist yet | Add a redirect link (section 5) |
| The review e-mail is branded "Les Artisans Bouchers" for every shop | Wrong brand for Stamup clients | Correct the template before extending invitations |
| `load()` reads every module's data when the dashboard opens | Google data would slow every page | Separate file, loaded only on `#reviews` |
| Published `butcher_profiles` rows are publicly readable | Not a safe place for Google data | Never store connection data there |
| One Stamup account is one shop | Several Google locations need their own table | Section 4 |
| Team members only have loyalty routes | They cannot open reviews | Unchanged |

## 2. Client Dashboard plan

Route: `#reviews`, with tabs using the existing `ov-tabs` style. New file `google-reviews.js`, loaded on first opening. `client.js` keeps only the route and the permission check.

| Tab | Content | Source |
|---|---|---|
| **Vue d'ensemble** | Rating, total reviews, new reviews (30 days), response rate, unanswered reviews, last synchronization | Google; otherwise manual statistics labelled "Saisie par Stamup" |
| **Avis clients** | List with filters (stars, answered or not, period, with text, location), search, reply, edit or delete a reply, existing templates as a starting point | Google |
| **Réputation** | Rating evolution, split from 1 to 5 stars, monthly volume, same month last year | Calculated on display from current Google reviews |
| **Performances Google** | Impressions (Search and Maps, mobile and desktop), calls, website clicks, directions; 30 days, 3, 6 or 12 months; comparison with last year | Performance API |
| **Collecte d'avis** | Existing QR code, link, download, automatic invitation and "ask Stamup"; plus clicks on the link | Existing and new click events |
| **Paramètres** | Connect, choose locations, main location, sharing with Stamup, synchronize now, disconnect | Connection status |

Page states: module not active, not connected, connecting, choose a location, first synchronization, ready, reconnect needed, Google unavailable, location not verified. An empty result says so; it never shows 0 or a sample figure.

**Rules for the figures**
- The rating and total come from Google and are never recalculated.
- The rating curve is calculated from reviews that still exist. Deleted reviews are missing, so it can differ from the rating displayed at the time. The page states this.
- Manual and Google figures never appear in the same chart.
- A reply is sent only when a person clicks "Publier". Google may hold or reject it, so its status is displayed.

**Difference from Goodays.** Goodays invites customers to Google when their satisfaction score is high enough. Google's policy forbids selectively asking for positive reviews, and forbids rewards in exchange for a review. Stamup invites customers on visits or loyalty rewards, without asking about satisfaction first. This must stay so, and no stamp may be given for a review.

## 3. Super Admin plan

| Need | Where |
|---|---|
| Activate or deactivate per client | Existing "Client features" switch |
| Activation requests | Existing "Crédits et demandes", request at 0 credit |
| Connections, locations, last synchronization, errors | New "Google Business" page, listing one row per client |
| Client statistics | Same page, only if the client turned on sharing |
| Retry a synchronization, force a disconnection | Buttons on the same page, recorded in the event log |
| Manual statistics | Existing report form, unchanged except the 4.8 default |

The admin sees the connection state and error code, never a token. The admin cannot reply to reviews in this version: Google requires the client's authorization for that.

**When the module is deactivated:** synchronization stops, the database hides the data immediately, the Google data is deleted after 7 days and the token is revoked. Reactivation within 7 days loses nothing; later, a new connection is required. QR code, review link and automatic invitation stay available where loyalty already uses them.

**Caution:** "Ouvrir l'espace" opens a real client session. The Google connection button must be disabled in that mode, so that Stamup staff cannot connect their own Google account to a client.

## 4. Database plan

Five new tables. None duplicates an existing one: `client_google_reviews_metrics` holds one manual row per month and cannot hold individual reviews or daily figures.

| Table | Main content | Who reads it |
|---|---|---|
| `client_google_connections` | client (unique), Google account label, status, scopes, sharing consent, Vault secret reference, hashed OAuth state and expiry, last error | Nobody directly; safe fields through an RPC |
| `client_google_locations` | client, Google account and location IDs, name, address or service area, Place ID, review link, verified, selected, main location, rating, total, next and last synchronization | Client and admin |
| `client_google_reviews` | location, review ID, author as shown by Google, stars, text, dates, reply, reply status, `fetched_at` | Client; admin if shared |
| `client_google_performance_daily` | location, date, metric, value, `fetched_at`; last 30 days only | Client; admin if shared |
| `client_google_sync_logs` | location, job, start, end, result, error code, number of calls; no review content | Admin |

**Isolation**
- Every table has `client_id` and row level security: `client_id = auth.uid() and client_has_feature(auth.uid(), 'google_reviews')`.
- Admin access: `is_platform_admin()`, with the sharing condition on reviews and performance.
- The browser has no write access. Only Edge Functions write.
- A composite key (`location_id`, `client_id`) prevents a review from being attached to another client's location.
- No access for `anon` or for team members.

**Retention:** a daily job deletes reviews and performance rows not refreshed for 29 days. Reconnecting or synchronizing refreshes them.

**Tokens:** the refresh token is kept in Supabase Vault, readable only by a function reserved for `service_role`. Access tokens are used in memory and never saved or logged.

## 5. Edge Functions and flows

| Function | Role | Access |
|---|---|---|
| `google-business` | Start connection, finish connection, list and select locations, long history, reply, synchronize now, disconnect, admin status | Signed-in user; permission checked on each action |
| `google-business-sync` | Scheduled synchronization, cleanup, later Google notifications | Cron secret; signed Google token for Pub/Sub |
| `review-link` | Records a click, then redirects to the shop's saved review link | Public; redirects only to that saved link |

**Connection**
1. The client clicks "Connecter Google". The function checks the permission and creates a random state, valid for 10 minutes and usable once.
2. Google shows its consent page for `business.manage`, with offline access.
3. Google returns to `https://stamup.app/loyalty/google/callback/`, a small page that passes the code to the function with the client's Stamup session.
4. The function checks that the state belongs to that client, exchanges the code and stores the refresh token in Vault.
5. Locations are listed. One is proposed automatically if it is the only one; otherwise the client chooses.
6. The first synchronization starts.

The callback is on `stamup.app` because Google asks for proof of ownership of the domains used, which is not possible for `supabase.co`. This is separate from Stamup sign-in, which does not change.

**Mobile app:** Google blocks sign-in inside embedded app browsers. In this version the app explains how to connect from the website; everything else works in the app.

**Synchronization**

| Data | Frequency |
|---|---|
| New and modified reviews | Every hour, most recent first, stopping at the first known unchanged review |
| All reviews, to detect deletions | Every week |
| Rating, total, business information, last 30 days of performance | Every day |
| Long performance history | Live, when the tab is opened |

A job runs every 10 minutes and takes only the locations that are due, with a lock against double processing. "Synchroniser maintenant" is limited to once every 15 minutes.

**Errors**

| Google answer | Action |
|---|---|
| 401 or `invalid_grant` | Status "Reconnexion nécessaire", client notified once, synchronization stopped |
| 403 | Location or access problem, shown in the admin |
| 429 or 5xx | Retry later with increasing, randomized delays |
| Location not verified | Clear message; reviews cannot be read by the API |

**Quota:** Google gives 300 requests per minute per API, and 10 edits per minute per profile, a limit that cannot be raised. (Google does not say whether replies count as edits, so the plan assumes they do.) With 100 locations, hourly review checks need about 100 requests per hour. The job stays below 150 per minute.

## 6. Google APIs

| Need | API and method |
|---|---|
| Accounts | Account Management v1, `accounts.list` (20 per page) |
| Locations | Business Information v1, `accounts.locations.list` (100 per page, `readMask` required) |
| Reviews, rating, total | My Business **v4.9**, `reviews.list` (50 per page, verified locations only) |
| Reply | v4.9, `reviews.updateReply` and `deleteReply` (4096 bytes maximum) |
| Performance | Performance v1, `fetchMultiDailyMetricsTimeSeries` |
| Instant alerts (later) | Notifications v1 with Pub/Sub, `NEW_REVIEW` and `UPDATED_REVIEW` |

**Metrics:** the four `BUSINESS_IMPRESSIONS_*` values (desktop and mobile, Search and Maps), `CALL_CLICKS`, `WEBSITE_CLICKS`, `BUSINESS_DIRECTION_REQUESTS`.

**Review API version:** Google also offers a new Reviews API, `v1alpha`, but says not to use alpha features in production. Version 4.9 remains available with no announced end date. All review calls go through one adapter file, so the later change stays limited.

**Service-area businesses:** `serviceArea.businessType` identifies them. The page shows the service area and does not require an address.

## 7. Google Cloud configuration

1. Create a Google Cloud project reserved for Stamup and note its number.
2. Request access with the [Business Profile API form](https://support.google.com/business/contact/api_default), "Application for Basic API Access". Google requires:
   - a Business Profile verified and active for at least 60 days, yours or a client's;
   - a website representing that business;
   - a request sent from an e-mail that is owner or manager of the profile.
3. Wait for approval: the quota changes from 0 to 300. Google's FAQ mentions 14 days.
4. Enable Google My Business, Account Management, Business Information and Performance. Google's setup page asks for further APIs to be enabled as well. Add Notifications and Pub/Sub later.
5. Configure the external consent screen: Stamup name, logo, `stamup.app`, privacy policy, terms of service, scope `business.manage`.
6. Verify `stamup.app` in Google Search Console.
7. Create a "Web application" OAuth client with the callback address above, and a separate client for testing.
8. Submit the app for verification if the console marks the scope as sensitive: written justification and an unlisted demo video. Google says up to 10 days.
9. Save the client ID, client secret and cron secret as Supabase secrets. Both repositories are public: no secret may be committed.

In "Testing" mode, the connection expires after 7 days. An unverified app that shows Google's warning screen is limited to 100 new users.

**Privacy policy:** it currently mentions Google Wallet and Google Fonts only. It must add the Business Profile data read, its purpose, the 30-day retention, sharing with Stamup, and how to disconnect. Review authors are personal data under GDPR.

**Terms of service:** Google's consent screen asks for a link, and no such page was found on `stamup.app`. It has to be written.

## 8. Blockers and risks

| # | Subject | Level | What is needed |
|---|---|---|---|
| 1 | API access not requested or not confirmed | Blocking | An eligible profile and the form |
| 2 | 30-day storage limit, no aggregation of stored data | Blocking for permanent history | Validate decision A; ask Google to confirm the interpretation |
| 3 | OAuth verification and legal pages | Blocking for opening to clients | Privacy policy, terms, video |
| 4 | Performance history length and delay not found in the pages consulted | To test | Check with the first approved account before promising 12 months |
| 5 | Review API v4.9 is the older version | Moderate | Adapter; monitor announcements |
| 6 | Live database not compared with the migrations | Moderate | Compare before the first migration |
| 7 | A push to `main` publishes the website | Moderate | Work on a branch; separate Supabase test project |
| 8 | Google tightens Pub/Sub on 31 January 2027 | Low | Topic in the same project as the OAuth client |

Google's policy also gives a departing client seven business days to take back control of their account. Immediate disconnection covers this.

## 9. Decisions to validate

| | Question | Recommendation |
|---|---|---|
| A | How should long history work? | Read it live from Google and keep no Google data beyond 30 days |
| B | Which review API? | v4.9 now, v1alpha when Google declares it stable |
| C (validated) | What can Stamup see? | Connection status always; reviews and statistics only if the client agrees |
| D (validated) | What do clients without the module see? | "Avis Google" with a lock and a "Demander l'activation" button, instead of a hidden menu |
| E | Several locations? | Unlimited selection, with one main location for the QR code |
| F | Can team members use reviews? | Not in this version |
| G | Instant notifications? | After launch; hourly synchronization first |

## 10. Next steps after validation

| Step | Content | Condition |
|---|---|---|
| 2 | Google request, consent screen, legal pages, test environment; fixes for the 4.8 default and the duplicate request | Decisions A to G |
| 3 | Tables, policies, isolation tests | Live schema compared |
| 4 | Connection and location choice | API approved |
| 5 | Synchronization, errors, cleanup | Step 4 |
| 6 | Six client tabs | Step 5 |
| 7 | Super Admin page | Step 5 |
| 8 | Pilot with one client, then OAuth verification and opening | Your approval |

**Acceptance tests**
- Client A can never read client B's data, including by changing an identifier.
- Deactivation blocks the page, the database and the synchronization.
- No token appears in a response, a log or the browser.
- An expired, reused or foreign state is refused.
- A revoked Google access shows "Reconnexion nécessaire".
- No Google row is older than 30 days.
- Existing QR codes, manual statistics, templates, invitations and loyalty cards still work.

## Sources

- Google: [access](https://developers.google.com/my-business/content/prereqs), [setup](https://developers.google.com/my-business/content/basic-setup), [FAQ](https://developers.google.com/my-business/content/faq), [quotas](https://developers.google.com/my-business/content/limits), [policies](https://developers.google.com/my-business/content/policies)
- Reviews: [v4.9](https://developers.google.com/my-business/reference/rest/v4/accounts.locations.reviews/list), [API versions](https://developers.google.com/my-business/content/api-versions), [migration](https://developers.google.com/my-business/content/reviews-migration), [rating manipulation policy](https://support.google.com/contributionpolicy/answer/7400114)
- Other APIs: [locations](https://developers.google.com/my-business/reference/businessinformation/rest/v1/accounts.locations), [metrics](https://developers.google.com/my-business/reference/performance/rest/v1/DailyMetric), [notifications](https://developers.google.com/my-business/content/notification-setup)
- OAuth: [tokens](https://developers.google.com/identity/protocols/oauth2), [verification](https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification), [unverified apps](https://support.google.com/cloud/answer/7454865)
- Goodays: [Google e-reputation](https://help.goodays.co/e-r%C3%A9putation-google), [Google redirection](https://help.goodays.co/la-redirection-google)
