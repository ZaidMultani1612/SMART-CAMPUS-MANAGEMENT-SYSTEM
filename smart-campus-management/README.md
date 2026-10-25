# 🎓 Smart Campus Management System

> **A Modern, Full-Stack SaaS Web Application for Higher Education Academic Operations**  
> Engineered for Students, Faculty Members, and University Administrators.

---

## 📌 Project Overview

**Smart Campus Management System** is a production-grade full-stack web application designed for Computer Engineering academic project evaluation, practical examinations, viva voce, and portfolio presentation. It consolidates fragmented campus processes into a unified, role-based platform.

The system delivers distinct, responsive workspaces tailored for:
1. **Students**: Attendance analytics, coursework submission, college event registrations, official circulars, and feedback.
2. **Faculty Members**: Class roster management, duplicate-protected attendance marking, coursework assignment creation, and evaluation.
3. **University Administrators**: Department directory, student & faculty appointments, event coordination, announcements broadcasting, and institutional analytics.

---

## 🚀 Technology Stack

### **Frontend**
- **React.js 18** (Vite build system for rapid HMR)
- **React Router DOM v6** (Nested routes, layout outlets, and role-based route guards)
- **Axios** (Configured HTTP client with automatic JWT Bearer interceptor)
- **Recharts** (Visualizations for attendance, department cohorts, and event trends)
- **Lucide React** (Consistent modern icon design system)
- **CSS3 Design System** (Indigo/purple SaaS aesthetic, light background, fully responsive)

### **Backend**
- **Node.js & Express.js** (REST API architecture)
- **JWT (JSON Web Tokens)** (Stateless cryptographic authentication)
- **Bcrypt.js** (Salted password hashing)
- **Multer** (Secure file upload handling for assignments with file type & 10MB limits)

### **Dual Database Architecture**
- **MySQL (Relational SQL)**: Structured transactional data with primary keys, foreign keys, cascades, and unique constraints:
  - `users`, `departments`, `subjects`, `attendance`, `assignments`, `assignment_submissions`, `events`, `event_registrations`, `announcements`.
- **MongoDB (Document Store)**: Flexible document collections and real-time logging:
  - `feedback` (Student satisfaction ratings and categories)
  - `notifications` (User notification events)
  - `activity_logs` (Audit trails for administrative and security actions)

---

## 📂 Project Structure

```text
smart-campus-management/
│
├── database/
│   ├── schema.sql           # MySQL DDL table creation and relational constraints
│   └── seed.sql             # MySQL realistic seed data
│
├── backend/
│   ├── config/
│   │   ├── mysql.js         # MySQL2 promise connection pool
│   │   └── mongodb.js       # Mongoose connection & resilient fallback
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── studentController.js
│   │   ├── facultyController.js
│   │   ├── attendanceController.js
│   │   ├── assignmentController.js
│   │   ├── eventController.js
│   │   ├── announcementController.js
│   │   ├── departmentController.js
│   │   ├── feedbackController.js
│   │   ├── reportController.js
│   │   └── adminController.js
│   ├── middleware/
│   │   ├── authMiddleware.js # JWT verification
│   │   ├── roleMiddleware.js # Role-based access control
│   │   └── errorMiddleware.js# Centralized error handler
│   ├── models/
│   │   ├── User.js          # Relational SQL user interface
│   │   ├── Feedback.js      # MongoDB Feedback schema & service
│   │   ├── Notification.js  # MongoDB Notification schema & service
│   │   └── ActivityLog.js   # MongoDB Audit log schema & service
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── studentRoutes.js
│   │   ├── facultyRoutes.js
│   │   ├── attendanceRoutes.js
│   │   ├── assignmentRoutes.js
│   │   ├── eventRoutes.js
│   │   ├── announcementRoutes.js
│   │   ├── departmentRoutes.js
│   │   ├── feedbackRoutes.js
│   │   ├── reportRoutes.js
│   │   └── adminRoutes.js
│   ├── utils/
│   │   └── generateToken.js
│   ├── uploads/             # Student file uploads directory
│   ├── seed.js              # One-command dual database populator
│   ├── server.js            # Express application entrypoint
│   ├── package.json
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/      # Navbar, Sidebar, Footer, Loading, ProtectedRoute, StatCard, DataTable
│   │   │   ├── student/     # StudentDashboard, StudentProfile, StudentAttendance, StudentAssignments, etc.
│   │   │   ├── faculty/     # FacultyDashboard, FacultyProfile, FacultyStudents, ManageAttendance, etc.
│   │   │   └── admin/       # AdminDashboard, ManageStudents, ManageFaculty, ManageDepartments, AdminReports, etc.
│   │   ├── pages/           # Home, Login, Register, NotFound
│   │   ├── services/        # api.js, authService.js
│   │   ├── context/         # AuthContext.jsx
│   │   ├── routes/          # AppRoutes.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── vite.config.js
│   ├── index.html
│   └── package.json
│
└── README.md
```

