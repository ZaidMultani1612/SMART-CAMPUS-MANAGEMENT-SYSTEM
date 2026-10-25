import React, { useState, useEffect } from 'react';
import { Users, Search, Filter, BookOpen, CalendarCheck, Mail, Phone, X } from 'lucide-react';
import api from '../../services/api';
import Loading from '../common/Loading';
import DataTable from '../common/DataTable';

const FacultyStudents = () => {
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState([]);
  const [semesterFilter, setSemesterFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const params = {};
      if (semesterFilter) params.semester = semesterFilter;
      if (searchTerm) params.search = searchTerm;

      const res = await api.get('/faculty/students', { params });
      if (res.success) {
        setStudents(res.students || []);
      }
    } catch (err) {
      setError(err.message || 'Error fetching department students.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, [semesterFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchStudents();
  };

  const columns = [
    {
      header: 'Student ID',
      accessor: 'student_id',
      render: (row) => (
        <span style={{ fontWeight: 700, color: 'var(--primary)' }}>
          {row.student_id || 'STU-NEW'}
        </span>
      )
    },
    {
      header: 'Full Name',
      accessor: 'full_name',
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <div className="nav-user-avatar" style={{ width: 32, height: 32, fontSize: '0.8rem' }}>
            {row.full_name?.charAt(0)}
          </div>
          <span style={{ fontWeight: 600 }}>{row.full_name}</span>
        </div>
      )
    },
    {
      header: 'Email',
      accessor: 'email'
    },
    {
      header: 'Semester',
      accessor: 'semester',
      cellStyle: { textAlign: 'center' },
      render: (row) => `Sem ${row.semester}`
    },
    {
      header: 'Attendance %',
      accessor: 'attendance_percentage',
      render: (row) => {
        const pct = row.attendance_percentage ?? 100;
        const isGood = pct >= 75;
        return (
          <span className={`badge ${isGood ? 'badge-success' : 'badge-danger'}`}>
            {pct}% ({row.classes_attended || 0}/{row.total_classes || 0})
          </span>
        );
      }
    },
    {
      header: 'Actions',
      render: (row) => (
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => setSelectedStudent(row)}
        >
          View Profile
        </button>
      )
    }
  ];

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="page-header-title">
          <h1>Department Students</h1>
          <p>Inspect academic rosters and attendance metrics for students within your department.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        {/* Filters */}
        <div style={{
          display: 'flex',
          gap: '1rem',
          flexWrap: 'wrap',
          alignItems: 'center',
          marginBottom: '1.25rem'
        }}>
          <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '0.5rem', flex: 1, minWidth: 260 }}>
            <input
              type="text"
              className="form-control"
              placeholder="Search by student name, ID or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm">
              <Search size={16} /> Search
            </button>
          </form>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Filter size={16} color="var(--text-muted)" />
            <select
              className="form-control"
              value={semesterFilter}
              onChange={(e) => setSemesterFilter(e.target.value)}
              style={{ width: 'auto' }}
            >
              <option value="">All Semesters</option>
              <option value="1">Semester 1</option>
              <option value="2">Semester 2</option>
              <option value="3">Semester 3</option>
              <option value="4">Semester 4</option>
              <option value="5">Semester 5</option>
              <option value="6">Semester 6</option>
              <option value="7">Semester 7</option>
              <option value="8">Semester 8</option>
            </select>
          </div>
        </div>

        {loading ? (
          <Loading message="Filtering department students..." />
        ) : (
          <DataTable
            columns={columns}
            data={students}
            searchPlaceholder={null} // Already handled in custom search bar
            emptyMessage="No students found matching current filters."
          />
        )}
      </div>

      {/* Student Profile Quick View Modal */}
      {selectedStudent && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                Student Academic Record
              </h3>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setSelectedStudent(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div className="nav-user-avatar" style={{ width: 50, height: 50, fontSize: '1.25rem' }}>
                  {selectedStudent.full_name?.charAt(0)}
                </div>
                <div>
                  <h4 style={{ fontSize: '1.1rem', fontWeight: 700 }}>{selectedStudent.full_name}</h4>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    ID: {selectedStudent.student_id} • Semester {selectedStudent.semester}
                  </span>
                </div>
              </div>

              <div style={{
                background: '#f8fafc',
                padding: '1rem',
                borderRadius: 'var(--radius-md)',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '0.75rem',
                fontSize: '0.875rem'
              }}>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Email:</span>
                  <p style={{ fontWeight: 600 }}>{selectedStudent.email}</p>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Phone:</span>
                  <p style={{ fontWeight: 600 }}>{selectedStudent.phone || 'N/A'}</p>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Department:</span>
                  <p style={{ fontWeight: 600 }}>{selectedStudent.department_name}</p>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Attendance Rate:</span>
                  <p style={{ fontWeight: 700, color: (selectedStudent.attendance_percentage ?? 100) >= 75 ? '#059669' : '#dc2626' }}>
                    {selectedStudent.attendance_percentage ?? 100}%
                  </p>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setSelectedStudent(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FacultyStudents;
