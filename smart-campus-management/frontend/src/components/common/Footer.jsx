import React from 'react';
import { GraduationCap, Mail, Phone, MapPin, Heart } from 'lucide-react';

const Footer = () => {
  return (
    <footer style={{
      background: 'white',
      borderTop: '1px solid var(--border-color)',
      padding: '3rem 2rem 1.5rem',
      color: 'var(--text-muted)'
    }}>
      <div style={{
        maxWidth: 1200,
        margin: '0 auto',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '2.5rem',
        marginBottom: '2.5rem'
      }}>
        {/* Brand & Mission */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
            <div className="navbar-brand-icon" style={{ width: 34, height: 34 }}>
              <GraduationCap size={20} />
            </div>
            <span style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--primary)' }}>SmartCampus</span>
          </div>
          <p style={{ fontSize: '0.875rem', lineHeight: 1.6 }}>
            An intelligent, unified college activity management platform engineered for students, faculty, and academic administrators.
          </p>
        </div>

        {/* Quick Links */}
        <div>
          <h4 style={{ color: 'var(--text-main)', fontSize: '0.95rem', fontWeight: 700, marginBottom: '1rem' }}>Platform Modules</h4>
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.875rem' }}>
            <li>Student Portal & Attendance</li>
            <li>Faculty Course Administration</li>
            <li>Automated Assignment Tracking</li>
            <li>College Events & Registrations</li>
            <li>Campus Announcements & Notices</li>
          </ul>
        </div>

        {/* Technology Stack */}
        <div>
          <h4 style={{ color: 'var(--text-main)', fontSize: '0.95rem', fontWeight: 700, marginBottom: '1rem' }}>Technology Architecture</h4>
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.875rem' }}>
            <li>React.js & Vite Single Page App</li>
            <li>Node.js & Express RESTful API</li>
            <li>MongoDB (Mongoose collections)</li>
            <li>Feedback, notifications & activity logs</li>
            <li>JWT & Bcrypt Security Layer</li>
          </ul>
        </div>

        {/* Contact info */}
        <div>
          <h4 style={{ color: 'var(--text-main)', fontSize: '0.95rem', fontWeight: 700, marginBottom: '1rem' }}>Campus Office</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.875rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <MapPin size={16} color="var(--primary)" />
              <span>Department of Computer Engineering</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Mail size={16} color="var(--primary)" />
              <span>contact@smartcampus.edu</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Phone size={16} color="var(--primary)" />
              <span>+1 (555) 019-2831</span>
            </div>
          </div>
        </div>
      </div>

      <div style={{
        maxWidth: 1200,
        margin: '0 auto',
        paddingTop: '1.5rem',
        borderTop: '1px solid var(--border-light)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem',
        fontSize: '0.825rem'
      }}>
        <span>© {new Date().getFullYear()} Smart Campus Management System. All academic rights reserved.</span>
        <span>Built for Computer Engineering Project Viva, Practical Exam & SaaS Showcase.</span>
      </div>
    </footer>
  );
};

export default Footer;
