# Security Specification — EduAI Firestore Rules

## 1. Data Invariants
1. **Default Deny**: All unspecified Firestore paths are denied (`allow read, write: if false`).
2. **PII Isolation**: `/users/{userId}` stores email and displayName and is strictly readable/writable only by `request.auth.uid == userId` with `request.auth.token.email_verified == true`.
3. **Master Gate**: Every document in `/users/{userId}/libraryItems/{itemId}` and `/users/{userId}/questions/{questionId}` requires the parent `/users/{userId}` document to exist (`exists(...)`), `request.auth.uid == userId`, `ownerId == request.auth.uid`, and `email_verified == true`.
4. **Immutability & Temporal Integrity**: `uid`, `ownerId`, and `createdAt` are immutable after creation; `createdAt == request.time` on create and `updatedAt == request.time` on create/update.
5. **Path & Payload Hardening**: All document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), all strings enforce explicit `.size()` limits matching `firebase-blueprint.json`, arrays enforce `.size() <= MAX` plus element type check, and strict `keys().hasOnly(...)` / `affectedKeys().hasOnly(...)` block shadow fields.
6. **Secure List Queries**: `allow list` explicitly checks `isOwner(userId) && resource.data.ownerId == request.auth.uid` (no blanket `isSignedIn()` reads).

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated read** on `/users/u1/libraryItems/doc1`.
2. **Cross-user PII read** (`u2` reads `/users/u1`).
3. **Unverified email write** (`email_verified: false` creating `/users/u1`).
4. **Identity spoofing on create** (`u1` creates `/users/u1/libraryItems/doc1` with `ownerId: "u2"`).
5. **Shadow field injection** (`u1` adds `isAdmin: true` to `/users/u1` or `/users/u1/libraryItems/doc1`).
6. **Immutable field tampering** (`u1` updates `ownerId` or `createdAt` on an existing `libraryItem`).
7. **Forged client timestamp** (`u1` sets `createdAt` to a past timestamp instead of `request.time`).
8. **ID poisoning** (`u1` creates document with ID `"bad/id$with*symbols"` or length > 128).
9. **Oversized string DoW payload** (`u1` sets `title` > 200 chars or `content` > 120000 chars).
10. **Array flooding / wrong type** (`u1` sets `tags` with 15 items or `[12345]`).
11. **Invalid enum value** (`u1` sets `docType: "maliciousType"` or `cognitiveLevel: "Hacker"`).
12. **Orphaned subcollection write** (`u1` writes `/users/u1/questions/q1` before `/users/u1` parent exists).
