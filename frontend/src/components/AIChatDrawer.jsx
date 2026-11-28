import React, { useState, useRef, useEffect } from 'react';
import { useAdvisor } from '../context/AdvisorContext';
import { useAuth } from '../context/AuthContext';
import API from '../services/api';
import {
  Bot,
  X,
  Send,
  Sparkles,
  User,
  Copy,
  Check,
  Plus,
  MessageSquare,
  Trash2,
  AlertCircle,
  History,
  ChevronLeft
} from 'lucide-react';

const SUGGESTED_PROMPTS = [
  { text: 'Suggest 2 resume-worthy capstone projects' },
  { text: 'Create a 30-day study plan for my next milestone' },
  { text: 'What are top interview questions for my target role?' },
  { text: 'How do I bridge my missing skills gap faster?' },
];

// Helper to format markdown text into JSX
const formatMarkdown = (text) => {
  if (!text) return '';

  const paragraphs = text.split('\n');

  return paragraphs.map((paragraph, pIdx) => {
    let cleanPara = paragraph.trim();

    if (!cleanPara) {
      return <div key={pIdx} style={{ height: '6px' }} />;
    }

    const isH3 = cleanPara.startsWith('### ');
    const isH2 = cleanPara.startsWith('## ');
    const isH1 = cleanPara.startsWith('# ');

    if (isH1 || isH2 || isH3) {
      const headingText = cleanPara.replace(/^#{1,3}\s+/, '');
      const innerParts = headingText.split(/(\*{2,3}[^*]+\*{2,3}|`[^`]+`)/g);
      const renderedHeading = innerParts.map((part, idx) => {
        if ((part.startsWith('**') && part.endsWith('**')) || (part.startsWith('***') && part.endsWith('***'))) {
          return <span key={idx}>{part.replace(/^\*{2,3}/, '').replace(/\*{2,3}$/, '')}</span>;
        }
        return part;
      });

      return (
        <div
          key={pIdx}
          style={{
            fontWeight: 800,
            fontSize: isH1 ? '1.05rem' : isH2 ? '0.98rem' : '0.92rem',
            color: 'var(--text-primary)',
            marginTop: pIdx === 0 ? '0' : '10px',
            marginBottom: '4px',
            lineHeight: 1.35,
          }}
        >
          {renderedHeading}
        </div>
      );
    }

    const isBullet = cleanPara.startsWith('* ') || cleanPara.startsWith('- ') || cleanPara.startsWith('• ');
    if (isBullet) {
      cleanPara = cleanPara.replace(/^[\*\-•]\s+/, '');
    }

    const parts = cleanPara.split(/(\*{2,3}[^*]+\*{2,3}|`[^`]+`)/g);

    const formattedContent = parts.map((part, idx) => {
      if ((part.startsWith('**') && part.endsWith('**')) || (part.startsWith('***') && part.endsWith('***'))) {
        const cleanBold = part.replace(/^\*{2,3}/, '').replace(/\*{2,3}$/, '');
        return (
          <strong key={idx} style={{ color: 'var(--text-primary)', fontWeight: 800 }}>
            {cleanBold}
          </strong>
        );
      } else if (part.startsWith('`') && part.endsWith('`')) {
        const cleanCode = part.slice(1, -1);
        return (
          <code
            key={idx}
            style={{
              background: 'var(--primary-light)',
              color: 'var(--primary)',
              padding: '2px 6px',
              borderRadius: '4px',
              fontSize: '0.82rem',
              fontWeight: 600,
              fontFamily: 'var(--font-mono)',
            }}
          >
            {cleanCode}
          </code>
        );
      }
      return part;
    });

    if (isBullet) {
      return (
        <div key={pIdx} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', margin: '3px 0' }}>
          <span style={{ color: 'var(--primary)', fontWeight: 800, lineHeight: 1.4 }}>•</span>
          <span style={{ flex: 1, lineHeight: 1.45 }}>{formattedContent}</span>
        </div>
      );
    }

    return (
      <p key={pIdx} style={{ margin: '4px 0', lineHeight: 1.45 }}>
        {formattedContent}
      </p>
    );
  });
};

const AIChatDrawer = () => {
  const { isAIChatOpen, setIsAIChatOpen } = useAdvisor();
  const { user } = useAuth();

  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [currentSession, setCurrentSession] = useState(null);
  const [showHistory, setShowHistory] = useState(false);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState(null);

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Fetch all chat sessions from MongoDB
  const fetchSessions = async (autoSelectId = null) => {
    try {
      setLoadingSessions(true);
      const res = await API.get('/ai/sessions');
      if (res.data.success) {
        const list = res.data.sessions || [];
        setSessions(list);

        if (autoSelectId) {
          loadSessionDetails(autoSelectId);
        } else if (list.length > 0 && !currentSessionId) {
          loadSessionDetails(list[0]._id);
        } else if (list.length === 0) {
          handleNewChat();
        }
      }
    } catch (err) {
      console.error('Error fetching chat sessions:', err);
    } finally {
      setLoadingSessions(false);
    }
  };

  // Load a specific session's full messages
  const loadSessionDetails = async (sessionId) => {
    try {
      setLoading(true);
      const res = await API.get(`/ai/sessions/${sessionId}`);
      if (res.data.success) {
        setCurrentSessionId(sessionId);
        setCurrentSession(res.data.session);
        setShowHistory(false);
      }
    } catch (err) {
      console.error('Error loading chat session:', err);
    } finally {
      setLoading(false);
    }
  };

  // Initial load when drawer opens
  useEffect(() => {
    if (isAIChatOpen && user) {
      fetchSessions();
    }
  }, [isAIChatOpen, user]);

  useEffect(() => {
    scrollToBottom();
  }, [currentSession?.messages, loading]);

  // Create a brand new session in MongoDB (like ChatGPT + New Chat)
  const handleNewChat = async () => {
    try {
      setLoading(true);
      const res = await API.post('/ai/sessions');
      if (res.data.success && res.data.session) {
        const newSess = res.data.session;
        setSessions((prev) => [newSess, ...prev]);
        setCurrentSessionId(newSess._id);
        setCurrentSession(newSess);
        setShowHistory(false);
      }
    } catch (err) {
      console.error('Error creating new chat session:', err);
    } finally {
      setLoading(false);
    }
  };

  // Delete a chat session
  const handleDeleteSession = async (sessionId, e) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this chat session?')) return;

    try {
      const res = await API.delete(`/ai/sessions/${sessionId}`);
      if (res.data.success) {
        const remaining = sessions.filter((s) => s._id !== sessionId);
        setSessions(remaining);

        if (currentSessionId === sessionId) {
          if (remaining.length > 0) {
            loadSessionDetails(remaining[0]._id);
          } else {
            handleNewChat();
          }
        }
      }
    } catch (err) {
      console.error('Error deleting session:', err);
    }
  };

  // Copy message to clipboard
  const handleCopyMessage = (text, id) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedMsgId(id);
    setTimeout(() => {
      setCopiedMsgId(null);
    }, 2000);
  };

  // Send message
  const handleSendMessage = async (customText = null) => {
    const textToSend = customText || inputMessage;
    if (!textToSend.trim() || loading) return;

    // Check context window limit (50 user requests = 100%)
    if ((currentSession?.userRequestCount || 0) >= 50) {
      alert('Context window has reached 100% (50/50 requests). Please start a New Chat to continue!');
      return;
    }

    const tempUserMsg = {
      _id: String(Date.now()),
      sender: 'user',
      text: textToSend.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }),
    };

    // Optimistically update current session messages
    setCurrentSession((prev) => ({
      ...prev,
      messages: [...(prev?.messages || []), tempUserMsg],
      userRequestCount: (prev?.userRequestCount || 0) + 1,
    }));

    setInputMessage('');
    setLoading(true);

    try {
      const res = await API.post('/ai/chat', {
        message: textToSend,
        sessionId: currentSessionId,
      });

      if (res.data.success && res.data.session) {
        setCurrentSession(res.data.session);
        setCurrentSessionId(res.data.sessionId);

        // Update sessions sidebar titles & timestamps
        setSessions((prev) =>
          prev.map((s) =>
            s._id === res.data.sessionId
              ? {
                  ...s,
                  title: res.data.sessionTitle || s.title,
                  userRequestCount: res.data.userRequestCount,
                  contextPercentage: res.data.contextPercentage,
                  updatedAt: new Date().toISOString(),
                }
              : s
          )
        );
      }
    } catch (error) {
      console.error('AI chat error:', error);
      const isLimit = error?.response?.data?.limitReached;

      const fallbackErr = {
        _id: String(Date.now() + 1),
        sender: 'assistant',
        text: isLimit
          ? '⚠️ **Context Limit Reached (50/50 requests).**\n\nTo ensure top AI reasoning performance and avoid memory drift, this session is full. Please click **+ New Chat** to start a fresh session!'
          : 'I encountered an issue processing your request. Please check your connection and try again.',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }),
      };

      setCurrentSession((prev) => ({
        ...prev,
        messages: [...(prev?.messages || []), fallbackErr],
      }));
    } finally {
      setLoading(false);
    }
  };

  if (!isAIChatOpen) return null;

  const userReqCount = currentSession?.userRequestCount || 0;
  const contextPct = Math.min(100, Math.round((userReqCount / 50) * 100));
  const isContextFull = userReqCount >= 50;

  // Meter color logic
  const meterColor = contextPct >= 90 ? 'var(--accent-rose)' : contextPct >= 70 ? '#f59e0b' : 'var(--accent-emerald)';

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        right: 0,
        bottom: 0,
        width: '100%',
        maxWidth: '480px',
        backgroundColor: 'var(--bg-secondary)',
        borderLeft: '1px solid var(--border-subtle)',
        boxShadow: 'var(--shadow-lg)',
        zIndex: 100,
        display: 'flex',
        flexDirection: 'column',
        animation: 'slideInRight 0.3s ease-out',
      }}
    >
      {/* Header: ChatGPT Style (History Toggle, New Chat, Brand, Close) */}
      <div
        style={{
          padding: '14px 16px',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: 'var(--bg-tertiary)',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* History Sidebar Toggle */}
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="btn btn-secondary btn-sm"
            style={{
              padding: '6px 10px',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.8rem',
              fontWeight: 600,
              background: showHistory ? 'var(--primary-light)' : 'transparent',
              borderColor: showHistory ? 'var(--primary)' : 'var(--border-subtle)',
            }}
            title="View Previous Chats"
          >
            <History size={16} color="var(--primary)" />
            <span>History</span>
          </button>

          {/* New Chat Button */}
          <button
            onClick={handleNewChat}
            className="btn btn-primary btn-sm"
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.8rem',
              fontWeight: 700,
            }}
            title="Start a Fresh Chat Session"
          >
            <Plus size={16} />
            <span>New Chat</span>
          </button>
        </div>

        {/* Current Chat Title / Brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '8px',
              background: 'var(--gradient-brand)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
            }}
          >
            <Bot size={16} />
          </div>
          <button
            onClick={() => setIsAIChatOpen(false)}
            className="btn btn-secondary btn-sm"
            style={{ padding: '6px', borderRadius: '50%', width: '32px', height: '32px' }}
            title="Close Copilot"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Main Content Area (History Drawer overlay OR Chat Messages) */}
      {showHistory ? (
        /* History Sidebar Drawer */
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '16px',
            background: 'var(--bg-secondary)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Previous Conversations ({sessions.length})
            </span>
            <button
              onClick={() => setShowHistory(false)}
              className="btn btn-secondary btn-sm"
              style={{ fontSize: '0.75rem', padding: '4px 8px' }}
            >
              <ChevronLeft size={14} /> Back to Chat
            </button>
          </div>

          {sessions.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 10px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              No chat history yet. Start your first session!
            </div>
          ) : (
            sessions.map((sess) => {
              const isSelected = sess._id === currentSessionId;
              const sessPct = sess.contextPercentage || Math.min(100, Math.round(((sess.userRequestCount || 0) / 50) * 100));

              return (
                <div
                  key={sess._id}
                  onClick={() => loadSessionDetails(sess._id)}
                  style={{
                    padding: '12px 14px',
                    borderRadius: '10px',
                    background: isSelected ? 'var(--primary-light)' : 'var(--bg-card)',
                    border: isSelected ? '1px solid var(--primary)' : '1px solid var(--border-subtle)',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0, marginRight: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <MessageSquare size={14} color={isSelected ? 'var(--primary)' : 'var(--text-muted)'} />
                      <span
                        style={{
                          fontSize: '0.875rem',
                          fontWeight: isSelected ? 800 : 600,
                          color: isSelected ? 'var(--primary)' : 'var(--text-primary)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          display: 'block',
                        }}
                      >
                        {sess.title || 'Career Chat'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      <span>{new Date(sess.updatedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
                      <span>•</span>
                      <span>{sess.userRequestCount || 0}/50 msgs</span>
                      <span>•</span>
                      <span style={{ color: sessPct >= 90 ? 'var(--accent-rose)' : 'var(--text-muted)' }}>{sessPct}% context</span>
                    </div>
                  </div>

                  <button
                    onClick={(e) => handleDeleteSession(sess._id, e)}
                    className="btn btn-secondary btn-sm"
                    style={{
                      padding: '6px',
                      borderRadius: '6px',
                      color: 'var(--accent-rose)',
                      opacity: 0.7,
                    }}
                    title="Delete Chat"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })
          )}
        </div>
      ) : (
        /* Chat View */
        <>
          {/* Messages Scroll Area */}
          <div
            style={{
              flex: 1,
              padding: '16px 20px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}
          >
            {/* Active Session Title Pill */}
            <div style={{ textAlign: 'center', margin: '4px 0 10px 0' }}>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  color: 'var(--text-muted)',
                  background: 'var(--bg-tertiary)',
                  padding: '3px 12px',
                  borderRadius: '12px',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                💬 {currentSession?.title || 'Active Session'}
              </span>
            </div>

            {(currentSession?.messages || []).map((msg, index) => {
              const isAssistant = msg.sender === 'assistant' || msg.sender === 'ai';
              const isCopied = copiedMsgId === (msg._id || index);

              return (
                <div
                  key={msg._id || index}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: isAssistant ? 'flex-start' : 'flex-end',
                    width: '100%',
                  }}
                >
                  <div
                    style={{
                      maxWidth: '90%',
                      padding: '12px 16px',
                      borderRadius: isAssistant ? '18px 18px 18px 4px' : '18px 18px 4px 18px',
                      background: isAssistant ? 'var(--bg-card)' : 'var(--primary)',
                      color: isAssistant ? 'var(--text-primary)' : '#ffffff',
                      border: isAssistant ? '1px solid var(--border-subtle)' : 'none',
                      fontSize: '0.875rem',
                      lineHeight: 1.5,
                      boxShadow: isAssistant ? 'var(--shadow-sm)' : '0 4px 14px rgba(99, 102, 241, 0.3)',
                      position: 'relative',
                      wordBreak: 'break-word',
                    }}
                  >
                    {formatMarkdown(msg.text)}
                  </div>

                  {/* Message Meta Bar: Timestamp + Copy Button (for AI responses) */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      marginTop: '4px',
                      padding: '0 4px',
                      fontSize: '0.68rem',
                      color: 'var(--text-muted)',
                    }}
                  >
                    <span>{msg.time}</span>

                    {/* Copy Button for Assistant Responses */}
                    {isAssistant && (
                      <button
                        onClick={() => handleCopyMessage(msg.text, msg._id || index)}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          color: isCopied ? 'var(--accent-emerald)' : 'var(--text-muted)',
                          fontSize: '0.68rem',
                          padding: '1px 4px',
                          borderRadius: '4px',
                        }}
                        title="Copy message to clipboard"
                      >
                        {isCopied ? (
                          <>
                            <Check size={12} color="var(--accent-emerald)" />
                            <span style={{ fontWeight: 700, color: 'var(--accent-emerald)' }}>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy size={12} />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {loading && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '12px 16px',
                  background: 'var(--bg-card)',
                  borderRadius: '18px',
                  width: 'fit-content',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <Sparkles size={16} color="var(--primary)" className="animate-pulse-glow" />
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Copilot is thinking...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggested Prompt Pills */}
          {!isContextFull && (
            <div
              style={{
                padding: '8px 16px',
                borderTop: '1px solid var(--border-subtle)',
                display: 'flex',
                gap: '8px',
                overflowX: 'auto',
                background: 'var(--bg-tertiary)',
              }}
            >
              {SUGGESTED_PROMPTS.map((prompt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSendMessage(prompt.text)}
                  style={{
                    padding: '5px 12px',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    borderRadius: 'var(--radius-full)',
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {prompt.text}
                </button>
              ))}
            </div>
          )}

          {/* ChatGPT Context Meter (50 Requests = 100%) */}
          <div
            style={{
              padding: '6px 16px',
              background: 'var(--bg-tertiary)',
              borderTop: '1px solid var(--border-subtle)',
              fontSize: '0.7rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3px' }}>
              <span style={{ color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span>🧠 Context Window:</span>
                <strong style={{ color: meterColor }}>{contextPct}%</strong>
                <span>({userReqCount}/50 messages)</span>
              </span>
              {contextPct >= 80 && (
                <span style={{ color: meterColor, fontWeight: 700, fontSize: '0.68rem' }}>
                  {isContextFull ? 'Limit Reached' : 'Approaching Limit'}
                </span>
              )}
            </div>

            {/* Visual Progress Meter */}
            <div
              style={{
                width: '100%',
                height: '4px',
                background: 'var(--border-subtle)',
                borderRadius: '4px',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${contextPct}%`,
                  background: meterColor,
                  borderRadius: '4px',
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
          </div>

          {/* Context Limit Full Banner OR Chat Input Bar */}
          <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border-subtle)', background: 'var(--bg-secondary)' }}>
            {isContextFull ? (
              <div
                style={{
                  padding: '12px',
                  borderRadius: '12px',
                  background: 'rgba(239, 68, 68, 0.08)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  textAlign: 'center',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', color: 'var(--accent-rose)', fontWeight: 700, fontSize: '0.85rem' }}>
                  <AlertCircle size={16} />
                  <span>Context Limit Reached (50/50)</span>
                </div>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '4px 0 10px 0' }}>
                  To maintain high accuracy, start a fresh chat to continue conversation.
                </p>
                <button
                  type="button"
                  onClick={handleNewChat}
                  className="btn btn-primary btn-sm"
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  <Plus size={16} /> Start New Chat
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                style={{ display: 'flex', gap: '8px' }}
              >
                <input
                  type="text"
                  placeholder="Ask anything (e.g. projects, resume tips, roadmap)..."
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  disabled={loading}
                  className="form-input"
                  style={{ borderRadius: 'var(--radius-full)', padding: '10px 18px', fontSize: '0.875rem', flex: 1 }}
                />
                <button
                  type="submit"
                  disabled={!inputMessage.trim() || loading}
                  className="btn btn-primary"
                  style={{ borderRadius: '50%', width: '42px', height: '42px', padding: 0, flexShrink: 0 }}
                >
                  <Send size={16} />
                </button>
              </form>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default AIChatDrawer;
