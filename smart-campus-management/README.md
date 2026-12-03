# Smart Campus Management System

Full-stack campus portal for students, faculty, and administrators. Features are unchanged; all application data is stored in **MongoDB**.

## Stack

- **Frontend:** React 18, Vite, React Router, Axios, Recharts
- **Backend:** Node.js, Express, JWT, Bcrypt, Multer
- **Database:** MongoDB (Mongoose)

## Prerequisites

- Node.js 18 or newer
- MongoDB running locally on port **27017**

## Setup

```bash
cd smart-campus-management/backend
copy .env.example .env
npm install
npm run seed
```

Default `MONGO_URI` is `mongodb://127.0.0.1:27017/smart_campus_mongo`.

```bash
cd ../frontend
npm install
npm run build
```

## Run (deployment-style: one server)

After the frontend build, start the API. Express also serves the website from `frontend/dist`.

```bash
cd smart-campus-management/backend
npm start
```

- Website: `http://localhost:5000`
- Health: `http://localhost:5000/api/health`

## Local frontend development

Keep the backend on port 5000, then:

```bash
cd smart-campus-management/frontend
npm run dev
```

Vite (`http://localhost:5173`) proxies `/api` and `/uploads` to the backend.

## Demo logins (password: `password123`)

| Role | Email |
| :--- | :--- |
| Administrator | `admin@smartcampus.edu` |
| Faculty | `sarah.mitchell@smartcampus.edu` |
| Student | `alex.johnson@student.smartcampus.edu` |

## Production / cloud host

1. Set `NODE_ENV=production`
2. Set `MONGO_URI` (local or Atlas)
3. Set `JWT_SECRET` and `CLIENT_URL` to your public site URL
4. Build the frontend, then start the backend:

```bash
npm run build
cd backend && npm start
```

The process listens on `PORT` (default 5000). A `Procfile` is included for hosts such as Render or Railway (`web: node backend/server.js`).

## Re-seed

`npm run seed` from `backend/` wipes MongoDB collections and reloads the same sample records.
