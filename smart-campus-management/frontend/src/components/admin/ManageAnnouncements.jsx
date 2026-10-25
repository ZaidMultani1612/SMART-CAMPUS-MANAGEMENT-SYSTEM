import React, { useState, useEffect } from 'react';
import {
  Megaphone,
  PlusCircle,
  Edit,
  Trash2,
  Calendar,
  CheckCircle,
  AlertCircle,
  X,
  Save,
  Filter
} from 'lucide-react';
import api from '../../services/api';
import Loading from '../common/Loading';
import DataTable from '../common/DataTable';

const ManageAnnouncements = () => {
  const [announcements, setAnnouncements] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAnn, setEditingAnn] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [priority, setPriority] = useState('Normal');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [annRes, deptRes] = await Promise.all([
        api.get('/announcements'),
        api.get('/departments')
      ]);

      if (annRes.success) setAnnouncements(annRes.announcements || []);
      if (deptRes.success) setDepartments(deptRes.departments || []);
    } catch (err) {
      setError(err.message || 'Error fetching announcements.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenAdd = () => {
    setEditingAnn(null);
    setTitle('');
    setDescription('');
    setDepartmentId('');
    setPriority('Normal');
    setModalOpen(true);
  };

  const handleOpenEdit = (ann) => {
    setEditingAnn(ann);
    setTitle(ann.title);
    setDescription(ann.description);
    setDepartmentId(ann.department_id || '');
    setPriority(ann.priority || 'Normal');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setError('Title and description are required.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      setSuccess(null);

      const payload = {
        title: title.trim(),
        description: description.trim(),
        department_id: departmentId ? parseInt(departmentId, 10) : null,
        priority
      };

      if (editingAnn) {
        const res = await api.put(`/announcements/${editingAnn.id}`, payload);
        if (res.success) setSuccess('Announcement updated.');
      } else {
        const res = await api.post('/announcements', payload);
        if (res.success) setSuccess('Announcement published.');
      }

      setModalOpen(false);
      fetchData();
    } catch (err) {
      setError(err.message || 'Error saving announcement.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (ann) => {
    if (!window.confirm(`Are you sure you want to delete "${ann.title}"?`)) return;

    try {
      setError(null);
      const res = await api.delete(`/announcements/${ann.id}`);
      if (res.success) {
        setSuccess('Announcement deleted.');
        fetchData();
      }
    } catch (err) {
      setError(err.message || 'Error deleting notice.');
    }
  };

  if (loading) return <Loading message="Loading circulars..." />;

  const columns = [
    {
      header: 'Title',
      accessor: 'title',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{row.title}</div>
          <small style={{ color: 'var(--text-muted)' }}>{row.department_name || 'Campus Wide'}</small>
        </div>
      )
    },
    {
      header: 'Priority',
      accessor: 'priority',
      render: (row) => (
        <span className={`badge ${
          row.priority === 'Urgent'
            ? 'badge-danger'
            : row.priority === 'Important'
            ? 'badge-warning'
            : 'badge-info'
        }`}>
          {row.priority}
        </span>
      )
    },
    {
      header: 'Author',
      accessor: 'author_name',
      render: (row) => `${row.author_name} (${row.author_role})`
    },
    {
      header: 'Published Date',
      accessor: 'published_at',
      render: (row) => new Date(row.published_at).toLocaleString()
    },
    {
      header: 'Actions',
      render: (row) => (
        <div style={{ display: 'flex', gap: '0.4rem' }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => handleOpenEdit(row)}
            title="Edit notice"
          >
            <Edit size={14} />
          </button>
          <button
            className="btn btn-outline-danger btn-sm"
            onClick={() => handleDelete(row)}
            title="Delete notice"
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
          <h1>Announcement & Notice Board Management</h1>
          <p>Publish administrative circulars, examination updates, and emergency alerts.</p>
        </div>

        <button className="btn btn-primary" onClick={handleOpenAdd}>
          <PlusCircle size={18} /> New Announcement
        </button>
      </div>

      {success && <div className="alert alert-success"><CheckCircle size={18} /> {success}</div>}
      {error && <div className="alert alert-error"><AlertCircle size={18} /> {error}</div>}

      <div className="card">
        <DataTable
          columns={columns}
          data={announcements}
          searchPlaceholder="Search announcement title or author..."
          emptyMessage="No notices posted yet."
        />
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                {editingAnn ? 'Edit Circular Notice' : 'Broadcast Campus Announcement'}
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
                  <label className="form-label">Announcement Title</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Mid-Semester Examinations Schedule Released"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Broadcast Audience</label>
                    <select
                      className="form-control"
                      value={departmentId}
                      onChange={(e) => setDepartmentId(e.target.value)}
                    >
                      <option value="">Campus Wide (All Departments)</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>{d.department_name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Notice Priority</label>
                    <select
                      className="form-control"
                      value={priority}
                      onChange={(e) => setPriority(e.target.value)}
                    >
                      <option value="Normal">Normal</option>
                      <option value="Important">Important</option>
                      <option value="Urgent">Urgent</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Notice Body</label>
                  <textarea
                    className="form-control"
                    rows={5}
                    placeholder="Full circular text, guidelines, instructions, and dates..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    required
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
                  {submitting ? 'Publishing...' : editingAnn ? 'Update Notice' : 'Broadcast Notice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageAnnouncements;
