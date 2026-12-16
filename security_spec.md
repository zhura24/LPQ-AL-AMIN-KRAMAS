# Security Specification — TPQ Al Amin Firestore Rules

## 1. Data Invariants
1. **PII Isolation**: `/registrations` and `/students` contain sensitive personal data (names, parent phone numbers, addresses, emails) and MUST NEVER be readable or listable by unauthenticated visitors or non-admin authenticated users.
2. **Admin-Only Registration Ingest**: Only a verified admin may create a document in `/registrations/{regId}`, PROVIDED:
   - `persetujuan_data` is strictly `true`.
   - `status` is strictly `'Baru'` on creation (no state-skipping to `'Diterima'` or `'Aktif'`).
   - `catatan_admin` and `id_santri_terkait` are strictly `''` on creation.
   - `timestamp` and `updated_at` strictly equal `request.time`.
   - Only exact allowlisted keys exist (`hasAll` + `hasOnly`).
3. **Immutable Student ID**: Once a student record is created in `/students/{studentId}`, `id_santri`, `registration_ref`, and `created_at` MUST remain immutable across all updates.
4. **Append-Only Audit Trail**: `/audit_logs/{logId}` records can only be created by verified admins (`uid_petugas == request.auth.uid`, `tanggal == request.time`) and can NEVER be updated or deleted.
5. **Verified Admin Identity**: Admin privileges require `request.auth != null && request.auth.token.email_verified == true` AND membership in `/admins/{uid|email}` (or the bootstrapped project owner `kerikilhd01@gmail.com`).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Unauthenticated PII Read**: Unauthenticated `get` or `list` on `/registrations` or `/students`.
2. **Unverified Email Admin Spoof**: Authenticated user with `email == 'kerikilhd01@gmail.com'` and `email_verified == false` attempting to read `/students`.
3. **Non-Admin Authenticated Scrape**: Signed-in Google user not present in `/admins` attempting `list` on `/registrations` or `/students`.
4. **Public Registration Create**: Unauthenticated or non-admin `create` on `/registrations/r1` with an otherwise valid payload (the public flow is a Google Form; there is no public Firestore writer).
5. **State Shortcutting on Registration Create**: Admin `create` on `/registrations/r1` setting `status: 'Diterima'` or `status: 'Aktif'`.
6. **Consent Bypass on Registration Create**: Admin `create` on `/registrations/r1` with `persetujuan_data: false`.
7. **Shadow Field Injection on Registration Create**: Admin `create` on `/registrations/r1` including extra field `isVerified: true` or `role: 'admin'`.
8. **Timestamp Forgery**: Admin `create` on `/registrations/r1` passing a forged past `timestamp` instead of `request.time`.
9. **ID Poisoning**: Creating `/students/` with a >128 char ID or invalid characters (`../hack`).
10. **Resource Exhaustion (1MB String)**: Creating `/registrations/r1` with a 50KB `alamat` string exceeding `maxLength: 300`.
11. **Self-Assigned Admin Escalation**: Non-admin authenticated user creating `/admins/{ownUid}` to escalate privileges.
12. **Audit Log Tampering**: Even an admin attempting `update` or `delete` on `/audit_logs/{logId}`.
13. **Immutable ID Alteration**: Admin update on `/students/{studentId}` attempting to alter `id_santri` or `created_at`.
14. **Public Settings Surface Removed**: Any `get`, `list`, `create`, or `update` on `/public_settings/{id}` — the collection is removed from the rules and falls through to default deny.
15. **Admin Secret Token Leakage**: Unauthenticated or non-admin authenticated user attempting `get` or `list` on `/admin_settings/sheets` to steal `webhook_token`.

