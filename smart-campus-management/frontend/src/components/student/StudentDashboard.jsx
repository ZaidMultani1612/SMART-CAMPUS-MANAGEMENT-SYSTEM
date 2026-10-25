import React, { useEffect, useState } from 'react';
import {
  CalendarCheck,
  FileText,
  Calendar,
  CheckCircle2,
  Megaphone,
  ArrowRight,
  Clock,
  MapPin,
  TrendingUp,
  User
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../common/StatCard';
import Loading from '../common/Loading';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';

const StudentDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        const res = await api.get('/students/dashboard');
        if (res.success) {
          setData(res.data);
        }
      } catch (err) {
        setError(err.message || 'Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  if (loading) return <Loading message="Loading student workspace..." />;
  if (error) return <div className="alert alert-error">{error}</div>;

  const stats = data?.stats || {};
  const chartData = data?.chartAttendance || [];
  const upcomingAssignments = data?.upcomingAssignments || [];
  const upcomingEvents = data?.upcomingEvents || [];
  const recentAnnouncements = data?.recentAnnouncements || [];

  return (
    <div className="page-wrapper">
      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-title">
          <h1>{data?.welcomeMessage || `Welcome back, ${user?.full_name}!`}</h1>
          <p>
            {user?.department_name || 'Engineering'} • Semester {user?.semester || '6'} • Student ID: {user?.student_id || 'STU-2024'}
          </p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => navigate('/student/assignments')}
        >
          View Assignments <ArrowRight size={16} />
        </button>
      </div>

      {/* 4 Required Metric Stat Cards */}
      <div className="dashboard-grid">
        <StatCard
          title="Total Attendance"
          value={`${stats.attendancePercentage ?? 0}%`}
          subtitle={`${stats.attendedClasses ?? 0} of ${stats.totalClasses ?? 0} classes`}
          icon={CalendarCheck}
          color="emerald"
        />
        <StatCard
          title="Pending Assignments"
          value={stats.pendingAssignments ?? 0}
          subtitle="Tasks requiring submission"
          icon={FileText}
          color="amber"
        />
        <StatCard
          title="Upcoming Events"
          value={stats.upcomingEventsCount ?? 0}
          subtitle="Campus events & hackathons"
          icon={Calendar}
          color="purple"
        />
        <StatCard
          title="Completed Assignments"
          value={stats.completedAssignments ?? 0}
          subtitle="Submitted & evaluated"
          icon={CheckCircle2}
          color="blue"
        />
      </div>

      {/* Charts & Profile Summary Row */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '1.5rem',
        marginBottom: '1.75rem'
      }}>
        {/* Attendance Recharts Visual */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <TrendingUp size={20} color="var(--primary)" /> Subject Attendance Analysis
              </h2>
              <p className="card-subtitle">Real-time attendance percentage per registered course</p>
            </div>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => navigate('/student/attendance')}
            >
              Full Breakdown
            </button>
          </div>

          <div style={{ height: 260, width: '100%', marginTop: '1rem' }}>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis
                    dataKey="subject"
                    tick={{ fill: '#64748b', fontSize: 12 }}
                    interval={0}
                    angle={-20}
                    textAnchor="end"
                  />
                  <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 12 }} />
                  <Tooltip
                    formatter={(value) => [`${value}%`, 'Attendance']}
                    labelFormatter={(label) => `Subject: ${label}`}
                    contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}
                  />
                  <Bar
                    dataKey="percentage"
                    fill="#4f46e5"
                    radius={[6, 6, 0, 0]}
                    name="Attendance %"
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p style={{ textAlign: 'center', color: 'var(--text-muted)', paddingTop: '4rem' }}>
                No attendance sessions recorded yet.
              </p>
            )}
          </div>
        </div>

        {/* Student Profile Quick Summary */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <User size={20} color="var(--secondary)" /> Academic Profile Summary
              </h2>
              <p className="card-subtitle">Enrolled student credentials & contacts</p>
            </div>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => navigate('/student/profile')}
            >
              Edit Profile
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div
                className="nav-user-avatar"
                style={{ width: 56, height: 56, fontSize: '1.25rem' }}
              >
                {user?.full_name ? user.full_name.charAt(0).toUpperCase() : 'S'}
              </div>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>{user?.full_name}</h3>
                <span className="badge badge-info">{user?.role?.toUpperCase()}</span>
              </div>
            </div>

            <div style={{
              background: '#f8fafc',
              padding: '1rem',
              borderRadius: 'var(--radius-md)',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.75rem',
              fontSize: '0.85rem'
            }}>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Roll / ID:</span>
                <p style={{ fontWeight: 600 }}>{user?.student_id || 'STU2024001'}</p>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Semester:</span>
                <p style={{ fontWeight: 600 }}>Semester {user?.semester || 6}</p>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Department:</span>
                <p style={{ fontWeight: 600 }}>{user?.department_name || 'Computer Eng.'}</p>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Contact:</span>
                <p style={{ fontWeight: 600 }}>{user?.phone || 'Not updated'}</p>
              </div>
            </div>

            <div>
              <span style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>Registered Email:</span>
              <p style={{ fontSize: '0.875rem', fontWeight: 600 }}>{user?.email}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Lower Row: Upcoming Assignments & Announcements */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '1.5rem'
      }}>
        {/* Upcoming Assignments Card */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <FileText size={20} color="var(--primary)" /> Actionable Coursework
            </h2>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => navigate('/student/assignments')}
            >
              All Assignments
            </button>
          </div>

          {upcomingAssignments.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No upcoming assignments due.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {upcomingAssignments.map((a) => (
                <div
                  key={a.id}
                  style={{
                    padding: '0.85rem',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '1rem'
                  }}
                >
                  <div>
                    <h4 style={{ fontSize: '0.925rem', fontWeight: 600 }}>{a.title}</h4>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {a.subject_code} • Due: {new Date(a.due_date).toLocaleDateString()}
                    </span>
                  </div>
                  <span className={`badge ${
                    a.submission_status === 'Reviewed'
                      ? 'badge-success'
                      : a.submission_status === 'Submitted'
                      ? 'badge-info'
                      : 'badge-warning'
                  }`}>
                    {a.submission_status || 'Pending'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Announcements */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Megaphone size={20} color="var(--secondary)" /> Campus Announcements
            </h2>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => navigate('/student/announcements')}
            >
              All Notices
            </button>
          </div>

          {recentAnnouncements.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No recent campus notices.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {recentAnnouncements.map((ann) => (
                <div
                  key={ann.id}
                  style={{
                    padding: '0.85rem',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                    <h4 style={{ fontSize: '0.925rem', fontWeight: 600 }}>{ann.title}</h4>
                    <span className={`badge ${
                      ann.priority === 'Urgent'
                        ? 'badge-danger'
                        : ann.priority === 'Important'
                        ? 'badge-warning'
                        : 'badge-info'
                    }`}>
                      {ann.priority}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', lineClamp: 2 }}>
                    {ann.description.substring(0, 110)}...
                  </p>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-light)', display: 'block', marginTop: '0.35rem' }}>
                    Published by {ann.author_name} • {new Date(ann.published_at).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
