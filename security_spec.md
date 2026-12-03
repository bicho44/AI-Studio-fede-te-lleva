# Fedetelleva.com.ar — Security Specification & Dirty Dozen Payloads

## Data Invariants
1. **Default Deny**: Every unmatched path under `/databases/{database}/documents` is denied for read and write.
2. **RBAC Admin Gate**: Only the verified owner email (`bicho44@gmail.com`) or a verified user whose `/users/{uid}` document has `role == 'admin'` and `blocked == false` can mutate `/siteContent`, `/media`, `/cmsSections`, `/cmsPages`, `/services`, `/routes`, moderate `/reviews`, or manage other `/users`.
3. **No Self-Privilege Escalation**: A newly registered non-owner user MUST have `role == 'customer'` and `blocked == false`, and can never modify `role` or `blocked` on update.
4. **Strict Moderation Gate**: Public readers can only `get` or `list` `/reviews` where `status == 'approved'`. Passengers creating a review MUST set `status == 'pending'` and `userId == request.auth.uid`.
5. **PII Isolation**: `/users` and `/bookings` can only be read by their owner (`uid == request.auth.uid` / `userId == request.auth.uid`) or an administrator.
6. **WebP Quota Enforcement**: `/media` documents MUST carry `data:image/webp;base64,` payloads strictly bounded to `<= 480000` characters (`~350 KB` binary) to protect Firestore document and storage quotas.
7. **Terminal State Locking**: Once a booking reaches `completed` or `cancelled`, passengers cannot mutate it; passengers may only transition their own `confirmed` booking to `cancelled`.
8. **Temporal & Relational Integrity**: `createdAt` is immutable and equals `request.time` on create; `updatedAt` equals `request.time` on create/update; `/cmsPages` creation verifies the parent `sectionId` exists in `/cmsSections`.

## The "Dirty Dozen" Attack Payloads (Must Return PERMISSION_DENIED)
1. **Self-Admin Registration**: Non-owner creates `/users/{uid}` with `{ role: "admin", blocked: false }`.
2. **Privilege Escalation Update**: Customer updates `/users/{uid}` with `{ role: "admin" }`.
3. **Auto-Approved Review**: Passenger creates `/reviews/{id}` with `{ status: "approved", userId: uid }`.
4. **Cross-User Review Forgery**: Passenger creates `/reviews/{id}` with `{ userId: "victim-uid", status: "pending" }`.
5. **Unverified Admin Email Spoof**: Request with `email: "bicho44@gmail.com"` and `email_verified: false` writes `/siteContent/main`.
6. **Shadow Field Injection on Booking**: Passenger creates `/bookings/{id}` adding unknown ghost key `{ isFreeRide: true }`.
7. **Booking Price Tampering Update**: Passenger updates their booking changing `fareBreakdown.totalArs` from `25000` to `1`.
8. **Terminal State Re-Open**: Passenger updates a `cancelled` booking back to `confirmed`.
9. **Cross-User Booking PII Scrape**: Customer executes `get` or `list` on `/bookings` belonging to another `userId`.
10. **Unpublished Draft CMS Leak**: Unauthenticated user queries `/cmsPages` with `status == "draft"`.
11. **Non-WebP / Oversized Media Poisoning**: Non-admin or oversized `data:image/png;base64,...` (>480KB) written to `/media/{id}`.
12. **Orphan CMS Page Write**: Admin creates `/cmsPages/{id}` referencing a non-existent `sectionId: "ghost-section"`.
