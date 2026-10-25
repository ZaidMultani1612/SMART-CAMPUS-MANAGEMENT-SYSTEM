import React, { useState, useEffect } from 'react';
import { Megaphone, Calendar, User, Building, AlertCircle, Filter } from 'lucide-react';
import api from '../../services/api';
import Loading from '../common/Loading';

const StudentAnnouncements = () => {
  const [loading, setLoading] = useState(true);
  const [announcements, setAnnouncements] = useState([]);
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchAnnouncements = async () => {
      try {
        setLoading(true);
        const res = await api.get('/students/announcements');
        if (res.success) {
          setAnnouncements(res.announcements || []);
        }
      } catch (err) {
        setError(err.message || 'Failed to fetch announcements.');
      } finally {
        setLoading(false);
      }
    };

    fetchAnnouncements();
  }, []);

  if (loading) return <Loading message="Loading college circulars & notices..." />;
  if (error) return <div className="alert alert-error">{error}</div>;

  const filtered = announcements.filter((a) => {
    if (priorityFilter === 'All') return true;
    return a.priority === priorityFilter;
  });

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="page-header-title">
          <h1>Official Campus Announcements</h1>
          <p>Read authenticated circulars from the administration and faculty departments.</p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Filter size={16} color="var(--text-muted)" />
          {['All', 'Urgent', 'Important', 'Normal'].map((p) => (
            <button
              key={p}
              className={`btn btn-sm ${priorityFilter === p ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setPriorityFilter(p)}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3.5rem' }}>
          <Megaphone size={40} color="var(--primary)" style={{ margin: '0 auto 1rem' }} />
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>No Announcements Found</h3>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>
            No notices match the selected filter.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {filtered.map((ann) => (
            <div
              key={ann.id}
              className="card"
              style={{
                borderLeft: `5px solid ${
                  ann.priority === 'Urgent'
                    ? '#ef4444'
                    : ann.priority === 'Important'
                    ? '#f59e0b'
                    : '#4f46e5'
                }`,
                marginBottom: 0
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span className={`badge ${
                    ann.priority === 'Urgent'
                      ? 'badge-danger'
                      : ann.priority === 'Important'
                      ? 'badge-warning'
                      : 'badge-info'
                  }`}>
                    {ann.priority} Notice
                  </span>
                  {ann.department_name && (
                    <span className="badge badge-purple">
                      {ann.department_name}
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.825rem' }}>
                  <Calendar size={15} />
                  <span>{new Date(ann.published_at).toLocaleString()}</span>
                </div>
              </div>

              <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--text-main)' }}>
                {ann.title}
              </h2>

              <p style={{ fontSize: '0.925rem', color: 'var(--text-muted)', lineHeight: 1.7, whiteSpace: 'pre-line' }}>
                {ann.description}
              </p>

              <div style={{
                marginTop: '1.25rem',
                paddingTop: '0.75rem',
                borderTop: '1px solid var(--border-light)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.825rem',
                color: 'var(--text-light)'
              }}>
                <User size={15} />
                <span>
                  Issued by <strong>{ann.author_name}</strong> ({ann.author_role?.toUpperCase()})
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default StudentAnnouncements;
