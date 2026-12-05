# myTennisPal Firestore Security Specification

## 1. Data Invariants
1. **Owner-Only PII Isolation (`/users/{userId}`)**: User profile documents contain PII (`email`, `name`, `age`, `gender`) and may ONLY be read (`get`), created, updated, or deleted by the authenticated owner whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`. Collection-wide `list` on `/users` is strictly denied (`if false`).
2. **Master Gate Relational Sync (`/users/{userId}/sessions/{sessionId}`)**: Stroke analysis sessions belong exclusively to an existing verified parent `/users/{userId}` document (`exists(/databases/$(database)/documents/users/$(userId))`). Listing sessions requires `isOwner(userId)` AND `resource.data.userId == request.auth.uid` (no `get()` inside `allow list`).
3. **Strict Schema & Shadow Field Rejection**: Both `create` and `update` enforce `keys().hasAll(...) && keys().hasOnly(...)` via `isValidUserProfile` and `isValidSessionSummary`, plus `affectedKeys().hasOnly(...)` on every `update`.
4. **Immutable Ownership & Temporal Integrity**: `uid`, `userId`, `id`, and `createdAt` cannot be modified after creation. `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
5. **Bounded Arrays & Strings**: All strings enforce explicit `.size()` bounds; `injuries` and `equipment` lists are bounded to `1 <= size <= 10` with first-element type verification.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Profile Create**: `{ uid: "u1", email: "a@b.com", ... }` with `auth = null` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: Valid profile payload with `auth = { uid: "u1", token: { email_verified: false } }` -> `PERMISSION_DENIED`.
3. **Cross-User Profile Read (PII Leak)**: User `u2` performs `get(/users/u1)` -> `PERMISSION_DENIED`.
4. **Users Collection Scrape**: User `u1` performs `list(/users)` -> `PERMISSION_DENIED`.
5. **Identity Spoofing on Create**: User `u1` creates `/users/u1` with `{ uid: "u2", ... }` -> `PERMISSION_DENIED`.
6. **Shadow / Ghost Field Injection (Privilege Escalation)**: User `u1` creates or updates `/users/u1` adding `{ isAdmin: true, role: "admin" }` -> `PERMISSION_DENIED`.
7. **Orphaned Session Creation (No Parent Profile)**: User `u1` creates `/users/u1/sessions/s1` when `/users/u1` does not exist -> `PERMISSION_DENIED`.
8. **ID Poisoning**: User `u1` accesses `/users/u1/sessions/bad$id..123` or a 200-char ID -> `PERMISSION_DENIED`.
9. **Immutable Field Tampering**: User `u1` updates `/users/u1/sessions/s1` changing `userId` or `createdAt` -> `PERMISSION_DENIED`.
10. **Client Timestamp Forgery**: User `u1` sends `createdAt: Timestamp.fromMillis(0)` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
11. **Value Poisoning / Resource Exhaustion**: User `u1` updates `name` with a 10,000-char string or `injuries` with 25 items -> `PERMISSION_DENIED`.
12. **Session Cross-Owner List / Read**: User `u2` queries `collection(db, "users/u1/sessions")` -> `PERMISSION_DENIED`.
