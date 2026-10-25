import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  User,
  CalendarCheck,
  FileText,
  Calendar,
  Megaphone,
  MessageSquare,
  Users,
  GraduationCap,
  Building2,
  BarChart3,
  LogOut,
  X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const Sidebar = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Student Links
  const studentLinks = [
    { name: 'Dashboard', path: '/student/dashboard', icon: LayoutDashboard },
    { name: 'My Profile', path: '/student/profile', icon: User },
    { name: 'Attendance', path: '/student/attendance', icon: CalendarCheck },
    { name: 'Assignments', path: '/student/assignments', icon: FileText },
    { name: 'College Events', path: '/student/events', icon: Calendar },
    { name: 'Announcements', path: '/student/announcements', icon: Megaphone },
    { name: 'Feedback', path: '/student/feedback', icon: MessageSquare }
  ];

  // Faculty Links
  const facultyLinks = [
    { name: 'Dashboard', path: '/faculty/dashboard', icon: LayoutDashboard },
    { name: 'My Profile', path: '/faculty/profile', icon: User },
    { name: 'Students', path: '/faculty/students', icon: Users },
    { name: 'Attendance', path: '/faculty/attendance', icon: CalendarCheck },
    { name: 'Assignments', path: '/faculty/assignments', icon: FileText },
    { name: 'Announcements', path: '/faculty/announcements', icon: Megaphone }
  ];

  // Admin Links
  const adminLinks = [
    { name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Students', path: '/admin/students', icon: Users },
    { name: 'Faculty', path: '/admin/faculty', icon: GraduationCap },
    { name: 'Departments', path: '/admin/departments', icon: Building2 },
    { name: 'Events', path: '/admin/events', icon: Calendar },
    { name: 'Announcements', path: '/admin/announcements', icon: Megaphone },
    { name: 'Reports', path: '/admin/reports', icon: BarChart3 }
  ];

  const links =
    user?.role === 'admin'
      ? adminLinks
      : user?.role === 'faculty'
      ? facultyLinks
      : studentLinks;

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="modal-overlay"
          style={{ zIndex: 45 }}
          onClick={onClose}
        />
      )}

      <aside className={`sidebar ${isOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-header">
          <div className="navbar-brand">
            <div className="navbar-brand-icon">
              <GraduationCap size={22} />
            </div>
            <span style={{ fontSize: '1.15rem' }}>Smart Campus</span>
          </div>
          {onClose && (
            <button
              className="btn btn-secondary btn-sm"
              onClick={onClose}
              style={{ padding: '0.3rem' }}
            >
              <X size={18} />
            </button>
          )}
        </div>

        <div className="sidebar-nav">
          <div className="nav-section-title">
            {user?.role ? `${user.role} workspace` : 'Navigation'}
          </div>

          {links.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.path}
                to={link.path}
                className={({ isActive }) =>
                  `nav-item ${isActive ? 'active' : ''}`
                }
                onClick={onClose}
              >
                <Icon size={19} />
                <span>{link.name}</span>
              </NavLink>
            );
          })}
        </div>

        <div className="sidebar-footer">
          <button
            onClick={handleLogout}
            className="nav-item"
            style={{ width: '100%', border: 'none', background: 'transparent' }}
          >
            <LogOut size={19} color="var(--danger)" />
            <span style={{ color: 'var(--danger)' }}>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
