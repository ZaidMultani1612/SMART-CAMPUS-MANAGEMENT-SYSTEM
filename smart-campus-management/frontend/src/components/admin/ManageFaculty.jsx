import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  UserPlus,
  Edit,
  Trash2,
  Search,
  Filter,
  CheckCircle,
  AlertCircle,
  X,
  Save,
  BookOpen
} from 'lucide-react';
import api from '../../services/api';
import Loading from '../common/Loading';
import DataTable from '../common/DataTable';

const ManageFaculty = () => {
  const [faculty, setFaculty] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [allSubjects, setAllSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deptFilter, setDeptFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingFaculty, setEditingFaculty] = useState(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [facultyId, setFacultyId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [selectedSubjectIds, setSelectedSubjectIds] = useState([]);
  const [status, setStatus] = useState('active');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = {};
      if (deptFilter) params.department_id = deptFilter;
      if (searchTerm) params.search = searchTerm;

      const [facRes, deptRes, subRes] = await Promise.all([
        api.get('/admin/faculty', { params }),
        api.get('/departments'),
        api.get('/departments/subjects')
      ]);

      if (facRes.success) setFaculty(facRes.faculty || []);
      if (deptRes.success) {
        setDepartments(deptRes.departments || []);
        if (deptRes.departments.length > 0 && !departmentId) {
          setDepartmentId(deptRes.departments[0].id);
        }
      }
      if (subRes.success) setAllSubjects(subRes.subjects || []);
    } catch (err) {
      setError(err.message || 'Error fetching faculty directory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [deptFilter]);

  const handleOpenAdd = () => {
    setEditingFaculty(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setFacultyId('');
    setDepartmentId(departments[0]?.id || '');
    setSelectedSubjectIds([]);
    setStatus('active');
    setPassword('password123');
    setModalOpen(true);
  };

  const handleOpenEdit = (f) => {
    setEditingFaculty(f);
    setFullName(f.full_name);
    setEmail(f.email);
    setPhone(f.phone || '');
    setFacultyId(f.faculty_id);
    setDepartmentId(f.department_id || departments[0]?.id || '');
    setSelectedSubjectIds(f.subjects ? f.subjects.map((s) => s.id) : []);
    setStatus(f.status || 'active');
    setPassword('');
    setModalOpen(true);
  };

  const handleSubjectToggle = (subId) => {
    setSelectedSubjectIds((prev) =>
      prev.includes(subId) ? prev.filter((id) => id !== subId) : [...prev, subId]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fullName.trim() || !departmentId) {
      setError('Full name and department are required.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      setSuccess(null);

      if (editingFaculty) {
        const res = await api.put(`/admin/faculty/${editingFaculty.id}`, {
          full_name: fullName.trim(),
          phone: phone.trim(),
          department_id: parseInt(departmentId, 10),
          status,
          subject_ids: selectedSubjectIds
        });
        if (res.success) setSuccess('Faculty member record updated.');
      } else {
        if (!email.trim() || !facultyId.trim()) {
          setError('Email and Faculty ID are required for new appointments.');
          setSubmitting(false);
          return;
        }

        const res = await api.post('/admin/faculty', {
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          faculty_id: facultyId.trim(),
          department_id: parseInt(departmentId, 10),
          password: password || 'password123',
          subject_ids: selectedSubjectIds
        });
        if (res.success) setSuccess('Faculty member appointed successfully.');
      }

      setModalOpen(false);
      fetchData();
    } catch (err) {
      setError(err.message || 'Error saving faculty details.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (f) => {
    if (!window.confirm(`Are you sure you want to remove faculty member "${f.full_name}"?`)) return;

    try {
      setError(null);
      const res = await api.delete(`/admin/faculty/${f.id}`);
      if (res.success) {
        setSuccess('Faculty record removed.');
        fetchData();
      }
    } catch (err) {
      setError(err.message || 'Error removing faculty.');
    }
  };

  const columns = [
    {
      header: 'Faculty ID',
      accessor: 'faculty_id',
      render: (row) => (
        <span style={{ fontWeight: 700, color: 'var(--secondary)' }}>
          {row.faculty_id}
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
      header: 'Assigned Subjects',
      render: (row) => (
        row.subjects && row.subjects.length > 0 ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
            {row.subjects.map((s) => (
              <span key={s.id} className="badge badge-info" style={{ fontSize: '0.7rem' }}>
                {s.subject_code}
              </span>
            ))}
          </div>
        ) : (
          <span style={{ color: 'var(--text-light)', fontSize: '0.8rem' }}>None assigned</span>
        )
      )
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
            title="Edit faculty"
          >
            <Edit size={14} />
          </button>
          <button
            className="btn btn-outline-danger btn-sm"
            onClick={() => handleDelete(row)}
            title="Delete faculty"
          >
            <Trash2 size={14} />
          </button>
        </div>
      )
    }
  ];

  // Subjects filtered for chosen department in modal
  const departmentSubjects = allSubjects.filter(
    (s) => String(s.department_id) === String(departmentId)
  );

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="page-header-title">
          <h1>Faculty Administration</h1>
          <p>Appoint faculty instructors, assign curriculum subjects, and maintain department rosters.</p>
        </div>

        <button className="btn btn-primary" onClick={handleOpenAdd}>
          <UserPlus size={18} /> Appoint Faculty Member
        </button>
      </div>

      {success && <div className="alert alert-success"><CheckCircle size={18} /> {success}</div>}
      {error && <div className="alert alert-error"><AlertCircle size={18} /> {error}</div>}

      <div className="card">
        <div style={{
          display: 'flex',
          gap: '1rem',
          flexWrap: 'wrap',
          alignItems: 'center',
          marginBottom: '1.25rem'
        }}>
          <div style={{ flex: 1, minWidth: 260 }}>
            <input
              type="text"
              className="form-control"
              placeholder="Search faculty name, ID, or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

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
          </div>
        </div>

        {loading ? (
          <Loading message="Loading faculty directory..." />
        ) : (
          <DataTable
            columns={columns}
            data={faculty}
            searchField="full_name"
            emptyMessage="No faculty members found."
          />
        )}
      </div>

      {/* Add / Edit Faculty Modal */}
      {modalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                {editingFaculty ? 'Edit Faculty Record' : 'Appoint Faculty Member'}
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
                  <label className="form-label">Full Name & Title</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Dr. Sarah Mitchell"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Faculty ID</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. FAC-CS-005"
                      value={facultyId}
                      onChange={(e) => setFacultyId(e.target.value)}
                      disabled={Boolean(editingFaculty)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Email Address</label>
                    <input
                      type="email"
                      className="form-control"
                      placeholder="sarah.mitchell@smartcampus.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={Boolean(editingFaculty)}
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Department</label>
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
                    <label className="form-label">Contact Phone</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="+1 (555) 000-0000"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                </div>

                {/* Assigned Subjects Multi-Select */}
                <div className="form-group">
                  <label className="form-label">Assign Department Subjects</label>
                  {departmentSubjects.length === 0 ? (
                    <small style={{ color: 'var(--text-muted)' }}>No subjects registered under this department yet.</small>
                  ) : (
                    <div style={{
                      maxHeight: 140,
                      overflowY: 'auto',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '0.5rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.4rem'
                    }}>
                      {departmentSubjects.map((sub) => (
                        <label
                          key={sub.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            fontSize: '0.85rem',
                            cursor: 'pointer',
                            padding: '0.25rem 0.5rem',
                            borderRadius: 'var(--radius-sm)',
                            background: selectedSubjectIds.includes(sub.id) ? 'var(--primary-light)' : 'transparent'
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={selectedSubjectIds.includes(sub.id)}
                            onChange={() => handleSubjectToggle(sub.id)}
                          />
                          <span><strong>{sub.subject_code}</strong>: {sub.subject_name} (Sem {sub.semester})</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>

                {editingFaculty ? (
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
                  {submitting ? 'Saving...' : editingFaculty ? 'Update Faculty' : 'Appoint Faculty'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageFaculty;
