import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../api';

export default function DoctorDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  
  const [stats, setStats] = useState({ totalPatients: 0, pendingRequests: 0, approvedUsers: 0 });
  const [pendingPatients, setPendingPatients] = useState([]);
  const [historyPatients, setHistoryPatients] = useState([]);
  
  const [actionLoading, setActionLoading] = useState({});
  const [activeTab, setActiveTab] = useState('PENDING'); // PENDING or HISTORY
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPatient, setSelectedPatient] = useState(null); // For Modal

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    if (user.role !== 'DOCTOR') { navigate('/dashboard'); return; }
    loadData();
  }, [user]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [pendingRes, historyRes, statsRes] = await Promise.all([
        api.get('/api/doctor/patient-verifications'),
        api.get('/api/doctor/patient-history'),
        api.get('/api/doctor/dashboard-stats')
      ]);
      setPendingPatients(pendingRes.data);
      setHistoryPatients(historyRes.data);
      setStats(statsRes.data);
    } catch (error) {
      console.error(error);
      addToast('Failed to load dashboard data.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (id, action, e) => {
    if (e) e.stopPropagation(); // prevent modal opening
    
    if (action === 'REJECT') {
      const confirm = window.confirm('Are you absolutely sure you want to reject this patient?');
      if (!confirm) return;
    }

    setActionLoading(prev => ({ ...prev, [id]: true }));
    try {
      await api.patch(`/api/doctor/verify-patient/${id}`, { action });
      addToast(`Patient ${action.toLowerCase()}ed successfully.`, 'success');
      loadData();
      if (selectedPatient?.id === id) setSelectedPatient(null);
    } catch (err) {
      addToast('Action failed. Note: you cannot verify yourself.', 'error');
    } finally {
      setActionLoading(prev => ({ ...prev, [id]: false }));
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
        <div className="animate-spin text-4xl" style={{ color: '#0d6b5e' }}>⏳</div>
      </div>
    );
  }

  const activeList = activeTab === 'PENDING' ? pendingPatients : historyPatients;
  const filteredList = activeList.filter(p => 
    p.patient?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.patient?.illnessCondition || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="orb w-[500px] h-[500px] top-0 right-[-100px]" style={{ background: 'rgba(13,107,94,0.12)' }} />
      <div className="orb w-[400px] h-[400px] bottom-0 left-0" style={{ background: 'rgba(232,119,106,0.08)' }} />

      <div className="relative z-10 max-w-5xl mx-auto px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-6">

        <div className="md:col-span-2 space-y-6">
          {/* Section 1: Overview */}
          <div className="glass p-7">
            <h2 className="text-xl font-bold mb-4" style={{ color: '#1a3530' }}>📊 Overview</h2>
            <div className="grid grid-cols-3 gap-4">
              {[
                { icon: '😷', label: 'Platform Patients',  value: stats.totalPatients,  color: '#0d6b5e' },
                { icon: '⏳', label: 'Pending Requests', value: stats.pendingRequests, color: '#f59e0b' },
                { icon: '✅', label: 'Verified Patients',  value: stats.approvedUsers, color: '#059669' },
              ].map(s => (
                <div key={s.label} className="text-center p-4 rounded-2xl"
                  style={{ background: 'rgba(13,107,94,0.06)', border: '1px solid rgba(13,107,94,0.1)' }}>
                  <p className="text-2xl mb-1">{s.icon}</p>
                  <p className="text-2xl font-black" style={{ color: s.color }}>{s.value}</p>
                  <p className="text-xs font-semibold uppercase tracking-widest mt-1" style={{ color: '#8aada5' }}>{s.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: Patient Verifications & History */}
          <div className="glass p-7">
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-5 gap-4">
              <h2 className="text-xl font-bold" style={{ color: '#1a3530' }}>📋 Verifications</h2>
              <div className="flex bg-white/50 rounded-lg p-1 border border-teal-100 shadow-sm">
                <button onClick={() => setActiveTab('PENDING')}
                  className={`px-4 py-1.5 text-sm font-semibold rounded-md transition ${activeTab === 'PENDING' ? 'bg-teal-700 text-white shadow-md' : 'text-teal-800'}`}>
                  Pending ({pendingPatients.length})
                </button>
                <button onClick={() => setActiveTab('HISTORY')}
                  className={`px-4 py-1.5 text-sm font-semibold rounded-md transition ${activeTab === 'HISTORY' ? 'bg-teal-700 text-white shadow-md' : 'text-teal-800'}`}>
                  History ({historyPatients.length})
                </button>
              </div>
            </div>

            <input 
              type="text" 
              placeholder="🔍 Search patients by name or illness..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field w-full mb-4" 
            />

            {filteredList.length === 0 ? (
              <div className="text-center py-10 opacity-70">
                <p className="text-4xl mb-2">🎉</p>
                <p className="font-semibold" style={{ color: '#1a3530' }}>No requests found!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredList.map(p => (
                  <div key={p.id} 
                    onClick={() => setSelectedPatient(p)}
                    className="p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer transition hover:-translate-y-0.5"
                    style={{ background: 'rgba(13,107,94,0.04)', border: '1px solid rgba(13,107,94,0.12)', boxShadow: '0 4px 6px rgba(0,0,0,0.02)' }}>
                    <div>
                      <p className="font-bold text-lg flex items-center gap-2" style={{ color: '#1a3530' }}>
                        {p.patient?.name}
                        {p.status === 'APPROVED' && <span className="badge badge-teal py-0.5 px-2 text-[10px]">VERIFIED</span>}
                        {p.status === 'REJECTED' && <span className="badge badge-coral py-0.5 px-2 text-[10px]">REJECTED</span>}
                      </p>
                      <p className="text-sm font-medium" style={{ color: '#0d6b5e' }}>Illness: {p.patient?.illnessCondition}</p>
                      <p className="text-xs mt-1" style={{ color: '#8aada5' }}>Submitted: {new Date(p.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div className="flex gap-2">
                       {p.status === 'PENDING' && (
                         <>
                           <button onClick={(e) => handleAction(p.id, 'APPROVE', e)} disabled={actionLoading[p.id]}
                             className="px-4 py-2 text-sm font-bold rounded-xl bg-teal-100 text-teal-800 border border-teal-200 hover:bg-teal-200">
                             {actionLoading[p.id] ? '...' : '✓ Approve'}
                           </button>
                           <button onClick={(e) => handleAction(p.id, 'REJECT', e)} disabled={actionLoading[p.id]}
                             className="px-4 py-2 text-sm font-bold rounded-xl bg-red-100 text-red-800 border border-red-200 hover:bg-red-200">
                             ✕ Reject
                           </button>
                         </>
                       )}
                       <button className="px-3 py-2 text-sm font-bold rounded-xl bg-white border border-teal-100 text-teal-700 hover:bg-teal-50">
                         View Details
                       </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          {/* Section 4: Doctor Profile */}
          <div className="glass p-7 text-center">
            <h2 className="text-xl font-bold mb-4 text-left" style={{ color: '#1a3530' }}>🧑‍⚕️ Doctor Profile</h2>
            <div className="w-20 h-20 mx-auto rounded-full flex items-center justify-center text-3xl mb-3 shadow-md"
              style={{ background: 'linear-gradient(135deg,#0d6b5e,#0f8b7a)', color: 'white' }}>
              {user?.name?.[0]}
            </div>
            <h3 className="font-black text-xl" style={{ color: '#1a3530' }}>Dr. {user?.name}</h3>
            {user?.verified ? (
              <span className="badge badge-teal mt-1 mb-4 inline-block relative group cursor-default">
                <span className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-[10px] px-2 py-1 rounded w-36 text-center pointer-events-none z-50">
                  Officially verified medical credentials by SoulH Admins
                </span>
                ✓ Verified
              </span>
            ) : (
              <span className="badge badge-coral mt-1 mb-4 inline-block">Unverified</span>
            )}
            
            <div className="text-left space-y-3 mt-2 text-sm bg-white/50 p-4 rounded-xl border border-teal-100">
              <p><strong style={{ color: '#0d6b5e' }}>Specialization:</strong> {user?.illnessCondition}</p>
              <p><strong style={{ color: '#0d6b5e' }}>Experience:</strong> {user?.experience || 0} Years</p>
              <p><strong style={{ color: '#0d6b5e' }}>Qualifications:</strong> {user?.qualification}</p>
              <p><strong style={{ color: '#0d6b5e' }}>Hospital:</strong> {user?.hospital}</p>
            </div>
            
            <button className="btn-ghost w-full py-2 mt-4 text-sm" onClick={() => navigate('/profile')}>
              Edit Profile
            </button>
          </div>
        </div>

      </div>

      {/* Patient Details Modal */}
      {selectedPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm transition-opacity"
             onClick={() => setSelectedPatient(null)}>
          <div className="glass p-0 overflow-hidden w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl relative"
               onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-teal-100 flex justify-between items-start bg-white/50">
               <div>
                  <h3 className="text-2xl font-black" style={{ color: '#1a3530' }}>{selectedPatient.patient?.name}</h3>
                  <p className="text-sm font-semibold" style={{ color: '#0d6b5e' }}>{selectedPatient.patient?.illnessCondition}</p>
               </div>
               <button onClick={() => setSelectedPatient(null)} className="w-8 h-8 flex items-center justify-center bg-gray-100 hover:bg-gray-200 rounded-full text-gray-700 font-bold">
                 ✕
               </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 bg-white/40 space-y-6">
               <div>
                 <h4 className="font-bold text-xs uppercase tracking-widest text-teal-800 mb-2">Patient Bio</h4>
                 <p className="text-sm p-4 bg-white rounded-xl border border-teal-100 shadow-sm leading-relaxed text-gray-700">
                   {selectedPatient.patient?.bio || "This patient hasn't provided a biography yet."}
                 </p>
               </div>

               <div>
                 <h4 className="font-bold text-xs uppercase tracking-widest text-teal-800 mb-2">Uploaded Proof Document</h4>
                 <div className="bg-gray-100 rounded-xl overflow-hidden border border-gray-200 shadow-inner flex items-center justify-center min-h-[300px]">
                   <img src={selectedPatient.proofUrl} alt="Medical Proof" className="max-w-full max-h-[500px] object-contain" />
                 </div>
               </div>
            </div>

            {selectedPatient.status === 'PENDING' && (
              <div className="p-4 bg-white border-t border-teal-100 flex gap-3 justify-end items-center">
                 <button onClick={() => handleAction(selectedPatient.id, 'REJECT')} disabled={actionLoading[selectedPatient.id]}
                    className="px-6 py-3 rounded-xl font-bold bg-red-100 text-red-800 hover:bg-red-200 transition">
                    ✕ Reject Request
                 </button>
                 <button onClick={() => handleAction(selectedPatient.id, 'APPROVE')} disabled={actionLoading[selectedPatient.id]}
                    className="px-6 py-3 rounded-xl font-bold bg-teal-600 text-white hover:bg-teal-700 transition shadow-md">
                    ✓ Approve Patient
                 </button>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
