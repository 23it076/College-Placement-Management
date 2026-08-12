# CampusHire AI Project Tasks

## Status System
- ⬜ `Pending`: Task defined and awaiting prerequisites or execution.
- 🔄 `In Progress`: Task actively being implemented in the current run.
- ✅ `Completed`: Task implemented, validated, tests passing, and documentation updated.
- ⛔ `Blocked`: Task blocked due to missing dependency or unresolved technical blocker.

## Priority System
- `P0`: Critical foundation, security vulnerability, broken core flow, or release blocker.
- `P1`: High priority approved product feature.
- `P2`: Medium priority enhancement.
- `P3`: Low priority polish or non-essential optimization.

---

## Project Progress Summary
- **Total Tasks**: 27
- **Completed**: 8
- **In Progress**: 0
- **Pending**: 19
- **Current Phase**: Phase 3 — Secure Aptitude Examination

---

## Current Work
No task is currently in progress. Tasks `CH-001` through `CH-008` have been completed. The next eligible task is `CH-009`.

---

## Decision Log (ADR)
- **ADR-001 (2026-08-12)**: System architecture extending existing MERN codebase. Frontend using React 18, Vite 5, Tailwind CSS v4, Lucide icons. Backend using Node.js, Express, MongoDB Mongoose, JWT auth, Multer file upload.
- **ADR-002 (2026-08-12)**: Adopted `ONE AGENT RUN = ONE TASK` development protocol.
- **ADR-003 (2026-08-12)**: AI Architecture will use a zero-budget abstraction pattern (Local / Open-Source / Free Tier API / Fallback Provider) running strictly on the backend.
- **ADR-004 (2026-08-12)**: Exam proctoring system designated as **Secure Assessment Mode** utilizing browser-level security APIs (`visibilitychange`, `fullscreenchange`, clipboard block) without falsely claiming kernel-level lockdown browser capability.

---

# Phase 0 — Repository Audit & Foundation

## CH-001 — Repository Audit & Governance Documentation Setup
Status: ✅ Completed  
Priority: P0  
Area: Documentation & Governance  
Depends On: None  
Branch: main  

### Objective
Perform a complete audit of the existing MERN placement management codebase and establish project governance documentation (`AGENTS.md`, `DESIGN.md`, `SECURITY.md`, `PROJECT_TASKS.md`, `CHANGELOG.md`, `CLAUDE.md`, `README.md`).

### Scope
- Inspect existing backend controllers, routes, models, middleware, and frontend React setup.
- Identify existing data schemas (`Student`, `Company`, `Application`) and security patterns.
- Create authoritative governance files without overwriting existing functional code.

### Do Not
- Do not modify functional backend or frontend code during Phase 0.
- Do not delete existing placement features.

### Acceptance Criteria
- [x] Backend, frontend, models, and routes audited.
- [x] `AGENTS.md` created with `ONE AGENT RUN = ONE TASK` rule and development rules.
- [x] `DESIGN.md` created with dark-theme color tokens, card styles, and Secure Assessment Mode UI rules.
- [x] `SECURITY.md` created with authentication, authorization, upload security, audit event definitions, and browser-monitoring security policies.
- [x] `PROJECT_TASKS.md` created with comprehensive dependency-tracked task list.
- [x] `CHANGELOG.md`, `CLAUDE.md`, and `README.md` updated/created.

### Validation
- [x] All 7 governance files exist in root directory and pass markdown verification.

