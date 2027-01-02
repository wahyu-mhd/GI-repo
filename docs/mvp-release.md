# Parents LMS MVP release

Release target: `0.1.0`  
Status: release candidate pending business sign-off  
Prepared: 3 January 2027 (Australia/Sydney)

## What is validated in this repository

- English and Indonesian public and workspace routes compile.
- Student, teacher and superuser API boundaries have automated coverage.
- Quiz submission validation covers identity, attempt binding, malformed answers,
  persistence and hiding correct answers.
- Course CRUD and course/module/lesson relationships are covered by tests.
- API request construction, concurrent GET deduplication and request limits are
  covered by tests.
- TypeScript, ESLint, Vitest and the production build have been executed.
- Deployment, monitoring, backup and recovery procedures are documented.

## Business acceptance checklist

This checklist requires a parent/business representative to perform the actions
in a configured Supabase environment. Automated tests are evidence, not business
acceptance. Record the person's name, date, environment and result before
publishing the release.

| Journey | Acceptance evidence | Status |
| --- | --- | --- |
| Student invitation, login and password recovery | User can sign in and recover access | Pending business sign-off |
| Student finds and resumes a course | Enrolment, progress and lesson links work | Pending business sign-off |
| Student completes a quiz | Timer, answer recovery, submission and result behave as expected | Pending business sign-off |
| Student asks a course question | Question and public/private reply visibility are correct | Pending business sign-off |
| Teacher creates a course | Course persists after a new browser session | Pending business sign-off |
| Teacher creates modules, lessons and quizzes | Content remains available after restart | Pending business sign-off |
| Teacher reviews progress and submissions | Only assigned courses/students are visible | Pending business sign-off |
| Superuser manages users and enrolments | Invitations, assignments and confirmations work | Pending business sign-off |
| English and Indonesian workflows | Essential labels and dates change correctly | Pending business sign-off |
| Mobile and desktop use | No blocking overflow or keyboard trap at supported sizes | Pending business sign-off |

## Pilot-blocking defect policy

Do not publish the MVP until there are no open defects involving authentication,
cross-user data exposure, quiz submission integrity, data loss, inability to
recover an account, or inability to complete the core student/teacher/admin
journeys. Cosmetic defects may be deferred only when they do not block a user
with keyboard navigation, mobile layout, or either supported language.

## Release commands

```bash
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

The first validated release should be tagged only after the business checklist
has been completed and the production smoke test has passed. This repository
does not push tags or publish releases automatically.

## Screenshots

Screenshots captured from a local build belong in `docs/screenshots/` and must
contain synthetic or redacted data only. Do not capture real student names,
email addresses, submissions or service credentials. Public landing/login
screenshots can be committed; authenticated screenshots require a seeded test
account and an explicit review for personal information.

Current repository status: screenshots are still pending manual capture because
browser automation was unavailable in the validation environment. This is a
release-readiness gap, not a claim that screenshots were completed.

