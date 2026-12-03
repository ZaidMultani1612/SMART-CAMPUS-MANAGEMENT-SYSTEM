import React, { useState, useEffect } from 'react';
import {
  Users,
  UserPlus,
  Edit,
  Trash2,
  Search,
  Filter,
  CheckCircle,
  AlertCircle,
  X,
  Save
} from 'lucide-react';
import api from '../../services/api';
import Loading from '../common/Loading';
import DataTable from '../common/DataTable';

const ManageStudents = () => {
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deptFilter, setDeptFilter] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Add / Edit Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [studentId, setStudentId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [semester, setSemester] = useState('1');
  const [status, setStatus] = useState('active');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = {};
      if (deptFilter) params.department_id = deptFilter;
      if (semesterFilter) params.semester = semesterFilter;
      if (searchTerm) params.search = searchTerm;

      const [stuRes, deptRes] = await Promise.all([
        api.get('/admin/students', { params }),
        api.get('/departments')
      ]);

      if (stuRes.success) setStudents(stuRes.students || []);
      if (deptRes.success) {
        setDepartments(deptRes.departments || []);
        if (deptRes.departments.length > 0 && !departmentId) {
          setDepartmentId(deptRes.departments[0].id);
        }
      }
    } catch (err) {
      setError(err.message || 'Error fetching student directory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [deptFilter, semesterFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchData();
  };

  const handleOpenAdd = () => {
    setEditingStudent(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setStudentId('');
    setDepartmentId(departments[0]?.id || '');
    setSemester('1');
    setStatus('active');
    setPassword('password123');
    setModalOpen(true);
  };

  const handleOpenEdit = (student) => {
    setEditingStudent(student);
    setFullName(student.full_name);
    setEmail(student.email);
    setPhone(student.phone || '');
    setStudentId(student.student_id);
    setDepartmentId(student.department_id || departments[0]?.id || '');
    setSemester(student.semester || '1');
    setStatus(student.status || 'active');
    setPassword('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fullName.trim() || !departmentId || !semester) {
      setError('Name, department, and semester are required.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      setSuccess(null);

      if (editingStudent) {
        // Update
        const res = await api.put(`/admin/students/${editingStudent.id}`, {
          full_name: fullName.trim(),
          phone: phone.trim(),
          department_id: parseInt(departmentId, 10),
          semester: parseInt(semester, 10),
          status
        });
        if (res.success) setSuccess('Student updated successfully.');
      } else {
        // Create
        if (!email.trim() || !studentId.trim()) {
          setError('Email and Student ID are required for new students.');
          setSubmitting(false);
          return;
        }

        const res = await api.post('/admin/students', {
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          student_id: studentId.trim(),
          department_id: parseInt(departmentId, 10),
          semester: parseInt(semester, 10),
          password: password || 'password123'
        });
        if (res.success) setSuccess('Student account registered successfully.');
      }

      setModalOpen(false);
      fetchData();
    } catch (err) {
      setError(err.message || 'Error saving student record.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (student) => {
    if (!window.confirm(`Are you sure you want to delete student "${student.full_name}" (${student.student_id})?`)) return;

    try {
      setError(null);
      const res = await api.delete(`/admin/students/${student.id}`);
      if (res.success) {
        setSuccess('Student record deleted from database.');
        fetchData();
      }
    } catch (err) {
      setError(err.message || 'Error deleting student.');
    }
  };

  const columns = [
    {
      header: 'Student ID',
      accessor: 'student_id',
      render: (row) => (
        <span style={{ fontWeight: 700, color: 'var(--primary)' }}>
          {row.student_id}
        </span>
      )
    },
    {
      header: 'Full Name',
      accessor: 'full_name',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600 }}>{row.full_name}</div>
          <small style={{ color: 'var(--text-muted)' }}>{row.email}</small>
        </div>
      )
    },
    {
      header: 'Department',
      accessor: 'department_name'
    },
    {
      header: 'Semester',
      accessor: 'semester',
      cellStyle: { textAlign: 'center' },
      render: (row) => `Sem ${row.semester}`
    },
    {
      header: 'Phone',
      accessor: 'phone',
      render: (row) => row.phone || '—'
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (row) => (
        <span className={`badge ${row.status === 'active' ? 'badge-success' : 'badge-danger'}`}>
          {row.status}
        </span>
      )
    },
    {
      header: 'Actions',
      render: (row) => (
        <div style={{ display: 'flex', gap: '0.4rem' }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => handleOpenEdit(row)}
            title="Edit student"
          >
            <Edit size={14} />
          </button>
          <button
            className="btn btn-outline-danger btn-sm"
            onClick={() => handleDelete(row)}
            title="Delete student"
          >
            <Trash2 size={14} />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="page-header-title">
          <h1>Student Administration</h1>
          <p>Register new degree candidates, update academic records, and manage admissions.</p>
        </div>

        <button className="btn btn-primary" onClick={handleOpenAdd}>
          <UserPlus size={18} /> Add New Student
        </button>
      </div>

      {success && <div className="alert alert-success"><CheckCircle size={18} /> {success}</div>}
      {error && <div className="alert alert-error"><AlertCircle size={18} /> {error}</div>}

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
              placeholder="Search by student name, roll number, or email..."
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
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              style={{ width: 'auto' }}
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.department_name}</option>
              ))}
            </select>

            <select
              className="form-control"
              value={semesterFilter}
              onChange={(e) => setSemesterFilter(e.target.value)}
              style={{ width: 'auto' }}
            >
              <option value="">All Semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                <option key={sem} value={sem}>Semester {sem}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <Loading message="Fetching student records..." />
        ) : (
          <DataTable
            columns={columns}
            data={students}
            searchPlaceholder={null}
            emptyMessage="No students found."
          />
        )}
      </div>

      {/* Add / Edit Student Modal */}
      {modalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                {editingStudent ? 'Edit Student Details' : 'Register New Student'}
              </h3>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Full Legal Name</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Alex Johnson"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Student ID / Roll No</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. STU2024015"
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      disabled={Boolean(editingStudent)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">University Email</label>
                    <input
                      type="email"
                      className="form-control"
                      placeholder="alex.johnson@student.smartcampus.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={Boolean(editingStudent)}
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Academic Department</label>
                    <select
                      className="form-control"
                      value={departmentId}
                      onChange={(e) => setDepartmentId(e.target.value)}
                      required
                    >
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>{d.department_name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Current Semester</label>
                    <select
                      className="form-control"
                      value={semester}
                      onChange={(e) => setSemester(e.target.value)}
                      required
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                        <option key={s} value={s}>Semester {s}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Phone Contact</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="+1 (555) 000-0000"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>

                  {editingStudent ? (
                    <div className="form-group">
                      <label className="form-label">Account Status</label>
                      <select
                        className="form-control"
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </div>
                  ) : (
                    <div className="form-group">
                      <label className="form-label">Initial Password</label>
                      <input
                        type="text"
                        className="form-control"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Default: password123"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  <Save size={16} />
                  {submitting ? 'Saving...' : editingStudent ? 'Update Student' : 'Register Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageStudents;
