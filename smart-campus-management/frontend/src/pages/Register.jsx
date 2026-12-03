import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { GraduationCap, ArrowRight, AlertCircle, CheckCircle, ShieldCheck } from 'lucide-react';
import api from '../services/api';
import authService from '../services/authService';

const Register = () => {
  const navigate = useNavigate();

  const [departments, setDepartments] = useState([]);
  const [role, setRole] = useState('student'); // 'student' or 'faculty'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [studentId, setStudentId] = useState('');
  const [facultyId, setFacultyId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [semester, setSemester] = useState('1');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const res = await api.get('/departments');
        if (res.success && res.departments.length > 0) {
          setDepartments(res.departments);
          setDepartmentId(res.departments[0].id);
        }
      } catch (err) {
        console.error('Error loading departments:', err);
      }
    };

    fetchDepartments();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Client-side validations
    if (!fullName.trim() || !email.trim() || !password || !confirmPassword) {
      setError('Please fill in all required fields.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Please provide a valid email format.');
      return;
    }

    if (password.length < 6) {
      setError('Password must contain at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    if (role === 'student' && !studentId.trim()) {
      setError('Student ID is required for student registration.');
      return;
    }

    if (role === 'faculty' && !facultyId.trim()) {
      setError('Faculty ID is required for faculty registration.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setSuccess(null);

      const payload = {
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        role,
        department_id: departmentId ? parseInt(departmentId, 10) : null,
        student_id: role === 'student' ? studentId.trim() : null,
        faculty_id: role === 'faculty' ? facultyId.trim() : null,
        semester: role === 'student' ? parseInt(semester, 10) : null,
        password,
        confirmPassword
      };

      const res = await authService.register(payload);
      if (res.success) {
        setSuccess('Registration successful! Redirecting to login portal...');
        setTimeout(() => {
          navigate('/login');
        }, 1500);
      }
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2.5rem 1rem',
      background: 'linear-gradient(135deg, #f8fafc 0%, #eef2ff 100%)'
    }}>
      <div style={{
        maxWidth: 580,
        width: '100%',
        background: 'white',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-xl)',
        padding: '2.5rem',
        boxShadow: 'var(--shadow-xl)'
      }}>
        {/* Brand Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div
            className="navbar-brand-icon"
            style={{ width: 48, height: 48, margin: '0 auto 1rem', cursor: 'pointer' }}
            onClick={() => navigate('/')}
          >
            <GraduationCap size={28} />
          </div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
            Create Your Smart Campus Account
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.35rem' }}>
            Register as an enrolled Student or Faculty Member
          </p>
        </div>

        {error && (
          <div className="alert alert-error">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="alert alert-success">
            <CheckCircle size={18} />
            <span>{success}</span>
          </div>
        )}

        {/* Role Selector Tabs */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '0.5rem',
          background: '#f1f5f9',
          padding: '0.35rem',
          borderRadius: 'var(--radius-lg)',
          marginBottom: '1.75rem'
        }}>
          <button
            type="button"
            className={`btn btn-sm ${role === 'student' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setRole('student')}
            style={{ border: 'none' }}
          >
            Student Account
          </button>
          <button
            type="button"
            className={`btn btn-sm ${role === 'faculty' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setRole('faculty')}
            style={{ border: 'none' }}
          >
            Faculty Account
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Full Legal Name</label>
            <input
              type="text"
              className="form-control"
              placeholder={role === 'student' ? 'e.g. Alex Johnson' : 'e.g. Dr. Sarah Mitchell'}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">University Email</label>
              <input
                type="email"
                className="form-control"
                placeholder="user@smartcampus.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input
                type="text"
                className="form-control"
                placeholder="+1 (555) 000-0000"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>

          <div className="form-row">
            {role === 'student' ? (
              <>
                <div className="form-group">
                  <label className="form-label">Student ID / Roll No</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. STU2024018"
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Semester</label>
                  <select
                    className="form-control"
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    required
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                      <option key={s} value={s}>Semester {s}</option>
                    ))}
                  </select>
                </div>
              </>
            ) : (
              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <label className="form-label">Faculty ID</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. FAC-CS-009"
                  value={facultyId}
                  onChange={(e) => setFacultyId(e.target.value)}
                  required
                />
              </div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Department</label>
            <select
              className="form-control"
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              required
              style={{ color: '#0f172a', backgroundColor: '#ffffff' }}
            >
              {departments.length === 0 && (
                <option value="">Loading departments...</option>
              )}
              {departments.map((d) => (
                <option
                  key={d.id}
                  value={d.id}
                  style={{ color: '#0f172a', backgroundColor: '#ffffff' }}
                >
                  {d.department_name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                type="password"
                className="form-control"
                placeholder="Min 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <input
                type="password"
                className="form-control"
                placeholder="Repeat password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', padding: '0.75rem', fontSize: '0.95rem', marginTop: '0.75rem' }}
            disabled={loading}
          >
            {loading ? 'Creating Account...' : 'Complete Registration'} <ArrowRight size={17} />
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
          Already have a campus account?{' '}
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            Sign In here
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Register;