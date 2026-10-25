import React, { useState, useEffect } from 'react';
import {
  Calendar,
  PlusCircle,
  Edit,
  Trash2,
  Users,
  Clock,
  MapPin,
  CheckCircle,
  AlertCircle,
  X,
  Save,
  Eye
} from 'lucide-react';
import api from '../../services/api';
import Loading from '../common/Loading';
import DataTable from '../common/DataTable';

const ManageEvents = () => {
  const [events, setEvents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Create / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState('');
  const [venue, setVenue] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [maxParticipants, setMaxParticipants] = useState('100');
  const [submitting, setSubmitting] = useState(false);

  // Registrations inspection modal
  const [selectedEventForReg, setSelectedEventForReg] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [loadingReg, setLoadingReg] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [evtRes, deptRes] = await Promise.all([
        api.get('/events'),
        api.get('/departments')
      ]);

      if (evtRes.success) setEvents(evtRes.events || []);
      if (deptRes.success) setDepartments(deptRes.departments || []);
    } catch (err) {
      setError(err.message || 'Error loading events data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenAdd = () => {
    setEditingEvent(null);
    setTitle('');
    setDescription('');
    setEventDate(new Date(Date.now() + 86400000 * 7).toISOString().split('T')[0]);
    setEventTime('10:00:00');
    setVenue('');
    setDepartmentId('');
    setMaxParticipants('100');
    setModalOpen(true);
  };

  const handleOpenEdit = (evt) => {
    setEditingEvent(evt);
    setTitle(evt.title);
    setDescription(evt.description || '');
    setEventDate(evt.event_date ? evt.event_date.split('T')[0] : '');
    setEventTime(evt.event_time || '10:00:00');
    setVenue(evt.venue);
    setDepartmentId(evt.department_id || '');
    setMaxParticipants(String(evt.maximum_participants || 100));
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !eventDate || !eventTime || !venue.trim()) {
      setError('Title, date, time, and venue are required.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      setSuccess(null);

      const payload = {
        title: title.trim(),
        description: description.trim(),
        event_date: eventDate,
        event_time: eventTime,
        venue: venue.trim(),
        department_id: departmentId ? parseInt(departmentId, 10) : null,
        maximum_participants: parseInt(maxParticipants, 10) || 100
      };

      if (editingEvent) {
        const res = await api.put(`/events/${editingEvent.id}`, payload);
        if (res.success) setSuccess('Event updated successfully.');
      } else {
        const res = await api.post('/events', payload);
        if (res.success) setSuccess('New campus event created.');
      }

      setModalOpen(false);
      fetchData();
    } catch (err) {
      setError(err.message || 'Failed to save event.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (evt) => {
    if (!window.confirm(`Are you sure you want to delete event "${evt.title}"?`)) return;

    try {
      setError(null);
      const res = await api.delete(`/events/${evt.id}`);
      if (res.success) {
        setSuccess('Event deleted.');
        fetchData();
      }
    } catch (err) {
      setError(err.message || 'Error deleting event.');
    }
  };

  const handleViewRegistrations = async (evt) => {
    try {
      setSelectedEventForReg(evt);
      setLoadingReg(true);
      const res = await api.get(`/events/${evt.id}/registrations`);
      if (res.success) {
        setRegistrations(res.registrations || []);
      }
    } catch (err) {
      setError(err.message || 'Error loading event registrations.');
    } finally {
      setLoadingReg(false);
    }
  };

  if (loading) return <Loading message="Loading event calendar..." />;

  const columns = [
    {
      header: 'Event Title',
      accessor: 'title',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{row.title}</div>
          <small style={{ color: 'var(--text-muted)' }}>{row.department_name || 'Campus Wide'}</small>
        </div>
      )
    },
    {
      header: 'Date & Time',
      render: (row) => (
        <div>
          <div>{new Date(row.event_date).toLocaleDateString()}</div>
          <small style={{ color: 'var(--text-muted)' }}>{row.event_time}</small>
        </div>
      )
    },
    {
      header: 'Venue',
      accessor: 'venue'
    },
    {
      header: 'Capacity & Registrations',
      render: (row) => (
        <span className="badge badge-info">
          {row.registered_count} / {row.maximum_participants} enrolled
        </span>
      )
    },
    {
      header: 'Actions',
      render: (row) => (
        <div style={{ display: 'flex', gap: '0.4rem' }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => handleViewRegistrations(row)}
            title="View registered students"
          >
            <Eye size={14} />
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => handleOpenEdit(row)}
            title="Edit event"
          >
            <Edit size={14} />
          </button>
          <button
            className="btn btn-outline-danger btn-sm"
            onClick={() => handleDelete(row)}
            title="Delete event"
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
          <h1>Event & Symposium Management</h1>
          <p>Organize university competitions, guest lectures, and manage student registrations.</p>
        </div>

        <button className="btn btn-primary" onClick={handleOpenAdd}>
          <PlusCircle size={18} /> Create Event
        </button>
      </div>

      {success && <div className="alert alert-success"><CheckCircle size={18} /> {success}</div>}
      {error && <div className="alert alert-error"><AlertCircle size={18} /> {error}</div>}

      <div className="card">
        <DataTable
          columns={columns}
          data={events}
          searchPlaceholder="Search event title, venue, or department..."
          emptyMessage="No campus events scheduled."
        />
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                {editingEvent ? 'Edit College Event' : 'Schedule New Event'}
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
                  <label className="form-label">Event Title</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Annual Smart Hackathon 2026"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    placeholder="Event objectives, target participants, and agenda..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Event Date</label>
                    <input
                      type="date"
                      className="form-control"
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Event Time</label>
                    <input
                      type="time"
                      className="form-control"
                      value={eventTime}
                      onChange={(e) => setEventTime(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Campus Venue</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Auditorium Hall B"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Hosting Department</label>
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
                    <label className="form-label">Maximum Participant Capacity</label>
                    <input
                      type="number"
                      min="1"
                      className="form-control"
                      value={maxParticipants}
                      onChange={(e) => setMaxParticipants(e.target.value)}
                      required
                    />
                  </div>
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
                  {submitting ? 'Saving...' : editingEvent ? 'Update Event' : 'Create Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Registrations List Modal */}
      {selectedEventForReg && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 750 }}>
            <div className="modal-header">
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                  Event Registrations: {selectedEventForReg.title}
                </h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {registrations.length} students currently registered
                </span>
              </div>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setSelectedEventForReg(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              {loadingReg ? (
                <Loading message="Fetching registered students..." />
              ) : registrations.length === 0 ? (
                <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                  No students have registered for this event yet.
                </p>
              ) : (
                <div className="table-responsive">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Roll Number</th>
                        <th>Student Name</th>
                        <th>Email</th>
                        <th>Department</th>
                        <th>Registered On</th>
                      </tr>
                    </thead>
                    <tbody>
                      {registrations.map((r) => (
                        <tr key={r.registration_id}>
                          <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{r.roll_number}</td>
                          <td style={{ fontWeight: 600 }}>{r.full_name}</td>
                          <td>{r.email}</td>
                          <td>{r.department_name}</td>
                          <td style={{ fontSize: '0.8rem' }}>
                            {new Date(r.registration_date).toLocaleString()}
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
                onClick={() => setSelectedEventForReg(null)}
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

export default ManageEvents;
