# Changelog

All notable changes to the **CampusHire AI** project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

### Added - Secure Assessment UI & Browser Integrity Monitor (CH-008)
- Built the dedicated **Secure Assessment Mode** active exam page (`TakeAssessment.jsx`), hiding standard navigation elements and enforcing high-focus layout rules.
- Implemented real-time synced countdown timer component (`AssessmentTimer.jsx`) with warning state color shifts when remaining duration is under 5 minutes.
- Created `QuestionCard.jsx` displaying question text, choices, marks, negative marks, and action controls for marking questions for review or clearing selections.
- Developed `SecurityWarningModal.jsx` modal overlay alerting candidates upon browser event violations (tab switching, exiting full screen, clipboard usage).
- Integrated event listeners (`visibilitychange`, `fullscreenchange`, `copy`, `paste`, `contextmenu`) automatically logging security violation events to `/api/security/logs`.
- Registered route `/assessments/:id/take` in `App.jsx`.

### Added - Server-Side Exam Session & Evaluation Engine (CH-007)
- Created `AssessmentAttempt` Mongoose model to track exam state (`IN_PROGRESS`, `SUBMITTED`, `AUTO_SUBMITTED`), answers, scores, and security violation counts.
- Implemented `attemptController.js` providing secure backend endpoints: `POST /api/attempts/start`, `POST /api/attempts/:id/submit`, and `GET /api/attempts/:id/result`.
- Built server-side evaluation engine calculating scores dynamically based on correct options, individual question negative marks, and fallback assessment negative marking rates.
- Enforced candidate attempt limits (e.g., maximum 1 attempt) and validated attempt start eligibility.
- Developed an auto-submit time-validation lock ensuring attempts submitted past duration + grace period are marked `AUTO_SUBMITTED`.
- Added backend integration test suite `test_exam_evaluation.js` covering limits, negative marks logic, and time boundaries (4/4 tests passing).
### Added - Assessment Management & Scheduling API (CH-006)
- Created `assessmentController.js` and `assessmentRoutes.js` with CRUD and scheduling endpoints: `POST /api/assessments`, `GET /api/assessments`, `GET /api/assessments/:id`, `PUT /api/assessments/:id`, and `POST /api/assessments/:id/publish`.
- Implemented robust RBAC authorization: admins can fully manage and view assessments, while students are restricted to only viewing published assessments they are eligible for.
- Built an eligibility verification engine filtering students dynamically based on `cgpa`, `backlogs`, and `department` parameters against the assessment criteria.
- Ensured automated security audit logging for all critical `ADMIN_ACTION` events (create, update, publish) and `ROLE_ACCESS_DENIED` violations.
- Implemented data sanitization preventing unauthorized student access to correct answers and explanations.
- Added comprehensive backend tests in `test_assessment_api.js` (6/6 tests passing).

### Added - Question Bank API & Category Management (CH-005)
- Created `questionController.js` with full Question CRUD endpoints: `GET /api/questions`, `GET /api/questions/:id`, `POST /api/questions`, `PUT /api/questions/:id`, `DELETE /api/questions/:id`, and `POST /api/questions/bulk`.
- Integrated strict RBAC protection: only `admin` and `superadmin` are authorized for creation, modification, deletion, and bulk import.
- Enforced output sanitization for `student` and `hr` roles on all retrieval endpoints, hiding correct answers (`correctOptionIndex`) and explanations.
- Added support for category (`topic`), difficulty, and active status filters, search capabilities, and page/limit pagination.
- Added comprehensive integration tests in `backend/test_questions_api.js` (8/8 tests passing).

