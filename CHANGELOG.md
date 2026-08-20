# Changelog

All notable changes to the **CampusHire AI** project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-08-19

### Master Functional Audit, Data Quality & End-to-End Remediation
- **Comprehensive Demo Seeding (`seed.js`)**: Rebuilt the master seed script to populate 50 validated aptitude questions across 5 core categories, 9 realistic students across multiple branches, 6 recruiting companies (Google, Microsoft, Amazon, Goldman Sachs, TCS, Infosys), 18 job applications across all 6 status stages, 7 practice attempts, assessments, speed contests with tie-breaker leaderboard rankings, AI resume analyses, accredited certifications, college announcements, real-time message threads, and security audit logs.
- **Aptitude Question Taxonomy & Automated Validation**: Integrated an automated question validator enforcing strict schema rules, non-duplicate normalized text, option uniqueness, valid explanation presence, and valid difficulty/topic classification (0 duplicate, 0 invalid, 0 missing answers).
- **Proctoring Security Logging**: Added `POST /api/security/logs` route with private JWT auth to receive browser proctoring security events from Secure Assessment Mode.
- **Direct Assessment Results API**: Implemented `GET /api/attempts/assessment/:assessmentId/my-result` enabling direct student result retrieval without relying on router state or admin reports.
- **Superadmin & RBAC Compatibility**: Updated `Dashboard.jsx` and `Analytics.jsx` to natively support `superadmin` role with full administrative oversight.
- **Admin Recruitment Funnel Enhancement**: Added company selection dropdown in `Analytics.jsx` allowing administrators to inspect recruitment funnels for any company.
- **Navigation & Filtering Fixes**: Corrected student profile back navigation to `/students` and updated pending application status filters in `AdminDashboard.jsx`.
- **Quality Assurance**: Executed all 16 backend test suites (95 passed, 0 failed) and verified clean Vite production build. Generated [QA_REPORT.md](file:///d:/SGP%20-Final-Copy/QA_REPORT.md).

---

## [1.0.0] - 2026-08-13


### Added - Final Production Readiness Review & Release Documentation (CH-027)
- Conducted final system repository audit, zero-secret validation, and documentation synchronization.
- Updated [README.md](file:///d:/SGP%20-Final-Copy/README.md) with complete system architecture, RBAC matrix, and automated test execution guides.
- Finalized CampusHire AI production release `v1.0.0` covering all 27 project tasks across Phase 1 through Phase 11 with 100% test passing rate.

### Added - Comprehensive E2E Playwright Integration Test Suite (CH-026)
- Created master Playwright test suite [e2e-full-workflow.spec.js](file:///d:/SGP%20-Final-Copy/tests/e2e-full-workflow.spec.js) verifying end-to-end journeys across Student Onboarding, Resume Analysis, Skill Gap Recommendations, Admin Performance Analytics, Broadcast Announcements, and Peer Chat Messaging.
- Configured automated dual-server webServer orchestration in [playwright.config.js](file:///d:/SGP%20-Final-Copy/playwright.config.js) launching backend (port 5000) and frontend (port 3000) for 100% reliable headless test runs (0 failures).

### Added - Security & Authorization Test Suite (CH-025)
- Created automated negative security test suite [test_security_suite.js](file:///d:/SGP%20-Final-Copy/backend/test_security_suite.js) and entry point [security.test.js](file:///d:/SGP%20-Final-Copy/backend/tests/security.test.js).
- Added string type validation in [authController.js](file:///d:/SGP%20-Final-Copy/backend/controllers/authController.js) and CastError handling in [server.js](file:///d:/SGP%20-Final-Copy/backend/server.js) preventing NoSQL parameter injection attacks.
- Updated `npm test` script in [package.json](file:///d:/SGP%20-Final-Copy/backend/package.json) to run all 12 test suites sequentially (100% passing across negative RBAC checks, missing/expired JWT token handling, unauthorized messaging blocks, and malicious file upload rejections).

### Added - College & HR Analytics Dashboards (CH-024)
- Developed React page [Analytics.jsx](file:///d:/SGP%20-Final-Copy/frontend/src/pages/Analytics.jsx) rendering role-aware interactive analytics dashboards (`Student Placement Readiness`, `College Overview & Departmental Breakdown`, `HR Recruitment Funnel`).
- Integrated Recharts (`ResponsiveContainer`, `BarChart`, `PieChart`, `RadarChart`, `PolarGrid`, `PolarAngleAxis`, `Legend`, `Tooltip`) displaying live backend metrics and placement readiness radar charts.
- Mounted `/analytics` route in [App.jsx](file:///d:/SGP%20-Final-Copy/frontend/src/App.jsx) and added "Analytics" navigation link to [Navbar.jsx](file:///d:/SGP%20-Final-Copy/frontend/src/components/Navbar.jsx).
- Developed Playwright E2E integration test [e2e-analytics.spec.js](file:///d:/SGP%20-Final-Copy/tests/e2e-analytics.spec.js) verifying analytics navigation and chart rendering.

### Added - Student Placement Readiness & Performance Analytics API (CH-023)
- Implemented [analyticsController.js](file:///d:/SGP%20-Final-Copy/backend/controllers/analyticsController.js) and [analyticsRoutes.js](file:///d:/SGP%20-Final-Copy/backend/routes/analyticsRoutes.js) providing endpoints `GET /api/analytics/student`, `GET /api/analytics/college`, and `GET /api/analytics/company`.
- Developed high-performance MongoDB aggregation pipelines (`$group`, `$lookup`, `$project`) aggregating individual student placement readiness composite scores, college-wide department pass/placement ratios, and HR recruitment funnel metrics pre-structured for Recharts charts.
- Mounted `/api/analytics` route in [server.js](file:///d:/SGP%20-Final-Copy/backend/server.js).
- Developed backend test suite [test_analytics.js](file:///d:/SGP%20-Final-Copy/backend/test_analytics.js) validating student readiness scoring, department aggregation pipelines, RBAC protection guards, and HR funnel outputs (4/4 tests passing).

### Added - Real-Time Messaging Interface & Chat UI (CH-022)
- Created React page [Messages.jsx](file:///d:/SGP%20-Final-Copy/frontend/src/pages/Messages.jsx) and viewport component [ChatThread.jsx](file:///d:/SGP%20-Final-Copy/frontend/src/components/ChatThread.jsx). Features responsive 2-column layout, participant role badges (`Admin`, `HR`, `Student`), search filters, new contact modal picker, and lightweight 3-second background polling transport.
- Mounted `/messages` route in [App.jsx](file:///d:/SGP%20-Final-Copy/frontend/src/App.jsx) and added "Messages" navigation link to [Navbar.jsx](file:///d:/SGP%20-Final-Copy/frontend/src/components/Navbar.jsx).
- Created Playwright E2E test [e2e-messages.spec.js](file:///d:/SGP%20-Final-Copy/tests/e2e-messages.spec.js) verifying message thread view, input composer, and contact modal interactions.

### Added - Authorized Conversation & Messaging Backend API (CH-021)
- Created Mongoose models [Conversation.js](file:///d:/SGP%20-Final-Copy/backend/models/Conversation.js) and [Message.js](file:///d:/SGP%20-Final-Copy/backend/models/Message.js) with indexing on participant arrays and conversation timestamps.
- Developed [messageController.js](file:///d:/SGP%20-Final-Copy/backend/controllers/messageController.js) and [messageRoutes.js](file:///d:/SGP%20-Final-Copy/backend/routes/messageRoutes.js) enforcing strict server-side authorization checks for peer messaging (allowing Student <-> College Admin, Student <-> Applied Company HR, Admin <-> HR, rejecting unauthorized Student-HR and Student-Student attempts with HTTP 403 Forbidden).
- Mounted `/api/messages` route in [server.js](file:///d:/SGP%20-Final-Copy/backend/server.js).
- Developed backend test suite [test_messaging.js](file:///d:/SGP%20-Final-Copy/backend/test_messaging.js) validating authorization guard logic, thread retrieval, unread tracking, and 403 Forbidden security responses (9/9 tests passing).

### Added - College Announcement Feed & Broadcast Notifications UI (CH-020)
- Created React page [Announcements.jsx](file:///d:/SGP%20-Final-Copy/frontend/src/pages/Announcements.jsx) and card component [AnnouncementCard.jsx](file:///d:/SGP%20-Final-Copy/frontend/src/components/AnnouncementCard.jsx). The page splits view states based on role (showing a targeted list with read-mark filters for students, and a live statistics control dashboard with a create-broadcast modal for admins).
- Mounted `/announcements` route in [App.jsx](file:///d:/SGP%20-Final-Copy/frontend/src/App.jsx) and registered global navigation link in [Navbar.jsx](file:///d:/SGP%20-Final-Copy/frontend/src/components/Navbar.jsx).
- Created automated Playwright E2E integration test [e2e-announcements.spec.js](file:///d:/SGP%20-Final-Copy/tests/e2e-announcements.spec.js) verifying admin creation flow, target receipt constraints on student side, and status toggling (100% tests passing).

### Added - Announcement Management Backend & Audience Targeting API (CH-019)
- Modified Mongoose model [Student.js](file:///d:/SGP%20-Final-Copy/backend/models/Student.js) adding the `batch` graduation year field (Number, default 2026).
- Created Mongoose model [Announcement.js](file:///d:/SGP%20-Final-Copy/backend/models/Announcement.js) storing title, content, priority, targetBranches, targetBatch, minCgpa, creatorId, expiresAt, and readBy fields.
- Implemented [announcementController.js](file:///d:/SGP%20-Final-Copy/backend/controllers/announcementController.js) and [announcementRoutes.js](file:///d:/SGP%20-Final-Copy/backend/routes/announcementRoutes.js) managing targeted distribution calculations for branch, batch, and minimum CGPA filters.
- Mounted `/api/announcements` routes prefix in [server.js](file:///d:/SGP%20-Final-Copy/backend/server.js).
- Created integration test suite [test_announcements.js](file:///d:/SGP%20-Final-Copy/backend/test_announcements.js) verifying admin creation constraints, branch/batch/CGPA targeting logic, expired posts filtering, and mark-as-read student tracking (10/10 tests passing).

### Added - AI Skill Gap Analysis & Certification Recommendation UI (CH-018)
- Created React page [SkillGapAnalyzer.jsx](file:///d:/SGP%20-Final-Copy/frontend/src/pages/SkillGapAnalyzer.jsx) implementing the Career Readiness Dashboard. It features standard role selections, visual progress scoring (readiness bar), side-by-side possessed/missing skill listings, and cards for verified database certification listings (difficulty levels, durations, cost indicators, and secure outbound links).
- Mounted `/skill-gap` route in [App.jsx](file:///d:/SGP%20-Final-Copy/frontend/src/App.jsx) and registered navigation link in [Navbar.jsx](file:///d:/SGP%20-Final-Copy/frontend/src/components/Navbar.jsx) for student roles.
- Created automated Playwright E2E integration test [e2e-skill-gap.spec.js](file:///d:/SGP%20-Final-Copy/tests/e2e-skill-gap.spec.js) verifying role selections, score progressions, and database certification cards visual rendering (100% tests passing).

### Added - Verified Certification Dataset & Skill Gap API (CH-017)
- Created Mongoose model [Certification.js](file:///d:/SGP%20-Final-Copy/backend/models/Certification.js) defining the schema for industry certifications, including provider, targetRole, skillsCovered, difficulty, estimatedHours, isFree, and officialUrl.
- Created role-to-skills configuration [roleRequirements.js](file:///d:/SGP%20-Final-Copy/backend/services/skills/roleRequirements.js) defining standard required skillsets for Software Engineer, Frontend Developer, Backend Developer, DevOps Engineer, Data Scientist, and Cloud Architect.
- Developed database seed script [seedCertifications.js](file:///d:/SGP%20-Final-Copy/backend/scripts/seedCertifications.js) populating MongoDB with 13 real, verified industry certifications from AWS, Google, Coursera, NPTEL, and FreeCodeCamp.
- Implemented [skillGapController.js](file:///d:/SGP%20-Final-Copy/backend/controllers/skillGapController.js) and [skillGapRoutes.js](file:///d:/SGP%20-Final-Copy/backend/routes/skillGapRoutes.js) to compute case-insensitive missing skills delta and match verified certifications based on intersection.
- Mounted `/api/skills` routes in [server.js](file:///d:/SGP%20-Final-Copy/backend/server.js).
- Created integration test suite [test_skill_gap.js](file:///d:/SGP%20-Final-Copy/backend/test_skill_gap.js) asserting correct delta calculation and matched database certification recommendations (5/5 tests passing).

### Added - AI Resume Analysis Frontend Dashboard (CH-016)
- Developed React component [ScoreGauge.jsx](file:///d:/SGP%20-Final-Copy/frontend/src/components/ScoreGauge.jsx) rendering circular SVG progress indicators that animate and color-shift dynamically based on score thresholds.
- Created [ResumeAnalyzer.jsx](file:///d:/SGP%20-Final-Copy/frontend/src/pages/ResumeAnalyzer.jsx) providing a complete student resume management center with an interactive upload zone, step-by-step loading state animations, overall compliance scores, extracted skills list, strengths/weaknesses grid, and actionable tips list.
- Mounted `/resume-analyzer` route in [App.jsx](file:///d:/SGP%20-Final-Copy/frontend/src/App.jsx) and registered navigation link in [Navbar.jsx](file:///d:/SGP%20-Final-Copy/frontend/src/components/Navbar.jsx) for student roles.
- Enhanced shared [Input.jsx](file:///d:/SGP%20-Final-Copy/frontend/src/components/Input.jsx) component to automatically set `htmlFor` and `id` linking, improving accessibility and enabling Playwright's `getByLabel` method.
- Updated [Profile.jsx](file:///d:/SGP%20-Final-Copy/frontend/src/pages/Profile.jsx) success toast mapping to match the backend `parsedResume` key.
- Created automated Playwright E2E integration test [e2e-resume-analyzer.spec.js](file:///d:/SGP%20-Final-Copy/tests/e2e-resume-analyzer.spec.js) verifying student signup, dropzone interaction, progress stepper, and dashboard score visual rendering (100% tests passing).

### Added - Zero-Budget AI Abstraction Layer & Resume Analyzer (CH-015)
- Created Mongoose model [ResumeAnalysis.js](file:///d:/SGP%20-Final-Copy/backend/models/ResumeAnalysis.js) to persist latest parsed ATS metrics, strengths, weaknesses, and improvement tips for students.
- Implemented modular AI Service Layer [aiService.js](file:///d:/SGP%20-Final-Copy/backend/services/ai/aiService.js) with standard regex-based email/phone PII anonymization to safeguard student privacy.
- Developed primary free AI API driver [freeProvider.js](file:///d:/SGP%20-Final-Copy/backend/services/ai/providers/freeProvider.js) calling `gemini-1.5-flash` directly via native fetch with structured JSON schema configurations.
- Developed fallback heuristics driver [mockProvider.js](file:///d:/SGP%20-Final-Copy/backend/services/ai/providers/mockProvider.js) to compute ATS compliance scores, strengths, weaknesses, and actionable tips dynamically using local rule-based text analysis.
- Created [resumeAnalysisController.js](file:///d:/SGP%20-Final-Copy/backend/controllers/resumeAnalysisController.js) and [resumeAnalysisRoutes.js](file:///d:/SGP%20-Final-Copy/backend/routes/resumeAnalysisRoutes.js) protecting analysis endpoints with JWT verification and role enforcement (students only).
- Mounted `/api/resume-analysis` routes in [server.js](file:///d:/SGP%20-Final-Copy/backend/server.js) and registered the new `'RESUME_ANALYSIS'` audit event type in [SecurityEvent.js](file:///d:/SGP%20-Final-Copy/backend/models/SecurityEvent.js).
- Created an automated integration test suite [test_resume_analysis.js](file:///d:/SGP%20-Final-Copy/backend/test_resume_analysis.js) validating PII redaction, mock fallback heuristics, and controller/routing endpoints (7/7 tests passing).

### Added - Secure Resume File Storage & Text Extraction Pipeline (CH-014)
- Installed and integrated PDF text extraction library `pdf-parse` in the backend.
- Created [resumeParser.js](file:///d:/SGP%20-Final-Copy/backend/utils/resumeParser.js) utility that extracts raw text, divides it into structured sections (Education, Skills, Projects, Experience, Other), and maps matched skills to their standard capitalized casings.
- Updated [studentRoutes.js](file:///d:/SGP%20-Final-Copy/backend/routes/studentRoutes.js) to enforce a 5MB size limit and verify `.pdf` file extensions / MIME-type checks during resume upload, catching errors gracefully and returning a clean `400 Bad Request` status.
- Enhanced [studentController.js](file:///d:/SGP%20-Final-Copy/backend/controllers/studentController.js) to perform the real PDF parsing pipeline, update the student's skills in the database, log a `RESUME_UPLOAD` security audit event, and return structured text and parsed sections.
- Created an automated integration test suite [test_resume_extraction.js](file:///d:/SGP%20-Final-Copy/backend/test_resume_extraction.js) covering limits, valid PDF text extraction, and response formatting (5/5 tests passing).

### Added - Real-Time Contest UI & Leaderboard Ranking System (CH-013)
- Created competitive contest portal page [ContestHub.jsx](file:///d:/SGP%20-Final-Copy/frontend/src/pages/ContestHub.jsx) displaying active, upcoming, and ended contests with dynamic status badges and admin contest creation modal.
- Built interactive leaderboard ranking view [ContestLeaderboard.jsx](file:///d:/SGP%20-Final-Copy/frontend/src/pages/ContestLeaderboard.jsx) featuring a Top 3 winner podium (🥇 1st Rank Champion Gold, 🥈 2nd Rank Silver, 🥉 3rd Rank Bronze), department filter tabs, search, and live data sync.
- Enforced candidate privacy guidelines by hiding PII contact details on public leaderboards while displaying score, speed (`timeSpentSeconds`), correct count, and security violation counts.
- Registered `/contests` and `/contests/:id/leaderboard` routes in [App.jsx](file:///d:/SGP%20-Final-Copy/frontend/src/App.jsx) and added "Contests" link to navigation in [Navbar.jsx](file:///d:/SGP%20-Final-Copy/frontend/src/components/Navbar.jsx). Verified clean production build.

### Added - Contest Management API & Scoring Engine (CH-012)
- Created Mongoose models [Contest.js](file:///d:/SGP%20-Final-Copy/backend/models/Contest.js) and [ContestAttempt.js](file:///d:/SGP%20-Final-Copy/backend/models/ContestAttempt.js) supporting scheduled start/end windows, eligibility filters, and speed tracking (`timeSpentSeconds`).
- Implemented contest controller [contestController.js](file:///d:/SGP%20-Final-Copy/backend/controllers/contestController.js) providing `POST /api/contests`, `GET /api/contests`, `GET /api/contests/:id`, `POST /api/contests/:id/join`, `POST /api/contests/:id/submit`, and `GET /api/contests/:id/leaderboard`.
- Built multi-tiered tie-breaking leaderboard sorting algorithm prioritizing high total score, faster completion speed (`timeSpentSeconds`), earlier submit timestamp, and fewer proctoring violations.
- Enforced strict scheduled window guards blocking late joins past global contest end timestamps.
- Added contest router [contestRoutes.js](file:///d:/SGP%20-Final-Copy/backend/routes/contestRoutes.js) and mounted on `/api/contests` in `server.js`.
- Created automated integration test suite [test_contest_api.js](file:///d:/SGP%20-Final-Copy/backend/test_contest_api.js) (3/3 tests passing).

### Added - Aptitude Practice Frontend & Performance Analytics (CH-011)
- Built interactive practice page [Practice.jsx](file:///d:/SGP%20-Final-Copy/frontend/src/pages/Practice.jsx) supporting topic cards (Quantitative Aptitude, Logical Reasoning, Verbal, Technical, Coding, Mix), difficulty filters, and customizable question limits.
- Created zero-stress practice session mode with untimed solving, question navigation, and option selection (free of proctoring warning overlays).
- Developed immediate step-by-step solution reveal screen highlighting correct vs. selected options and solution logic explanations.
- Integrated Recharts visual analytics (`BarChart` accuracy breakdown and `PieChart` question distribution) with weak-topic recommendation alerts.
- Registered `/practice` route in [App.jsx](file:///d:/SGP%20-Final-Copy/frontend/src/App.jsx) and added "Practice Hub" link to navigation in [Navbar.jsx](file:///d:/SGP%20-Final-Copy/frontend/src/components/Navbar.jsx). Verified clean production build.

### Added - Aptitude Practice Backend API & Attempt Tracker (CH-010)
- Defined Mongoose model [PracticeAttempt.js](file:///d:/SGP%20-Final-Copy/backend/models/PracticeAttempt.js) to record practice sessions, scores, and question responses independently of official exam metrics.
- Created practice controller [practiceController.js](file:///d:/SGP%20-Final-Copy/backend/controllers/practiceController.js) providing `GET /api/practice/questions`, `POST /api/practice/submit`, and `GET /api/practice/stats`.
- Implemented immediate evaluation returning detailed step-by-step explanations and option breakdown upon submission.
- Added practice endpoints router [practiceRoutes.js](file:///d:/SGP%20-Final-Copy/backend/routes/practiceRoutes.js) and mounted on `/api/practice` in `server.js`.
- Created automated integration test suite [test_practice_api.js](file:///d:/SGP%20-Final-Copy/backend/test_practice_api.js) (4/4 tests passing).

### Added - Exam Results & Student Attempt History UI (CH-009)
- Built student instant result summary view (`AssessmentResult.jsx`) with visual pass/fail indicator, category-wise performance breakdown, and option review.
- Created candidate performance audit view for college administrators (`AssessmentReport.jsx`) featuring candidate ranking tables, department filter, and search.
- Integrated Excel spreadsheet download feature (`GET /api/attempts/assessment/:id/export`) powered by `exceljs` library.
- Created test suite `backend/test_assessment_report.js` validating RBAC security and Excel export endpoint (3/3 tests passing).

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
