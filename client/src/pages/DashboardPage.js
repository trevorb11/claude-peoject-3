import React, { useState, useRef, useEffect, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import { streamQuery } from '../services/api';

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
  },
  header: {
    padding: '1.25rem 2rem',
    borderBottom: '1px solid #334155',
    background: '#1e293b',
  },
  headerTitle: {
    fontSize: '1.1rem',
    fontWeight: 600,
    color: '#f1f5f9',
    margin: 0,
  },
  headerSub: {
    fontSize: '0.8rem',
    color: '#64748b',
    margin: 0,
  },
  messages: {
    flex: 1,
    overflow: 'auto',
    padding: '1.5rem 2rem',
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    gap: '1rem',
    color: '#64748b',
  },
  emptyIcon: {
    fontSize: '3rem',
  },
  emptyTitle: {
    fontSize: '1.2rem',
    fontWeight: 600,
    color: '#94a3b8',
  },
  emptyHint: {
    fontSize: '0.9rem',
    maxWidth: '500px',
    textAlign: 'center',
    lineHeight: 1.6,
  },
  suggestions: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
    justifyContent: 'center',
    marginTop: '0.5rem',
  },
  suggestionBtn: {
    padding: '0.5rem 1rem',
    background: '#334155',
    border: '1px solid #475569',
    borderRadius: '20px',
    color: '#94a3b8',
    fontSize: '0.82rem',
    cursor: 'pointer',
  },
  messageBubble: (isUser) => ({
    maxWidth: '90%',
    marginBottom: '1.5rem',
    marginLeft: isUser ? 'auto' : 0,
    marginRight: isUser ? 0 : 'auto',
  }),
  messageLabel: {
    fontSize: '0.75rem',
    color: '#64748b',
    marginBottom: '0.35rem',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  userMessage: {
    background: '#3b82f6',
    color: '#fff',
    padding: '0.85rem 1.25rem',
    borderRadius: '12px 12px 4px 12px',
    fontSize: '0.95rem',
  },
  aiMessage: {
    background: '#1e293b',
    border: '1px solid #334155',
    padding: '1.25rem 1.5rem',
    borderRadius: '12px 12px 12px 4px',
    fontSize: '0.92rem',
    lineHeight: 1.7,
    color: '#e2e8f0',
  },
  inputArea: {
    padding: '1rem 2rem 1.5rem',
    borderTop: '1px solid #334155',
    background: '#0f172a',
  },
  inputRow: {
    display: 'flex',
    gap: '0.75rem',
    alignItems: 'flex-end',
  },
  textarea: {
    flex: 1,
    padding: '0.85rem 1rem',
    background: '#334155',
    border: '1px solid #475569',
    borderRadius: '10px',
    color: '#f1f5f9',
    fontSize: '0.95rem',
    resize: 'none',
    outline: 'none',
    minHeight: '48px',
    maxHeight: '150px',
    lineHeight: 1.5,
  },
  sendBtn: (disabled) => ({
    padding: '0.85rem 1.5rem',
    background: disabled ? '#334155' : '#3b82f6',
    color: disabled ? '#64748b' : '#fff',
    border: 'none',
    borderRadius: '10px',
    fontSize: '0.95rem',
    fontWeight: 600,
    cursor: disabled ? 'not-allowed' : 'pointer',
    whiteSpace: 'nowrap',
  }),
  streaming: {
    display: 'inline-block',
    width: '8px',
    height: '16px',
    background: '#3b82f6',
    borderRadius: '2px',
    animation: 'blink 1s infinite',
    verticalAlign: 'text-bottom',
    marginLeft: '2px',
  },
};

const SUGGESTIONS = [
  'How does our pricing compare to the competition?',
  'What incentives are competitors offering right now?',
  'What are our strongest selling points vs. Perry Homes?',
  'Compare our standard specs to the competition',
  'What objections do buyers raise about our pricing?',
];

function DashboardPage() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const messagesEndRef = useRef(null);
  const abortRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Cleanup streaming on unmount
  useEffect(() => {
    return () => {
      if (abortRef.current) abortRef.current();
    };
  }, []);

  const handleSend = useCallback((text) => {
    const question = (text || input).trim();
    if (!question || streaming) return;

    const userMsg = { role: 'user', content: question };
    const aiMsg = { role: 'assistant', content: '' };

    setMessages((prev) => [...prev, userMsg, aiMsg]);
    setInput('');
    setStreaming(true);

    // Build conversation history (excluding current exchange)
    const history = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const abort = streamQuery(
      question,
      history,
      (chunk) => {
        setMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          updated[updated.length - 1] = { ...last, content: last.content + chunk };
          return updated;
        });
      },
      () => {
        setStreaming(false);
        abortRef.current = null;
      },
      (err) => {
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            role: 'assistant',
            content: `Something went wrong. Please try again.`,
          };
          return updated;
        });
        setStreaming(false);
        abortRef.current = null;
      }
    );

    abortRef.current = abort;
  }, [input, streaming, messages]);

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.headerTitle}>Battle Card Assistant</h2>
        <p style={styles.headerSub}>
          Ask anything about competitors, pricing, specs, or positioning
        </p>
      </div>

      <div style={styles.messages} role="log" aria-label="Chat messages">
        {messages.length === 0 ? (
          <div style={styles.emptyState}>
            <div style={styles.emptyIcon} aria-hidden="true">🎯</div>
            <div style={styles.emptyTitle}>Ready for Battle</div>
            <div style={styles.emptyHint}>
              Ask a question about your competitors and get instant battle card responses with
              pricing data, sales scripts, and strategic recommendations.
            </div>
            <div style={styles.suggestions}>
              {SUGGESTIONS.map((s, i) => (
                <button
                  key={i}
                  style={styles.suggestionBtn}
                  onClick={() => handleSend(s)}
                  aria-label={`Ask: ${s}`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, i) => (
            <div key={i} style={styles.messageBubble(msg.role === 'user')}>
              <div style={styles.messageLabel}>
                {msg.role === 'user' ? 'You' : 'Battle Card'}
              </div>
              {msg.role === 'user' ? (
                <div style={styles.userMessage}>{msg.content}</div>
              ) : (
                <div style={styles.aiMessage}>
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                  {streaming && i === messages.length - 1 && (
                    <span style={styles.streaming} aria-label="Generating response" />
                  )}
                </div>
              )}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      <div style={styles.inputArea}>
        <div style={styles.inputRow}>
          <label htmlFor="chat-input" className="sr-only" style={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0,0,0,0)' }}>
            Ask a question
          </label>
          <textarea
            id="chat-input"
            style={styles.textarea}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about competitors, pricing, specs, incentives..."
            rows={1}
            disabled={streaming}
          />
          <button
            style={styles.sendBtn(streaming || !input.trim())}
            onClick={() => handleSend()}
            disabled={streaming || !input.trim()}
          >
            {streaming ? 'Thinking...' : 'Send'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default DashboardPage;
