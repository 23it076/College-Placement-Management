# DESIGN.md — CampusHire AI Design System & UI/UX Guidelines

## 1. Visual Direction & Principles

CampusHire AI is designed as a modern, trustworthy, enterprise-grade academic placement and assessment platform. The UI balances academic rigor with sleek, data-dense enterprise aesthetics.

### Core Design Principles:
- **Professional & Purposeful**: High visual clarity, structured grid layouts, clear visual hierarchy. Avoid cartoonish or generic template visuals.
- **Dark Theme First**: Built on top of deep slate color palettes (`#020617` / Slate-950) with subtle glassmorphism overlay cards (`glass-card`).
- **Data-Dense & Readable**: Optimized for presenting complex student analytics, placement reports, contest leaderboards, and code/question text effortlessly.
- **Distraction-Free Assessment Mode**: Dedicated visual environment during active exams that strips away extraneous headers, sidebars, and navigation, focusing entirely on time management, question clarity, and exam integrity.

---

## 2. Color System & Design Tokens

CampusHire AI utilizes a standardized color palette built on Tailwind CSS v4 CSS variables and standard Tailwind utilities.

```css
/* Color Palette Tokens */
--color-bg-base: #020617;       /* Slate 950 - Main App Background */
--color-bg-surface: #0f172a;    /* Slate 900 - Card & Panel Background */
--color-bg-card: rgba(30, 41, 59, 0.7); /* Slate 800 (70% opacity) for Glassmorphism */
--color-border-subtle: rgba(255, 255, 255, 0.1);

/* Brand Accents */
--color-primary: #4f46e5;       /* Indigo 600 - Primary Actions & Active State */
--color-primary-hover: #4338ca; /* Indigo 700 - Hover State */
--color-accent-purple: #8b5cf6; /* Violet 500 - Secondary Accent / AI Features */
--color-accent-cyan: #06b6d4;   /* Cyan 500 - Tech Skills & Badges */

/* Status Colors */
--color-success: #10b981;       /* Emerald 500 - Cleared / Applied / Shortlisted */
--color-warning: #f59e0b;       /* Amber 500 - Pending / Security Alert */
--color-danger: #ef4444;        /* Red 500 - Rejected / Tab Switch Warning / Error */
--color-info: #3b82f6;          /* Blue 500 - Announcements / Informational */
```

---

## 3. Typography & Hierarchy

- **Font Family**: Inter, system-ui, sans-serif.
- **Headings**:
  - `h1` (Page Title): `text-3xl font-bold tracking-tight text-white`
  - `h2` (Section Header): `text-xl font-semibold text-slate-100`
  - `h3` (Card Header): `text-lg font-medium text-slate-200`
- **Body Text**: `text-sm text-slate-300` / `text-xs text-slate-400`
- **Code & Technical Text**: `font-mono text-indigo-300 text-sm`

---

## 4. Reusable UI Components & Tokens

### Glassmorphism Card (`.glass-card`)
```jsx
<div className="bg-slate-900/70 backdrop-blur-md border border-white/10 shadow-2xl rounded-2xl p-6 transition-all duration-300 hover:border-indigo-500/30">
  {/* Card Content */}
</div>
```

### Action Buttons
- **Primary Button**: `bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-4 py-2 rounded-xl transition duration-200 flex items-center gap-2 shadow-lg shadow-indigo-500/20`
- **Secondary Button**: `bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-medium px-4 py-2 rounded-xl transition duration-200`
- **Danger / Warning Button**: `bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 font-medium px-4 py-2 rounded-xl transition duration-200`

### Input Fields & Controls
- `bg-slate-950/80 border border-slate-800 text-white rounded-xl px-4 py-2.5 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 placeholder-slate-500 transition`

### Data Tables
- `w-full text-left text-sm text-slate-300`
- Headers: `bg-slate-900/80 text-slate-400 font-semibold uppercase text-xs px-4 py-3 border-b border-slate-800`
- Rows: `border-b border-slate-800/60 hover:bg-slate-900/40 transition`

---

## 5. Assessment Visual Mode ("Secure Assessment Mode")

The online assessment view (`/assessments/:id/take`) MUST switch to a dedicated, high-focus interface.

### Active Exam UI Requirements:
1. **Header Removal**: Main navigation navbar, search bars, sidebars, and footer are completely hidden.
2. **Fixed Top Control Bar**:
   - Left: Assessment Title & Total Questions (e.g., `Question 5 of 30`)
   - Center: Real-Time Server-Synced Count Down Timer (with warning color shift to red when < 5 mins remain)
   - Right: Security Integrity Status (`🟢 Monitored | Warnings: 0/3`) & Emergency Submit Button
3. **Question Panel**:
   - Clear, legible font size (minimum 16px) for question statement.
   - Distinct option selection cards with subtle radio selection highlights.
   - Mark for Review / Clear Selection quick action controls.
4. **Question Grid / Navigator Drawer**:
   - Grid showing answered (green), unanswered (slate), marked for review (amber), and active (indigo outline) question nodes.
5. **Modal Alert Overlays**:
   - Tab switch detection overlay: Prominent alert warning user of violation count.
   - Fullscreen exit warning overlay: Prompting user to return to full screen immediately.

---

## 6. Security & Warning Visual States

- **Security Warning Modal**: Red backdrop glow (`border-red-500/50 bg-slate-950`), clear explanation of security event (e.g., "Tab switch detected"), warning counter badge (`Violation 1 of 3`).
- **AI Analysis Cards**: Distinct subtle purple/violet accent gradient (`from-indigo-900/30 to-purple-900/30 border-purple-500/20`) to clearly distinguish AI insights from raw data.

---

## 7. Accessibility & Responsiveness

- **Contrast Ratios**: Minimum 4.5:1 text contrast on slate backgrounds.
- **Keyboard Navigation**: Form inputs, question choices, and action buttons must support full keyboard accessibility (`Tab`, `Space`, `Enter`).
- **Screen Reader Labels**: Descriptive `aria-label` attributes on icon-only buttons.
- **Responsive Layout**: Fluid breakpoints (`sm`, `md`, `lg`, `xl`) for mobile, tablet, and widescreen desktop displays.
