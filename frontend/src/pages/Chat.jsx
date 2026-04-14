import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api';

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition || null;

function useSpeechToText({ onResult }) {
  const recognitionRef = useRef(null);
  const [listening, setListening] = useState(false);
  const [supported] = useState(() => !!SpeechRecognition);

  const start = useCallback(() => {
    if (!SpeechRecognition) return;
    const rec = new SpeechRecognition();
    rec.lang = 'en-US'; rec.continuous = false; rec.interimResults = false;
    rec.onresult = (e) => onResult(e.results[0][0].transcript);
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.start();
    recognitionRef.current = rec;
    setListening(true);
  }, [onResult]);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
    setListening(false);
  }, []);

  return { listening, supported, start, stop };
}

// ── Date helpers ──────────────────────────────────────────
const formatDateLabel = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const formatTime = (dateStr) => {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

function DateSeparator({ label }) {
  return (
    <div className="flex items-center gap-3 my-3">
      <div className="flex-1 h-px" style={{ background: 'rgba(13,107,94,0.12)' }} />
      <span className="text-xs font-bold px-3 py-1 rounded-full"
        style={{ background: 'rgba(13,107,94,0.07)', color: '#4a7060', border: '1px solid rgba(13,107,94,0.12)' }}>
        {label}
      </span>
      <div className="flex-1 h-px" style={{ background: 'rgba(13,107,94,0.12)' }} />
    </div>
  );
}

const MAX_CHARS = 500;

import { useWebSocket } from '../context/WebSocketContext';

export default function Chat() {
  const { userId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { stompClient, isConnected } = useWebSocket();

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [peer, setPeer] = useState(null);
  const [sending, setSending] = useState(false);
  const [myId, setMyId] = useState(null);
  const [speakingMsgId, setSpeakingMsgId] = useState(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [newMsgCount, setNewMsgCount] = useState(0);

  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const messagesAreaRef = useRef(null);
  const prevMsgLen = useRef(0);

  const { listening, supported: micSupported, start: startListening, stop: stopListening } = useSpeechToText({
    onResult: (t) => { setText(prev => (prev ? prev + ' ' + t : t)); inputRef.current?.focus(); },
  });

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    api.get('/api/users/me').then(r => setMyId(r.data.id));
    api.get(`/api/users/${userId}`).then(r => setPeer(r.data)).catch(() => {
      const cached = sessionStorage.getItem(`peer_${userId}`);
      if (cached) setPeer(JSON.parse(cached));
    });
    
    // Initial fetch of history
    api.get(`/api/messages/conversation/${userId}`)
      .then(r => setMessages(r.data));
  }, [userId]);

  // WebSocket Subscription
  useEffect(() => {
    if (stompClient && isConnected && myId) {
      const sub = stompClient.subscribe('/user/queue/messages', (msg) => {
        const newMsg = JSON.parse(msg.body);
        // Only add if it's from the person we're chatting with or from us
        if (newMsg.sender.id === parseInt(userId) || newMsg.sender.id === myId) {
          setMessages(prev => {
            if (prev.find(m => m.id === newMsg.id)) return prev;
            return [...prev, newMsg];
          });
        }
      });
      return () => sub.unsubscribe();
    }
  }, [stompClient, isConnected, myId, userId]);

  useEffect(() => {
    if (!showScrollBtn) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const scrollToBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    setShowScrollBtn(false);
    setNewMsgCount(0);
  };

  const sendMessage = async (e) => {
    e?.preventDefault();
    if (!text.trim()) return;
    if (!stompClient || !isConnected) {
      alert('Connecting to server... please wait.');
      return;
    }

    setSending(true);
    try {
      stompClient.publish({
        destination: '/app/chat.sendMessage',
        body: JSON.stringify({
          receiverId: parseInt(userId),
          content: text.trim(),
        }),
      });

      setText('');
      inputRef.current?.focus();
    } catch (err) {
      console.error(err);
      alert('Could not send. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const isMyMessage = (msg) => {
    if (myId && msg.sender?.id) return msg.sender.id === myId;
    return msg.sender?.email === user?.email;
  };

  const handleSpeak = (msg) => {
    if (speakingMsgId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingMsgId(null);
      return;
    }
    const utt = new SpeechSynthesisUtterance(msg.content);
    utt.rate = 0.92; utt.lang = 'en-US';
    utt.onend = () => setSpeakingMsgId(null);
    utt.onerror = () => setSpeakingMsgId(null);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utt);
    setSpeakingMsgId(msg.id);
  };

  // Group messages by date
  const groupedMessages = messages.reduce((groups, msg) => {
    const dateKey = msg.sentAt ? new Date(msg.sentAt).toDateString() : 'Unknown';
    if (!groups[dateKey]) groups[dateKey] = { label: formatDateLabel(msg.sentAt), msgs: [] };
    groups[dateKey].msgs.push(msg);
    return groups;
  }, {});

  const remaining = MAX_CHARS - text.length;
  const isOverLimit = remaining < 0;

  return (
    <div className="relative overflow-hidden" style={{ height: '100vh', display: 'flex', flexDirection: 'column', paddingTop: '0' }}>
      <div className="orb w-[500px] h-[500px] top-0 right-[-100px]" style={{ background: 'rgba(13,107,94,0.1)' }} />
      <div className="orb w-[400px] h-[400px] bottom-0 left-[-100px]" style={{ background: 'rgba(232,119,106,0.1)' }} />

      <div className="relative z-10 max-w-3xl mx-auto w-full flex flex-col flex-1 px-4 pt-4 pb-4" style={{ overflow: 'hidden' }}>

        {/* Header */}
        <div className="glass p-4 mb-3 flex items-center gap-3 flex-shrink-0">
          <button onClick={() => navigate('/dashboard')}
            className="text-xl w-9 h-9 flex items-center justify-center rounded-xl transition font-bold"
            style={{ color: '#4a7060', background: 'rgba(13,107,94,0.07)' }}>
            ←
          </button>
          <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-lg font-black text-white flex-shrink-0"
            style={{ background: 'linear-gradient(135deg,#0d6b5e,#0f8b7a)' }}>
            {peer ? peer.name[0].toUpperCase() : '?'}
          </div>
          <div className="flex-1">
            <h2 className="font-bold text-lg leading-tight flex items-center gap-2" style={{ color: '#1a3530' }}>
              {peer ? peer.name : `Peer #${userId}`}
              {peer?.verified && (
                <span className="badge badge-teal text-xs relative group cursor-default">
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity absolute top-6 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-[10px] px-2 py-1 rounded w-36 text-center shadow-lg pointer-events-none z-50">
                    Officially verified medical credentials by SoulH Admins
                  </span>
                  ✓ Verified
                </span>
              )}
            </h2>
            <p className="text-xs" style={{ color: '#8aada5' }}>{peer?.illnessCondition || 'Peer Support Chat'}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
            <span className="text-xs font-semibold" style={{ color: '#4a7060' }}>Live</span>
          </div>
        </div>

        {/* Messages */}
        <div
          ref={messagesAreaRef}
          className="glass flex-1 p-4 overflow-y-auto mb-3"
          style={{ minHeight: 0 }}
          onScroll={(e) => {
            const area = e.currentTarget;
            const atBottom = area.scrollHeight - area.scrollTop - area.clientHeight < 60;
            if (atBottom) { setShowScrollBtn(false); setNewMsgCount(0); }
          }}
        >
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center">
              <p className="text-5xl mb-4">💬</p>
              <p className="font-semibold" style={{ color: '#1a3530' }}>No messages yet</p>
              <p className="text-sm mt-1" style={{ color: '#8aada5' }}>
                Say hello! {micSupported && 'Or tap 🎤 to speak.'}
              </p>
            </div>
          ) : (
            Object.entries(groupedMessages).map(([dateKey, group]) => (
              <React.Fragment key={dateKey}>
                <DateSeparator label={group.label} />
                {group.msgs.map((msg, i) => {
                  const mine = isMyMessage(msg);
                  const isBeingSpoken = speakingMsgId === msg.id;
                  return (
                    <div key={msg.id || i} className={`flex mb-3 group ${mine ? 'justify-end' : 'justify-start'}`}>
                      {!mine && (
                        <div className="w-7 h-7 rounded-xl flex items-center justify-center text-xs font-bold text-white mr-2 flex-shrink-0 self-end mb-1"
                          style={{ background: 'linear-gradient(135deg,#0d6b5e,#0f8b7a)' }}>
                          {peer?.name?.[0]?.toUpperCase() || '?'}
                        </div>
                      )}
                      <div className="flex flex-col items-end gap-1 max-w-xs lg:max-w-md">
                        <div className="px-4 py-3 text-sm leading-relaxed"
                          style={{
                            background: mine ? 'linear-gradient(135deg,#0d6b5e,#0f8b7a)' : 'rgba(255,255,255,0.95)',
                            border: mine ? 'none' : '1px solid rgba(13,107,94,0.12)',
                            borderRadius: mine ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                            boxShadow: mine ? '0 4px 16px rgba(13,107,94,0.2)' : '0 2px 8px rgba(13,107,94,0.06)',
                          }}>
                          <p style={{ color: mine ? 'white' : '#1a3530' }}>{msg.content}</p>
                          <p className="text-xs mt-1 text-right" style={{ color: mine ? 'rgba(255,255,255,0.6)' : '#8aada5' }}>
                            {formatTime(msg.sentAt)}
                          </p>
                        </div>
                        {/* TTS Button */}
                        <button onClick={() => handleSpeak(msg)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 text-xs px-2 py-1 rounded-lg"
                          style={{
                            background: isBeingSpoken ? 'rgba(13,107,94,0.12)' : 'rgba(13,107,94,0.05)',
                            color: isBeingSpoken ? '#0d6b5e' : '#8aada5',
                            border: '1px solid rgba(13,107,94,0.15)',
                          }}>
                          {isBeingSpoken ? (<><span className="animate-pulse">🔊</span><span>Stop</span></>) : (<><span>🔈</span><span>Read</span></>)}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </React.Fragment>
            ))
          )}
          <div ref={bottomRef} />
        </div>

        {/* Scroll to bottom button */}
        {showScrollBtn && (
          <button
            onClick={scrollToBottom}
            className="absolute bottom-28 right-8 z-20 flex items-center gap-2 px-4 py-2 rounded-full font-bold text-sm shadow-lg transition"
            style={{ background: 'linear-gradient(135deg,#0d6b5e,#0f8b7a)', color: 'white' }}
          >
            ↓ {newMsgCount > 0 ? `${newMsgCount} new` : 'Scroll down'}
          </button>
        )}

        {/* Listening indicator */}
        {listening && (
          <div className="mb-2 flex items-center gap-3 px-4 py-3 rounded-2xl flex-shrink-0"
            style={{ background: 'rgba(232,119,106,0.08)', border: '1px solid rgba(232,119,106,0.2)' }}>
            <span className="w-3 h-3 bg-red-400 rounded-full animate-pulse flex-shrink-0" />
            <p className="text-sm font-semibold" style={{ color: '#e8776a' }}>Listening... speak now</p>
            <button onClick={stopListening} className="ml-auto text-xs font-bold" style={{ color: '#e8776a' }}>Stop</button>
          </div>
        )}

        {/* Input bar */}
        <form onSubmit={sendMessage} className="glass p-3 flex gap-2 items-center flex-shrink-0">
          {micSupported && (
            <button id="mic-btn" type="button" onClick={() => listening ? stopListening() : startListening()}
              className="flex-shrink-0 w-11 h-11 rounded-xl flex items-center justify-center transition"
              style={{
                background: listening ? 'rgba(232,119,106,0.12)' : 'rgba(13,107,94,0.07)',
                border: listening ? '1.5px solid rgba(232,119,106,0.4)' : '1.5px solid rgba(13,107,94,0.18)',
                color: listening ? '#e8776a' : '#0d6b5e',
              }}>
              <span className="text-lg">{listening ? '⏹' : '🎤'}</span>
            </button>
          )}

          <div className="flex-1 relative">
            <input
              ref={inputRef}
              id="chat-input"
              type="text"
              value={text}
              onChange={e => { if (e.target.value.length <= MAX_CHARS) setText(e.target.value); }}
              placeholder={listening ? 'Listening...' : micSupported ? 'Type or 🎤 speak...' : 'Type a message...'}
              className="input-field w-full"
              style={{ borderRadius: '12px', padding: '12px 16px', paddingRight: '50px' }}
              autoComplete="off"
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage(e)}
              readOnly={listening}
            />
            {text.length > 400 && (
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold"
                style={{ color: isOverLimit ? '#dc2626' : '#8aada5' }}>
                {remaining}
              </span>
            )}
          </div>

          <button id="chat-send" type="submit"
            disabled={sending || !text.trim() || isOverLimit}
            className="btn-primary flex-shrink-0"
            style={{ borderRadius: '12px', padding: '12px 22px', opacity: (!text.trim() || isOverLimit) ? 0.5 : 1 }}>
            {sending ? <span className="animate-pulse">...</span> : '➤'}
          </button>
        </form>
      </div>
    </div>
  );
}