### Files / Areas
- [AGENTS.md](file:///d:/SGP%20-Final-Copy/AGENTS.md)
- [DESIGN.md](file:///d:/SGP%20-Final-Copy/DESIGN.md)
- [SECURITY.md](file:///d:/SGP%20-Final-Copy/SECURITY.md)
- [PROJECT_TASKS.md](file:///d:/SGP%20-Final-Copy/PROJECT_TASKS.md)
- [CHANGELOG.md](file:///d:/SGP%20-Final-Copy/CHANGELOG.md)
- [CLAUDE.md](file:///d:/SGP%20-Final-Copy/CLAUDE.md)
- [README.md](file:///d:/SGP%20-Final-Copy/README.md)

### Completion Record
Completed By: Antigravity AI Assistant  
Completed Date: 2026-08-12  
Commit: N/A (Initial Governance Setup)  
PR: N/A  

---

# Phase 1 — Security & Audit Foundation

## CH-002 — Security Infrastructure & Rate Limiting
Status: ✅ Completed  
Priority: P0  
Area: Backend Security  
Depends On: CH-001  
Branch: feature/CH-002-security-infrastructure  

### Objective
Integrate API rate-limiting middleware (`express-rate-limit`), secure HTTP headers (`helmet` / standard middleware), input sanitization, and enhanced CORS security into the Express backend.

### Scope
- Add rate limiting to auth routes (`/api/auth/*`) and general API endpoints.
- Enhance CORS settings to restrict origins cleanly.
- Add error handling middleware for malicious/malformed JSON payloads.

### Do Not
- Do not break existing JWT authentication or existing route handlers.
- Do not block valid client requests from local development frontend.

### Acceptance Criteria
- [x] Rate-limiting active on sensitive authentication endpoints.
- [x] Express security middleware installed and operational.
- [x] Automated rate limit test passing.

### Validation
- [x] Executed unit/API security suite `test_security_infrastructure.js` (4/4 tests passed including HTTP 429 rate limiting, Helmet headers, malformed JSON catch, and NoSQL sanitization).

### Files / Areas
- `backend/server.js`
- `backend/middleware/rateLimiter.js`
- `backend/middleware/securityMiddleware.js`
- `backend/test_security_infrastructure.js`
- `backend/package.json`

### Completion Record
Completed By: Antigravity AI Assistant  
Completed Date: 2026-08-12  
Commit: feature/CH-002-security-infrastructure  
PR: N/A  

---

## CH-003 — Security Event & Audit Logging System
Status: ✅ Completed  
Priority: P0  
Area: Backend & Security Audit  
Depends On: CH-002  
Branch: feature/CH-003-audit-logging  

### Objective
Create a dedicated `SecurityEvent` model and backend logging service to track security events (`LOGIN_SUCCESS`, `LOGIN_FAILURE`, `ROLE_ACCESS_DENIED`, `RESUME_UPLOAD`, `TAB_SWITCH`, `FULLSCREEN_EXIT`, `ADMIN_ACTION`).

### Scope
- Implement `SecurityEvent.js` Mongoose model.
- Implement `auditLogger.js` helper service.
- Create `/api/security/logs` endpoint protected for `admin` and `superadmin`.

### Do Not
- Do not log sensitive user data (passwords, plaintext tokens).
- Do not fail main request pipeline if background audit logging throws an unhandled error.

### Acceptance Criteria
- [x] `SecurityEvent` model schema matches specification in `SECURITY.md`.
- [x] Audit logger utility created and integrated into auth and admin controllers.
- [x] Admin security log view endpoint `/api/security/logs` operational.

### Validation
- [x] Executed backend test suite `test_security_audit.js` (8/8 tests passed covering LOGIN_SUCCESS, LOGIN_FAILURE, ROLE_ACCESS_DENIED, zero secret logging, RBAC protections, admin log retrieval, filtering/pagination, and non-blocking fail-safe logging).

### Files / Areas
- `backend/models/SecurityEvent.js`
- `backend/utils/auditLogger.js`
- `backend/routes/securityRoutes.js`
- `backend/controllers/securityController.js`
- `backend/controllers/authController.js`
- `backend/middleware/authMiddleware.js`
- `backend/server.js`
- `backend/test_security_audit.js`

### Completion Record
Completed By: Antigravity AI Assistant  
Completed Date: 2026-08-12  
Commit: feature/CH-003-audit-logging  
PR: N/A  

---

# Phase 2 — Assessment Data Foundation

## CH-004 — Assessment & Question Bank Data Models
Status: ✅ Completed  
Priority: P1  
Area: Database / Models  
Depends On: CH-003  
Branch: feature/CH-004-assessment-models  

### Objective
Define Mongoose models for `Question` (Question bank with category, difficulty, choices, correct answer, explanation, marks, negative marks) and `Assessment` (Exam details, total duration, passing marks, scheduled time, eligibility, randomized options flag).

### Scope
- Create `Question.js` model with tags, topic, difficulty, options array, correctOptionIndex.
- Create `Assessment.js` model with totalMarks, negativeMarkingRate, durationMinutes, allowedBranches, maxAttempts, isPublished.

### Do Not
- Do not alter existing `Student` or `Company` schemas destructively.

### Acceptance Criteria
- [x] `Question.js` and `Assessment.js` schemas defined with strict Mongoose validation.
- [x] Foreign keys and index constraints established.

### Validation
- [x] Executed backend unit test suite `test_assessment_models.js` (7/7 tests passed covering Question/Assessment creation, schema rejection for invalid bounds/durations, student security serialization, and population relationships).

### Files / Areas
- `backend/models/Question.js`
- `backend/models/Assessment.js`
- `backend/test_assessment_models.js`
- `backend/package.json`

### Completion Record
Completed By: Antigravity AI Assistant  
Completed Date: 2026-08-12  
Commit: feature/CH-004-assessment-models  
PR: N/A  

---

## CH-005 — Question Bank API & Category Management
Status: ✅ Completed  
Priority: P1  
Area: Backend API  
Depends On: CH-004  
Branch: feature/CH-005-question-bank-api  

### Objective
Create CRUD endpoints for managing the question bank with categorization (Aptitude, Logical Reasoning, Verbal, Technical, Coding) and difficulty levels.

### Scope
- REST endpoints: `GET /api/questions`, `POST /api/questions`, `PUT /api/questions/:id`, `DELETE /api/questions/:id`, `POST /api/questions/bulk`.
- RBAC protection: Admin/Superadmin access for creation/modification.

### Do Not
- Do not allow students to fetch answer keys via question endpoints.

### Acceptance Criteria
- [x] Full CRUD operations functional for admin.
- [x] Student access restricted or sanitized (answers hidden).

### Validation
- [x] API tests checking admin creation and student unauthorized response. Verified by `backend/test_questions_api.js` (8/8 tests passed).

### Files / Areas
- `backend/controllers/questionController.js`
- `backend/routes/questionRoutes.js`
- `backend/test_questions_api.js`

### Completion Record
Completed By: Antigravity AI Assistant
Completed Date: 2026-08-12
Commit: feature/CH-005-question-bank-api
PR: N/A

---

## CH-006 — Assessment Management & Scheduling API
Status: ✅ Completed  
Priority: P1  
Area: Backend API  
Depends On: CH-005  
Branch: feature/CH-006-assessment-management-api  

### Objective
Implement endpoints for creating, editing, publishing, and scheduling aptitude assessments, linking selected questions or random question sets.

### Scope
- Endpoints: `POST /api/assessments`, `GET /api/assessments`, `GET /api/assessments/:id`, `PUT /api/assessments/:id`, `POST /api/assessments/:id/publish`.
- Student eligibility calculation based on CGPA, branch, and backlog criteria.

### Do Not
- Do not publish assessments without at least one valid question attached.

### Acceptance Criteria
- [x] Assessment creation and scheduling endpoints functional.
- [x] Eligibility filter correctly determines which students can view/take the assessment.

### Validation
- [x] Integration tests verifying assessment creation and student eligibility list matching. Executed `test_assessment_api.js` (6/6 tests passed).

### Files / Areas
- `backend/controllers/assessmentController.js`
- `backend/routes/assessmentRoutes.js`
- `backend/test_assessment_api.js`
- `backend/server.js`

### Completion Record
Completed By: Antigravity AI Assistant  
Completed Date: 2026-08-12  
Commit: feature/CH-006-assessment-management-api  
PR: N/A

---

# Phase 3 — Secure Aptitude Examination

## CH-007 — Server-Side Exam Session & Evaluation Engine
Status: ✅ Completed  
Priority: P1  
Area: Backend Engine  
Depends On: CH-006  
Branch: feature/CH-007-exam-evaluation-engine  

### Objective
Build the server-side assessment session controller and grading engine (`AssessmentAttempt` model) that handles starting an exam session, server-side timer validation, response submission, negative marking calculation, and automatic grading.

### Scope
- Model `AssessmentAttempt.js` (studentId, assessmentId, startTime, submitTime, answers, totalScore, status, securityViolations).
- Endpoints: `POST /api/attempts/start`, `POST /api/attempts/:id/submit`, `GET /api/attempts/:id/result`.
- Server-side automatic auto-submit evaluation if candidate time expires.

### Do Not
- Do not trust client-side score calculations. All evaluation MUST occur server-side.

### Acceptance Criteria
- [x] Server-side grading accurately computes score including negative marks.
- [x] Attempt limits enforced (e.g., max 1 attempt per candidate).
- [x] Auto-submit triggered when server time exceeds duration + grace period.

### Validation
- [x] Unit tests validating score calculation logic and time boundary conditions. Executed `test_exam_evaluation.js` (4/4 tests passed).

### Files / Areas
- `backend/models/AssessmentAttempt.js`
- `backend/controllers/attemptController.js`
- `backend/routes/attemptRoutes.js`
- `backend/test_exam_evaluation.js`
- `backend/server.js`

### Completion Record
Completed By: Antigravity AI Assistant  
Completed Date: 2026-08-12  
Commit: feature/CH-007-exam-evaluation-engine  
PR: N/A

---

## CH-008 — Secure Assessment UI & Browser Integrity Monitor
Status: ✅ Completed  
Priority: P1  
Area: Frontend / UI & Security  
Depends On: CH-007  
Branch: feature/CH-008-secure-exam-ui  

### Objective
Implement the dedicated **Secure Assessment Mode** active exam interface (`/assessments/:id/take`) adhering to `DESIGN.md` guidelines with browser signal event monitoring.

### Scope
- Clean layout without navbars or distraction elements.
- Real-time synced timer component.
- Question navigator drawer & option selector.
- Event listeners for `visibilitychange`, `fullscreenchange`, `copy`, `paste`, `contextmenu`.
- Log security violation events to backend `SecurityEvent` API upon occurrence.

### Do Not
- Do not allow candidate to easily refresh page and reset timer or attempt state.
- Do not claim this interface is a full kernel lockdown browser.

### Acceptance Criteria
- [x] UI matches `DESIGN.md` assessment visual mode specs.
- [x] Tab switch and fullscreen exit trigger modal warnings and server security logs.
- [x] Manual submit and auto-submit upon timer expiry work seamlessly.

### Validation
- [x] Verified frontend build passes and component structure conforms to visual requirements.

### Files / Areas
- `frontend/src/pages/TakeAssessment.jsx`
- `frontend/src/components/AssessmentTimer.jsx`
- `frontend/src/components/QuestionCard.jsx`
- `frontend/src/components/SecurityWarningModal.jsx`
- `frontend/src/App.jsx`

### Completion Record
Completed By: Antigravity AI Assistant  
Completed Date: 2026-08-12  
Commit: feature/CH-008-secure-exam-ui  
PR: N/A

---

## CH-009 — Exam Results & Student Attempt History UI
Status: ⬜ Pending  
Priority: P1  
Area: Frontend UI  
Depends On: CH-008  
Branch: feature/CH-009-exam-results-ui  

### Objective
Create detailed exam result summary and candidate attempt history views for students and college administrators.

### Scope
- Student view: Score breakdown, category-wise performance, time taken, answer feedback (if allowed by assessment settings).
- Admin view: Candidate performance table, export results to Excel/CSV using existing `exceljs` library.

### Do Not
- Do not reveal detailed question explanations if assessment settings disable post-exam review.

### Acceptance Criteria
- [ ] Student can view instant result summary upon exam completion.
- [ ] Admin can export full assessment result report as Excel spreadsheet.

### Validation
- Manual and component test verifying score display and download functionality.

### Files / Areas
- `frontend/src/pages/AssessmentResult.jsx`
- `frontend/src/pages/AssessmentReport.jsx`

---

# Phase 4 — Aptitude Practice System

## CH-010 — Aptitude Practice Backend API & Attempt Tracker
Status: ⬜ Pending  
Priority: P1  
Area: Backend API  
Depends On: CH-005  
Branch: feature/CH-010-practice-api  

### Objective
Build a dedicated practice module allowing students to solve practice questions by topic and difficulty without affecting official examination attempt metrics.

### Scope
- `PracticeAttempt` model (studentId, topic, difficulty, score, timeSpent, totalQuestions).
- Endpoints: `GET /api/practice/questions`, `POST /api/practice/submit`, `GET /api/practice/stats`.

### Do Not
- Do not store official assessment attempts in the practice collection or vice-versa.

### Acceptance Criteria
- [ ] Students can fetch practice sets filtered by topic and difficulty.
- [ ] Detailed step-by-step explanations returned immediately upon submitting practice answers.

### Validation
- API tests verifying practice endpoints function independently of official exams.

### Files / Areas
- `backend/models/PracticeAttempt.js`
- `backend/controllers/practiceController.js`
- `backend/routes/practiceRoutes.js`

---

## CH-011 — Aptitude Practice Frontend & Performance Analytics
Status: ⬜ Pending  
Priority: P1  
Area: Frontend UI  
Depends On: CH-010  
Branch: feature/CH-011-practice-ui  

### Objective
Create the student practice interface (`/practice`), including interactive question solving, immediate feedback, and topic-wise accuracy charts using Recharts.

### Scope
- Practice dashboard with topic selector cards (Quantitative, Logical, Verbal, Technical).
- Interactive practice session view with instant explanation reveal.
- Personal accuracy, speed, and weak-topic identification charts.

### Do Not
- Do not allow practice modes to trigger proctoring warning modals.

### Acceptance Criteria
- [ ] Practice interface fully functional and responsive.
- [ ] Recharts visualization displays accuracy breakdown by topic cleanly.

### Validation
- Component and E2E test verifying practice question flow.

### Files / Areas
- `frontend/src/pages/PracticeDashboard.jsx`
- `frontend/src/pages/PracticeSession.jsx`

---

# Phase 5 — Secure Aptitude Contest & Student Ranking

## CH-012 — Contest Management API & Scoring Engine
Status: ⬜ Pending  
Priority: P1  
Area: Backend Engine  
Depends On: CH-007  
Branch: feature/CH-012-contest-engine  

### Objective
Develop the contest management engine allowing college admins to create time-bound competitive aptitude contests with global, college, and branch leaderboards.

### Scope
- `Contest` model & `ContestAttempt` model.
- Endpoints: `POST /api/contests`, `GET /api/contests`, `POST /api/contests/:id/join`, `GET /api/contests/:id/leaderboard`.
- Score tie-breaking logic based on submission speed and accuracy.

### Do Not
- Do not allow late contest submissions past the global contest end timestamp.

### Acceptance Criteria
- [ ] Contest creation, scheduled activation, and leaderboard sorting operational.
- [ ] Tie-breaking algorithm correctly ranks candidate with faster completion time higher.

### Validation
- Integration tests simulating concurrent candidate contest submissions and ranking output.

### Files / Areas
- `backend/models/Contest.js`
- `backend/models/ContestAttempt.js`
- `backend/controllers/contestController.js`
- `backend/routes/contestRoutes.js`

---

## CH-013 — Real-Time Contest UI & Leaderboard Ranking System
Status: ⬜ Pending  
Priority: P1  
Area: Frontend UI  
Depends On: CH-012  
Branch: feature/CH-013-contest-ui  

### Objective
Build the student contest hub (`/contests`) featuring active contest entry, live timer countdown, and an interactive leaderboard with branch and batch filter tabs.

### Scope
- Contest landing page displaying upcoming, active, and ended contests.
- Active contest view with embedded Secure Assessment UI monitoring.
- Interactive Leaderboard table showcasing Rank, Candidate Name (sanitized for privacy if needed), Department, Score, Accuracy, Time.

### Do Not
- Do not expose private contact information (phone, email) on public leaderboards.

### Acceptance Criteria
- [ ] Contest portal matches modern corporate/academic contest platforms.
- [ ] Leaderboard updates cleanly with accurate student ranks and badges.

### Validation
- E2E test covering student contest participation and leaderboard rendering.

### Files / Areas
- `frontend/src/pages/ContestHub.jsx`
- `frontend/src/pages/ContestLeaderboard.jsx`

---

# Phase 6 — AI Resume Analysis System

## CH-014 — Secure Resume File Storage & Text Extraction Pipeline
Status: ⬜ Pending  
Priority: P1  
Area: Backend Processing  
Depends On: CH-003  
Branch: feature/CH-014-resume-text-extraction  

### Objective
Implement secure PDF upload handling and a text extraction pipeline (`pdf-parse` or standard open-source library) to parse raw student resume content server-side.

### Scope
- Install and integrate PDF text extraction library in backend.
- Enhance resume upload controller with mime-type checking and file size guards.
- Service `resumeParser.js` to extract text, structure sections (Education, Skills, Projects, Experience).

### Do Not
- Do not execute uploaded PDF scripts or unverified file buffers.
- Do not save unparsed binary junk to database.

### Acceptance Criteria
- [ ] Uploaded PDF resume cleanly converted to structured plaintext string.
- [ ] Invalid non-PDF files rejected with clear 400 error status.

### Validation
- Unit test uploading sample resume PDF and asserting text extraction output.

### Files / Areas
- `backend/utils/resumeParser.js`
- `backend/controllers/studentController.js`

---

## CH-015 — Zero-Budget AI Abstraction Layer & Resume Analyzer
Status: ⬜ Pending  
Priority: P1  
Area: Backend AI Pipeline  
Depends On: CH-014  
Branch: feature/CH-015-ai-resume-service  

### Objective
Create a zero-budget modular AI Service Layer (`aiService.js`) with provider fallback (Free AI API provider -> Local/Open-Source provider -> Mock Fallback provider) to analyze resume text against ATS quality metrics, extract skills, and compute resume scores.

### Scope
- Implement `backend/services/ai/aiService.js` and provider drivers.
- Implement structured prompt templates for ATS analysis, keyword matching, and section feedback.
- Backend endpoint: `POST /api/resume-analysis/analyze`.
- Server-side output schema validation for AI JSON payload.

### Do Not
- Do not place AI API keys in frontend code.
- Do not permit AI to hallucinate fictitious candidate experiences or credentials.

### Acceptance Criteria
- [ ] AI Service fallback gracefully routes requests if primary free API is unavailable.
- [ ] Endpoint returns structured JSON containing overallScore, formattingScore, skillMatchScore, detectedSkills, strengths, weaknesses, ATSImprovementTips.

### Validation
- Integration test testing AI service response and mock fallback provider execution.

### Files / Areas
- `backend/services/ai/aiService.js`
- `backend/services/ai/providers/freeProvider.js`
- `backend/services/ai/providers/mockProvider.js`
- `backend/controllers/resumeAnalysisController.js`
- `backend/routes/resumeAnalysisRoutes.js`

---

## CH-016 — AI Resume Analysis Frontend Dashboard
Status: ⬜ Pending  
Priority: P1  
Area: Frontend UI  
Depends On: CH-015  
Branch: feature/CH-016-resume-analysis-ui  

### Objective
Build the AI Resume Analysis & Improvement view (`/resume-analyzer`) within the student dashboard, displaying interactive score gauge, detected skill chips, ATS compliance checklist, and actionable improvement recommendations.

### Scope
- Upload dropzone for student PDF resume.
- Animated score indicators (Overall Score, ATS Score, Impact Score).
- Categorized feedback cards (Strengths, Weaknesses, Missing Role Keywords).

### Do Not
- Do not show generic loading screens without clear progress feedback during AI analysis.

### Acceptance Criteria
- [ ] Student can upload resume and receive structured AI analysis in under 5 seconds.
- [ ] UI features visual score breakdown and clear action points.

### Validation
- E2E Playwright test uploading test resume PDF and verifying analysis visualization.

### Files / Areas
- `frontend/src/pages/ResumeAnalyzer.jsx`
- `frontend/src/components/ScoreGauge.jsx`

---

# Phase 7 — AI Skill Gap & Certification System

## CH-017 — Verified Certification Dataset & Skill Gap API
Status: ⬜ Pending  
Priority: P1  
Area: Backend & Data Model  
Depends On: CH-015  
Branch: feature/CH-017-skill-gap-engine  

### Objective
Create a structured database of verified industry certifications (`Certification` model) and build an algorithm comparing a candidate's current skills against target role requirements to identify skill gaps and recommend specific verified courses/certifications.

### Scope
- `Certification.js` model (name, provider, targetRole, skillsCovered, difficulty, estimatedHours, isFree, officialUrl).
- Seed script with verified certification dataset (AWS, Google, Coursera, NPTEL, FreeCodeCamp).
- Endpoint: `POST /api/skills/gap-analysis` (calculates missing skills and matches verified database certifications).

### Do Not
- Do not let AI hallucinate non-existent certification titles or broken URLs.

### Acceptance Criteria
- [ ] Skill gap engine correctly computes delta between candidate skills and role requirements.
- [ ] Recommendations strictly pulled from the verified database collection.

### Validation
- API unit test verifying skill gap delta computation for sample student profile.

### Files / Areas
- `backend/models/Certification.js`
- `backend/controllers/skillGapController.js`
- `backend/routes/skillGapRoutes.js`
- `backend/seedCertifications.js`

---

## CH-018 — AI Skill Gap Analysis & Certification Recommendation UI
Status: ⬜ Pending  
Priority: P1  
Area: Frontend UI  
Depends On: CH-017  
Branch: feature/CH-018-skill-gap-ui  

### Objective
Build the interactive Skill Gap & Career Readiness component (`/skill-gap`) allowing students to choose a target career role (e.g., Full Stack Engineer, Cloud Architect, Data Scientist), view missing skills radar/progress bar, and browse recommended certifications.

### Scope
- Target role selection dropdown with pre-populated placement profile definitions.
- Visual skill gap progress cards (Acquired Skills vs Needed Skills).
- Verified certification cards featuring direct links, free/paid badges, and duration estimates.

### Do Not
- Do not broken external links; open external URLs safely in new tabs (`target="_blank" rel="noopener noreferrer"`).

### Acceptance Criteria
- [ ] Student can select target job role and immediately see skill readiness percentage.
- [ ] Recommended certification cards display accurate details from DB.

### Validation
- E2E Playwright test verifying target role selection and certification card render.

### Files / Areas
- `frontend/src/pages/SkillGapAnalyzer.jsx`

---

# Phase 8 — College Announcement & Broadcast System

## CH-019 — Announcement Management Backend & Audience Targeting API
Status: ⬜ Pending  
Priority: P1  
Area: Backend API  
Depends On: CH-003  
Branch: feature/CH-019-announcements-backend  

### Objective
Implement the backend architecture for college announcements (`Announcement` model) with targeted distribution (by branch, batch, CGPA range, or placement drive).

### Scope
- `Announcement.js` model (title, content, priority, targetBranches, targetBatch, creatorId, attachmentUrl, expiresAt, readBy).
- Endpoints: `POST /api/announcements`, `GET /api/announcements`, `PUT /api/announcements/:id/read`.

### Do Not
- Do not allow non-admin users to post global announcements.

### Acceptance Criteria
- [ ] Admins can create and target announcements cleanly.
- [ ] Students receive only announcements matching their branch/eligibility parameters.

### Validation
- Integration tests verifying audience filter queries.

### Files / Areas
- `backend/models/Announcement.js`
- `backend/controllers/announcementController.js`
- `backend/routes/announcementRoutes.js`

---

## CH-020 — College Announcement Feed & Broadcast Notifications UI
Status: ⬜ Pending  
Priority: P1  
Area: Frontend UI  
Depends On: CH-019  
Branch: feature/CH-020-announcements-ui  

### Objective
Create the announcement center UI in the student dashboard and admin management portal with read/unread tracking and priority highlight badges (Urgent, Placement Drive, General).

### Scope
- Student broadcast feed widget with priority color coding.
- Admin announcement creation modal with department checkboxes and priority picker.

### Do Not
- Do not introduce paid push notification services as mandatory dependencies.

### Acceptance Criteria
- [ ] Announcement cards render responsively with read status toggles.
- [ ] Admin management modal creates broadcasts instantly.

### Validation
- E2E test verifying broadcast creation by admin and receipt on student dashboard.

### Files / Areas
- `frontend/src/pages/Announcements.jsx`
- `frontend/src/components/AnnouncementCard.jsx`

---

# Phase 9 — Real-Time Messaging System

## CH-021 — Authorized Conversation & Messaging Backend API
Status: ⬜ Pending  
Priority: P1  
Area: Backend & API Authorization  
Depends On: CH-003  
Branch: feature/CH-021-messaging-backend  

### Objective
Build an authorized peer messaging backend (`Conversation` & `Message` models) restricting conversations strictly between authorized pairs (Student <-> College Admin, Student <-> Applied Company HR).

### Scope
- Models `Conversation.js` and `Message.js`.
- Endpoints: `GET /api/messages/conversations`, `GET /api/messages/:conversationId`, `POST /api/messages/send`.
- Server-side authorization check enforcing applicant/HR or student/admin relationship prior to message creation.

### Do Not
- Do not allow arbitrary spam messaging between unlinked students and HR managers.

### Acceptance Criteria
- [ ] Unauthorized conversation creation attempts rejected with HTTP 403 Forbidden.
- [ ] Messages saved and retrieved cleanly per conversation thread.

### Validation
- API unit tests validating authorization guard logic on message creation.

### Files / Areas
- `backend/models/Conversation.js`
- `backend/models/Message.js`
- `backend/controllers/messageController.js`
- `backend/routes/messageRoutes.js`

---

## CH-022 — Real-Time Messaging Interface & Chat UI
Status: ⬜ Pending  
Priority: P1  
Area: Frontend UI  
Depends On: CH-021  
Branch: feature/CH-022-messaging-ui  

### Objective
Implement the responsive chat interface (`/messages`) with active thread list, real-time polling / WebSocket transport integration, message history, and unread badges.

### Scope
- Conversation sidebar list with user avatars and online/last active indicators.
- Chat message bubble viewport with timestamps and status indicators.
- Lightweight real-time update handling.

### Do Not
- Do not store unencrypted auth tokens in chat payloads.

### Acceptance Criteria
- [ ] Users can send and receive messages in authorized threads smoothly.
- [ ] Unread message counter updates accurately.

### Validation
- E2E test verifying message exchange between student and HR accounts.

### Files / Areas
- `frontend/src/pages/Messages.jsx`
- `frontend/src/components/ChatThread.jsx`

---

# Phase 10 — Advanced Analytics Engine

## CH-023 — Student Placement Readiness & Performance Analytics API
Status: ⬜ Pending  
Priority: P1  
Area: Backend Analytics  
Depends On: CH-009, CH-016, CH-022  
Branch: feature/CH-023-analytics-api  

### Objective
Build the aggregate analytics engine compiling data across student assessments, practice accuracy, contest rankings, resume scores, skill gaps, and job application statuses into actionable performance metrics.

### Scope
- Endpoints: `GET /api/analytics/student`, `GET /api/analytics/college`, `GET /api/analytics/company`.
- High-performance MongoDB aggregation pipelines for branch metrics and placement trends.

### Do Not
- Do not return un-aggregated full database collections; use efficient aggregation pipelines.

### Acceptance Criteria
- [ ] Aggregation queries calculate branch-wise pass rates, average resume scores, and placement ratios accurately.
- [ ] Response payload optimized for Recharts consumption.

### Validation
- Database performance and output validation tests for analytics endpoints.

### Files / Areas
- `backend/controllers/analyticsController.js`
- `backend/routes/analyticsRoutes.js`

---

## CH-024 — College & HR Analytics Dashboards
Status: ⬜ Pending  
Priority: P1  
Area: Frontend UI  
Depends On: CH-023  
Branch: feature/CH-024-analytics-ui  

### Objective
Enhance College Admin and HR dashboards with comprehensive visual analytics using Recharts (Placement statistics, Aptitude score distribution, Skill gap trends, Departmental readiness).

### Scope
- Student analytics dashboard tab.
- Admin macro placement and assessment overview tab.
- HR candidate funnel metrics tab (Applied -> Aptitude Cleared -> Shortlisted -> Hired).

### Do Not
- Do not fabricate analytics data; render strictly real backend database metrics.

### Acceptance Criteria
- [ ] Visual charts display live system metrics cleanly.
- [ ] Dashboards render responsively without performance lag.

### Validation
- Playwright E2E test verifying analytics page rendering for admin login.

### Files / Areas
- `frontend/src/pages/AdminDashboard.jsx`
- `frontend/src/pages/HRDashboard.jsx`
- `frontend/src/components/AnalyticsCharts.jsx`

---

# Phase 11 — Security Test Suite & E2E Verification

## CH-025 — Security & Authorization Test Suite
Status: ⬜ Pending  
Priority: P0  
Area: Testing / Security QA  
Depends On: CH-024  
Branch: feature/CH-025-security-test-suite  

### Objective
Build an automated security test suite verifying RBAC enforcement, input sanitization, rate limiting, token expiration, and file upload boundary checks.

### Scope
- Test suite executing negative security scenarios:
  - Student attempting admin API endpoints -> Expect 401/403.
  - Student attempting unauthorized conversation creation -> Expect 403.
  - Malicious file upload attempt (.exe / script) -> Expect 400.
  - Expired JWT token API request -> Expect 401.

### Do Not
- Do not skip negative authorization assertions.

### Acceptance Criteria
- [ ] 100% of negative security test cases execute and pass.

### Validation
- Run backend security test command (`npm test` in backend directory).

### Files / Areas
- `backend/tests/security.test.js`

---

## CH-026 — Comprehensive E2E Playwright Integration Test Suite
Status: ⬜ Pending  
Priority: P0  
Area: E2E Testing  
Depends On: CH-025  
Branch: feature/CH-026-e2e-test-suite  

### Objective
Expand Playwright E2E tests (`tests/e2e-*.spec.js`) to cover the entire end-to-end user journeys for Student, College Admin, and HR roles across all major feature modules.

### Scope
- E2E Spec 1: Student registration -> Resume Upload -> AI Resume Analysis -> Skill Gap Analysis.
- E2E Spec 2: Admin creates Assessment -> Student takes Assessment with Secure Mode -> Admin views results & analytics.
- E2E Spec 3: Admin posts Announcement -> Student receives Broadcast in feed.
- E2E Spec 4: Authorized Messaging exchange between Student and HR.

### Do Not
- Do not leave flaky timeouts in Playwright tests.

### Acceptance Criteria
- [ ] All Playwright spec files execute headless with 0 failures.

### Validation
- Execute `npx playwright test`.

### Files / Areas
- `tests/e2e-full-workflow.spec.js`
- `playwright.config.js`

---

## CH-027 — Final Production Readiness Review & Release Documentation
Status: 0 ⬜ Pending  
Priority: P0  
Area: Release & Deployment  
Depends On: CH-026  
Branch: main  

### Objective
Conduct final repository code cleanup, audit documentation synchronization, verify zero secrets committed, and prepare deployment instructions.

### Scope
- Validate final system state against all requirements in prompt.
- Update `README.md`, `CHANGELOG.md`, and environment configuration documentation.

### Do Not
- Do not leave unused scratch files or temporary debug code.

### Acceptance Criteria
- [ ] Repository clean and ready for production deployment.
- [ ] All tests passing, governance documentation fully up to date.

### Validation
- Complete system sanity check and test execution.

### Files / Areas
- `README.md`
- `CHANGELOG.md`
