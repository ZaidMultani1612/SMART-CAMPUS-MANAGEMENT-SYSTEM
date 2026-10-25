import React, { useState, useEffect } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  History,
  Save,
  Users
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Loading from '../common/Loading';
import DataTable from '../common/DataTable';

const ManageAttendance = () => {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [semester, setSemester] = useState('6');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isAlreadyRecorded, setIsAlreadyRecorded] = useState(false);
  const [history, setHistory] = useState([]);
  const [viewTab, setViewTab] = useState('mark'); // 'mark' or 'history'
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Fetch faculty's assigned subjects on mount
  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        const res = await api.get('/faculty/assigned-subjects');
        if (res.success && res.subjects.length > 0) {
          setSubjects(res.subjects);
          setSelectedSubjectId(res.subjects[0].id);
          setSemester(res.subjects[0].semester);
        }
      } catch (err) {
        console.error('Error fetching subjects:', err);
      }
    };

    fetchSubjects();
  }, []);

  // When subject changes, update semester and fetch student list
  const handleSubjectChange = (e) => {
    const subId = e.target.value;
    setSelectedSubjectId(subId);
    const found = subjects.find((s) => String(s.id) === String(subId));
    if (found) {
      setSemester(found.semester);
    }
  };

  // Fetch students for attendance when subject, semester, or date changes
  const loadAttendanceRoster = async () => {
    if (!selectedSubjectId || !user?.department_id) return;

    try {
      setLoadingStudents(true);
      setError(null);
      setSuccess(null);

      const res = await api.get('/attendance/students', {
        params: {
          department_id: user.department_id,
          semester,
          subject_id: selectedSubjectId,
          date
        }
      });

      if (res.success) {
        setStudents(res.students || []);
        setIsAlreadyRecorded(res.isAlreadyRecorded);
      }
    } catch (err) {
      setError(err.message || 'Error loading student roster.');
    } finally {
      setLoadingStudents(false);
    }
  };

  useEffect(() => {
    if (selectedSubjectId) {
      loadAttendanceRoster();
    }
  }, [selectedSubjectId, semester, date]);

  // Load history
  const loadHistory = async () => {
    try {
      const res = await api.get('/attendance/history', {
        params: { subject_id: selectedSubjectId }
      });
      if (res.success) {
        setHistory(res.history || []);
      }
    } catch (err) {
      console.error('Error loading history:', err);
    }
  };

  useEffect(() => {
    if (viewTab === 'history') {
      loadHistory();
    }
  }, [viewTab, selectedSubjectId]);

  // Quick mark toggle for single student
  const handleStatusChange = (studentId, status) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, status } : s))
    );
  };

  // Mark all Present / Absent helper
  const handleMarkAll = (status) => {
    setStudents((prev) => prev.map((s) => ({ ...s, status })));
  };

  // Submit attendance
  const handleSubmit = async () => {
    if (students.length === 0) {
      setError('No students to mark attendance for.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      setSuccess(null);

      const records = students.map((s) => ({
        student_id: s.id,
        status: s.status || 'Present'
      }));

      const res = await api.post('/attendance/submit', {
        subject_id: parseInt(selectedSubjectId, 10),
        attendance_date: date,
        attendance_records: records
      });

      if (res.success) {
        setSuccess(res.message || 'Attendance submitted successfully!');
        setIsAlreadyRecorded(true);
      }
    } catch (err) {
      setError(err.message || 'Failed to submit attendance.');
    } finally {
      setSubmitting(false);
    }
  };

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
      header: 'Total Marked',
      accessor: 'total_marked',
      cellStyle: { textAlign: 'center' }
    },
    {
      header: 'Present',
      accessor: 'present_count',
      cellStyle: { textAlign: 'center' },
      render: (row) => <span style={{ color: 'var(--success)', fontWeight: 600 }}>{row.present_count}</span>
    },
    {
      header: 'Absent',
      accessor: 'absent_count',
      cellStyle: { textAlign: 'center' },
      render: (row) => <span style={{ color: 'var(--danger)', fontWeight: 600 }}>{row.absent_count}</span>
    },
    {
      header: 'Attendance %',
      render: (row) => {
        const tot = Number(row.total_marked);
        const pres = Number(row.present_count);
        const pct = tot > 0 ? Math.round((pres / tot) * 100) : 0;
        return (
          <span className={`badge ${pct >= 75 ? 'badge-success' : 'badge-danger'}`}>
            {pct}%
          </span>
        );
      }
    }
  ];

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="page-header-title">
          <h1>Attendance Management</h1>
          <p>Record daily student lecture attendance with duplicate protection and relational tracking.</p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className={`btn btn-sm ${viewTab === 'mark' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setViewTab('mark')}
          >
            <CalendarCheck size={16} /> Record Attendance
          </button>
          <button
            className={`btn btn-sm ${viewTab === 'history' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setViewTab('history')}
          >
            <History size={16} /> Attendance History
          </button>
        </div>
      </div>

      {success && <div className="alert alert-success"><CheckCircle2 size={18} /> {success}</div>}
      {error && <div className="alert alert-error"><AlertCircle size={18} /> {error}</div>}

      {viewTab === 'mark' ? (
        <>
          {/* Controls Bar: Select Subject, Semester, Date */}
          <div className="card">
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '1rem',
              alignItems: 'flex-end'
            }}>
              <div>
                <label className="form-label">1. Assigned Subject</label>
                <select
                  className="form-control"
                  value={selectedSubjectId}
                  onChange={handleSubjectChange}
                >
                  {subjects.length === 0 ? (
                    <option value="">No subjects assigned</option>
                  ) : (
                    subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.subject_code} - {s.subject_name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="form-label">2. Target Semester</label>
                <select
                  className="form-control"
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                >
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

              <div>
                <label className="form-label">3. Class Date</label>
                <input
                  type="date"
                  className="form-control"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  max={new Date().toISOString().split('T')[0]}
                />
              </div>

              <div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={loadAttendanceRoster}
                  style={{ width: '100%' }}
                >
                  Reload Roster
                </button>
              </div>
            </div>

            {isAlreadyRecorded && (
              <div style={{
                marginTop: '1rem',
                padding: '0.65rem 1rem',
                background: '#eff6ff',
                border: '1px solid #bfdbfe',
                borderRadius: 'var(--radius-md)',
                color: '#1e40af',
                fontSize: '0.85rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <Clock size={16} />
                <span>
                  Attendance for this subject and date has already been recorded. Any modifications you save will safely update the existing records.
                </span>
              </div>
            )}
          </div>

          {/* Student Roster Card */}
          <div className="card">
            <div className="card-header" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
              <div>
                <h2 className="card-title">
                  <Users size={20} color="var(--primary)" /> Student Roster ({students.length} students)
                </h2>
                <span className="card-subtitle">Mark each student present, absent, or late</span>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleMarkAll('Present')}
                >
                  Mark All Present
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleMarkAll('Absent')}
                >
                  Mark All Absent
                </button>
              </div>
            </div>

            {loadingStudents ? (
              <Loading message="Loading student roster..." />
            ) : students.length === 0 ? (
              <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                No active students enrolled in Semester {semester} of your department.
              </p>
            ) : (
              <>
                <div className="table-responsive">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Roll Number</th>
                        <th>Student Name</th>
                        <th>Email</th>
                        <th style={{ textAlign: 'center' }}>Attendance Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.map((student) => (
                        <tr key={student.id}>
                          <td style={{ fontWeight: 700, color: 'var(--primary)' }}>
                            {student.student_id}
                          </td>
                          <td style={{ fontWeight: 600 }}>{student.full_name}</td>
                          <td style={{ color: 'var(--text-muted)' }}>{student.email}</td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                              {['Present', 'Absent', 'Late'].map((st) => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => handleStatusChange(student.id, st)}
                                  className={`btn btn-sm ${
                                    student.status === st
                                      ? st === 'Present'
                                        ? 'btn-success'
                                        : st === 'Absent'
                                        ? 'btn-danger'
                                        : 'btn-secondary'
                                      : 'btn-secondary'
                                  }`}
                                  style={{
                                    minWidth: 70,
                                    opacity: student.status === st ? 1 : 0.65,
                                    border: student.status === st ? '2px solid' : '1px solid var(--border-color)'
                                  }}
                                >
                                  {st}
                                </button>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    className="btn btn-primary"
                    disabled={submitting}
                    onClick={handleSubmit}
                  >
                    <Save size={18} />
                    {submitting ? 'Submitting to Database...' : 'Save & Submit Attendance'}
                  </button>
                </div>
              </>
            )}
          </div>
        </>
      ) : (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <History size={20} color="var(--primary)" /> Attendance Archive & Session Records
            </h2>
          </div>
          <DataTable
            columns={historyColumns}
            data={history}
            searchPlaceholder="Search history by date or subject..."
            emptyMessage="No previous attendance sessions found."
          />
        </div>
      )}
    </div>
  );
};

export default ManageAttendance;
