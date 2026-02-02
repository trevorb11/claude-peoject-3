import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { getChatHistory } from '../services/api';

const styles = {
  container: {
    padding: '2rem',
    maxWidth: '900px',
  },
  title: {
    fontSize: '1.5rem',
    fontWeight: 700,
    color: '#f1f5f9',
    marginBottom: '0.25rem',
  },
  subtitle: {
    fontSize: '0.85rem',
    color: '#64748b',
    marginBottom: '2rem',
  },
  list: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  card: {
    background: '#1e293b',
    border: '1px solid #334155',
    borderRadius: '10px',
    overflow: 'hidden',
    cursor: 'pointer',
  },
  cardHeader: {
    padding: '1rem 1.25rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  question: {
    fontSize: '0.95rem',
    fontWeight: 600,
    color: '#f1f5f9',
    flex: 1,
  },
  date: {
    fontSize: '0.8rem',
    color: '#64748b',
    flexShrink: 0,
    marginLeft: '1rem',
  },
  responseContainer: {
    padding: '0 1.25rem 1.25rem',
    borderTop: '1px solid #334155',
    marginTop: '0',
    paddingTop: '1rem',
  },
  responseText: {
    fontSize: '0.9rem',
    color: '#e2e8f0',
    lineHeight: 1.7,
  },
  empty: {
    textAlign: 'center',
    padding: '3rem',
    color: '#64748b',
  },
  error: {
    background: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    color: '#fca5a5',
    padding: '0.75rem 1rem',
    borderRadius: '8px',
    fontSize: '0.85rem',
    marginBottom: '1rem',
  },
};

function formatDate(dateStr) {
  if (!dateStr) return '';
  // Append Z if no timezone indicator to ensure UTC interpretation
  const normalized = dateStr.includes('Z') || dateStr.includes('+') ? dateStr : dateStr + 'Z';
  return new Date(normalized).toLocaleDateString();
}

function HistoryPage() {
  const [history, setHistory] = useState([]);
  const [expanded, setExpanded] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    getChatHistory(100)
      .then(setHistory)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={{ color: '#94a3b8', textAlign: 'center', padding: '3rem' }}>
          Loading history...
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>Query History</h1>
      <p style={styles.subtitle}>
        Your recent battle card queries ({history.length} total)
      </p>

      {error && <div style={styles.error} role="alert">{error}</div>}

      <div style={styles.list}>
        {history.length === 0 && !error ? (
          <div style={styles.empty}>
            No queries yet. Head to the dashboard to ask your first question.
          </div>
        ) : (
          history.map((item) => (
            <div
              key={item.id}
              style={styles.card}
              role="button"
              tabIndex={0}
              aria-expanded={expanded === item.id}
              onClick={() => setExpanded(expanded === item.id ? null : item.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setExpanded(expanded === item.id ? null : item.id);
                }
              }}
            >
              <div style={styles.cardHeader}>
                <div style={styles.question}>{item.question}</div>
                <div style={styles.date}>
                  {formatDate(item.created_at)}
                </div>
              </div>
              {expanded === item.id && item.response && (
                <div style={styles.responseContainer}>
                  <div style={styles.responseText}>
                    <ReactMarkdown>{item.response}</ReactMarkdown>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default HistoryPage;
