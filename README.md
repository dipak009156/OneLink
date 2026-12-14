# OneLink

OneLink is a full-stack developer portfolio and unified identity platform. Developers can connect their GitHub and LeetCode accounts, manage projects, education, and work experience, customize public section visibility, share a public `/u/:username` profile, and preview or download an auto-generated PDF resume.

---

## Key Features

- **Unified Developer Profile (`/u/:username`)**: Displays bio, Open-to-Work badge, social links, GitHub repositories, technical skills, LeetCode problem-solving breakdown, featured projects, work experience, education, and contact CTA.
- **Discovery & Filtering (`/`, `/explore`)**: Search developers by name, username, title, or skill with interactive filter chips and URL query syncing.
- **Interactive Demo Profile (`/demo`)**: Pre-populated showcase profile accessible without signing in.
- **Authenticated Dashboard (`/dashboard`)**:
  - **Overview**: Profile view metrics, repo/skill/LeetCode counts, copyable public URL, and connected platform status.
  - **Edit Profile**: Avatar upload, basic info, skills, social links, Open-to-Work toggle, and GitHub/LeetCode sync.
  - **Projects**: Full Create, Read, Update, Delete (CRUD) + Featured toggle.
  - **Experience**: Status selector (`Fresher` / `Experience`), education details, and multi-entry work history.
  - **Settings**: Per-section visibility toggles, username updates with validation, and full account deletion.
- **Resume Generation (`/api/resume/preview/:username` & `/api/resume/download/:username`)**: Renders an adaptive Handlebars template (`resume_stone.html`) to HTML for instant preview or A4 PDF download via `puppeteer-core`.
- **Render Keep-Alive Cron (`backend/utils/keepAlive.js`)**: Automatically pings `/api/health` every 14 minutes in production (`RENDER_EXTERNAL_URL` / `KEEP_ALIVE_URL`) to help keep Render free-tier instances awake.

---

## Architecture & Data Flow

```mermaid
flowchart LR
  UI["React 19 + Vite SPA"] -->|"Axios + Clerk JWT"| API["Express 5 API (/api/*)"]
  API -->|"clerkMiddleware / requireAuth"| AUTH["Clerk Auth"]
  API -->|"Mongoose ODM"| DB[("MongoDB")]
  API -->|"Multer + Cloudinary"| MEDIA["Cloudinary Avatar Storage"]
  API -->|"Axios"| EXT["GitHub REST & LeetCode GraphQL"]
  API -->|"Handlebars + puppeteer-core"| RESUME["HTML Preview & PDF Resume"]
```

### Request & Persistence Flow

1. **Client Requests**: `frontend/src/utils/api.js` attaches `Authorization: Bearer <token>` from Clerk on authenticated requests and preserves `FormData` headers for avatar uploads.
2. **Auth Layer**: `frontend/src/App.jsx` and `backend/app.js` use **Clerk** (`@clerk/clerk-react` and `@clerk/express`) across all protected routes.
3. **Database Models (`backend/models/`)**:
   - `User`: `clerkId`, `username`, `email`, `profilePicture`
   - `Profile`: `userId`, `name`, `title`, `summary`, `location`, `skills`, `isOpenToWork`, `views`, `githubUsername`, `leetcodeUsername`, `socialLinks`
   - `Project`: `userId`, `name`, `description`, `liveLink`, `repoLink`, `tags`, `order`, `isFeatured`
   - `Experience`: `userId`, `status`, `headline`, `degree`, `college`, `graduationYear`, `cgpa`, `workExperiences[]`
   - `GitHub`: `userId`, `githubUsername`, `repos[]`, `languages[]`, `bio`, `lastSynced`
   - `LeetCode`: `userId`, `leetcodeUsername`, `totalSolved`, `easySolved`, `mediumSolved`, `hardSolved`, `lastSynced`
   - `Preferences`: `userId`, `showRepos`, `showLeetCode`, `showSkills`, `showProjects`, `showExperience`, `showContact`

---

## Project Structure

```text
OneLink/
├── backend/
│   ├── controllers/        # Route handlers (user, platform, project, experience, settings)
│   ├── models/             # Mongoose schemas
│   ├── routes/             # Express routers (/api/users, /api/platform, /api/projects, /api/experience, /api/settings, /api/resume)
│   ├── scripts/            # Demo database seeder (seedDemo.js)
│   ├── services/           # Resume data aggregator, Handlebars renderer, Puppeteer PDF generator
│   ├── templates/          # resume_stone.html
│   ├── tests/              # API integration tests & headless Chrome E2E suite
│   ├── utils/              # DB connection, Cloudinary config, Winston logger, Render keep-alive cron
│   ├── app.js              # Express app setup
│   └── server.js           # HTTP server bootstrap
└── frontend/
    ├── src/
    │   ├── components/     # dashboard/, landing/, layout/, profile/
    │   ├── context/        # ThemeContext
    │   ├── pages/          # Landing, Explore, Dashboard, PublicProfile, DemoProfile
    │   └── utils/          # api.js
    └── package.json
```

