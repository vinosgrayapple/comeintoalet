# Google account and private cloud diary

Status: v1.2.0 release candidate; cloud setup complete. Firebase project rhythm-diary-aw-2026, project number 495105913751, is owned by topquiality.aw@gmail.com. Google Cloud and Firebase terms were accepted by the owner.

## Provider and project

Google Sign-In through Firebase Authentication; Firestore stores account records. GitHub Pages remains the app host. Google is the only enabled app sign-in provider. Popup sign-in avoids Firebase redirect-storage restrictions on a third-party host.

The Web App is 1:495105913751:web:31d974650905dc5615cad2. Auth domain: rhythm-diary-aw-2026.firebaseapp.com. Authorized domains include vinosgrayapple.github.io and local test origins. Google provider enabled state and OAuth client presence were read back from Identity Toolkit API. Firestore Standard database (default) is in europe-west3 and reports freeTier=true. Cloud Billing API reports billingEnabled=false. firestore.rules was compiled and deployed to this explicit project.

Task-scoped Firebase CLI authentication is outside the repository. Use XDG_CONFIG_HOME=/home/vinos/.config/rhythm-firebase and --account topquiality.aw@gmail.com. Existing work projects were not used or modified. src/firebase-config.json contains only public Web SDK configuration, never an admin credential.



## Application structure

- useAccount holds one Firebase Authentication subscription, readiness, sign-in/out state and provider errors.
- AccountPanel shows Google identity, sync status, retry, migration and logout.
- useDiary keeps the original guest key and switches account storage to rhythm-account-v1:{uid}.
- A durable per-record operation queue is stored atomically with each account's local snapshot. Writes are sent through a CloudTransport; Firebase implementation uses the modular Firestore SDK with memory cache and realtime subscriptions. Durable offline state and unsent operations remain in the app-owned, UID-scoped local store.
- Records live at users/{uid}/people/{id} and users/{uid}/entries/{id}. Deletion is an entry delete; people are archived.
- Synchronization reads remote data, overlays unsent changes, then flushes operations one by one. Different devices do not upload whole-diary replacements. Changes to the same entry use last completed write; the UI does not offer a revision-history conflict resolver.
- Synchronization runs after local edits, on network recovery, when returning to the app and on explicit retry. Realtime collection subscriptions apply cloud changes without full-history polling. A 30-second retry timer only runs synchronization when there are pending changes.
- Epoch guards prevent an old account's async responses from replacing a newly selected account's state.
- First sign-in offers explicit migration of guest data. Existing account IDs are preserved and not overwritten by migration. The original guest backup is retained.
- Logout shows the separate guest diary. Account caches and pending changes remain bound to their UID; logging into a different account does not load or upload the previous account's cache.

## Access control

firestore.rules grants reads/writes only to the UID matching the path. It also restricts fields, IDs and field sizes/types. No public reads are permitted. Provider display name/email come from Firebase Auth; server service-account keys are not used in the browser. Firebase Web SDK config is public configuration, not a database access credential.

## Release and acceptance

Public Firebase configuration, .firebaserc, provider configuration and rules are tracked. The production frontend is released through the existing GitHub Pages workflow after local validation. Auth and Firestore deployment are separate explicit CLI operations; a frontend push does not redeploy database rules.

The Google popup was opened from the application and reached the Google account identifier screen. A real password/OTP was not entered. A CLI OAuth token was intentionally rejected by Firebase due to the token belonging to the CLI OAuth client; it was not whitelisted or treated as an app login. No live user diary records were written during that probe. Real end-user sign-in completion, importing phone records and cross-device readback need the user's first app login; do not report emulator tests as that acceptance.

## Verification performed

16 unit tests (including realtime subscription updates and unsubscribing on account switch): existing diary rules/date formatting; migration; per-account separation; offline queue across reopening; late responses after account switch; new edits during an in-flight write; local storage failures; malformed guest data; queue validation; a new account's default person; retry after cloud-write failure.

Production unauthenticated Firestore read returned 403 PERMISSION_DENIED. Firestore emulator checks: owner allowed, another account and anonymous users denied, private collection reads denied, unauthorized create/update/delete denied, invalid fields and sizes denied. These tests use emulator identities rather than real Google OAuth.

Commands:

    npm test
    npm run build
    npm exec --yes --package=firebase-tools -- firebase emulators:start --only firestore,auth --project demo-rhythm
    node scripts/test-cloud-rules.mjs
    npm run preview -- --port 4173
    node scripts/smoke.mjs

Firebase emulator requires Java 21 or newer. A temporary JRE used for local verification lives outside the repository. Firebase CLI account listing was read-only.

UI checks: production build; Ukrainian and English smoke flows; Google popup reaches accounts.google.com and the identifier field; account panel uses the Google brand asset. Firebase vendor modules are split into separate build chunks, and all are included in the PWA precache.
