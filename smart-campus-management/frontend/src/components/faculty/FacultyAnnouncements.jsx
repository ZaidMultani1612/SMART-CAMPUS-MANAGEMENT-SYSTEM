import React, { useState, useEffect } from 'react';
import { Megaphone, PlusCircle, Trash2, Calendar, CheckCircle2, AlertCircle, X } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Loading from '../common/Loading';

const FacultyAnnouncements = () => {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('Normal');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      const res = await api.get('/announcements', {
        params: { department_id: user?.department_id }
      });
      if (res.success) {
        setAnnouncements(res.announcements || []);
      }
    } catch (err) {
      setError(err.message || 'Error loading notices.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setError('Title and description are required.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      setSuccess(null);

      const res = await api.post('/announcements', {
        title: title.trim(),
        description: description.trim(),
        priority,
        department_id: user?.department_id
      });

      if (res.success) {
        setSuccess('Announcement published to students!');
        setShowModal(false);
        setTitle('');
        setDescription('');
        setPriority('Normal');
        fetchAnnouncements();
      }
    } catch (err) {
      setError(err.message || 'Failed to post announcement.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, authorRole) => {
    if (authorRole === 'admin') {
      alert('Faculty members cannot delete administrator circulars.');
      return;
    }

    if (!window.confirm('Are you sure you want to delete this announcement?')) return;

    try {
      setError(null);
      const res = await api.delete(`/announcements/${id}`);
      if (res.success) {
        setSuccess('Announcement deleted.');
        fetchAnnouncements();
      }
    } catch (err) {
      setError(err.message || 'Failed to delete notice.');
    }
  };

  if (loading) return <Loading message="Loading announcements..." />;

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="page-header-title">
          <h1>Department Announcements</h1>
          <p>Issue academic notices, exam reminders, and lab instructions to your students.</p>
        </div>

        <button
          className="btn btn-primary"
          onClick={() => setShowModal(true)}
        >
          <PlusCircle size={18} /> Post Announcement
        </button>
      </div>

      {success && <div className="alert alert-success"><CheckCircle2 size={18} /> {success}</div>}
      {error && <div className="alert alert-error"><AlertCircle size={18} /> {error}</div>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {announcements.map((ann) => (
          <div
            key={ann.id}
            className="card"
            style={{
              marginBottom: 0,
              borderLeft: `5px solid ${
                ann.priority === 'Urgent'
                  ? '#ef4444'
                  : ann.priority === 'Important'
                  ? '#f59e0b'
                  : '#4f46e5'
              }`
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span className={`badge ${
                  ann.priority === 'Urgent'
                    ? 'badge-danger'
                    : ann.priority === 'Important'
                    ? 'badge-warning'
                    : 'badge-info'
                }`}>
                  {ann.priority}
                </span>
                <span className="badge badge-purple">
                  {ann.department_name || 'All Departments'}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {new Date(ann.published_at).toLocaleString()}
                </span>
                {ann.author_id === user?.id && (
                  <button
                    className="btn btn-outline-danger btn-sm"
                    onClick={() => handleDelete(ann.id, ann.author_role)}
                    title="Delete Announcement"
                    style={{ padding: '0.3rem 0.6rem' }}
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            </div>

            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.5rem' }}>
              {ann.title}
            </h3>

            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: 1.6, whiteSpace: 'pre-line' }}>
              {ann.description}
            </p>

            <span style={{ fontSize: '0.75rem', color: 'var(--text-light)', display: 'block', marginTop: '1rem' }}>
              Author: {ann.author_name} ({ann.author_role})
            </span>
          </div>
        ))}
      </div>

      {/* Post Announcement Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                Publish New Notice
              </h3>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setShowModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreate}>
              <div className="modal-body">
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

                <div className="form-group">
                  <label className="form-label">Notice Title</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Lab Session Rescheduling or Quiz Announcement"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Full Circular Text</label>
                  <textarea
                    className="form-control"
                    rows={5}
                    placeholder="Provide full description and instructions for the student body..."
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
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Publishing...' : 'Publish Announcement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FacultyAnnouncements;
