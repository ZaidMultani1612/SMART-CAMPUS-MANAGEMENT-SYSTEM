import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  Users,
  Calendar,
  FileCheck,
  Building,
  Filter,
  Download,
  AlertCircle
} from 'lucide-react';
import api from '../../services/api';
import Loading from '../common/Loading';
import StatCard from '../common/StatCard';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts';

const AdminReports = () => {
  const [reports, setReports] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [departmentId, setDepartmentId] = useState('');
  const [semester, setSemester] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const params = {};
      if (departmentId) params.department_id = departmentId;
      if (semester) params.semester = semester;
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;

      const [repRes, deptRes] = await Promise.all([
        api.get('/admin/reports', { params }),
        api.get('/departments')
      ]);

      if (repRes.success) setReports(repRes);
      if (deptRes.success) setDepartments(deptRes.departments || []);
    } catch (err) {
      setError(err.message || 'Error generating academic reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [departmentId, semester]);

  const handleApplyFilter = (e) => {
    e.preventDefault();
    fetchReports();
  };

  if (loading) return <Loading message="Synthesizing multi-database analytics..." />;
  if (error) return <div className="alert alert-error">{error}</div>;

  const counts = reports?.counts || {};
  const deptDist = reports?.deptDistribution || [];
  const attendanceSummary = reports?.attendanceSummary || [];
  const assignOverview = reports?.assignOverview || {};
  const monthlyEvents = reports?.monthlyEvents || [];

  // Assignment Chart Data (Pie)
  const assignmentChartData = [
    { name: 'Reviewed', value: assignOverview.reviewed || 0, color: '#10b981' },
    { name: 'Submitted', value: assignOverview.submitted || 0, color: '#3b82f6' },
    { name: 'Pending', value: assignOverview.pending || 0, color: '#f59e0b' }
  ];

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="page-header-title">
          <h1>University Academic Reports & Analytics</h1>
          <p>Institutional KPIs, department cohorts, attendance compliance, and student activity trends.</p>
        </div>

        <button
          className="btn btn-secondary"
          onClick={() => window.print()}
          title="Print or Save PDF report"
        >
          <Download size={16} /> Export / Print
        </button>
      </div>

      {/* Filter Bar: Department, Semester, Date Range */}
      <form onSubmit={handleApplyFilter} className="card" style={{ padding: '1.25rem', marginBottom: '1.5rem' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '1rem',
          alignItems: 'flex-end'
        }}>
          <div>
            <label className="form-label" style={{ fontSize: '0.8rem' }}>Filter by Department</label>
            <select
              className="form-control"
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.department_name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="form-label" style={{ fontSize: '0.8rem' }}>Semester</label>
            <select
              className="form-control"
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
            >
              <option value="">All Semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <option key={s} value={s}>Semester {s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="form-label" style={{ fontSize: '0.8rem' }}>Date From</label>
            <input
              type="date"
              className="form-control"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div>
            <label className="form-label" style={{ fontSize: '0.8rem' }}>Date To</label>
            <input
              type="date"
              className="form-control"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          <div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              <Filter size={16} /> Apply Filters
            </button>
          </div>
        </div>
      </form>

      {/* Core Counts */}
      <div className="dashboard-grid">
        <StatCard
          title="Total Students"
          value={counts.totalStudents ?? 0}
          subtitle="Enrolled active candidates"
          icon={Users}
          color="blue"
        />
        <StatCard
          title="Total Faculty"
          value={counts.totalFaculty ?? 0}
          subtitle="Department instructors"
          icon={Building}
          color="purple"
        />
        <StatCard
          title="Total Events"
          value={counts.totalEvents ?? 0}
          subtitle="University events hosted"
          icon={Calendar}
          color="amber"
        />
        <StatCard
          title="Coursework Deliverables"
          value={counts.totalAssignments ?? 0}
          subtitle="Active academic assignments"
          icon={FileCheck}
          color="emerald"
        />
      </div>

      {/* Recharts Visualizations Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
        gap: '1.5rem',
        marginBottom: '1.75rem'
      }}>
        {/* 1. Department-wise Student & Faculty Chart */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">Department Cohort Distribution</h2>
              <p className="card-subtitle">Students & faculty across academic schools</p>
            </div>
          </div>

          <div style={{ height: 280, width: '100%', marginTop: '1rem' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptDist} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="department_code" tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0' }}
                />
                <Legend />
                <Bar dataKey="student_count" fill="#4f46e5" name="Students" radius={[4, 4, 0, 0]} />
                <Bar dataKey="faculty_count" fill="#8b5cf6" name="Faculty" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Attendance Compliance by Department */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">Attendance Percentage Benchmark</h2>
              <p className="card-subtitle">Aggregated attendance rate by department</p>
            </div>
          </div>

          <div style={{ height: 280, width: '100%', marginTop: '1rem' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceSummary} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="department_code" tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip
                  formatter={(val) => [`${val}%`, 'Attendance Rate']}
                  contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0' }}
                />
                <Bar dataKey="percentage" fill="#10b981" radius={[4, 4, 0, 0]} name="Attendance %" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Assignment Status Chart */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">Assignment Completion Summary</h2>
              <p className="card-subtitle">Deliverables breakdown: Reviewed vs Submitted vs Pending</p>
            </div>
          </div>

          <div style={{ height: 280, width: '100%', marginTop: '1rem' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={assignmentChartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={85}
                  paddingAngle={5}
                >
                  {assignmentChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0' }} />
                <Legend verticalAlign="bottom" height={36} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Monthly Event & Registration Trends */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">Campus Event Registrations Trend</h2>
              <p className="card-subtitle">Student participation volume over scheduled calendar months</p>
            </div>
          </div>

          <div style={{ height: 280, width: '100%', marginTop: '1rem' }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyEvents} margin={{ top: 10, right: 20, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0' }} />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="registrations_count"
                  stroke="#4f46e5"
                  strokeWidth={3}
                  name="Student Registrations"
                  activeDot={{ r: 8 }}
                />
                <Line
                  type="monotone"
                  dataKey="events_count"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  name="Events Hosted"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminReports;
