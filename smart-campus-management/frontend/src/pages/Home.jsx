import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  Users,
  CalendarCheck,
  FileText,
  Calendar,
  Megaphone,
  BarChart3,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Layers,
  Database,
  CheckCircle2
} from 'lucide-react';
import Footer from '../components/common/Footer';
import { useAuth } from '../context/AuthContext';

const Home = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  const handleDashboardRedirect = () => {
    if (!isAuthenticated || !user) {
      navigate('/login');
      return;
    }
    if (user.role === 'admin') navigate('/admin/dashboard');
    else if (user.role === 'faculty') navigate('/faculty/dashboard');
    else navigate('/student/dashboard');
  };

  const features = [
    {
      title: 'Student Management',
      desc: 'Centralized directory of student enrollment, departmental affiliations, contact records, and course cohorts.',
      icon: Users,
      color: 'blue'
    },
    {
      title: 'Faculty Management',
      desc: 'Teaching appointments, department allocations, course assignments, and faculty profile administration.',
      icon: GraduationCap,
      color: 'purple'
    },
    {
      title: 'Attendance Management',
      desc: 'Duplicate-safe daily class session recording, real-time percentages, and compliance warning flags.',
      icon: CalendarCheck,
      color: 'emerald'
    },
    {
      title: 'Assignment Management',
      desc: 'Publish problem sets, collect digital student uploads with size validation, evaluate marks, and provide feedback.',
      icon: FileText,
      color: 'amber'
    },
    {
      title: 'College Events',
      desc: 'Interactive calendar for campus hackathons, symposiums, and cultural fests with capacity management.',
      icon: Calendar,
      color: 'rose'
    },
    {
      title: 'Announcements',
      desc: 'Broadcast administrative notices with urgency priorities across specific engineering schools or campus-wide.',
      icon: Megaphone,
      color: 'blue'
    },
    {
      title: 'Academic Reports',
      desc: 'Rich analytical charts tracking attendance rates, department size distribution, and assignment progress.',
      icon: BarChart3,
      color: 'purple'
    }
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-main)' }}>
      {/* Top Navbar */}
      <header className="top-navbar" style={{ padding: '0 2rem' }}>
        <div className="navbar-brand">
          <div className="navbar-brand-icon">
            <GraduationCap size={24} />
          </div>
          <span style={{ fontSize: '1.25rem', fontWeight: 800 }}>SmartCampus</span>
        </div>

        <nav style={{ display: 'none', md: 'flex', alignItems: 'center', gap: '2rem' }}>
          <a href="#hero" style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-main)' }}>Home</a>
          <a href="#features" style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-muted)' }}>Features</a>
          <a href="#about" style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-muted)' }}>About</a>
          <a href="#tech" style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-muted)' }}>Architecture</a>
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {isAuthenticated ? (
            <button className="btn btn-primary" onClick={handleDashboardRedirect}>
              Go to Dashboard <ArrowRight size={16} />
            </button>
          ) : (
            <>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/login')}>
                Sign In
              </button>
              <button className="btn btn-primary btn-sm" onClick={() => navigate('/register')}>
                Get Started
              </button>
            </>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <section id="hero" style={{
        padding: '5rem 2rem 4rem',
        maxWidth: 1200,
        margin: '0 auto',
        width: '100%',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '3rem',
        alignItems: 'center'
      }}>
        <div>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: 'var(--primary-light)',
            color: 'var(--primary)',
            padding: '0.35rem 0.85rem',
            borderRadius: 'var(--radius-full)',
            fontSize: '0.8rem',
            fontWeight: 700,
            marginBottom: '1.25rem'
          }}>
            <Sparkles size={15} /> Computer Engineering Capstone Project
          </div>

          <h1 style={{
            fontSize: 'clamp(2.2rem, 5vw, 3.25rem)',
            fontWeight: 800,
            letterSpacing: '-0.03em',
            lineHeight: 1.15,
            color: 'var(--text-main)',
            marginBottom: '1.25rem'
          }}>
            Smart Campus Management System
          </h1>

          <p style={{
            fontSize: '1.15rem',
            color: 'var(--text-muted)',
            lineHeight: 1.6,
            marginBottom: '2rem',
            maxWidth: 540
          }}>
            Manage your academic journey, campus activities and college resources from one intelligent platform.
          </p>

          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <button
              className="btn btn-primary"
              style={{ padding: '0.8rem 1.75rem', fontSize: '1rem' }}
              onClick={() => navigate('/register')}
            >
              Get Started <ArrowRight size={18} />
            </button>
            <button
              className="btn btn-secondary"
              style={{ padding: '0.8rem 1.75rem', fontSize: '1rem' }}
              onClick={() => navigate('/login')}
            >
              Portal Login
            </button>
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1.5rem',
            marginTop: '2.5rem',
            paddingTop: '1.5rem',
            borderTop: '1px solid var(--border-color)',
            fontSize: '0.85rem',
            color: 'var(--text-muted)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <CheckCircle2 size={16} color="var(--success)" />
              <span>Role-Based Access</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Database size={16} color="var(--primary)" />
              <span>MySQL & MongoDB</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <ShieldCheck size={16} color="var(--secondary)" />
              <span>JWT Authentication</span>
            </div>
          </div>
        </div>

        {/* Hero Visual Mockup */}
        <div style={{
          background: 'linear-gradient(135deg, #e0e7ff 0%, #f3e8ff 100%)',
          borderRadius: 'var(--radius-xl)',
          padding: '2rem',
          boxShadow: 'var(--shadow-lg)',
          border: '1px solid #c7d2fe',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem'
        }}>
          {/* Mock Dashboard Window */}
          <div style={{
            background: 'white',
            borderRadius: 'var(--radius-lg)',
            padding: '1.25rem',
            boxShadow: 'var(--shadow-md)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', gap: '0.35rem' }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#ef4444' }} />
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#f59e0b' }} />
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#10b981' }} />
              </div>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-light)' }}>
                SmartCampus SaaS Dashboard
              </span>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.75rem',
              marginBottom: '1rem'
            }}>
              <div style={{ background: '#eff6ff', padding: '0.75rem', borderRadius: 'var(--radius-md)' }}>
                <span style={{ fontSize: '0.7rem', color: '#1e40af', fontWeight: 600 }}>ATTENDANCE RATE</span>
                <p style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1e3a8a' }}>94.2%</p>
              </div>
              <div style={{ background: '#f5f3ff', padding: '0.75rem', borderRadius: 'var(--radius-md)' }}>
                <span style={{ fontSize: '0.7rem', color: '#5b21b6', fontWeight: 600 }}>ACTIVE COURSEWORK</span>
                <p style={{ fontSize: '1.25rem', fontWeight: 800, color: '#4c1d95' }}>5 Assignments</p>
              </div>
            </div>

            <div style={{
              background: '#f8fafc',
              border: '1px dashed #cbd5e1',
              borderRadius: 'var(--radius-md)',
              padding: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem'
            }}>
              <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Calendar size={16} color="#2563eb" />
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-main)', display: 'block' }}>
                  Smart Hackathon 2026
                </span>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  150 Registered • Innovation Block
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" style={{ padding: '5rem 2rem', background: 'white', borderTop: '1px solid var(--border-color)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
            <span style={{ color: 'var(--primary)', fontWeight: 700, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Comprehensive Capabilities
            </span>
            <h2 style={{ fontSize: '2.25rem', fontWeight: 800, letterSpacing: '-0.02em', marginTop: '0.35rem' }}>
              Built for Modern Higher Education
            </h2>
            <p style={{ color: 'var(--text-muted)', maxWidth: 600, margin: '0.75rem auto 0' }}>
              Purpose-built modules tailored to eliminate paperwork, streamline attendance, and coordinate campus events.
            </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '1.75rem'
          }}>
            {features.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <div
                  key={idx}
                  className="card"
                  style={{
                    marginBottom: 0,
                    transition: 'var(--transition)',
                    cursor: 'default'
                  }}
                >
                  <div className={`stat-card-icon icon-${feat.color}`} style={{ marginBottom: '1.25rem' }}>
                    <Icon size={24} />
                  </div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                    {feat.title}
                  </h3>
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                    {feat.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" style={{ padding: '5rem 2rem', maxWidth: 1200, margin: '0 auto', width: '100%' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '3rem',
          alignItems: 'center'
        }}>
          <div>
            <span style={{ color: 'var(--secondary)', fontWeight: 700, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              About The Platform
            </span>
            <h2 style={{ fontSize: '2.25rem', fontWeight: 800, letterSpacing: '-0.02em', marginTop: '0.35rem', marginBottom: '1.25rem' }}>
              Unified Campus Operations & Academic Governance
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '1rem', lineHeight: 1.7, marginBottom: '1rem' }}>
              Smart Campus Management System addresses the challenges faced by educational institutions by replacing fragmented tools with an intelligent, integrated SaaS platform.
            </p>
            <p style={{ color: 'var(--text-muted)', fontSize: '1rem', lineHeight: 1.7 }}>
              Students gain transparent visibility into their attendance benchmarks, coursework deadlines, and event participation. Faculty conduct daily attendance with duplicate prevention and grade submissions seamlessly. Administrators orchestrate department cohorts and view analytical institutional reports.
            </p>
          </div>

          <div style={{
            background: 'white',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-xl)',
            padding: '2rem',
            boxShadow: 'var(--shadow-md)'
          }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Layers size={20} color="var(--primary)" /> Dual Database Integration
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', fontSize: '0.875rem' }}>
              <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
                <strong style={{ color: '#0f172a' }}>MySQL Relational Engine:</strong>
                <p style={{ color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                  Enforces strict foreign keys, transactional integrity, and unique constraints for users, departments, subjects, attendance, assignments, and events.
                </p>
              </div>
              <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
                <strong style={{ color: '#0f172a' }}>MongoDB Flexible Document Store:</strong>
                <p style={{ color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                  Houses student feedback ratings, event ratings, activity logs, and real-time user notification documents.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default Home;
