# Block10 Firestore Security Specification

## 1. Data Invariants
1. **Zero PII in Public Collections**: `players/{uid}`, `playerCodes/{playerCode}`, and `scores/{scoreId}` never store email, phone, or personal identifiers—only player-chosen nickname, generated `playerCode` (`B10-XXXXXX`), avatar hex color, and game metrics.
2. **Atomic Unique Player ID Reservation**: Creating `players/{uid}` must occur in the same atomic batch as reserving `playerCodes/{playerCode}` (`existsAfter` + `getAfter`), preventing duplicate or orphaned player IDs.
3. **Immutable Ownership & Timestamps**: `uid`, `playerCode`, and `createdAt` can never be altered after document creation; `createdAt` and `updatedAt` must strictly equal server `request.time`.
4. **Verified Identity for Writes**: All write operations require `request.auth != null && request.auth.token.email_verified == true` and strict ownership (`request.auth.uid == uid`).
5. **Private Save Isolation**: `userSaves/{uid}` is strictly readable and writable only by its owner (`request.auth.uid == uid`) with `allow list: if false`.
6. **Verified Player Reference on Score Creation**: A score in `scores/{scoreId}` can only be created if `players/{request.auth.uid}` already exists and its `playerCode` matches the score payload.
7. **Strict Keys, Types, and Bounds**: Every document enforces exact key allowlists (`hasAll` + `hasOnly`), string `.size()` bounds, regex patterns, integer bounds, and array `.size()` + element-type checks.

## 2. The Dirty Dozen Adversarial Payloads
1. **Identity Spoofing on Profile Create**: User A tries to create `players/{userB}` with `uid: userB`. -> `PERMISSION_DENIED`
2. **Shadow Field Injection on Profile**: User A sends extra field `isAdmin: true` in `players/{userA}`. -> `PERMISSION_DENIED`
3. **Orphaned Profile Without Code Reservation**: User A creates `players/{userA}` without atomically creating `playerCodes/{code}`. -> `PERMISSION_DENIED`
4. **PlayerCode Hijacking**: User A tries to overwrite or delete `playerCodes/{existingCode}` owned by User B. -> `PERMISSION_DENIED`
5. **Immutable Field Tampering**: User A tries to change `playerCode` or `createdAt` on `players/{userA}`. -> `PERMISSION_DENIED`
6. **Client Timestamp Forgery**: User A sends a fake future `createdAt` instead of `serverTimestamp()` on `scores/{id}`. -> `PERMISSION_DENIED`
7. **Out-of-Bounds / Negative Score**: User A submits `score: -500` or `score: 999999999999`. -> `PERMISSION_DENIED`
8. **Score Spoofing Another Player's Code**: User A submits a score using User B's `playerCode`. -> `PERMISSION_DENIED`
9. **Oversized Nickname / Resource Poisoning**: User A submits a 500-char nickname or 200-char document ID. -> `PERMISSION_DENIED`
10. **Unverified Email Write**: An account with `email_verified: false` tries to write to `players` or `scores`. -> `PERMISSION_DENIED`
11. **Private Save Cross-User Read**: User A tries to `get` or `list` `userSaves/{userB}`. -> `PERMISSION_DENIED`
12. **Unbounded Array Bomb on Cloud Save**: User A writes 500 items into `unlockedSouvenirs` or `checkInHistory`. -> `PERMISSION_DENIED`
