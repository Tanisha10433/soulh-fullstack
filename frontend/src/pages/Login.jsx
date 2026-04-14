import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Login() {
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await login(form.email, form.password);
      addToast(`Welcome back, ${data.name.split(' ')[0]}! 💙`, 'success');
      navigate('/dashboard');
    } catch (err) {
      addToast(err.response?.data?.message || 'Invalid email or password.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex relative overflow-hidden">
      {/* Soft orbs */}
      <div className="orb w-[600px] h-[600px] top-[-200px] left-[-200px]" style={{ background: 'rgba(100,190,175,0.22)', animationDelay: '0s' }} />
      <div className="orb w-[400px] h-[400px] bottom-[-100px] right-[-100px]" style={{ background: 'rgba(94,234,212,0.16)', animationDelay: '4s' }} />

      {/* Left Decorative Panel (desktop only) */}
      <div className="hidden lg:flex flex-col justify-between w-[45%] relative z-10 p-12"
        style={{ background: 'rgba(13,107,94,0.04)', borderRight: '1px solid rgba(100,190,175,0.15)' }}
      >
        <Link to="/" className="flex items-center gap-3">
          <span className="text-3xl">💙</span>
          <span className="text-2xl font-black gradient-text-teal">SoulH</span>
        </Link>

        <div>
          <p className="text-5xl font-black text-slate-700 leading-tight mb-6">
            You are not<br />
            <span className="gradient-text">alone</span> in this.
          </p>
          <p className="text-slate-400 text-lg leading-relaxed max-w-sm">
            Millions of people manage chronic illness every day. SoulH connects you with those who truly understand.
          </p>

          {/* Testimonial card */}
          <div className="mt-10 glass p-6">
            <p className="text-slate-500 text-sm italic leading-relaxed mb-4">
              "Finding someone with the same condition changed everything for me. I finally felt heard."
            </p>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-sm font-black text-white">A</div>
              <div>
                <p className="text-slate-700 text-sm font-semibold">Ayesha R.</p>
                <p className="text-slate-400 text-xs">Living with Lupus — SoulH Member</p>
              </div>
            </div>
          </div>
        </div>

        <p className="text-slate-300 text-sm">© 2025 SoulH. Peer support, not medical advice.</p>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center relative z-10 px-6 py-16">
        <div className="w-full max-w-md page-enter">

          {/* Mobile logo */}
          <Link to="/" className="flex items-center gap-2 justify-center mb-10 lg:hidden">
            <span className="text-2xl">💙</span>
            <span className="text-xl font-black gradient-text-teal">SoulH</span>
          </Link>

          <div className="glass p-8 md:p-10">
            <div className="mb-8">
              <p className="font-semibold font-semibold text-sm mb-2 tracking-wide">WELCOME BACK</p>
              <h2 className="text-3xl font-black text-slate-800">Sign in to SoulH</h2>
              <p className="text-slate-400 mt-2 text-sm">Continue your support journey</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="field-label">Email Address</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300">✉</span>
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={form.email}
                    onChange={e => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    className="input-field"
                    style={{ paddingLeft: '42px' }}
                  />
                </div>
              </div>

              <div>
                <label className="field-label">Password</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300">🔑</span>
                  <input
                    id="login-password"
                    type={showPass ? 'text' : 'password'}
                    required
                    value={form.password}
                    onChange={e => setForm({ ...form, password: e.target.value })}
                    placeholder="Your password"
                    className="input-field"
                    style={{ paddingLeft: '42px', paddingRight: '48px' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-500 transition text-sm"
                  >
                    {showPass ? '🙈' : '👁'}
                  </button>
                </div>
              </div>

              <button id="login-btn" type="submit" disabled={loading} className="btn-primary w-full py-4 text-base mt-2">
                {loading ? (
                  <><span className="animate-spin inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full mr-2" />Signing in...</>
                ) : 'Sign In →'}
              </button>
            </form>

            <div className="flex items-center gap-4 my-6">
              <div className="flex-1 h-px" style={{ background: 'rgba(100,190,175,0.2)' }} />
              <span className="text-slate-300 text-xs font-medium">NEW TO SOULH?</span>
              <div className="flex-1 h-px" style={{ background: 'rgba(100,190,175,0.2)' }} />
            </div>

            <Link to="/signup" className="btn-ghost w-full py-3.5 text-sm mb-6">
              Create a free account
            </Link>

            {/* Quick Demo Logins */}
            <div className="pt-4 border-t border-teal-100/30">
              <p className="text-xs font-bold text-slate-400 mb-3 text-center uppercase tracking-widest">Demo Credentials</p>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setForm({ email: 'dr.arjun@soulh.demo', password: 'Demo@1234' })} className="py-2 px-3 text-xs font-semibold rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-100 transition whitespace-nowrap overflow-hidden text-ellipsis">
                  👨‍⚕️ Doctor (Verified)
                </button>
                <button type="button" onClick={() => setForm({ email: 'priya@soulh.demo', password: 'Demo@1234' })} className="py-2 px-3 text-xs font-semibold rounded-lg bg-orange-50 text-orange-700 hover:bg-orange-100 transition whitespace-nowrap overflow-hidden text-ellipsis">
                  🙍‍♀️ Patient
                </button>
                <button type="button" onClick={() => setForm({ email: 'dr.fatima@soulh.demo', password: 'Demo@1234' })} className="col-span-2 py-2 px-3 text-xs font-semibold rounded-lg bg-red-50 text-red-700 hover:bg-red-100 transition whitespace-nowrap overflow-hidden text-ellipsis">
                  👨‍⚕️ Doctor (Unverified/Pending)
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
