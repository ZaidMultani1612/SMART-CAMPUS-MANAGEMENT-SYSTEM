import React, { useState } from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';

// Common Components
import Navbar from '../components/common/Navbar';
import Sidebar from '../components/common/Sidebar';
import ProtectedRoute from '../components/common/ProtectedRoute';

// Public Pages
import Home from '../pages/Home';
import Login from '../pages/Login';
import Register from '../pages/Register';
import NotFound from '../pages/NotFound';

// Student Components
import StudentDashboard from '../components/student/StudentDashboard';
import StudentProfile from '../components/student/StudentProfile';
import StudentAttendance from '../components/student/StudentAttendance';
import StudentAssignments from '../components/student/StudentAssignments';
import StudentEvents from '../components/student/StudentEvents';
import StudentAnnouncements from '../components/student/StudentAnnouncements';
import StudentFeedback from '../components/student/StudentFeedback';

// Faculty Components
import FacultyDashboard from '../components/faculty/FacultyDashboard';
import FacultyProfile from '../components/faculty/FacultyProfile';
import FacultyStudents from '../components/faculty/FacultyStudents';
import ManageAttendance from '../components/faculty/ManageAttendance';
import ManageAssignments from '../components/faculty/ManageAssignments';
import FacultyAnnouncements from '../components/faculty/FacultyAnnouncements';

// Admin Components
import AdminDashboard from '../components/admin/AdminDashboard';
import ManageStudents from '../components/admin/ManageStudents';
import ManageFaculty from '../components/admin/ManageFaculty';
import ManageDepartments from '../components/admin/ManageDepartments';
import ManageEvents from '../components/admin/ManageEvents';
import ManageAnnouncements from '../components/admin/ManageAnnouncements';
import AdminReports from '../components/admin/AdminReports';

/**
 * Main Layout with responsive Navbar, Collapsible Sidebar, and Outlet
 */
const DashboardLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="app-container">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="main-content">
        <Navbar onToggleSidebar={() => setSidebarOpen((prev) => !prev)} />
        <main style={{ flex: 1 }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
};

const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Pages */}
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Student Workspace */}
      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<StudentDashboard />} />
        <Route path="profile" element={<StudentProfile />} />
        <Route path="attendance" element={<StudentAttendance />} />
        <Route path="assignments" element={<StudentAssignments />} />
        <Route path="events" element={<StudentEvents />} />
        <Route path="announcements" element={<StudentAnnouncements />} />
        <Route path="feedback" element={<StudentFeedback />} />
      </Route>

      {/* Faculty Workspace */}
      <Route
        path="/faculty"
        element={
          <ProtectedRoute allowedRoles={['faculty', 'admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<FacultyDashboard />} />
        <Route path="profile" element={<FacultyProfile />} />
        <Route path="students" element={<FacultyStudents />} />
        <Route path="attendance" element={<ManageAttendance />} />
        <Route path="assignments" element={<ManageAssignments />} />
        <Route path="announcements" element={<FacultyAnnouncements />} />
      </Route>

      {/* Administrator Workspace */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="students" element={<ManageStudents />} />
        <Route path="faculty" element={<ManageFaculty />} />
        <Route path="departments" element={<ManageDepartments />} />
        <Route path="events" element={<ManageEvents />} />
        <Route path="announcements" element={<ManageAnnouncements />} />
        <Route path="reports" element={<AdminReports />} />
      </Route>

      {/* 404 Catch-All */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default AppRoutes;
