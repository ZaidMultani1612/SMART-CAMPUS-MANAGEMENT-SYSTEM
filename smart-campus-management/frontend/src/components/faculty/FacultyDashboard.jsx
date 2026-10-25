import React, { useState, useEffect } from 'react';
import {
  Users,
  BookOpen,
  CalendarCheck,
  FileText,
  Megaphone,
  ArrowRight,
  TrendingUp,
  PlusCircle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../common/StatCard';
import Loading from '../common/Loading';

const FacultyDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        const res = await api.get('/faculty/dashboard');
        if (res.success) {
          setDashboard(res);
        }
      } catch (err) {
        setError(err.message || 'Error loading faculty dashboard.');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  if (loading) return <Loading message="Loading faculty portal..." />;
  if (error) return <div className="alert alert-error">{error}</div>;

  const stats = dashboard?.stats || {};
  const assignedSubjects = dashboard?.assignedSubjects || [];
  const recentAssignments = dashboard?.recentAssignments || [];
  const recentAnnouncements = dashboard?.recentAnnouncements || [];

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="page-header-title">
          <h1>Faculty Workspace</h1>
          <p>
            Welcome, {user?.full_name} • {user?.department_name || 'Engineering'} • Faculty ID: {user?.faculty_id || 'FAC-001'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            className="btn btn-secondary"
            onClick={() => navigate('/faculty/attendance')}
          >
            <CalendarCheck size={16} /> Mark Attendance
          </button>
          <button
            className="btn btn-primary"
            onClick={() => navigate('/faculty/assignments')}
          >
            <PlusCircle size={16} /> Create Assignment
          </button>
        </div>
      </div>

      {/* 4 Required Metric Stat Cards */}
      <div className="dashboard-grid">
        <StatCard
          title="Total Students"
          value={stats.totalStudents ?? 0}
          subtitle="Enrolled in department"
          icon={Users}
          color="blue"
        />
        <StatCard
          title="Subjects Taught"
          value={stats.subjectsCount ?? 0}
          subtitle="Assigned curriculum courses"
          icon={BookOpen}
          color="purple"
        />
        <StatCard
          title="Attendance Summary"
          value={`${stats.avgAttendance ?? 0}%`}
          subtitle={`${stats.totalClassesConducted ?? 0} class sessions held`}
          icon={CalendarCheck}
          color="emerald"
        />
        <StatCard
          title="Active Assignments"
          value={stats.activeAssignments ?? 0}
          subtitle="Open for student submissions"
          icon={FileText}
          color="amber"
        />
      </div>

      {/* Assigned Subjects & Recent Assignments */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '1.5rem',
        marginBottom: '1.75rem'
      }}>
        {/* Assigned Subjects List */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <BookOpen size={20} color="var(--primary)" /> Assigned Subjects
              </h2>
              <p className="card-subtitle">Active courses assigned by university administrator</p>
            </div>
          </div>

          {assignedSubjects.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', padding: '1rem' }}>No subjects assigned yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {assignedSubjects.map((sub) => (
                <div
                  key={sub.id}
                  style={{
                    padding: '0.85rem 1rem',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: '#f8fafc'
                  }}
                >
                  <div>
                    <h3 style={{ fontSize: '0.95rem', fontWeight: 700 }}>{sub.subject_name}</h3>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      Code: {sub.subject_code} • Semester {sub.semester}
                    </span>
                  </div>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => navigate('/faculty/attendance')}
                  >
                    Take Attendance
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Assignments Created */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <FileText size={20} color="var(--secondary)" /> Coursework Assignments
              </h2>
              <p className="card-subtitle">Recent submissions awaiting review</p>
            </div>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => navigate('/faculty/assignments')}
            >
              Manage All
            </button>
          </div>

          {recentAssignments.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', padding: '1rem' }}>No assignments created yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {recentAssignments.map((a) => (
                <div
                  key={a.id}
                  style={{
                    padding: '0.85rem 1rem',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  <div>
                    <h4 style={{ fontSize: '0.925rem', fontWeight: 600 }}>{a.title}</h4>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {a.subject_code} • Due: {new Date(a.due_date).toLocaleDateString()}
                    </span>
                  </div>
                  <span className="badge badge-info">
                    {a.submissions_count} Submissions
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Announcements Card */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Megaphone size={20} color="var(--primary)" /> Department & University Circulars
          </h2>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => navigate('/faculty/announcements')}
          >
            Post Announcement
          </button>
        </div>

        {recentAnnouncements.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No announcements posted.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
            {recentAnnouncements.map((ann) => (
              <div
                key={ann.id}
                style={{
                  padding: '1rem',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  background: '#ffffff'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span className={`badge ${
                    ann.priority === 'Urgent'
                      ? 'badge-danger'
                      : ann.priority === 'Important'
                      ? 'badge-warning'
                      : 'badge-info'
                  }`}>
                    {ann.priority}
                  </span>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-light)' }}>
                    {new Date(ann.published_at).toLocaleDateString()}
                  </span>
                </div>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  {ann.title}
                </h4>
                <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', lineClamp: 2 }}>
                  {ann.description.substring(0, 110)}...
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default FacultyDashboard;
