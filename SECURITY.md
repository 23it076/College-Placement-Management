# SECURITY.md — CampusHire AI Security Policy & Safeguards

## 1. Authentication & JWT Security

- **JWT Tokens**: Signed using `process.env.JWT_SECRET` with 30-day expiration (`30d`). Contains `id` and `role`.
- **Token Transmission**: Authorization header format `Bearer <token>`.
- **Password Security**: Passwords stored using `bcryptjs` with salt round factor 10. Passwords are never selected by default in queries (`select: false`).
- **First Login Enforcements**: Users created via seed or admin initialization undergo compulsory password change on first login (`isFirstLogin: true`).

---

## 2. Authorization & Role-Based Access Control (RBAC)

The system enforces strict role-based authorization middleware (`authMiddleware.js`):

| Role | Access Permissions |
| :--- | :--- |
| `student` | View profile, edit own details, view/apply eligible company jobs, take assessments, practice aptitude, upload resume, view AI insights, participate in contests, message college/HR, view broadcasts. |
| `hr` | Create/manage own company postings, view applications for company, review shortlisted applicants, initiate student messaging. |
| `admin` | Create/manage assessments, manage question bank, view all student profiles, publish college broadcasts, review contest analytics, oversee placement drives. |
| `superadmin` | System-wide administrative override, create/manage admin and HR accounts, view full security audit logs, access system diagnostics. |

---

## 3. Resume & File Upload Security

- **File Validation**: Resume uploads handled via `multer` with strict validation:
  - Allowed MIME types: `application/pdf`
  - Allowed Extensions: `.pdf`
  - Max File Size: `5MB`
  - Filename Sanitization: Filenames generated with random UUIDs/timestamps (`resume-<studentId>-<timestamp>.pdf`) to prevent path traversal attacks.
- **Storage Location**: Uploaded files stored in `backend/uploads/resumes/` directory with restricted execution permissions.
- **Access Control**: Resume files accessible only via authenticated endpoints that verify ownership or role privileges (student owner, admin, or company HR for applied student).

---

## 4. API & Database Security

- **Rate Limiting**: Critical endpoints (Auth login/signup, AI analysis, Exam submission) protected using `express-rate-limit` to prevent brute force and DDoS attacks.
- **NoSQL Injection Guard**: MongoDB queries sanitized using Mongoose strict schema casting.
- **Input Validation**: All incoming requests validated at request boundary using `express-validator` or Mongoose schema validators.
- **CORS Configuration**: Restricted to origin `http://localhost:3000` (or configured client URL in `.env`).

---

## 5. Secure Assessment Mode (Exam Integrity)

> [!IMPORTANT]
> **Security Notice**: CampusHire AI implements **Secure Assessment Mode** using browser-level security APIs. This system detects and logs suspicious candidate actions during online examinations. It does **NOT** claim to replace a dedicated kernel-level lockdown browser (e.g., Safe Exam Browser).

### Browser-Level Signal Monitoring:
1. **Tab Visibility Changes (`visibilitychange`)**: Detects when candidate switches browser tabs or minimizes window.
2. **Fullscreen Exit (`fullscreenchange`)**: Flags candidate leaving enforced fullscreen mode.
3. **Copy/Paste Prevention (`copy`, `paste`, `cut`)**: Blocks clipboard interactions within the exam viewport.
4. **ContextMenu Blocking (`contextmenu`)**: Disables right-click context menu during active exams.
5. **Multiple Active Session Detection**: Server tracks active session tokens and invalidates concurrent exam sessions for the same student ID.
6. **Server-Side Session & Timer**: Time tracking and score evaluation are strictly calculated server-side upon submission. Client-side timers serve only as a visual guide.

---

## 6. Audit Logging & Security Event System

All sensitive operational and security events are recorded in an audit database (`SecurityEvent` model):

### Standard Security Logged Events:
- `LOGIN_SUCCESS`, `LOGIN_FAILURE`, `PASSWORD_CHANGE`
- `ROLE_ACCESS_DENIED`, `UNAUTHORIZED_RESOURCE_ACCESS`
- `RESUME_UPLOAD`, `RESUME_DOWNLOAD`
- `EXAM_STARTED`, `EXAM_SUBMITTED`, `TAB_SWITCH`, `FULLSCREEN_EXIT`, `COPY_ATTEMPT`, `PASTE_ATTEMPT`, `MULTIPLE_SESSION`
- `CONTEST_STARTED`, `CONTEST_SUBMITTED`
- `ADMIN_ACTION`, `BROADCAST_PUBLISHED`, `MESSAGE_SENT`

### Log Privacy & Retention Rules:
- Audit records store IP address, user ID, event type, timestamp, metadata.
- **Never Logged**: User passwords, raw JWT tokens, resume content text, or unhashed keys.

---

## 7. AI Data Privacy & Vendor Abstraction

- **Zero Client Key Exposure**: AI API keys (e.g., Gemini / OpenRouter / Groq / OpenAI) are NEVER exposed to the React frontend.
- **Backend AI Pipeline**: Frontend communicates exclusively with `/api/resume-analysis` and `/api/skills` backend endpoints.
- **Data Anonymization**: Student PII (email, phone number, address) stripped before passing resume text to external AI providers.
- **Output Sanitization & Validation**: AI JSON responses schema-validated server-side before storing or returning to client.

---

## 8. Data Privacy & Consent-Based Sharing

- Student profile data and resumes are shared with companies ONLY when the student explicitly applies to a job posting.
- Administrative users can access student data strictly for placement processing and academic assessment purposes.
