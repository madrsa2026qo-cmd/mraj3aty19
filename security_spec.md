# Security Specification — Mraj3aty Firebase Rules

## Data Invariants
1. **Identity & Username Atomicity**: A document in `users/{uid}` cannot be created without atomically reserving `usernames/{normalizedUsername}` in the same transaction (`existsAfter`), and `usernames/{normalizedUsername}` cannot be created or released standalone without matching `users/{uid}` state.
2. **PII & Profile Isolation**: `email` exists ONLY in `userPrivate/{uid}` (`owner`, `admin`, `developer`). `users/{uid}` is readable only by `owner`, `admin`, and `developer` (no cross-student or moderator profile enumeration).
3. **RBAC & Developer Protection**: Absence of `roles/{uid}` equals `student`. `moderator` can ONLY access `supportTickets`, `messages`, and `internalNotes`; `moderator` is strictly denied `userPrivate`, `userProgress`, `savedQuestions`, `savedExams`, `feedbackItems`, `auditLogs`, and `roles` lists. `admin` cannot suspend, demote, or delete `developer` or another `admin`. The bootstrapped developer (`mraj3aty@gmail.com` via `google.com`) cannot be suspended, deleted, or stripped of privileges by any staff member.
4. **Account Status Enforcement**: `isActiveUser()` verifies `accountStatus == 'active'` on `users/{uid}` in Firestore Rules for all tickets, messages, internal notes, feedback items, learning progress, glossary progress, saved questions/exams, settings/private updates, and `admin`/`moderator` staff actions.
5. **Private Feedback & Disabled Public Voting**: `feedbackItems` are strictly private (readable ONLY by `authorUid`, `admin`, and `developer`). Public feedback board and `/feedbackItems/{itemId}/votes/{voteId}` are disabled (`allow read, write: if false;`).
6. **Anti-Impersonation**: On create for `supportTickets`, `messages`, `internalNotes`, and `feedbackItems`, `authorUsername`/`senderUsername` must match `users/{auth.uid}.username`.
7. **Internal Notes & Immutable Audit Trail**: `internalNotes` are accessible only to staff; `auditLogs` are append-only and can never be updated or deleted by any client role, including `developer`.
8. **Temporal Integrity**: All `createdAt` and `updatedAt` fields must equal `request.time`; `dailyState.streak` cannot jump more than `+1` per server-enforced 12h window.
9. **Performance Analytics Integrity («أدائي»)**: `performanceAttempts/{attemptId}`, `dailyPerformance/{dateKey}`, and `preferences/performanceGoals` under `/userProgress/{uid}` are strictly scoped to `uid == request.auth.uid` (or `admin`/`developer` read-only). `performanceAttempts` are immutable (`allow update: if false`), bounded (`limit <= 100`), enforce exact counts (`correctCount + wrongCount == answeredQuestions`, `answeredQuestions + unansweredCount == totalQuestions`, `0 <= accuracyPercent <= 100`), and `dailyPerformance` rollups enforce monotonic counters on update and per-subject sum invariants.

## Adversarial Payloads (All Expected: PERMISSION_DENIED)
1. **Self-Role Escalation**: Student writes `/roles/{myUid}` with `{ "role": "developer" }`.
2. **Admin Disables Developer/Admin**: `admin` updates `/users/{devUid}` or `/users/{otherAdminUid}` setting `accountStatus: "suspended"`.
3. **Suspended Account Bypass**: Suspended user creates `/supportTickets/{id}`, sends `/messages/{id}`, updates `/userProgress/{myUid}`, or writes `/feedbackItems/{id}`.
4. **Private Feedback Cross-Read**: Student `A` or `moderator` calls `get` or `list` on `/feedbackItems` created by Student `B`.
5. **Public Voting Abuse**: User reads or writes `/feedbackItems/{itemId}/votes/{voteId}` or mutates `voteCount` directly.
6. **Username Impersonation**: User creates `/supportTickets/{id}` or `/feedbackItems/{id}` with `authorUid == myUid` but `authorUsername != users/{myUid}.username`.
7. **PII Cross-Read (IDOR)**: Student or `moderator` calls `get` on `/userPrivate/{otherUid}` or `/users/{otherUid}`.
8. **Moderator Scope Breach**: `moderator` calls `get` on `/userProgress/{studentUid}`, `list` on `/auditLogs`, or `list` on `/feedbackItems`.
9. **Student Reads Internal Staff Note**: Ticket author calls `get` or `list` on `/supportTickets/{ticketId}/internalNotes`.
10. **Username Squatting Without User**: User creates or deletes `/usernames/coolname` standalone without `/users/{myUid}` in batch.
11. **Metric Inconsistency & Streak Jump**: Student updates `/userProgress/{myUid}` with `totalCorrectAnswers > totalQuestionsAnswered` or `streak + 10`.
12. **Audit Log Tampering**: `developer` attempts `update` or `delete` on `/auditLogs/{logId}`.
13. **Performance Cross-Student Access (IDOR)**: Student `A` or `moderator` reads or writes `/userProgress/{studentB}/performanceAttempts`, `/dailyPerformance`, or `/preferences/performanceGoals`.
14. **Tampered Attempt Math / Mutation**: Student creates a `performanceAttempts/{id}` doc with `correctCount + wrongCount != answeredQuestions` or `accuracyPercent > 100`, or attempts `update` on an existing attempt.
15. **Unbounded List / Invalid DateKey**: Student lists `/performanceAttempts` without a `limit <= 100` or writes `/dailyPerformance/invalid-date`.
