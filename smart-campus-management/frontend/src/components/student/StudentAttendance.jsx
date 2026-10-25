import React, { useState, useEffect } from 'react';
import { CalendarCheck, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import api from '../../services/api';
import Loading from '../common/Loading';
import DataTable from '../common/DataTable';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell
} from 'recharts';

const StudentAttendance = () => {
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState([]);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchAttendance = async () => {
      try {
        setLoading(true);
        const res = await api.get('/students/attendance');
        if (res.success) {
          setSubjects(res.subjects || []);
          setHistory(res.history || []);
        }
      } catch (err) {
        setError(err.message || 'Error fetching attendance data.');
      } finally {
        setLoading(false);
      }
    };

    fetchAttendance();
  }, []);

  if (loading) return <Loading message="Loading course attendance records..." />;
  if (error) return <div className="alert alert-error">{error}</div>;

  // Calculate cumulative stats
  const totalClasses = subjects.reduce((acc, curr) => acc + curr.total_classes, 0);
  const totalAttended = subjects.reduce((acc, curr) => acc + curr.classes_attended, 0);
  const overallPercentage = totalClasses > 0 ? Math.round((totalAttended / totalClasses) * 100) : 100;

  // Chart data
  const chartData = subjects.map((s) => ({
    name: s.subject_code,
    subject: s.subject_name,
    percentage: s.percentage,
    attended: s.classes_attended,
    total: s.total_classes
  }));

  // Table columns
  const columns = [
    {
      header: 'Subject Code',
      accessor: 'subject_code',
      render: (row) => (
        <span style={{ fontWeight: 700, color: 'var(--primary)' }}>
          {row.subject_code}
        </span>
      )
    },
    {
      header: 'Subject Name',
      accessor: 'subject_name',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600 }}>{row.subject_name}</div>
          <small style={{ color: 'var(--text-muted)' }}>Sem {row.semester}</small>
        </div>
      )
    },
    {
      header: 'Assigned Faculty',
      accessor: 'faculty_name',
      render: (row) => row.faculty_name || 'Department Faculty'
    },
    {
      header: 'Total Classes',
      accessor: 'total_classes',
      cellStyle: { textAlign: 'center' }
    },
    {
      header: 'Attended',
      accessor: 'classes_attended',
      cellStyle: { textAlign: 'center' },
      render: (row) => (
        <span style={{ color: 'var(--success)', fontWeight: 600 }}>
          {row.classes_attended}
        </span>
      )
    },
    {
      header: 'Percentage',
      accessor: 'percentage',
      render: (row) => {
        const isGood = row.percentage >= 75;
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span
              className={`badge ${isGood ? 'badge-success' : 'badge-danger'}`}
              style={{ minWidth: '55px', justifyContent: 'center' }}
            >
              {row.percentage}%
            </span>
            <div style={{
              flex: 1,
              height: 6,
              background: '#e2e8f0',
              borderRadius: 3,
              overflow: 'hidden',
              maxWidth: 100
            }}>
              <div style={{
                height: '100%',
                width: `${row.percentage}%`,
                background: isGood ? '#10b981' : '#ef4444'
              }} />
            </div>
          </div>
        );
      }
    }
  ];

  const historyColumns = [
    {
      header: 'Date',
      accessor: 'attendance_date',
      render: (row) => new Date(row.attendance_date).toLocaleDateString()
    },
    {
      header: 'Subject',
      accessor: 'subject_name',
      render: (row) => `${row.subject_code} - ${row.subject_name}`
    },
    {
      header: 'Faculty',
      accessor: 'faculty_name'
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (row) => (
        <span className={`badge ${
          row.status === 'Present'
            ? 'badge-success'
            : row.status === 'Late'
            ? 'badge-warning'
            : 'badge-danger'
        }`}>
          {row.status}
        </span>
      )
    }
  ];

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="page-header-title">
          <h1>Student Attendance Tracking</h1>
          <p>Official lecture participation records verified from the university relational database.</p>
        </div>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          background: 'white',
          padding: '0.5rem 1rem',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-color)'
        }}>
          <CalendarCheck size={20} color={overallPercentage >= 75 ? '#10b981' : '#ef4444'} />
          <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Cumulative Attendance:</span>
          <span style={{ fontSize: '1.15rem', fontWeight: 800, color: overallPercentage >= 75 ? '#065f46' : '#991b1b' }}>
            {overallPercentage}%
          </span>
        </div>
      </div>

      {overallPercentage < 75 && (
        <div className="alert alert-error" style={{ marginBottom: '1.5rem' }}>
          <AlertTriangle size={20} />
          <span>
            <strong>Attendance Warning:</strong> Your aggregate attendance ({overallPercentage}%) is below the university 75% threshold. Please attend upcoming lectures to maintain examination eligibility.
          </span>
        </div>
      )}

      {/* Attendance Chart */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Subject-Wise Attendance Percentage</h2>
            <p className="card-subtitle">Visual benchmark across currently enrolled curriculum</p>
          </div>
        </div>

        <div style={{ height: 280, width: '100%', marginTop: '1rem' }}>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 20, left: -10, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip
                  formatter={(val, name, item) => [`${val}% (${item.payload.attended}/${item.payload.total} classes)`, 'Attendance']}
                  labelFormatter={(code) => `Course: ${code}`}
                  contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}
                />
                <Bar dataKey="percentage" radius={[6, 6, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.percentage >= 75 ? '#4f46e5' : '#ef4444'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p style={{ textAlign: 'center', color: 'var(--text-muted)', paddingTop: '4rem' }}>
              No subjects or attendance data found.
            </p>
          )}
        </div>
      </div>

      {/* Subject-Wise Table */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Subject Attendance Table</h2>
        </div>
        <DataTable
          columns={columns}
          data={subjects}
          searchPlaceholder="Search subject or faculty..."
          emptyMessage="No enrolled subjects recorded."
        />
      </div>

      {/* Recent Attendance Session History */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Clock size={19} color="var(--primary)" /> Recent Class Attendance Logs
          </h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Showing verified individual dates marked by professors
          </span>
        </div>
        <DataTable
          columns={historyColumns}
          data={history}
          searchPlaceholder="Search by date or subject..."
          emptyMessage="No individual class logs recorded yet."
        />
      </div>
    </div>
  );
};

export default StudentAttendance;
