import React from 'react';
import { Menu, Bell, LogOut, GraduationCap, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const Navbar = ({ onToggleSidebar }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getProfileRoute = () => {
    if (user?.role === 'student') return '/student/profile';
    if (user?.role === 'faculty') return '/faculty/profile';
    return '/admin/dashboard';
  };

  return (
    <header className="top-navbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <button
          className="btn btn-secondary btn-sm"
          onClick={onToggleSidebar}
          aria-label="Toggle Navigation"
          style={{ padding: '0.45rem' }}
        >
          <Menu size={20} />
        </button>

        <div className="navbar-brand">
          <div className="navbar-brand-icon">
            <GraduationCap size={22} />
          </div>
          <span>SmartCampus</span>
        </div>
      </div>

      <div className="navbar-actions">
        {/* User Profile Pill */}
        {user && (
          <div
            className="nav-user-profile"
            onClick={() => navigate(getProfileRoute())}
            title="View Profile"
          >
            <div className="nav-user-avatar">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.full_name}
                  style={{ width: '100%', height: '100%', borderRadius: '50%' }}
                />
              ) : (
                user.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'
              )}
            </div>
            <div className="nav-user-meta">
              <span className="nav-user-name">{user.full_name}</span>
              <span className="nav-user-role">{user.role}</span>
            </div>
          </div>
        )}

        {/* Logout Button */}
        <button
          className="btn btn-secondary btn-sm"
          onClick={handleLogout}
          title="Sign Out"
        >
          <LogOut size={16} />
          <span style={{ display: 'none', md: 'inline' }}>Logout</span>
        </button>
      </div>
    </header>
  );
};

export default Navbar;
