import React, { useState, useEffect } from 'react';
import { Building2, PlusCircle, Edit, Trash2, CheckCircle, AlertCircle, X, Save, Users, GraduationCap, BookOpen } from 'lucide-react';
import api from '../../services/api';
import Loading from '../common/Loading';

const ManageDepartments = () => {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [deptName, setDeptName] = useState('');
  const [deptCode, setDeptCode] = useState('');
  const [description, setDescription] = useState('');
  const [hod, setHod] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const fetchDepartments = async () => {
    try {
      setLoading(true);
      const res = await api.get('/departments');
      if (res.success) {
        setDepartments(res.departments || []);
      }
    } catch (err) {
      setError(err.message || 'Error fetching departments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  const handleOpenAdd = () => {
    setEditingDept(null);
    setDeptName('');
    setDeptCode('');
    setDescription('');
    setHod('');
    setModalOpen(true);
  };

  const handleOpenEdit = (dept) => {
    setEditingDept(dept);
    setDeptName(dept.department_name);
    setDeptCode(dept.department_code);
    setDescription(dept.description || '');
    setHod(dept.head_of_department || '');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!deptName.trim() || !deptCode.trim()) {
      setError('Department name and code are required.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      setSuccess(null);

      if (editingDept) {
        const res = await api.put(`/departments/${editingDept.id}`, {
          department_name: deptName.trim(),
          department_code: deptCode.trim().toUpperCase(),
          description: description.trim(),
          head_of_department: hod.trim()
        });
        if (res.success) setSuccess('Department updated successfully.');
      } else {
        const res = await api.post('/departments', {
          department_name: deptName.trim(),
          department_code: deptCode.trim().toUpperCase(),
          description: description.trim(),
          head_of_department: hod.trim()
        });
        if (res.success) setSuccess('Department created successfully.');
      }

      setModalOpen(false);
      fetchDepartments();
    } catch (err) {
      setError(err.message || 'Error saving department.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (dept) => {
    if (dept.student_count > 0 || dept.faculty_count > 0 || dept.subject_count > 0) {
      alert(`Cannot delete ${dept.department_name}: There are ${dept.student_count} student(s), ${dept.faculty_count} faculty, and ${dept.subject_count} subject(s) attached.`);
      return;
    }

    if (!window.confirm(`Are you sure you want to delete department "${dept.department_name}"?`)) return;

    try {
      setError(null);
      const res = await api.delete(`/departments/${dept.id}`);
      if (res.success) {
        setSuccess('Department deleted.');
        fetchDepartments();
      }
    } catch (err) {
      setError(err.message || 'Error deleting department.');
    }
  };

  if (loading) return <Loading message="Loading university departments..." />;

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="page-header-title">
          <h1>Department Management</h1>
          <p>Organize academic engineering departments, schools, and department heads.</p>
        </div>

        <button className="btn btn-primary" onClick={handleOpenAdd}>
          <PlusCircle size={18} /> Create Department
        </button>
      </div>

      {success && <div className="alert alert-success"><CheckCircle size={18} /> {success}</div>}
      {error && <div className="alert alert-error"><AlertCircle size={18} /> {error}</div>}

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '1.5rem'
      }}>
        {departments.map((dept) => (
          <div
            key={dept.id}
            className="card"
            style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', marginBottom: 0 }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                <span className="badge badge-purple" style={{ fontSize: '0.85rem' }}>
                  {dept.department_code}
                </span>
                <div style={{ display: 'flex', gap: '0.35rem' }}>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleOpenEdit(dept)}
                    title="Edit department"
                    style={{ padding: '0.3rem 0.5rem' }}
                  >
                    <Edit size={14} />
                  </button>
                  <button
                    className="btn btn-outline-danger btn-sm"
                    onClick={() => handleDelete(dept)}
                    title="Delete department"
                    style={{ padding: '0.3rem 0.5rem' }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                {dept.department_name}
              </h2>

              <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '1.25rem' }}>
                {dept.description || 'No description provided.'}
              </p>

              <div style={{
                background: '#f8fafc',
                padding: '0.75rem',
                borderRadius: 'var(--radius-md)',
                marginBottom: '1rem',
                fontSize: '0.85rem'
              }}>
                <span style={{ color: 'var(--text-muted)' }}>Head of Department (HOD):</span>
                <p style={{ fontWeight: 600 }}>{dept.head_of_department || 'To be appointed'}</p>
              </div>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              gap: '0.5rem',
              textAlign: 'center',
              borderTop: '1px solid var(--border-light)',
              paddingTop: '0.85rem'
            }}>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Students</span>
                <p style={{ fontWeight: 700, color: 'var(--primary)', fontSize: '1.1rem' }}>
                  {dept.student_count || 0}
                </p>
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Faculty</span>
                <p style={{ fontWeight: 700, color: 'var(--secondary)', fontSize: '1.1rem' }}>
                  {dept.faculty_count || 0}
                </p>
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Subjects</span>
                <p style={{ fontWeight: 700, color: 'var(--success)', fontSize: '1.1rem' }}>
                  {dept.subject_count || 0}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Department Modal */}
      {modalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                {editingDept ? 'Edit Academic Department' : 'Create New Department'}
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
                  <label className="form-label">Department Name</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Mechanical Engineering"
                    value={deptName}
                    onChange={(e) => setDeptName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Department Code</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. ME"
                      value={deptCode}
                      onChange={(e) => setDeptCode(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Head of Department (HOD)</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Dr. Robert Jenkins"
                      value={hod}
                      onChange={(e) => setHod(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Department Description</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    placeholder="Brief scope of the department..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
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
                  {submitting ? 'Saving...' : editingDept ? 'Update Department' : 'Create Department'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageDepartments;
