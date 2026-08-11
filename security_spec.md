# Firebase Security Specification

## Data Invariants
1. A Project cannot be created or updated without a valid role (Corporate Admin or Super Admin) and authenticated account.
2. A SubContractor must belong to a registered Project.
3. Access is role-based: ONLY authorized roles can write or delete; Read Only users can read.
4. Audit logs must be append-only; no deletes or modifications.

## The "Dirty Dozen" Payloads
These payloads attempt to bypass identity limits, modify system-only fields, spoof emails, or write invalid data. All will return `PERMISSION_DENIED`.

1. **Identity Spoofing**: Creating a project with ownerId set to another user.
2. **State Shortcutting**: Updating subcontractor status from Active directly to Blacklisted by a Read Only user.
3. **Resource Poisoning**: Injecting a 1MB string into `projectCode`.
4. **Email Spoofing**: Attempting to gain Admin access with an unverified email token.
5. **PII Leak**: Reading private profile info of other users without authorization.
6. **Query Scraping**: Performing collection queries without filtering by owner/project.
7. **Audit Log Erasure**: Deleting an audit log entry.
8. **Audit Log Tampering**: Modifying an existing audit log entry.
9. **Role Escalation**: Self-assigning 'Super Admin' role to user account profile.
10. **Orphaned Subcontractor**: Creating a subcontractor referencing a non-existent project code.
11. **Negative Workers Count**: Setting a negative value to `workersCount` for a contractor.
12. **Future Creation Timestamp**: Submitting a client-derived future `createdAt` value.