---

## Local Setup

### Prerequisites

- **Node.js** 20+
- **MongoDB** running locally (`mongodb://127.0.0.1:27017/OneLink`) or a MongoDB Atlas URI
- *(Optional for PDF download)* Google Chrome, Microsoft Edge, or Chromium installed

### 1. Install Dependencies

```bash
cd backend
npm install

cd ../frontend
npm install
```

### 2. Environment Variables

Copy the example files and fill in your credentials:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

#### Backend Environment Variables (`backend/.env`)

| Variable | Default / Example | Description |
|---|---|---|
| `PORT` | `4000` | Backend HTTP port |
| `NODE_ENV` | `development` | Environment (`development`, `test`, `production`) |
| `FRONTEND_URL` | `http://localhost:5173` | Allowed CORS origin(s), comma-separated |
| `LOCAL_DB_URL` | `mongodb://127.0.0.1:27017/OneLink` | MongoDB URI used outside production |
| `ATLAS_DB_URL` | — | MongoDB URI used when `NODE_ENV=production` |
| `CLERK_PUBLISHABLE_KEY` / `CLERK_SECRET_KEY` | — | Clerk credentials |
| `CLOUDINARY_CLOUD_NAME` / `API_KEY` / `API_SECRET` | — | Cloudinary media credentials |
| `GITHUB_TOKEN` | — | Optional GitHub PAT for higher GitHub API rate limits |
| `KEEP_ALIVE_URL` | `RENDER_EXTERNAL_URL` | Public backend URL pinged every `KEEP_ALIVE_INTERVAL_MINUTES` in production |
| `KEEP_ALIVE_INTERVAL_MINUTES` | `14` | Keep-alive ping interval in minutes (under Render's 15-min idle timeout) |
| `PUPPETEER_EXECUTABLE_PATH` | Auto-detected | Custom path to Chrome/Edge/Chromium binary for PDF generation |

#### Frontend Environment Variables (`frontend/.env`)

| Variable | Default / Example | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:4000` | Backend API base URL |
| `VITE_CLERK_PUBLISHABLE_KEY` | — | Clerk publishable key |

---

## Running Locally

```bash
# Optional: seed sample developers
cd backend && npm run seed

# Start backend (port 4000)
cd backend && npm run dev

# Start frontend (port 5173)
cd frontend && npm run dev
```

---

## Deploying to Render (Backend) + Vercel (Frontend)

1. **MongoDB Atlas**: Create a cluster, whitelist Render IPs (`0.0.0.0/0`), and copy the connection string as `ATLAS_DB_URL`.
2. **Clerk**: Create a production/staging app in Clerk, add your Vercel domain, and copy `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, and `VITE_CLERK_PUBLISHABLE_KEY`.
3. **Cloudinary**: Copy `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` so uploaded avatars persist across Render restarts.
4. **Render Web Service (`backend`)**:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install` (or `npm install && npx puppeteer browsers install chrome` if generating PDFs on Render, and set `PUPPETEER_EXECUTABLE_PATH` if needed)
   - **Start Command**: `npm start`
   - **Env Vars**: `NODE_ENV=production`, `ATLAS_DB_URL`, `FRONTEND_URL=https://your-app.vercel.app`, `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `CLOUDINARY_*`, optional `GITHUB_TOKEN`.
   - Render sets `RENDER_EXTERNAL_URL` automatically, activating the 14-minute `/api/health` keep-alive ping.
5. **Vercel (`frontend`)**:
   - **Root Directory**: `frontend`
   - **Framework Preset**: Vite (`npm run build`, output `dist`; `vercel.json` handles SPA routing)
   - **Env Vars**: `VITE_API_URL=https://your-backend.onrender.com`, `VITE_CLERK_PUBLISHABLE_KEY`.

---

## Testing & Verification

```bash
# Frontend lint & production build
cd frontend && npm run lint && npm run build

# Backend API integration tests
cd backend && npm test

# Full-stack headless Chrome E2E tests
cd backend && npm run test:e2e
```
