# ReachInbox – Email Scheduler

## 1. Project Overview

ReachInbox is an email scheduling application that allows users to upload recipient lists, create email campaigns, schedule email delivery, and monitor background email jobs through a dashboard.

## 2. Technology Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **Backend:** Node.js, Express, TypeScript
- **Database:** PostgreSQL
- **ORM:** Prisma
- **Queue Management:** BullMQ
- **Queue Storage:** Redis
- **Email Service:** Nodemailer, Ethereal Email
- **Queue Monitoring:** Bull Board

## 3. Features Implemented

### Backend

- Create and retrieve email campaigns through REST APIs.
- Store campaigns and recipients in PostgreSQL.
- Schedule email jobs using BullMQ delayed jobs.
- Persist queued and delayed jobs in Redis.
- Configure minimum delay between emails.
- Configure hourly campaign sending limits.
- Use Redis Lua scripting for atomic campaign-level rate-limit checks.
- Configure worker concurrency.
- Support multiple SMTP sender accounts.
- Select the least recently used enabled sender.
- Track recipient status, send time, errors and sender assignment.
- Retry failed jobs using BullMQ retry and backoff settings.
- Monitor jobs using Bull Board.

### Frontend

- React-based campaign dashboard.
- Compose email campaigns with subject and body.
- Upload CSV/TXT recipient lists.
- Validate and remove duplicate email addresses.
- Configure scheduled start time.
- Configure minimum delay and hourly limit.
- View campaign and recipient information.
- View scheduled and sent campaign information.
- Refresh campaign data.

## 4. Architecture Overview

### Scheduling

When a campaign is submitted, the Express backend validates the recipient list and stores the campaign and recipients in PostgreSQL.

A BullMQ job is created for each recipient. The job delay is calculated using the campaign's scheduled start time.

### Persistence and Restart Handling

PostgreSQL stores campaign and recipient information.

Redis stores BullMQ queue data, including delayed jobs. Docker volumes provide persistent storage for PostgreSQL and Redis.

The worker processes pending jobs when it is running again after a restart.

### Rate Limiting

Redis Lua scripting is used to perform atomic campaign-level rate-limit checks.

The implementation considers:
- Minimum delay between email sends.
- Maximum number of emails allowed per hour for a campaign.

When a limit is reached, the job is delayed instead of being discarded.

### Concurrency

BullMQ worker concurrency is currently configured to 1, meaning one email job is processed at a time by this worker.

### Sender Rotation

Enabled sender accounts are retrieved from PostgreSQL. The worker selects the sender with the oldest last-used timestamp.

## 5. Running the Project

### Prerequisites

- Node.js and npm
- Docker Desktop
- PostgreSQL and Redis through Docker Compose

### Start Database and Redis

From the project root:

```bash
docker compose up -d
```

### Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the backend directory:

```env
DATABASE_URL="postgresql://reachinbox:reachinbox123@localhost:5432/reachinbox?schema=public"
SMTP_HOST="smtp.ethereal.email"
SMTP_PORT=587
SMTP_USER="your-ethereal-username"
SMTP_PASS="your-ethereal-password"
```

Apply migrations and generate Prisma Client:

```bash
npx prisma migrate dev
npx prisma generate
```

Start the backend:

```bash
npm run dev
```

Backend URL: https://reachinbox-backend-hjgn.onrender.com

Bull Board: https://reachinbox-backend-hjgn.onrender.com/admin/queues

### Frontend Setup

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend URL: http://localhost:5173

## 6. Ethereal Email Setup

1. Visit https://ethereal.email/
2. Create an Ethereal test account.
3. Obtain the SMTP username and password.
4. Add the SMTP credentials to the backend `.env` file.
5. Restart the backend.

Ethereal captures test emails and provides preview links in the backend terminal. It does not deliver these test emails to real recipient inboxes.

## 7. API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | Backend health check |
| POST | `/api/campaigns` | Create and schedule a campaign |
| GET | `/api/campaigns` | Retrieve campaigns |
| POST | `/api/senders` | Add an SMTP sender |
| GET | `/api/senders` | Retrieve sender accounts |

## 8. Assumptions, Shortcuts and Trade-offs

- Ethereal Email is used for testing rather than production email delivery.
- Worker concurrency is configured to 1.
- Rate limiting is currently applied at campaign level, not globally across all senders.
- Sender selection uses least-recently-used logic.
- Google OAuth login and Slack OAuth notifications are not currently implemented.
- Elasticsearch indexing and search are not currently implemented.
- Exactly-once email delivery cannot be guaranteed across a crash occurring after SMTP delivery but before the database status update.
- Additional production hardening would be required for multiple concurrent workers and production SMTP infrastructure.

## 9. Security

- SMTP credentials and database configuration must remain in `.env`.
- `.env` files must not be committed to GitHub.
- Use test credentials during development.

## 10. Demo

A demonstration video will cover:

1. Creating and scheduling an email campaign.
2. Viewing campaign and recipient information.
3. Monitoring email jobs using Bull Board.
4. Demonstrating delayed jobs and rate limiting.
5. Restarting the backend and checking queued job persistence.