---

## ⚙️ Installation & Setup

### **Prerequisites**
- **Node.js** (v18 or higher) & **npm**
- **MySQL Server** (Running locally on port 3306)
- **MongoDB** (Optional local instance on port 27017; includes seamless resilient fallback)

---

### **1. Database Configuration**

Open your MySQL client or terminal and ensure the database exists, or let the seed script create it automatically:

```bash
# In MySQL terminal (or Workbench):
CREATE DATABASE IF NOT EXISTS smart_campus_db;
```

---

### **2. Backend Configuration**

Navigate to `backend/` and configure environment variables:

```bash
cd smart-campus-management/backend
copy .env.example .env
```

Ensure the credentials in `.env` match your local MySQL settings:
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=smart_campus_db
DB_PORT=3306

MONGO_URI=mongodb://127.0.0.1:27017/smart_campus_mongo
JWT_SECRET=smart_campus_super_secure_jwt_secret_key_2026_academic
```

Install backend dependencies:
```bash
npm install
```

Populate the database with realistic sample records (Departments, Faculty, Students, Subjects, Attendance, Assignments, Events, Announcements, MongoDB logs):
```bash
npm run seed
```

---

### **3. Frontend Configuration**

Navigate to `frontend/`:
```bash
cd ../frontend
npm install
```

---

## 🏃 Running the Application

### **Start the Backend API Server**
```bash
cd smart-campus-management/backend
npm start
```
*Backend runs on: `http://localhost:5000`*  
*Health Check: `http://localhost:5000/api/health`*

### **Start the Frontend Application**
In a separate terminal:
```bash
cd smart-campus-management/frontend
npm run dev
```
*Frontend runs on: `http://localhost:5173`*

---

## 🔑 Demo Login Credentials (Seeded for Evaluation)

All seeded test accounts share the default password: **`password123`**

| Role | Email Address | Password | Functionality |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin@smartcampus.edu` | `password123` | Institutional analytics, student/faculty appointments, event & announcement management |
| **Faculty Member** | `sarah.mitchell@smartcampus.edu` | `password123` | Department student roster, lecture attendance marking, coursework publishing & grading |
| **Student** | `alex.johnson@student.smartcampus.edu` | `password123` | Personal attendance tracking, assignment submission, event registration & feedback |

> ⚡ *Tip: On the Login page (`/login`), click any of the "Project Viva Demo Accounts" buttons to fast-fill credentials with a single click!*

---

## 📡 Key REST API Endpoints Overview

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | System status and database health check |
| `POST` | `/api/auth/register` | Public | Student & faculty registration |
| `POST` | `/api/auth/login` | Public | JWT token authentication |
| `GET` | `/api/auth/me` | Authenticated | Current user credentials |
| `GET` | `/api/students/dashboard` | Student | Aggregated metrics, attendance charts & notices |
| `GET` | `/api/students/attendance` | Student | Subject-wise attendance percentages & history |
| `POST` | `/api/assignments/:id/submit`| Student | Upload coursework submission file |
| `POST` | `/api/students/events/:id/register` | Student | Register for a campus event |
| `POST` | `/api/students/feedback` | Student | Submit feedback (MongoDB document) |
| `GET` | `/api/faculty/dashboard` | Faculty | Active classes, attendance rate & coursework |
| `POST` | `/api/attendance/submit` | Faculty/Admin| Record daily lecture attendance (upsert) |
| `POST` | `/api/assignments` | Faculty/Admin| Create coursework assignment |
| `PUT` | `/api/assignments/submissions/:id/review` | Faculty/Admin| Grade submission & add feedback |
| `GET` | `/api/admin/dashboard` | Admin | Institutional metrics & Recharts breakdowns |
| `GET` | `/api/admin/reports` | Admin | Comprehensive analytics with multi-filters |
| `GET/POST` | `/api/admin/students` | Admin | View, search, filter and create students |
| `GET/POST` | `/api/admin/faculty` | Admin | View, search, filter and appoint faculty |
| `GET/POST` | `/api/departments` | Public/Admin | Department creation and subjects |
| `GET/POST` | `/api/events` | Public/Admin | College event management |
| `GET/POST` | `/api/announcements` | Public/Admin | Official university announcements |

---

## 🛡️ Security Features
- **SQL Injection Prevention**: Parameterized prepared statements across all queries.
- **Role-Based Guards**: Protected routes both in React Router and Express middleware.
- **Password Protection**: Salted Bcrypt hashing with zero plain-text password persistence.
- **Admin Isolation**: Public registration endpoint strictly prohibits the admin role.
- **Controlled File Uploads**: Multer validates allowed MIME extensions (`.pdf`, `.docx`, `.zip`) and enforces a strict 10MB limit.

---

## 👨‍💻 Project Developer Notes
Engineered for practical viva examinations and resume demonstrations to showcase mastery of modern full-stack development, relational database modeling, and document data pipelines.
