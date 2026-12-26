# RETAC HR review — reconstructed, approval required

Base f277bd16d54793e62f94e0b460d7ee0624c55e19. No publication, real account creation or production database operations. This is a reconstruction, not recovery of 2f25efa7. The archived application is a review build using the public web client settings published by retac-vacation Hosting. Do not run this build against live data during QA. Production build entry assets/index-kC4nb_3z.js. No private credentials included.

## Outstanding review gates

* Reconstructed firestore.rules Git blob 21d5c91dde8a81cf600c97b8243c62f37e3c403c differs from 1c362a74d5d61c594e38e374a2c23147c24fdcfa. Prior bytes unavailable, so exact differences against that blob are unknown. See evidence/approval.rules.diff for the complete diff against published base (81 additions, 13 deletions). Review and reapprove before any deployment.
* Official public/logo.png and dist/logo.png byte-identical SHA256 d455e7be57cc69e65636a33579ef055225c573f1ee3137e07475675cd1eb1210, RGBA 1774×887. No recovery or self-signup control was added.

## Additional security review required

Emulator reproduced orphaned history reads after deletion and stale profile reads on ID reuse in reconstructed blob 912ef69ddf80dd4b9c4377e20196baf69179c3a5. See evidence/stale-before.txt and stale-fix.diff. Scoped reads now require a current employee. Creating employees at previously audited employee paths is denied using the pre-write head. This narrows access. UI creates random document IDs. Retired employee codes remain distinct from IDs. Privileged Console imports bypass rules and must never reuse deleted document IDs or Firebase Auth UIDs. Revoke links before removal. Client rules cannot detect an Auth UID recycled outside the app. Emulators only. No production writes.

## Access and audit

* accessAdmins/{uid} role admin stays console-managed. Only these admins can manage the workspace and read audit. Create identities separately in Firebase Console, verify UID and employee before linking in Settings. Revoke links there before employee deletion or UID reuse. Disable the Auth account separately if needed. The UI cannot verify UID existence through the Admin SDK. Legacy roles remain inert metadata.
* accounts/{uid} holds employeeId and role. Profile permits reading one's own link and direct employee record (all fields), no employee collection listing. History adds only one's own leave documents including notes. No linked-user writes, policies, credits, or audit access. Unlinked non-admin users are denied. Admin cannot link self or other admin. No retroactive auto-link.
* Each client mutation in employees, leaves, credits, departments, roles, settings, accounts and policies requires a new immutable audit event (actor UID, server timestamp, entity, target, action) and matching private auditHeads pointer in the same batch. UI shows latest 100. Writes now incur three writes and extra checks per operation. Identical no-op updates rejected. Console/Admin SDK bypass rules and need independent operational controls.
* Leave update is admin-only. Existing overlap warning excludes the edited row, remains advisory as in base. Credits remain immutable. Policies use effective UTC year at write time, current or future, integers 0–366 for annual, senior, weekly. Latest applicable defaults apply only where no employee override exists. Existing usage is untouched. No data migration. Current-year defaults can change computed balances for that year.

## Release and rollback

Pause writes, retain base rules and Hosting release, review diff and emulator tests, verify account allowlist, then only with explicit approval deploy paired rules before Hosting and force client refresh. Verify access, error handling and role scope before resuming. Old clients cannot save under new audit requirements. On rollback freeze writes again, restore previous release and rules together, retain new collections, reconcile any newly applied policies and links before resuming. Base clients do not enforce audit or support scoped users.

## Evidence and reproduction

npm ci then node --test scripts/*.test.mjs (16 passing). Use isolated demo project names only. Firestore standalone emulator on 127.0.0.1:8791 loaded with firestore.rules, project demo-retac-entitlements for node scripts/entitlement-rules.mjs. Fresh Firestore on same port with project demo-retac-review plus Auth on 9099 for node scripts/session-emulator.mjs. Set CHROME_PATH to Chromium. Test profiles used fake users. See evidence/security.txt and session.txt.

VITE_USE_DEMO_DATA=true npm run build -- --mode test --outDir ../demo for scripts/review.mjs and QA_SHOTS=1 node scripts/credit-check.mjs (create ../qa and evidence first). Browser checks include six routes at 320/390/768/1366 across Arabic and English, dark and light, mobile menu/footer, and login at six sizes. Compare before-* baseline and after images. Four flow runs with synthetic records. Copy ../qa/final-* to evidence before python scripts/verify-reports.py with openpyxl and PyMuPDF. Six spreadsheets parsed and totals checked, six raster PDFs opened and rendered, not text-extracted. Loader check uses mock pending auth. No device-native password manager tested.

VITE_USE_DEMO_DATA=true VITE_FIREBASE_API_KEY='' npm run build -- --outDir ../fail with other config unset, then npm run build with authorized public web settings and demo off. node scripts/release-smoke.mjs checks missing config and production login with external requests blocked. Production chunks trigger Vite size warning. No live Auth or Firestore verification.
