import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  User,
  Users,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Sparkles
} from 'lucide-react';
import api from '../../services/api';
import Loading from '../common/Loading';

const StudentEvents = () => {
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState([]);
  const [filter, setFilter] = useState('all'); // 'all' or 'registered'
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [processingId, setProcessingId] = useState(null);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const res = await api.get('/students/events');
      if (res.success) {
        setEvents(res.events || []);
      }
    } catch (err) {
      setError(err.message || 'Error fetching campus events.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleRegister = async (eventId) => {
    try {
      setProcessingId(eventId);
      setError(null);
      setSuccess(null);

      const res = await api.post(`/students/events/${eventId}/register`);
      if (res.success) {
        setSuccess('Successfully registered for the event!');
        await fetchEvents();
      }
    } catch (err) {
      setError(err.message || 'Failed to register for event.');
    } finally {
      setProcessingId(null);
    }
  };

  const handleCancel = async (eventId) => {
    if (!window.confirm('Are you sure you want to cancel your registration?')) return;

    try {
      setProcessingId(eventId);
      setError(null);
      setSuccess(null);

      const res = await api.post(`/students/events/${eventId}/cancel`);
      if (res.success) {
        setSuccess('Event registration cancelled.');
        await fetchEvents();
      }
    } catch (err) {
      setError(err.message || 'Failed to cancel registration.');
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) return <Loading message="Loading college events..." />;

  const displayedEvents = events.filter((e) => {
    if (filter === 'registered') return e.is_registered;
    return true;
  });

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="page-header-title">
          <h1>College Events & Workshops</h1>
          <p>Explore hackathons, guest lectures, technical symposiums, and cultural fests.</p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className={`btn ${filter === 'all' ? 'btn-primary' : 'btn-secondary'} btn-sm`}
            onClick={() => setFilter('all')}
          >
            All Events ({events.length})
          </button>
          <button
            className={`btn ${filter === 'registered' ? 'btn-primary' : 'btn-secondary'} btn-sm`}
            onClick={() => setFilter('registered')}
          >
            My Registrations ({events.filter((e) => e.is_registered).length})
          </button>
        </div>
      </div>

      {success && <div className="alert alert-success"><CheckCircle2 size={18} /> {success}</div>}
      {error && <div className="alert alert-error"><AlertCircle size={18} /> {error}</div>}

      {displayedEvents.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3.5rem' }}>
          <Sparkles size={40} color="var(--primary)" style={{ margin: '0 auto 1rem' }} />
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>No Events Found</h3>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>
            {filter === 'registered'
              ? "You haven't registered for any events yet. Check out the available events!"
              : 'There are no active campus events scheduled right now.'}
          </p>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))',
          gap: '1.5rem'
        }}>
          {displayedEvents.map((evt) => {
            const isFull = evt.registered_count >= evt.maximum_participants;
            const isPast = new Date(evt.event_date) < new Date();

            return (
              <div
                key={evt.id}
                className="card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  borderTop: evt.is_registered ? '4px solid var(--primary)' : '1px solid var(--border-color)'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                    <span className="badge badge-purple">
                      {evt.department_name || 'Campus Wide'}
                    </span>
                    {evt.is_registered ? (
                      <span className="badge badge-success">
                        <CheckCircle2 size={13} /> Registered
                      </span>
                    ) : isFull ? (
                      <span className="badge badge-danger">Capacity Full</span>
                    ) : (
                      <span className="badge badge-info">
                        {evt.spots_left} seats left
                      </span>
                    )}
                  </div>

                  <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-main)' }}>
                    {evt.title}
                  </h3>

                  <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '1.25rem' }}>
                    {evt.description}
                  </p>

                  <div style={{
                    background: '#f8fafc',
                    padding: '0.85rem',
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                    fontSize: '0.825rem',
                    marginBottom: '1.25rem'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Calendar size={16} color="var(--primary)" />
                      <span>{new Date(evt.event_date).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Clock size={16} color="var(--primary)" />
                      <span>{evt.event_time}</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <MapPin size={16} color="var(--primary)" />
                      <span>{evt.venue}</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <User size={16} color="var(--primary)" />
                      <span>Organizer: {evt.organizer_name}</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Users size={16} color="var(--primary)" />
                      <span>Registered: {evt.registered_count} / {evt.maximum_participants}</span>
                    </div>
                  </div>
                </div>

                <div>
                  {evt.is_registered ? (
                    <button
                      className="btn btn-outline-danger"
                      style={{ width: '100%' }}
                      disabled={processingId === evt.id}
                      onClick={() => handleCancel(evt.id)}
                    >
                      <XCircle size={16} />
                      {processingId === evt.id ? 'Cancelling...' : 'Cancel Registration'}
                    </button>
                  ) : (
                    <button
                      className="btn btn-primary"
                      style={{ width: '100%' }}
                      disabled={isFull || isPast || processingId === evt.id}
                      onClick={() => handleRegister(evt.id)}
                    >
                      <CheckCircle2 size={16} />
                      {processingId === evt.id ? 'Registering...' : isFull ? 'Event Full' : 'Register Now'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default StudentEvents;
