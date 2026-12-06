# Dream Job — Job Portal (MERN)

A full-stack job portal with three roles: **job seekers**, **employers**, and **admin**.
Built with MongoDB, Express, React (Vite + Tailwind), and Node.js.

## Features

**Account security**
- Registration requires email OTP verification (6-digit code, expires in 10 minutes) before the account can log in
- Forgot password flow: request a reset code by email, then set a new password with that code
- Resend-code option with a cooldown on both flows

**Job seekers**
- Register/login, edit profile (skills, headline, resume link, experience)
- Search and filter jobs by keyword, location, type, experience level
- Apply to jobs with an optional cover note
- Track application status: applied → reviewed → shortlisted → hired/rejected

**Employers**
- Register with a company name
- Post, edit, close/reopen, and delete job listings
- View applicants per job and update their status

**Admin**
- Dashboard with platform-wide stats (users, jobs, applications)
- Suspend/reactivate/delete user accounts
- Moderate job listings (open/closed/flagged)

## Project structure

```
dream-job/
├── backend/          Express API (MongoDB + Mongoose + JWT auth)
└── frontend/         React app (Vite + Tailwind CSS + React Router)
```

## Setup

### 1. Prerequisites
- Node.js 18+
- A MongoDB instance — either local (`mongod`) or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

### 2. Backend

```bash
cd backend
cp .env.example .env      # then edit MONGO_URI, JWT_SECRET, and the EMAIL_* vars
npm install
npm run dev                # starts on http://localhost:5000
```

**Email setup (required for OTP emails to actually send):**
The `.env.example` is pre-filled for Gmail SMTP. To use it:
1. Turn on 2-Step Verification on the Gmail account you want to send from.
2. Go to Google Account → Security → 2-Step Verification → App passwords, and generate a 16-character app password.
3. Put that Gmail address in `EMAIL_USER` and the app password (no spaces) in `EMAIL_PASS`.

Any other SMTP provider (SendGrid, Mailgun, Outlook, etc.) works too — just change `EMAIL_HOST`/`EMAIL_PORT` accordingly. If email isn't configured, registration and forgot-password requests will fail with a 500 error, since the OTP can't be delivered.

Create the first admin account (there's no public admin signup by design):

```bash
node seedAdmin.js
# creates admin@dreamjob.com / Admin@123 by default, already marked as verified
# override with ADMIN_EMAIL / ADMIN_PASSWORD env vars if you like
```

### 3. Frontend

```bash
cd frontend
cp .env.example .env      # points to the backend URL, defaults are fine locally
npm install
npm run dev                 # starts on http://localhost:5173
```

Open http://localhost:5173 — register as a job seeker or employer, or log in as
the admin account you seeded above.

## Notes for extending this project
- File uploads (real resume PDFs) currently use a URL field — swap in `multer` +
  cloud storage (S3/Cloudinary) if you want real file uploads.
- Add email notifications on application status changes for a nice portfolio touch.
- Add pagination to the admin tables once data grows.
- Deploy: backend to Render/Railway, frontend to Vercel/Netlify, DB on Atlas.
