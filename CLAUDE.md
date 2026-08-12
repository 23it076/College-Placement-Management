# CLAUDE.md — CampusHire AI Developer Guide

Quick reference guide for AI agents and human developers working on CampusHire AI.

---

## 1. Task Execution Protocol: `ONE AGENT RUN = ONE TASK`

Never implement multiple tasks in a single agent run. Always follow this workflow:

1. Read `AGENTS.md` and `PROJECT_TASKS.md`.
2. Inspect repository state to locate the first eligible task where all `Depends On:` tasks are `✅ Completed`.
3. Mark ONLY that task as `🔄 In Progress` in `PROJECT_TASKS.md`.
4. Implement code modifications for ONLY that task.
5. Validate via tests, lint checks, and runtime checks. Fix any issues.
6. Mark the task `✅ Completed` in `PROJECT_TASKS.md` with completion details.
7. Update `CHANGELOG.md` if appropriate.
8. **STOP**. Wait for user instruction before proceeding to any next task.

---

## 2. Recognized Master Commands

- **`Audit`**: Run repository audit and update project documentation (`AGENTS.md`, `DESIGN.md`, `PROJECT_TASKS.md`, `SECURITY.md`, `CHANGELOG.md`, `CLAUDE.md`, `README.md`). Do NOT implement new product features.
- **`Next task`**: Inspect `PROJECT_TASKS.md`, select the first eligible task with all dependencies completed, mark `🔄 In Progress`, implement it, validate it, mark `✅ Completed`, and stop.
- **`Specific task (e.g. CH-XXX)`**: Check dependencies for `CH-XXX`. If clear, implement and validate `CH-XXX` only, update status, and stop.
- **`Progress`**: Read `PROJECT_TASKS.md` and report current phase, completed tasks, in-progress tasks, blocked tasks, and next eligible task. Do NOT modify code.

---

## 3. Project Architecture & Stack

### Technology Stack
- **Frontend**: React 18, Vite 5, Tailwind CSS v4 (`@tailwindcss/vite`), React Router v6, Recharts, Framer Motion, Lucide React, Axios, React Hot Toast.
- **Backend**: Node.js, Express 4, MongoDB (Mongoose 8), JWT (`jsonwebtoken`), Password Hashing (`bcryptjs`), File Uploads (`Multer`), Email (`Nodemailer`), Excel Generation (`ExcelJS`).
- **Testing**: Playwright (`@playwright/test`).

### Directory Structure
```text
.
├── backend/
│   ├── config/            # DB connection setup
│   ├── controllers/       # Auth, Student, Company, Application, Admin controllers
│   ├── middleware/        # JWT Protect, Admin, HR, Superadmin middleware
│   ├── models/            # Student, Company, Application schemas
│   ├── routes/            # Express router modules
│   ├── utils/             # Email service & helper scripts
│   ├── uploads/           # Uploaded files and resumes
│   ├── server.js          # Express entry point (Port 5000)
│   └── seed.js            # Database seeding script
├── frontend/
│   ├── src/
│   │   ├── components/    # Reusable UI elements (Button, Card, Input, Navbar, etc.)
│   │   ├── context/       # AuthContext
│   │   ├── pages/         # Dashboard, ManageCompanies, ManageStudents, Profile, etc.
│   │   ├── services/      # Axios API client and auth service
│   │   ├── App.jsx        # Main React Router app
│   │   └── index.css      # Tailwind v4 import & glassmorphism custom utilities
│   └── vite.config.js     # Vite configuration
├── tests/                 # Playwright E2E test specs
├── AGENTS.md              # Authoritative development rules
├── DESIGN.md              # UI/UX design system & tokens
├── SECURITY.md            # Security policy & audit rules
├── PROJECT_TASKS.md       # Task tracker and dependency roadmap
├── CHANGELOG.md           # Project version history
├── CLAUDE.md              # Developer cheat sheet (this file)
└── README.md              # Overview and setup guide
```

---

## 4. Useful Commands

### Development Setup
```bash
# Install backend dependencies
cd backend && npm install

# Install frontend dependencies
cd frontend && npm install

# Run backend server (Port 5000)
cd backend && npm run dev

# Run frontend dev server (Port 3000 / Vite default)
cd frontend && npm run dev

# Seed Database
cd backend && node seed.js
```

### Testing & Verification
```bash
# Run Playwright E2E Tests
npx playwright test

# Run E2E Test UI mode
npx playwright test --ui

# Run specific E2E spec
npx playwright test tests/e2e-student-profile.spec.js --reporter=line
```

---

## 5. Coding & Security Guidelines
- **Always inspect existing codebase** before modifying models or endpoints.
- **Backend AI Abstraction**: AI calls MUST go through backend endpoints. Never put AI API keys in frontend code.
- **Zero-Budget First**: Use open-source packages, browser APIs, local fallbacks, and free tiers wherever possible.
- **Exam Proctoring**: Name browser proctoring system **Secure Assessment Mode**.
