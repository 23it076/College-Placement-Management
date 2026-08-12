# AGENTS.md — Development Rules & Task Execution Protocol

## Mission
CampusHire AI is an AI-powered secure placement, assessment, and career readiness platform built by extending an existing MERN-based College Placement Management System. The platform enables colleges to conduct secure aptitude examinations, host competitive aptitude contests, analyze student resumes using AI, detect skill gaps, recommend verified certifications, broadcast college-wide announcements, offer real-time messaging, and track comprehensive placement analytics—all while adhering to a strict zero-budget constraint and maintaining enterprise-grade security and auditability.

---

## Instruction Precedence
When executing tasks in this codebase, instructions must be evaluated in the following strict order of precedence:

1. **System / Platform Instructions** (Agent runtime environment directives)
2. **User Explicit Instructions** (Direct user prompts in chat)
3. **AGENTS.md** (Authoritative development rules contained in this document)
4. **Existing Repository Conventions** (Current codebase patterns, schemas, routing structures, styling system)

---

## Required Working Method
The AI agent must rigorously follow these rules during all interactions:

1. **Inspect Before Editing**: Always inspect exact files, variable names, export types, and existing routes before making any code modifications. Never guess file paths, function signatures, or Mongoose schema definitions.
2. **Preserve Unrelated Code**: Retain existing code structure, utility functions, comments, docstrings, and styling unless explicitly targeted by the task scope.
3. **Avoid Unnecessary Refactoring**: Do not rewrite existing working components, controllers, or backend services just to fit a different architectural preference.
4. **Single Task Execution**: Work strictly on **ONE task at a time** as tracked in `PROJECT_TASKS.md`.
5. **Verify Dependencies**: Before beginning work on any task, confirm that all required prerequisite tasks are marked `✅ Completed`.
6. **Test Changed Behavior**: Run relevant unit, integration, linting, or Playwright E2E tests after every modification to verify functional correctness.
7. **Review Diffs**: Ensure code diffs contain zero unintended changes, leftover debug code, or extraneous file creations.
8. **Never Expose Secrets**: Ensure passwords, JWT secrets, database connection strings, and API keys are strictly loaded from environment variables and never logged or committed.
9. **Synchronize Documentation**: Update `PROJECT_TASKS.md`, `CHANGELOG.md`, and relevant architecture documentation whenever system capabilities or schemas change.

---

## Task Execution Protocol: `ONE AGENT RUN = ONE TASK`

The agent MUST enforce the following single-task execution loop:

```text
1. Read AGENTS.md.
2. Read PROJECT_TASKS.md.
3. Inspect current repository state.
4. Find the first eligible task where all dependencies are ✅ Completed.
5. Verify task readiness and mark ONLY that task as 🔄 In Progress.
6. Implement ONLY that task.
7. Run required validation (tests, lints, manual checks).
8. Fix any failures related to that task.
9. Update PROJECT_TASKS.md with completion status, dates, and notes.
10. Mark the task ✅ Completed ONLY if all acceptance criteria pass.
11. Update CHANGELOG.md if appropriate.
12. STOP and wait for user instruction.
```

**CRITICAL**: Never proceed to the next task automatically in the same agent run.

---

## Dependency Rules
- A task can only transition to `🔄 In Progress` if **all** listed dependencies in its `Depends On:` field are marked `✅ Completed`.
- If a blocking dependency is `⬜ Pending` or `⛔ Blocked`, the task MUST NOT be started.

---

## Security Rules
Under no circumstances may the agent:
- Hardcode secrets, API keys, credentials, or JWT signing keys in source code or frontend bundles.
- Expose student PII (Personally Identifiable Information) in client-side responses or logs.
- Bypass authentication or role-based access control (RBAC) middleware to force tests to pass.
- Log raw passwords, hashed passwords, or JWT authorization tokens.
- Allow unauthorized roles (e.g., student accessing admin or HR endpoints).
- Disable CORS, input sanitization, or rate-limiting security guards.

---

## Git & Branching Rules
- Work on dedicated feature branches formatted as `feature/CH-XXX-short-description` (e.g., `feature/CH-003-security-foundation`).
- Do not commit directly to `main` or `master`.
- Write clean, descriptive commit messages adhering to Conventional Commits:
  - `feat(assessment): add question model and CRUD routes`
  - `fix(auth): correct role validation in protect middleware`
  - `docs(tasks): mark CH-001 as completed`
