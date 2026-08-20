# CampusHire AI — AI-Powered Secure Placement, Assessment & Career Readiness Platform

CampusHire AI extends an existing MERN-based **College Placement Management System** into a comprehensive, zero-budget academic platform. It empowers educational institutions to conduct secure online aptitude examinations, deliver automated AI resume analysis, provide skill gap diagnostics, recommend verified industry certifications, host competitive aptitude contests, broadcast targeted college announcements, facilitate authorized real-time messaging, and monitor macro placement performance analytics.

---

## 🌟 Key Product Features

### 1. Secure Online Aptitude Examination System (`P1-1`)
- College/Admin created assessments with scheduled start/end windows.
- Question bank categorization (Aptitude, Logical Reasoning, Verbal, Technical, Coding).
- Server-side exam session timer, randomized questions, randomized answer choices, and automatic evaluation with negative marking support.
- **Secure Assessment Mode**: Browser-level signal monitoring detecting tab switches (`visibilitychange`), fullscreen exits (`fullscreenchange`), and clipboard interactions (`copy`/`paste`).

### 2. Student Aptitude Practice System (`P1-2`)
- Topic-wise and difficulty-based practice modules.
- Instant answer feedback and step-by-step solution explanations.
- Student accuracy and weak-topic performance tracking using Recharts.

### 3. AI Resume Analysis & Improvement System (`P1-3`)
- Secure server-side PDF upload and text extraction pipeline.
- ATS quality scoring, keyword matching against target job roles, and actionable improvement recommendations.
- Strict anti-hallucination rules ensuring AI never fabricates candidate work experience or achievements.

### 4. AI Skill Gap & Certification Recommendation System (`P1-4`)
- Quantitative comparison between student resume skills and target role skill requirements.
- Recommendation engine pulling strictly from a structured database of verified industry certifications (AWS, Google, Coursera, NPTEL, FreeCodeCamp).

### 5. Secure Aptitude Contest & Student Ranking System (`P1-5`)
- Time-bound competitive aptitude contests hosted by college admins.
- Automated scoring engine featuring tie-breaking based on submission speed and accuracy.
- Global, college-wide, and department-wise live leaderboards.

### 6. College Announcement & Broadcast System (`P1-6`)
- Targeted broadcast notifications filtered by branch, batch, CGPA, or specific placement drives.
- Student feed widget with read/unread tracking and priority highlight badges.

### 7. Real-Time Messaging System (`P1-7`)
- Authorized chat communications strictly restricted between valid pairs (Student ↔ College Admin, Student ↔ Applied Company HR).
- API-level relationship verification guarding against unauthorized messaging.

### 8. Advanced Placement & Performance Analytics (`P1-8`)
- Student readiness analytics combining exam performance, practice accuracy, contest ranking, resume score, and application status.
- College macro placement trends, branch-wise clear rates, and HR candidate funnel metrics.

### 9. Advanced Security & Audit System (`P1-9`)
- Comprehensive audit logging system recording `LOGIN_SUCCESS`, `RESUME_UPLOAD`, `TAB_SWITCH`, `FULLSCREEN_EXIT`, `CONTEST_STARTED`, and `ADMIN_ACTION` events.
- Role-Based Access Control (`student`, `admin`, `hr`, `superadmin`) and API rate limiting.

---

## 🛠️ Technology Stack

- **Frontend**: React 18, Vite 5, Tailwind CSS v4 (`@tailwindcss/vite`), React Router v6, Recharts, Framer Motion, Lucide React, Axios, React Hot Toast.
- **Backend**: Node.js, Express.js 4, MongoDB with Mongoose 8, JWT (`jsonwebtoken`), `bcryptjs`, `Multer`, `Nodemailer`, `ExcelJS`.
- **Testing**: Playwright E2E Integration Test Suite (`@playwright/test`).

---

## 💰 Zero-Budget AI Architecture

CampusHire AI operates strictly within a **₹0 development budget constraint**.

AI functionality is abstracted behind a backend provider pipeline (`aiService.js`):

```text
Backend AI Service Layer
         │
         ├── Provider 1: Free AI API (e.g., OpenRouter / Gemini Free Tier / Groq)
         ├── Provider 2: Local / Open-Source Model Driver
         └── Provider 3: Deterministic Mock / Fallback Provider
```

- **Security & Privacy**: Zero client-side API key exposure; all AI requests route through authenticated backend endpoints.
- **Reliability**: Automatic fallback to local/mock providers if free API rate limits or network issues occur.

---

## 🚦 Governance & Development Protocol

The codebase strictly follows the **`ONE AGENT RUN = ONE TASK`** execution protocol defined in [`AGENTS.md`](file:///d:/SGP%20-Final-Copy/AGENTS.md).

- Tasks are tracked in [`PROJECT_TASKS.md`](file:///d:/SGP%20-Final-Copy/PROJECT_TASKS.md).
- Visual design guidelines are documented in [`DESIGN.md`](file:///d:/SGP%20-Final-Copy/DESIGN.md).
- Security policies are documented in [`SECURITY.md`](file:///d:/SGP%20-Final-Copy/SECURITY.md).
- Architectural and feature changes are tracked in [`CHANGELOG.md`](file:///d:/SGP%20-Final-Copy/CHANGELOG.md).

---

## 🚀 Getting Started & Installation

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB server running locally or MongoDB Atlas connection string

### Environment Configuration
Create a `.env` file in the `backend/` directory:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/placement_management
JWT_SECRET=your_super_secret_jwt_key_here
NODE_ENV=development
```

### Installation Steps

1. **Install Backend Dependencies**:
   ```bash
   cd backend
   npm install
   ```

2. **Install Frontend Dependencies**:
   ```bash
   cd ../frontend
   npm install
   ```

3. **Seed Initial Database**:
   ```bash
   cd ../backend
   node seed.js
   ```

4. **Run Backend Server**:
   ```bash
   cd backend
   npm run dev
   ```

5. **Run Frontend Dev Server**:
   ```bash
   cd frontend
   npm run dev
   ```

---

## 🧪 Testing

### Backend Unit & Integration Security Test Suite
```bash
cd backend
npm test
```

### Frontend & End-to-End Playwright Integration Tests
```bash
# Execute Playwright headless E2E test suite
npx playwright test

# Execute Playwright UI test runner
npx playwright test --ui
```
