import React, { useState, useEffect } from 'react';
import {
  FileText,
  Upload,
  Calendar,
  User,
  CheckCircle,
  Clock,
  ExternalLink,
  MessageSquare,
  AlertCircle,
  X
} from 'lucide-react';
import api from '../../services/api';
import Loading from '../common/Loading';
import DataTable from '../common/DataTable';

const StudentAssignments = () => {
  const [loading, setLoading] = useState(true);
  const [assignments, setAssignments] = useState([]);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Submit Modal state
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [file, setFile] = useState(null);
  const [fileUrl, setFileUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Detail Modal state
  const [viewDetails, setViewDetails] = useState(null);

  const fetchAssignments = async () => {
    try {
      setLoading(true);
      const res = await api.get('/students/assignments');
      if (res.success) {
        setAssignments(res.assignments || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch assignments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignments();
  }, []);

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      if (selected.size > 10 * 1024 * 1024) {
        setError('Selected file exceeds the 10MB limit.');
        return;
      }
      setFile(selected);
      setError(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file && !fileUrl.trim()) {
      setError('Please select a file to upload or enter a submission link.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      setSuccess(null);

      const formData = new FormData();
      if (file) {
        formData.append('file', file);
      }
      if (fileUrl) {
        formData.append('file_url', fileUrl.trim());
      }

      const res = await api.post(
        `/assignments/${selectedAssignment.id}/submit`,
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' }
        }
      );

      if (res.success) {
        setSuccess('Assignment submitted successfully!');
        setSelectedAssignment(null);
        setFile(null);
        setFileUrl('');
        fetchAssignments();
      }
    } catch (err) {
      setError(err.message || 'Error submitting assignment.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loading message="Loading coursework assignments..." />;

  const columns = [
    {
      header: 'Assignment Title',
      accessor: 'title',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{row.title}</div>
          <small style={{ color: 'var(--text-muted)' }}>{row.subject_code} - {row.subject_name}</small>
        </div>
      )
    },
    {
      header: 'Faculty Instructor',
      accessor: 'faculty_name',
      render: (row) => row.faculty_name
    },
    {
      header: 'Due Date',
      accessor: 'due_date',
      render: (row) => {
        const isPast = new Date(row.due_date) < new Date();
        return (
          <span style={{ color: isPast ? 'var(--danger)' : 'var(--text-main)', fontSize: '0.85rem' }}>
            {new Date(row.due_date).toLocaleString()}
          </span>
        );
      }
    },
    {
      header: 'Status',
      accessor: 'submission_status',
      render: (row) => {
        const status = row.submission_status || 'Pending';
        return (
          <span className={`badge ${
            status === 'Reviewed'
              ? 'badge-success'
              : status === 'Submitted'
              ? 'badge-info'
              : 'badge-warning'
          }`}>
            {status}
          </span>
        );
      }
    },
    {
      header: 'Score',
      accessor: 'marks',
      render: (row) => (
        row.marks !== null && row.marks !== undefined ? (
          <span style={{ fontWeight: 700, color: 'var(--success)' }}>
            {row.marks} / 100
          </span>
        ) : (
          <span style={{ color: 'var(--text-light)' }}>Pending</span>
        )
      )
    },
    {
      header: 'Actions',
      render: (row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => setViewDetails(row)}
          >
            Details
          </button>
          <button
            className={`btn btn-sm ${row.submission_status === 'Reviewed' ? 'btn-secondary' : 'btn-primary'}`}
            onClick={() => setSelectedAssignment(row)}
          >
            {row.submission_status ? 'Resubmit' : 'Submit Work'}
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="page-header-title">
          <h1>Student Assignments & Submissions</h1>
          <p>Submit coursework deliverables, view evaluation marks, and inspect faculty feedback.</p>
        </div>
      </div>

      {success && <div className="alert alert-success"><CheckCircle size={18} /> {success}</div>}
      {error && <div className="alert alert-error"><AlertCircle size={18} /> {error}</div>}

      <div className="card">
        <DataTable
          columns={columns}
          data={assignments}
          searchPlaceholder="Search assignment title, subject or instructor..."
          emptyMessage="No assignments assigned for your department or semester."
        />
      </div>

      {/* Submit Assignment Modal */}
      {selectedAssignment && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                  Submit Assignment
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {selectedAssignment.title} ({selectedAssignment.subject_code})
                </p>
              </div>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => { setSelectedAssignment(null); setError(null); }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div style={{
                  background: '#f8fafc',
                  padding: '1rem',
                  borderRadius: 'var(--radius-md)',
                  marginBottom: '1.25rem',
                  fontSize: '0.875rem'
                }}>
                  <p><strong>Instructions:</strong> {selectedAssignment.description || 'No special instructions.'}</p>
                  <p style={{ marginTop: '0.5rem', color: 'var(--danger)' }}>
                    <strong>Deadline:</strong> {new Date(selectedAssignment.due_date).toLocaleString()}
                  </p>
                </div>

                <div className="form-group">
                  <label className="form-label">Upload Solution File (PDF, DOCX, ZIP up to 10MB)</label>
                  <input
                    type="file"
                    className="form-control"
                    onChange={handleFileChange}
                    accept=".pdf,.docx,.doc,.zip,.rar,.txt,.png,.jpg"
                  />
                  {file && (
                    <small style={{ color: 'var(--success)', marginTop: '0.25rem', display: 'block' }}>
                      Selected: {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
                    </small>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label">Or Document / GitHub Repository Link</label>
                  <input
                    type="url"
                    className="form-control"
                    placeholder="https://github.com/username/project or Cloud Link"
                    value={fileUrl}
                    onChange={(e) => setFileUrl(e.target.value)}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setSelectedAssignment(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Uploading...' : 'Confirm Submission'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Assignment Details Modal */}
      {viewDetails && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                {viewDetails.title}
              </h3>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setViewDetails(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Subject & Instructor</span>
                <p style={{ fontWeight: 600 }}>{viewDetails.subject_name} ({viewDetails.subject_code}) — {viewDetails.faculty_name}</p>
              </div>

              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Assignment Description</span>
                <p style={{ fontSize: '0.9rem', lineHeight: 1.6, background: '#f8fafc', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
                  {viewDetails.description || 'No detailed instructions provided.'}
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Due Date</span>
                  <p style={{ fontWeight: 600 }}>{new Date(viewDetails.due_date).toLocaleString()}</p>
                </div>
                <div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Status</span>
                  <p>
                    <span className={`badge ${
                      viewDetails.submission_status === 'Reviewed'
                        ? 'badge-success'
                        : viewDetails.submission_status === 'Submitted'
                        ? 'badge-info'
                        : 'badge-warning'
                    }`}>
                      {viewDetails.submission_status || 'Pending'}
                    </span>
                  </p>
                </div>
              </div>

              {viewDetails.submission_date && (
                <div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Submitted On</span>
                  <p style={{ fontWeight: 500 }}>{new Date(viewDetails.submission_date).toLocaleString()}</p>
                  {viewDetails.file_name && (
                    <p style={{ fontSize: '0.85rem', color: 'var(--primary)', marginTop: '0.25rem' }}>
                      File: {viewDetails.file_name}
                    </p>
                  )}
                </div>
              )}

              {viewDetails.faculty_feedback && (
                <div style={{
                  background: 'var(--primary-light)',
                  border: '1px solid #c7d2fe',
                  padding: '1rem',
                  borderRadius: 'var(--radius-md)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <MessageSquare size={16} color="var(--primary)" />
                    <strong style={{ color: 'var(--primary)', fontSize: '0.85rem' }}>Professor Feedback</strong>
                    {viewDetails.marks !== null && (
                      <span className="badge badge-success" style={{ marginLeft: 'auto' }}>
                        Grade: {viewDetails.marks}/100
                      </span>
                    )}
                  </div>
                  <p style={{ fontSize: '0.875rem', color: '#1e1b4b' }}>{viewDetails.faculty_feedback}</p>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setViewDetails(null)}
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

export default StudentAssignments;