### Added - Assessment & Question Bank Data Models (CH-004)
- Defined Mongoose `Question` schema (`questionText`, `options`, `correctOptionIndex`, `explanation`, `topic`, `subtopic`, `tags`, `difficulty`, `marks`, `negativeMarks`, `createdBy`, `isActive`, `timestamps`).
- Implemented Question security serialization helpers (`toStudentJSON()` and `toStudentArray()`) to prevent answer key and solution explanation leakage to candidates.
- Defined Mongoose `Assessment` schema (`title`, `description`, `type`, `questions`, `createdBy`, `durationMinutes`, `totalMarks`, `passingMarks`, `negativeMarkingRate`, `schedule`, `eligibility`, `attemptLimit`, `isPublished`, `randomizeQuestions`, `randomizeOptions`, `showResultsImmediately`).
- Implemented Mongoose compound database indexes on Question and Assessment schemas for high-performance topic, difficulty, schedule, and status queries.
- Created unit test suite `backend/test_assessment_models.js` (7/7 tests passing).

### Added - Security Event & Audit Logging System (CH-003)
- Created persistent `SecurityEvent` Mongoose model (`eventType`, `actor`, `actorEmail`, `actorRole`, `targetResource`, `ipAddress`, `userAgent`, `severity`, `metadata`, `timestamp`).
- Built reusable non-blocking audit logging service `backend/utils/auditLogger.js` (`logSecurityEvent` / `auditLogger.log`).
- Integrated audit logging into `authController.js` (`LOGIN_SUCCESS`, `LOGIN_FAILURE`, `USER_REGISTERED`, `PASSWORD_CHANGE`).
- Integrated audit logging into `authMiddleware.js` (`ROLE_ACCESS_DENIED`, `UNAUTHORIZED_ACCESS`).
- Implemented RBAC-protected audit log query API `GET /api/security/logs` supporting filtering (eventType, severity, actorRole, success, date range) and pagination (`page`, `limit`).
- Created comprehensive backend test suite `backend/test_security_audit.js` (8/8 tests passing).

### Added - Security Infrastructure & Rate Limiting (CH-002)
- Installed and integrated `express-rate-limit` for API endpoint protection.
- Created `authLimiter` middleware protecting `/api/auth/*` routes against brute-force attacks (HTTP 429 response status).
- Created `apiLimiter` middleware protecting general `/api/*` endpoint traffic.
- Integrated `helmet` middleware for standard HTTP security header enforcement.
- Created `securityMiddleware.js` providing recursive NoSQL query injection sanitization (`$`) and malformed JSON syntax error catching (`400 Bad Request`).
- Configured environment-aware CORS origin guards in `backend/server.js`.
- Created automated test suite `backend/test_security_infrastructure.js` (4/4 tests passing).


---

## [1.0.0-phase0] - 2026-08-12

### Added
- Completed Phase 0 initial repository audit of existing College Placement Management System.
- Created `AGENTS.md` specifying task execution protocols (`ONE AGENT RUN = ONE TASK`), instruction precedence, dependency rules, and security guidelines.
- Created `DESIGN.md` specifying UI/UX design tokens (Tailwind CSS v4, Slate-950 dark theme, glassmorphism components) and dedicated Secure Assessment Mode UI guidelines.
- Created `SECURITY.md` defining security policies for authentication, authorization (RBAC), resume upload validation, browser signal proctoring, audit logging, and zero-budget AI privacy.
- Created `PROJECT_TASKS.md` establishing a complete 27-task dependency-tracked roadmap across 12 phases.
- Created `CLAUDE.md` quick reference developer guide.
- Updated `README.md` to reflect CampusHire AI platform vision, zero-budget AI architecture, setup instructions, and development workflows.

### Audited Core Codebase
- Identified existing MERN backend structure (`Node.js`, `Express.js`, `MongoDB` / `Mongoose`, `JWT`, `bcryptjs`, `Multer`, `Nodemailer`, `ExcelJS`).
- Identified existing frontend structure (`React 18`, `Vite 5`, `@tailwindcss/vite`, `React Router v6`, `Recharts`, `Framer Motion`, `Lucide React`).
- Identified existing entity models (`Student`, `Company`, `Application`).
- Identified existing Playwright E2E test setup (`playwright.config.js`, `tests/e2e-student-profile.spec.js`).
