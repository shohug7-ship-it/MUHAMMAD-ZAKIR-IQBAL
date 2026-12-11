# FR Wallet Cloud Security Specification

## 1. Data Invariants
1. Every personal financial document under `/users/{userId}/{collection}/{docId}` is readable and writable strictly by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`).
2. Document and user path identifiers must match `^[a-zA-Z0-9_\-\.]+$` and stay `<= 128` characters to prevent ID poisoning.
3. Unauthenticated users and cross-user UIDs are denied all read, list, create, update, and delete access across all collections.
4. Financial documents enforce bounded field counts (`<= 45` keys) and bounded string lengths to protect against payload exhaustion while preserving schema compatibility with the FR Wallet Android APK.
5. Numeric amounts (`amount`, `principal`, `balance`, `sentEur`, `limitAmount`, `targetAmount`) must be numbers (`int` or `float`) within sane bounds.

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated read on `/users/{uid}/incomes`.
2. Cross-user list query on `/users/{otherUid}/expenses` by signed-in attacker.
3. Unverified email account (`email_verified: false`) attempting write to `/users/{uid}/incomes/inc1`.
4. Oversized document ID (`1500` chars) on `/users/{uid}/expenses/{badId}`.
5. Shadow field flooding (`60` keys) on `/users/{uid}/investments/inv1`.
6. Oversized title string (`5000` chars) on `/users/{uid}/expenses/exp1`.
7. Non-numeric `amount` (`"1000"`) on `/users/{uid}/incomes/inc2`.
8. Arbitrary path traversal or unmapped collection `/users/{uid}/admin_secrets/key1`.
9. Direct write to root `/incomes/inc1` outside `/users/{uid}`.
10. Cross-user delete on `/users/{otherUid}/goals/g1`.
11. Unbounded array injection (`hiddenDashboardCardIds` with 200 items) in `app_settings`.
12. Cross-user read on `/users/{otherUid}/app_settings/main`.
