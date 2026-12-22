# HookSync Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every document under `/users/{userId}` and its subcollections (`projects/{projectId}`, `rescues/{rescueId}`) can only be read, created, updated, or deleted by the authenticated user matching `userId` (`request.auth.uid == userId`) with `email_verified == true`.
2. **Owner Field Integrity**: On every `create` and `update`, `request.resource.data.ownerId` must equal `request.auth.uid`, and `ownerId` and `createdAt` are immutable on update.
3. **Path Variable Hardening**: Every document ID (`userId`, `projectId`, `rescueId`) must match `^[a-zA-Z0-9_-]+$` and stay within `128` characters.
4. **Server Timestamps**: `createdAt` on create and `updatedAt` on update must strictly equal `request.time`.
5. **Bounded Types & Sizes**: Every string, array, and integer field is explicitly type-checked and bounded to prevent storage exhaustion and shadow-field injection.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Fail with PERMISSION_DENIED)
1. Unauthenticated read of `/users/alice`.
2. Cross-user read of `/users/alice/projects/p1` by signed-in user `bob`.
3. Unverified email user writing to `/users/alice/projects/p1`.
4. Shadow field injection (`isAdmin: true`) during profile create.
5. Spoofed `ownerId: "bob"` inside `/users/alice/projects/p1`.
6. Oversized document ID (`/users/alice/projects/` + 200 chars).
7. Invalid `preferredLanguage: "de"` outside enum `['ru', 'uk', 'en']`.
8. Client-forged `createdAt` timestamp instead of `serverTimestamp()`.
9. Mutating immutable `ownerId` on project update.
10. Injecting oversized `title` (> 160 chars) on project create.
11. Unbounded `completedRows` array (> 80 entries) on project update.
12. Blanket collection-group or cross-user list query without matching `ownerId == request.auth.uid`.
