import React, { useState, useEffect } from 'react';
import {
  Users,
  GraduationCap,
  Building2,
  Calendar,
  TrendingUp,
  ArrowRight,
  ShieldAlert,
  Clock,
  Sparkles
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import StatCard from '../common/StatCard';
import Loading from '../common/Loading';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchAdminDashboard = async () => {
      try {
        setLoading(true);
        const res = await api.get('/admin/dashboard');
        if (res.success) {
          setData(res);
        }
      } catch (err) {
        setError(err.message || 'Error fetching administrator analytics.');
      } finally {
        setLoading(false);
      }
    };

    fetchAdminDashboard();
  }, []);

  if (loading) return <Loading message="Loading campus administrative control center..." />;
  if (error) return <div className="alert alert-error">{error}</div>;

  const stats = data?.stats || {};
  const deptData = data?.charts?.deptDistribution || [];
  const attendanceBreakdown = data?.charts?.attendanceBreakdown || [];
  const recentRegistrations = data?.recentRegistrations || [];
  const upcomingEvents = data?.upcomingEvents || [];
  const recentAnnouncements = data?.recentAnnouncements || [];

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="page-header-title">
          <h1>University Administration Dashboard</h1>
          <p>Institutional oversight, user management, and campus activity intelligence.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            className="btn btn-secondary"
            onClick={() => navigate('/admin/reports')}
          >
            <TrendingUp size={16} /> View Reports
          </button>
          <button
            className="btn btn-primary"
            onClick={() => navigate('/admin/students')}
          >
            <Users size={16} /> Manage Students
          </button>
        </div>
      </div>

      {/* 4 Required Admin Metric Cards */}
      <div className="dashboard-grid">
        <StatCard
          title="Total Students"
          value={stats.totalStudents ?? 0}
          subtitle="Active degree candidates"
          icon={Users}
          color="blue"
        />
        <StatCard
          title="Total Faculty"
          value={stats.totalFaculty ?? 0}
          subtitle="Professors & teaching staff"
          icon={GraduationCap}
          color="purple"
        />
        <StatCard
          title="Total Departments"
          value={stats.totalDepartments ?? 0}
          subtitle="Academic engineering schools"
          icon={Building2}
          color="emerald"
        />
        <StatCard
          title="Total Events"
          value={stats.totalEvents ?? 0}
          subtitle="Hackathons, symposiums & expos"
          icon={Calendar}
          color="amber"
        />
      </div>

      {/* Analytics Charts Row */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '1.5rem',
        marginBottom: '1.75rem'
      }}>
        {/* Department-wise Student Count Chart */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <Building2 size={20} color="var(--primary)" /> Department-Wise Student Count
              </h2>
              <p className="card-subtitle">Distribution of enrolled student body by academic department</p>
            </div>
          </div>

          <div style={{ height: 260, width: '100%', marginTop: '1rem' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="department_code" tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip
                  formatter={(val) => [`${val} Students`, 'Enrolled']}
                  labelFormatter={(code, payload) => payload?.[0]?.payload?.department_name || code}
                  contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}
                />
                <Bar dataKey="student_count" fill="#4f46e5" radius={[6, 6, 0, 0]} name="Students" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Overall Attendance Overview Chart */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <TrendingUp size={20} color="var(--secondary)" /> Attendance Overview
              </h2>
              <p className="card-subtitle">Aggregated attendance status distribution across all courses</p>
            </div>
            <span className="badge badge-success">
              {stats.overallAttendancePct}% Overall
            </span>
          </div>

          <div style={{ height: 260, width: '100%', marginTop: '1rem' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={attendanceBreakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={4}
                >
                  {attendanceBreakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name) => [`${value} sessions`, name]}
                  contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0' }}
                />
                <Legend verticalAlign="bottom" height={36} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Activity: Users, Events, Announcements */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '1.5rem'
      }}>
        {/* Recent Registrations */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Users size={20} color="var(--primary)" /> Recent Account Registrations
            </h2>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => navigate('/admin/students')}
            >
              View All
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {recentRegistrations.map((u) => (
              <div
                key={u.id}
                style={{
                  padding: '0.75rem 1rem',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: '#f8fafc'
                }}
              >
                <div>
                  <h4 style={{ fontSize: '0.925rem', fontWeight: 600 }}>{u.full_name}</h4>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {u.email} • {u.department_name || 'General'}
                  </span>
                </div>
                <span className={`badge ${u.role === 'faculty' ? 'badge-purple' : 'badge-info'}`}>
                  {u.role?.toUpperCase()}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming College Events */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Calendar size={20} color="var(--primary)" /> Scheduled Events
            </h2>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => navigate('/admin/events')}
            >
              Manage Events
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {upcomingEvents.map((evt) => (
              <div
                key={evt.id}
                style={{
                  padding: '0.75rem 1rem',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                  <h4 style={{ fontSize: '0.925rem', fontWeight: 700 }}>{evt.title}</h4>
                  <span className="badge badge-info">{evt.registered_count} Registered</span>
                </div>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  {new Date(evt.event_date).toLocaleDateString()} at {evt.venue}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
