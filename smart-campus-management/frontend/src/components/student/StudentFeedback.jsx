import React, { useState, useEffect } from 'react';
import { MessageSquare, Star, Send, CheckCircle2, AlertCircle, Clock } from 'lucide-react';
import api from '../../services/api';
import Loading from '../common/Loading';

const StudentFeedback = () => {
  const [feedbackList, setFeedbackList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [category, setCategory] = useState('Faculty');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [rating, setRating] = useState(5);
  const [success, setSuccess] = useState(null);
  const [error, setError] = useState(null);

  const fetchMyFeedback = async () => {
    try {
      setLoading(true);
      const res = await api.get('/students/feedback');
      if (res.success) {
        setFeedbackList(res.feedback || []);
      }
    } catch (err) {
      setError(err.message || 'Error fetching feedback list.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyFeedback();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) {
      setError('Please provide both subject and detailed description.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      setSuccess(null);

      const res = await api.post('/students/feedback', {
        category,
        subject: subject.trim(),
        description: description.trim(),
        rating: Number(rating)
      });

      if (res.success) {
        setSuccess('Feedback registered in MongoDB system. Thank you for your feedback!');
        setSubject('');
        setDescription('');
        setRating(5);
        fetchMyFeedback();
      }
    } catch (err) {
      setError(err.message || 'Error submitting feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loading message="Loading feedback logs..." />;

  const categories = [
    'Faculty',
    'College events',
    'Campus facilities',
    'General college activities'
  ];

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="page-header-title">
          <h1>Campus Feedback & Suggestions</h1>
          <p>Submit constructive feedback securely stored in our flexible MongoDB document database.</p>
        </div>
      </div>

      {success && <div className="alert alert-success"><CheckCircle2 size={18} /> {success}</div>}
      {error && <div className="alert alert-error"><AlertCircle size={18} /> {error}</div>}

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '2rem'
      }}>
        {/* Feedback Submission Form */}
        <div className="card" style={{ height: 'fit-content' }}>
          <div className="card-header">
            <h2 className="card-title">
              <MessageSquare size={20} color="var(--primary)" /> Submit Feedback
            </h2>
            <span className="badge badge-purple">MongoDB Powered</span>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Feedback Category</label>
              <select
                className="form-control"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Subject / Topic</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. Lab equipment upgrade or Course delivery"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Detailed Feedback Description</label>
              <textarea
                className="form-control"
                rows={4}
                placeholder="Describe your suggestion or observations..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Rating</label>
              <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setRating(num)}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: 2
                    }}
                  >
                    <Star
                      size={28}
                      fill={num <= rating ? '#f59e0b' : 'none'}
                      color={num <= rating ? '#f59e0b' : '#cbd5e1'}
                    />
                  </button>
                ))}
                <span style={{ marginLeft: '0.5rem', fontWeight: 700, color: '#f59e0b' }}>
                  {rating} / 5 Stars
                </span>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '0.5rem' }}
              disabled={submitting}
            >
              <Send size={16} />
              {submitting ? 'Submitting...' : 'Submit Feedback'}
            </button>
          </form>
        </div>

        {/* List of previously submitted feedback */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Clock size={20} color="var(--secondary)" /> My Feedback History
            </h2>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              {feedbackList.length} total submitted
            </span>
          </div>

          {feedbackList.length === 0 ? (
            <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '3rem 1rem' }}>
              You have not submitted any feedback yet. Your thoughts help improve campus facilities!
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {feedbackList.map((item) => (
                <div
                  key={item._id || item.id}
                  style={{
                    padding: '1rem',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    background: '#ffffff'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <span className="badge badge-info">{item.category}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          size={14}
                          fill={i < item.rating ? '#f59e0b' : 'none'}
                          color={i < item.rating ? '#f59e0b' : '#cbd5e1'}
                        />
                      ))}
                    </div>
                  </div>

                  <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                    {item.subject}
                  </h3>

                  <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                    {item.description}
                  </p>

                  <span style={{ fontSize: '0.75rem', color: 'var(--text-light)', display: 'block', marginTop: '0.75rem' }}>
                    Submitted on {new Date(item.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentFeedback;
