# Radio v2 product and security decisions

## Administrator authentication
- TOTP/2FA is excluded from Phase 1A.
- No `admin_2fa` schema, backup codes, setup/verify/disable endpoints, UI, or MFA enforcement.
- Existing authenticated API session and `is_admin` role gate remain the authorization baseline.

## Sensitive configuration approval
Dual Approval is approved and required for:
- Protected Windows
- Global Rate Limit
- Receipt Audit

Lifecycle:
1. An administrator creates a Draft proposal.
2. A different administrator reviews and Approves or Rejects it.
3. The proposer cannot approve their own proposal.
4. Only an approved proposal may be published.
5. Proposal, approval/rejection, publication, and rollback are recorded in `mobile_config_audit`.
6. The implementation must use transactional state transitions and optimistic version checks.

Operational configuration may use direct administrator publication subject to validation, audit, notification, and rate limits. Invariant configuration is not editable through the ordinary Admin CRUD surface.

## Browser session security audit
- Refresh cookie: `__Host-khatyar_refresh`, Secure, HttpOnly, SameSite=Strict, Path=/.
- Cookie-authenticated renewal and signout enforce same-origin.
- Browser access JWT TTL: 8 hours.
- Browser idle lease: 30 minutes; explicit activity is required to renew it.
- Successful login creates a fresh random server-side browser lease.
- Logout revokes the matching server-side session and expires the refresh cookie.
- Admin routes enforce the existing `is_admin` gate.

The application uses signed JWTs and server-side device/idle leases, not PHP `$_SESSION`; therefore PHP `session_regenerate_id()` is not applicable. A new browser lease ID is generated at login instead.

## Legal review gate
- A proposal that sets `receipt.audit_days` to 365 must include a non-empty legal-review reference (ticket or document ID, up to 255 characters).
- The reference is stored with the proposal and shown to the reviewing administrator. Dual Approval does not replace legal review.
