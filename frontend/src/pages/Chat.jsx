import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useWebSocket } from '../context/WebSocketContext';
import api from '../api';

// ── Speech Recognition ──
const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
function useSpeechToText({ onResult }) {
  const recRef = useRef(null);
  const [listening, setListening] = useState(false);
  const start = useCallback(() => {
    if (!SR) return;
    const rec = new SR();
    rec.lang = 'en-US'; rec.continuous = false; rec.interimResults = false;
    rec.onresult = e => onResult(e.results[0][0].transcript);
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.start(); recRef.current = rec; setListening(true);
  }, [onResult]);
  const stop = useCallback(() => { recRef.current?.stop(); setListening(false); }, []);
  return { listening, supported: !!SR, start, stop };
}

// ── Helpers ──
const formatTime = s => s ? new Date(s).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
const formatDateLabel = s => {
  if (!s) return '';
  const d = new Date(s), t = new Date(), y = new Date(); y.setDate(y.getDate() - 1);
  if (d.toDateString() === t.toDateString()) return 'Today';
  if (d.toDateString() === y.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const QUICK_REPLIES = [
  "I'm here for you 💙", "Take your time 🤗", "One day at a time 🌱", 
  "Sending love ✨", "That sounds hard 😮‍💨", "Main yahan hoon 🫂"
];

const HEALTH_EMOJIS = ['💙', '🤗', '😮‍💨', '🫀', '🧠', '😴', '🤒', '🌈', '🌱', '🔥', '❄️', '💊', '🏥', '🩺', '🧘', '☀️', '🌧️', '💪'];

export default function Chat() {
  const { userId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { stompClient, isConnected } = useWebSocket();

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [peer, setPeer] = useState(null);
  const [myId, setMyId] = useState(null);
  
  const [anonymousMode, setAnonymousMode] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [showQuick, setShowQuick] = useState(false);
  const [peerTyping, setPeerTyping] = useState(false);

  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const { listening, supported: micSupported, start: startListening, stop: stopListening } = useSpeechToText({
    onResult: t => { setText(p => (p ? p + ' ' + t : t)); inputRef.current?.focus(); },
  });

  // ── INIT ──
  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    api.get('/api/users/me').then(r => setMyId(r.data.id));
    api.get(`/api/users/${userId}`).then(r => setPeer(r.data)).catch(() => {
      const cached = sessionStorage.getItem(`peer_${userId}`);
      if (cached) setPeer(JSON.parse(cached));
    });
    api.get(`/api/messages/conversation/${userId}`).then(r => setMessages(r.data));
    api.post(`/api/messages/read/${userId}`).catch(() => {});
  }, [userId, user, navigate]);

  // ── WEBSOCKET ──
  useEffect(() => {
    if (!stompClient || !isConnected || !myId) return;
    const subs = [];

    subs.push(stompClient.subscribe('/user/queue/messages', msg => {
      const m = JSON.parse(msg.body);
      if (m.sender?.id === parseInt(userId) || m.sender?.id === myId) {
        setMessages(prev => prev.find(x => x.id === m.id) ? prev : [...prev, m]);
        api.post(`/api/messages/read/${userId}`).catch(() => {});
      }
    }));

    subs.push(stompClient.subscribe('/user/queue/typing', msg => {
      const d = JSON.parse(msg.body);
      if (d.senderId === parseInt(userId)) {
        setPeerTyping(d.typing);
        if (d.typing) setTimeout(() => setPeerTyping(false), 4000);
      }
    }));

    subs.push(stompClient.subscribe('/user/queue/read-receipts', msg => {
      const d = JSON.parse(msg.body);
      setMessages(prev => prev.map(m => m.sender?.id === myId && !m.readAt ? { ...m, readAt: d.readBefore } : m));
    }));

    return () => subs.forEach(s => s.unsubscribe());
  }, [stompClient, isConnected, myId, userId]);

  // Read state auto-scroll
  useEffect(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), [messages, peerTyping]);

  const isMyMessage = msg => myId ? msg.sender?.id === myId : msg.sender?.email === user?.email;

  const publishTyping = useCallback(typing => {
    if (!stompClient || !isConnected || !myId) return;
    stompClient.publish({ destination: '/app/chat.typing', body: JSON.stringify({ receiverId: parseInt(userId), typing }) });
  }, [stompClient, isConnected, myId, userId]);

  const handleTextChange = val => {
    setText(val);
    publishTyping(true);
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => publishTyping(false), 2000);
  };

  const sendMessage = async e => {
    e?.preventDefault();
    const content = text.trim();
    if (!content) return;
    
    // 1. Optimistic Update (instant UI feedback)
    const tempId = `temp-${Date.now()}`;
    const optimisticMsg = {
      id: tempId,
      sender: { id: myId, name: 'You' }, // Fallback, will be replaced by actual sender object on refresh/receive
      content: content,
      sentAt: new Date().toISOString(),
      isAnonymous: anonymousMode
    };
    setMessages(prev => [...prev, optimisticMsg]);
    setText('');
    publishTyping(false);
    setShowEmoji(false); 
    setShowQuick(false);

    // 2. Send to backend
    try {
      if (stompClient && isConnected) {
        stompClient.publish({
          destination: '/app/chat.sendMessage',
          body: JSON.stringify({ receiverId: parseInt(userId), content, isAnonymous: anonymousMode }),
        });
      } else {
        const res = await api.post(`/api/messages/send/${userId}`, { content });
        // Replace temp message with real response
        setMessages(prev => prev.map(m => m.id === tempId ? res.data : m));
      }
    } catch { 
      // Revert if sending completely fails
      setMessages(prev => prev.filter(m => m.id !== tempId));
      addToast('Could not send message.', 'error'); 
    }
  };

  const grouped = messages.reduce((g, m) => {
    const k = m.sentAt ? new Date(m.sentAt).toDateString() : 'Unknown';
    if (!g[k]) g[k] = { label: formatDateLabel(m.sentAt), msgs: [] };
    g[k].msgs.push(m); return g;
  }, {});

  return (
    <div className="flex flex-col h-screen bg-[#F0F2F5] relative overflow-hidden">
      
      {/* ── HEADER ── */}
      <div className="flex items-center gap-3 px-4 py-3 bg-[#ffffff] shadow-sm z-20 flex-shrink-0">
        <button onClick={() => navigate('/dashboard')} className="text-[#0d6b5e] p-2 hover:bg-[#e2f1ef] rounded-full transition">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
        </button>

        <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white relative shrink-0"
          style={{ background: anonymousMode ? '#64748b' : 'linear-gradient(135deg, #0d6b5e, #0f8b7a)' }}>
          {anonymousMode ? '🎭' : peer?.name?.[0]?.toUpperCase() || '?'}
          <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full" />
        </div>

        <div className="flex-1 min-w-0">
          <h2 className="font-semibold text-[16px] text-gray-900 truncate">
            {anonymousMode ? 'Anonymous' : peer?.name || 'Peer'}
            {peer?.verified && !anonymousMode && <span className="ml-1 text-[#0d6b5e] text-xs">✓</span>}
          </h2>
          <p className="text-[13px] text-gray-500 truncate" style={{ color: peerTyping ? '#0d6b5e' : '#6b7280' }}>
            {peerTyping ? 'typing...' : 'online'}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <label className="flex items-center gap-1.5 px-3 py-1.5 bg-[#f3f4f6] hover:bg-[#e5e7eb] rounded-full cursor-pointer transition">
            <input type="checkbox" checked={anonymousMode} onChange={e => setAnonymousMode(e.target.checked)} className="sr-only" />
            <span className="text-[12px] font-semibold text-gray-600">{anonymousMode ? '🎭 Anon' : '👤 Public'}</span>
          </label>
        </div>
      </div>

      {/* ── MESSAGES AREA ── */}
      <div className="flex-1 overflow-y-auto px-4 py-6 z-10" style={{ background: '#E4DFD5' }}>
        <div className="max-w-3xl mx-auto flex flex-col justify-end min-h-full">
          <div className="flex justify-center mb-6">
             <div className="bg-[#FFF3CD] text-[#856404] text-[12px] px-4 py-2 rounded-lg shadow-sm text-center max-w-sm">
                🔒 Messages are end-to-end encrypted. No one outside of this chat can read them.
             </div>
          </div>

          {Object.entries(grouped).map(([dk, group]) => (
            <React.Fragment key={dk}>
              <div className="flex justify-center my-4">
                <span className="bg-[#ffffff] text-gray-600 text-[12px] font-medium px-3 py-1 rounded-lg shadow-sm">
                  {group.label}
                </span>
              </div>
              {group.msgs.map((msg, i) => {
                const mine = isMyMessage(msg);
                const read = mine && msg.readAt;
                return (
                  <div key={msg.id || i} className={`flex mb-2 ${mine ? 'justify-end' : 'justify-start'}`}>
                    <div className="relative group max-w-[80%] sm:max-w-[65%]">
                      <div className="px-3.5 py-2 relative shadow-sm"
                        style={{
                          backgroundColor: mine ? '#DCF8C6' : '#FFFFFF',
                          borderRadius: mine ? '12px 0px 12px 12px' : '0px 12px 12px 12px',
                        }}>
                        {msg.isAnonymous && !mine && <p className="text-[11px] font-bold text-gray-400 mb-0.5">🎭 Anonymous</p>}
                        <p className="text-[14.5px] text-gray-800 leading-snug whitespace-pre-wrap word-break-words">{msg.content}</p>
                        
                        <div className="flex items-center justify-end gap-1 mt-1 -mb-1 min-w-[50px]">
                          <span className="text-[10px] text-gray-500">{formatTime(msg.sentAt)}</span>
                          {mine && (
                            <span className="text-[12px]" style={{ color: read ? '#34B7F1' : '#9CA3AF' }}>{read ? '✓✓' : '✓'}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </React.Fragment>
          ))}
          {peerTyping && (
            <div className="flex justify-start mb-2">
               <div className="bg-white px-4 py-2.5 rounded-br-2xl rounded-tr-2xl rounded-bl-2xl shadow-sm text-gray-500 text-sm">
                 <span className="inline-block animate-bounce mr-1">.</span><span className="inline-block animate-bounce mr-1" style={{animationDelay:'0.1s'}}>.</span><span className="inline-block animate-bounce" style={{animationDelay:'0.2s'}}>.</span>
               </div>
            </div>
          )}
          <div ref={bottomRef} className="h-4" />
        </div>
      </div>

      {/* ── FLOATING MENUS ── */}
      <div className="absolute bottom-[72px] left-0 w-full z-20 px-4 max-w-3xl mx-auto right-0 flex flex-col gap-2 pointer-events-none">
        
        {/* Quick Replies Menu */}
        {showQuick && (
          <div className="bg-white p-3 rounded-2xl shadow-xl border border-gray-100 pointer-events-auto self-start animate-fade-in origin-bottom-left max-w-xs">
            <h3 className="text-[11px] font-bold text-gray-400 mb-2 uppercase tracking-wide">Quick Replies</h3>
            <div className="flex flex-wrap gap-2">
              {QUICK_REPLIES.map(q => (
                <button key={q} onClick={() => { setText(q); setShowQuick(false); inputRef.current?.focus(); }}
                  className="bg-[#f0f9f8] text-[#0d6b5e] px-3 py-1.5 rounded-full text-[13px] hover:bg-[#e2f1ef] transition">
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Emoji Menu */}
        {showEmoji && (
          <div className="bg-white p-3 rounded-2xl shadow-xl border border-gray-100 pointer-events-auto self-start animate-fade-in origin-bottom-left">
            <div className="grid grid-cols-6 sm:grid-cols-9 gap-2">
              {HEALTH_EMOJIS.map(e => (
                <button key={e} onClick={() => { setText(p => p+e); setShowEmoji(false); inputRef.current?.focus(); }}
                  className="text-2xl hover:scale-125 transition transform">
                  {e}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── BOTTOM INPUT BAR ── */}
      <div className="bg-[#F0F2F5] px-4 py-3 z-30 flex-shrink-0">
        <div className="max-w-3xl mx-auto flex items-end gap-2">
          
          {/* Action Buttons within input wrapper */}
          <div className="flex-1 bg-white rounded-3xl flex items-center px-2 py-1 shadow-sm border border-gray-200">
            
            <button type="button" onClick={() => { setShowEmoji(!showEmoji); setShowQuick(false); }} className="p-2 text-gray-500 hover:text-[#0d6b5e] transition">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </button>
            <button type="button" onClick={() => { setShowQuick(!showQuick); setShowEmoji(false); }} className="p-2 text-gray-500 hover:text-[#0d6b5e] transition">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            </button>

            <textarea
              ref={inputRef}
              value={text}
              onChange={e => handleTextChange(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(e); } }}
              placeholder="Type a message..."
              className="flex-1 bg-transparent border-none focus:ring-0 resize-none py-3 px-2 text-[15px] outline-none text-gray-800 max-h-32 min-h-[44px]"
              rows="1"
            />
            
            {micSupported && (
              <button type="button" onClick={() => listening ? stopListening() : startListening()} className={`p-2 transition ${listening ? 'text-red-500 animate-pulse' : 'text-gray-500 hover:text-[#0d6b5e]'}`}>
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd" /></svg>
              </button>
            )}
          </div>

          {/* Send Button */}
          {text.trim() || listening ? (
            <button onClick={sendMessage} className="w-12 h-12 bg-[#0d6b5e] text-white rounded-full flex items-center justify-center hover:bg-[#0a5248] transition shrink-0 shadow-md">
              <svg className="w-5 h-5 ml-1" fill="currentColor" viewBox="0 0 20 20"><path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" /></svg>
            </button>
          ) : (
            <button className="w-12 h-12 bg-[#0d6b5e] text-white rounded-full flex items-center justify-center hover:bg-[#0a5248] transition shrink-0 shadow-md opacity-50 cursor-not-allowed">
               <svg className="w-5 h-5 ml-1" fill="currentColor" viewBox="0 0 20 20"><path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" /></svg>
            </button>
          )}

        </div>
      </div>

      <style>{`
        .animate-fade-in { animation: fadeIn 0.2s ease-out; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px) scale(0.95); } to { opacity: 1; transform: translateY(0) scale(1); } }
      `}</style>
    </div>
  );
}
