import React, { useState, useEffect } from 'react';
import {
  FileText,
  PlusCircle,
  Eye,
  CheckCircle,
  MessageSquare,
  Clock,
  ExternalLink,
  AlertCircle,
  X,
  Save
} from 'lucide-react';
import api from '../../services/api';
import Loading from '../common/Loading';
import DataTable from '../common/DataTable';

const ManageAssignments = () => {
  const [loading, setLoading] = useState(true);
  const [assignments, setAssignments] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [reviewingSubmission, setReviewingSubmission] = useState(null);
  const [marks, setMarks] = useState('');
  const [feedback, setFeedback] = useState('');
  const [savingReview, setSavingReview] = useState(false);

  // Create form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [creating, setCreating] = useState(false);

  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [assignRes, subRes] = await Promise.all([
        api.get('/assignments/faculty'),
        api.get('/faculty/assigned-subjects')
      ]);

      if (assignRes.success) setAssignments(assignRes.assignments || []);
      if (subRes.success) {
        setSubjects(subRes.subjects || []);
        if (subRes.subjects.length > 0) setSubjectId(subRes.subjects[0].id);
      }
    } catch (err) {
      setError(err.message || 'Error loading assignment data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Handle create assignment
  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    if (!title.trim() || !subjectId || !dueDate) {
      setError('Title, subject, and due date are required.');
      return;
    }

    try {
      setCreating(true);
      setError(null);
      setSuccess(null);

      const res = await api.post('/assignments', {
        title: title.trim(),
        description: description.trim(),
        subject_id: parseInt(subjectId, 10),
        due_date: dueDate
      });

      if (res.success) {
        setSuccess('Assignment published successfully!');
        setShowCreateModal(false);
        setTitle('');
        setDescription('');
        setDueDate('');
        fetchData();
      }
    } catch (err) {
      setError(err.message || 'Failed to create assignment.');
    } finally {
      setCreating(false);
    }
  };

  // View submissions for an assignment
  const handleViewSubmissions = async (assignment) => {
    try {
      setSelectedAssignment(assignment);
      setLoadingSubmissions(true);
      const res = await api.get(`/assignments/${assignment.id}/submissions`);
      if (res.success) {
        setSubmissions(res.submissions || []);
      }
    } catch (err) {
      setError(err.message || 'Error loading student submissions.');
    } finally {
      setLoadingSubmissions(false);
    }
  };

  // Start review
  const handleOpenReview = (sub) => {
    setReviewingSubmission(sub);
    setMarks(sub.marks !== null && sub.marks !== undefined ? String(sub.marks) : '');
    setFeedback(sub.faculty_feedback || '');
  };

  // Submit review
  const handleSaveReview = async (e) => {
    e.preventDefault();
    try {
      setSavingReview(true);
      setError(null);

      const res = await api.put(
        `/assignments/submissions/${reviewingSubmission.submission_id}/review`,
        {
          marks: marks ? Number(marks) : null,
          faculty_feedback: feedback.trim()
        }
      );

      if (res.success) {
        setSuccess('Submission graded and feedback saved.');
        setReviewingSubmission(null);
        // Refresh submissions
        if (selectedAssignment) {
          handleViewSubmissions(selectedAssignment);
        }
        fetchData();
      }
    } catch (err) {
      setError(err.message || 'Failed to review submission.');
    } finally {
      setSavingReview(false);
    }
  };

  if (loading) return <Loading message="Loading faculty coursework portal..." />;

  const columns = [
    {
      header: 'Title',
      accessor: 'title',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{row.title}</div>
          <small style={{ color: 'var(--text-muted)' }}>{row.subject_code} - {row.subject_name}</small>
        </div>
      )
    },
    {
      header: 'Department',
      accessor: 'department_name'
    },
    {
      header: 'Due Date',
      accessor: 'due_date',
      render: (row) => new Date(row.due_date).toLocaleString()
    },
    {
      header: 'Submissions',
      render: (row) => (
        <span className="badge badge-info">
          {row.submission_count} Submitted ({row.reviewed_count} graded)
        </span>
      )
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (row) => (
        <span className={`badge ${row.status === 'Active' ? 'badge-success' : 'badge-secondary'}`}>
          {row.status}
        </span>
      )
    },
    {
      header: 'Actions',
      render: (row) => (
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => handleViewSubmissions(row)}
        >
          <Eye size={15} /> Submissions ({row.submission_count})
        </button>
      )
    }
  ];

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="page-header-title">
          <h1>Assignment & Coursework Management</h1>
          <p>Create curriculum problem sets, inspect student deliverables, and submit graded feedback.</p>
        </div>

        <button
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          <PlusCircle size={18} /> New Assignment
        </button>
      </div>

      {success && <div className="alert alert-success"><CheckCircle size={18} /> {success}</div>}
      {error && <div className="alert alert-error"><AlertCircle size={18} /> {error}</div>}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Created Assignments ({assignments.length})</h2>
        </div>
        <DataTable
          columns={columns}
          data={assignments}
          searchPlaceholder="Search assignment title or subject..."
          emptyMessage="No assignments created yet. Click 'New Assignment' to publish coursework."
        />
      </div>

      {/* Create Assignment Modal */}
      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                Publish New Coursework Assignment
              </h3>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setShowCreateModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateAssignment}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Subject</label>
                  <select
                    className="form-control"
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                    required
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.subject_code} - {s.subject_name} (Sem {s.semester})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Assignment Title</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Relational Normalization & BCNF Analysis"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Instructions & Problem Statement</label>
                  <textarea
                    className="form-control"
                    rows={4}
                    placeholder="Detailed requirements, rubric, and submission format..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Submission Deadline</label>
                  <input
                    type="datetime-local"
                    className="form-control"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={creating}
                >
                  {creating ? 'Publishing...' : 'Publish Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Submissions Review Modal */}
      {selectedAssignment && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 840 }}>
            <div className="modal-header">
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                  Submissions: {selectedAssignment.title}
                </h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {selectedAssignment.subject_code} • {submissions.length} total student submissions
                </span>
              </div>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setSelectedAssignment(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              {loadingSubmissions ? (
                <Loading message="Loading student submissions..." />
              ) : submissions.length === 0 ? (
                <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                  No student has submitted this assignment yet.
                </p>
              ) : (
                <div className="table-responsive">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Submission Date</th>
                        <th>Attached File</th>
                        <th>Grade</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {submissions.map((sub) => (
                        <tr key={sub.submission_id}>
                          <td>
                            <strong>{sub.student_name}</strong>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{sub.student_roll_number}</div>
                          </td>
                          <td style={{ fontSize: '0.825rem' }}>
                            {new Date(sub.submission_date).toLocaleString()}
                          </td>
                          <td>
                            {sub.file_path ? (
                              <a
                                href={sub.file_path.startsWith('http') ? sub.file_path : `/${sub.file_path}`}
                                target="_blank"
                                rel="noreferrer"
                                className="badge badge-info"
                                style={{ gap: '0.3rem' }}
                              >
                                <ExternalLink size={12} /> {sub.file_name || 'Download File'}
                              </a>
                            ) : (
                              'No file'
                            )}
                          </td>
                          <td>
                            {sub.marks !== null && sub.marks !== undefined ? (
                              <span style={{ fontWeight: 700, color: 'var(--success)' }}>
                                {sub.marks}/100
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td>
                            <span className={`badge ${sub.status === 'Reviewed' ? 'badge-success' : 'badge-warning'}`}>
                              {sub.status}
                            </span>
                          </td>
                          <td>
                            <button
                              className="btn btn-primary btn-sm"
                              onClick={() => handleOpenReview(sub)}
                            >
                              {sub.status === 'Reviewed' ? 'Edit Grade' : 'Grade'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setSelectedAssignment(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Grade / Feedback Modal */}
      {reviewingSubmission && (
        <div className="modal-overlay" style={{ zIndex: 110 }}>
          <div className="modal-content">
            <div className="modal-header">
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                Grade Submission: {reviewingSubmission.student_name}
              </h3>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setReviewingSubmission(null)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveReview}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Marks / Score (out of 100)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    className="form-control"
                    placeholder="e.g. 95"
                    value={marks}
                    onChange={(e) => setMarks(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Faculty Feedback & Comments</label>
                  <textarea
                    className="form-control"
                    rows={4}
                    placeholder="Provide constructive assessment comments for the student..."
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setReviewingSubmission(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={savingReview}
                >
                  <Save size={16} />
                  {savingReview ? 'Saving Grade...' : 'Submit Evaluation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageAssignments;
