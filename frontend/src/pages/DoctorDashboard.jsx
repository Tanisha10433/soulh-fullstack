import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api';

export default function DoctorDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [status, setStatus] = useState(null); // null means no submission found, or we hold the object
  const [loading, setLoading] = useState(true);
  
  const [regNo, setRegNo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    if (user.role !== 'DOCTOR') { navigate('/dashboard'); return; }
    loadStatus();
  }, [user]);

  const loadStatus = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/doctor/status');
      setStatus(data); // object with status field (PENDING, APPROVED, REJECTED)
    } catch (error) {
      if (error.response?.status === 404) {
        setStatus(null); // Not submitted yet
      }
    } finally {
      setLoading(false);
    }
  };

  const submitVerification = async (e) => {
    e.preventDefault();
    if (!regNo.trim()) return;
    setSubmitting(true);
    try {
      await api.post('/api/doctor/verify', { registrationNumber: regNo });
      await loadStatus(); // refresh status
      setRegNo('');
    } catch (err) {
      alert('Submission failed: ' + (err.response?.data?.message || 'Try again'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return null;

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="orb w-[500px] h-[500px] top-0 right-[-100px]" style={{ background: 'rgba(13,107,94,0.12)' }} />
      <div className="orb w-[400px] h-[400px] bottom-0 left-0" style={{ background: 'rgba(232,119,106,0.08)' }} />

      <div className="relative z-10 max-w-2xl mx-auto px-6 py-10 space-y-6">

        {/* Header */}
        <div className="glass p-7">
          <div className="flex items-center gap-4 mb-5">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl" style={{ background: 'linear-gradient(135deg,#0d6b5e,#0f8b7a)' }}>👨‍⚕️</div>
            <div>
              <h1 className="text-2xl font-black" style={{ color: '#1a3530' }}>Doctor Portal</h1>
              <p className="text-sm" style={{ color: '#8aada5' }}>Dr. {user?.name}</p>
            </div>
            <div className="ml-auto">
               {user?.verified ? (
                 <span className="badge badge-teal">✓ Verified Doctor</span>
               ) : (
                 <span className="badge badge-coral">Unverified</span>
               )}
            </div>
          </div>
        </div>

        {/* Status Box */}
        <div className="glass p-7 space-y-5">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl" style={{ background: 'rgba(13,107,94,0.1)' }}>📋</div>
             <div>
               <h2 className="text-xl font-bold" style={{ color: '#1a3530' }}>Verification Status</h2>
               <p className="text-xs" style={{ color: '#8aada5' }}>Your medical credential review status</p>
             </div>
          </div>

          {!status || status.status === 'REJECTED' ? (
             <>
               {status?.status === 'REJECTED' && (
                 <div className="p-4 rounded-xl font-semibold mb-4" style={{ background: 'rgba(220,38,38,0.08)', color: '#dc2626', border: '1px solid rgba(220,38,38,0.2)' }}>
                   ✕ Your previous submission was rejected. Please submit a valid Registration Number.
                 </div>
               )}
               <p className="text-sm" style={{ color: '#4a7060' }}>Please enter your Medical Registration/License Number for admin verification.</p>
               <form onSubmit={submitVerification} className="flex gap-3">
                 <input id="doc-url-input" type="text" value={regNo}
                   onChange={e => setRegNo(e.target.value)}
                   placeholder="e.g. MCI-123456"
                   className="input-field flex-1" required />
                 <button id="submit-verify-btn" type="submit" disabled={submitting}
                   className="btn-primary flex-shrink-0 px-6" style={{ borderRadius: '12px' }}>
                   {submitting ? '...' : 'Submit'}
                 </button>
               </form>
             </>
          ) : status.status === 'PENDING' ? (
             <div className="flex items-center gap-3 px-5 py-6 rounded-xl font-semibold"
               style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)', color: '#b45309' }}>
               ⏳ Your License ({status.registrationNumber}) is under review. An admin will verify it shortly.
             </div>
          ) : status.status === 'APPROVED' ? (
             <div className="flex items-center gap-3 px-5 py-6 rounded-xl font-semibold"
               style={{ background: 'rgba(5,150,105,0.08)', border: '1px solid rgba(5,150,105,0.2)', color: '#047857' }}>
               ✅ Your License ({status.registrationNumber}) has been approved! You have the Verified badge.
             </div>
          ) : null}
        </div>

      </div>
    </div>
  );
}
