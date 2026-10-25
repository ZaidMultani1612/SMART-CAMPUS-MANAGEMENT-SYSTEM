import React, { useState, useEffect } from 'react';
import { User, Phone, Mail, Building, BookOpen, ShieldCheck, Check, AlertCircle } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Loading from '../common/Loading';

const FacultyProfile = () => {
  const { updateUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [phone, setPhone] = useState('');
  const [avatar, setAvatar] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const res = await api.get('/faculty/profile');
        if (res.success && res.profile) {
          setProfile(res.profile);
          setPhone(res.profile.phone || '');
          setAvatar(res.profile.avatar || '');
        }
      } catch (err) {
        setError(err.message || 'Failed to load faculty profile.');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      setMessage(null);

      const res = await api.put('/faculty/profile', { phone, avatar });
      if (res.success) {
        setMessage('Profile updated successfully.');
        setProfile((prev) => ({ ...prev, phone: res.profile.phone, avatar: res.profile.avatar }));
        updateUser({ phone: res.profile.phone, avatar: res.profile.avatar });
      }
    } catch (err) {
      setError(err.message || 'Error updating profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading message="Loading faculty record..." />;

  const assignedSubjects = profile?.assigned_subjects || [];

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div className="page-header-title">
          <h1>Faculty Profile & Credentials</h1>
          <p>Official faculty profile and teaching portfolio.</p>
        </div>
      </div>

      {message && <div className="alert alert-success"><Check size={18} /> {message}</div>}
      {error && <div className="alert alert-error"><AlertCircle size={18} /> {error}</div>}

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '2rem'
      }}>
        {/* Left: Identity & Teaching Portfolio */}
        <div className="card" style={{ height: 'fit-content' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '1rem 0' }}>
            <div
              className="nav-user-avatar"
              style={{
                width: 90,
                height: 90,
                fontSize: '2rem',
                marginBottom: '1rem',
                border: '4px solid white',
                boxShadow: 'var(--shadow-md)',
                background: 'linear-gradient(135deg, #4f46e5, #9333ea)'
              }}
            >
              {avatar ? (
                <img
                  src={avatar}
                  alt={profile?.full_name}
                  style={{ width: '100%', height: '100%', borderRadius: '50%' }}
                  onError={(e) => { e.target.style.display = 'none'; }}
                />
              ) : (
                profile?.full_name ? profile.full_name.charAt(0).toUpperCase() : 'F'
              )}
            </div>

            <h2 style={{ fontSize: '1.3rem', fontWeight: 700 }}>{profile?.full_name}</h2>
            <span className="badge badge-purple" style={{ marginTop: '0.4rem', textTransform: 'uppercase' }}>
              Faculty Member
            </span>

            <div style={{
              width: '100%',
              marginTop: '1.5rem',
              paddingTop: '1.25rem',
              borderTop: '1px solid var(--border-light)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.85rem',
              textAlign: 'left',
              fontSize: '0.875rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <ShieldCheck size={18} color="var(--primary)" />
                <div>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Faculty ID (Official)</span>
                  <p style={{ fontWeight: 600 }}>{profile?.faculty_id || 'FAC-001'}</p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <Building size={18} color="var(--primary)" />
                <div>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Department</span>
                  <p style={{ fontWeight: 600 }}>{profile?.department_name || 'Engineering'}</p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <Mail size={18} color="var(--primary)" />
                <div>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Institutional Email</span>
                  <p style={{ fontWeight: 600 }}>{profile?.email}</p>
                </div>
              </div>
            </div>

            {/* Assigned Subjects section */}
            <div style={{
              width: '100%',
              marginTop: '1.5rem',
              textAlign: 'left'
            }}>
              <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.75rem', textTransform: 'uppercase' }}>
                Assigned Subjects ({assignedSubjects.length})
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {assignedSubjects.map((s) => (
                  <div
                    key={s.id}
                    style={{
                      background: '#f8fafc',
                      padding: '0.65rem 0.85rem',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.825rem'
                    }}
                  >
                    <strong>{s.subject_code}</strong>: {s.subject_name} (Sem {s.semester})
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Editable Contact Form */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <User size={20} color="var(--primary)" /> Update Contact Information
            </h2>
          </div>

          <form onSubmit={handleUpdate}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                type="text"
                className="form-control"
                value={profile?.full_name || ''}
                disabled
                style={{ backgroundColor: '#f1f5f9', cursor: 'not-allowed' }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Faculty Contact Phone</label>
              <input
                type="text"
                className="form-control"
                placeholder="+1 (555) 234-5678"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              <small style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                Displayed to department head and academic dean.
              </small>
            </div>

            <div className="form-group">
              <label className="form-label">Avatar Photo URL</label>
              <input
                type="url"
                className="form-control"
                placeholder="https://images.unsplash.com/..."
                value={avatar}
                onChange={(e) => setAvatar(e.target.value)}
              />
            </div>

            <div style={{ marginTop: '1.75rem' }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Update Faculty Profile'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default FacultyProfile;
