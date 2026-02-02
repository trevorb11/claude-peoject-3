import React, { useState, useEffect, useCallback } from 'react';
import { getDocuments, uploadDocument, toggleDocument, deleteDocument, getClientInfo } from '../services/api';

const styles = {
  container: {
    padding: '2rem',
    maxWidth: '900px',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '2rem',
  },
  title: {
    fontSize: '1.5rem',
    fontWeight: 700,
    color: '#f1f5f9',
    margin: 0,
  },
  subtitle: {
    fontSize: '0.85rem',
    color: '#64748b',
    marginTop: '0.25rem',
  },
  statsBar: {
    display: 'flex',
    gap: '1.5rem',
    marginBottom: '2rem',
  },
  stat: {
    background: '#1e293b',
    border: '1px solid #334155',
    borderRadius: '10px',
    padding: '1rem 1.5rem',
    flex: 1,
  },
  statLabel: {
    fontSize: '0.75rem',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    marginBottom: '0.25rem',
  },
  statValue: {
    fontSize: '1.5rem',
    fontWeight: 700,
    color: '#f1f5f9',
  },
  uploadZone: {
    border: '2px dashed #334155',
    borderRadius: '12px',
    padding: '2rem',
    textAlign: 'center',
    marginBottom: '2rem',
    cursor: 'pointer',
    transition: 'border-color 0.2s',
  },
  uploadIcon: {
    fontSize: '2rem',
    marginBottom: '0.5rem',
  },
  uploadText: {
    fontSize: '0.95rem',
    color: '#94a3b8',
    marginBottom: '0.25rem',
  },
  uploadHint: {
    fontSize: '0.8rem',
    color: '#64748b',
  },
  fileInput: {
    display: 'none',
  },
  docList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  docCard: (active) => ({
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    background: '#1e293b',
    border: `1px solid ${active ? '#334155' : '#1e293b'}`,
    borderRadius: '10px',
    padding: '1rem 1.25rem',
    opacity: active ? 1 : 0.5,
  }),
  docIcon: {
    fontSize: '1.5rem',
    flexShrink: 0,
  },
  docInfo: {
    flex: 1,
    minWidth: 0,
  },
  docName: {
    fontSize: '0.95rem',
    fontWeight: 600,
    color: '#f1f5f9',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  docMeta: {
    fontSize: '0.8rem',
    color: '#64748b',
    display: 'flex',
    gap: '1rem',
    marginTop: '0.15rem',
  },
  docActions: {
    display: 'flex',
    gap: '0.5rem',
    flexShrink: 0,
  },
  toggleBtn: (active) => ({
    padding: '0.4rem 0.8rem',
    background: active ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
    border: `1px solid ${active ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
    color: active ? '#22c55e' : '#ef4444',
    borderRadius: '6px',
    fontSize: '0.8rem',
    cursor: 'pointer',
  }),
  deleteBtn: {
    padding: '0.4rem 0.8rem',
    background: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    color: '#ef4444',
    borderRadius: '6px',
    fontSize: '0.8rem',
    cursor: 'pointer',
  },
  alert: (type) => ({
    padding: '0.75rem 1rem',
    borderRadius: '8px',
    fontSize: '0.85rem',
    marginBottom: '1rem',
    background: type === 'success' ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
    border: `1px solid ${type === 'success' ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
    color: type === 'success' ? '#86efac' : '#fca5a5',
  }),
  uploading: {
    padding: '1rem',
    textAlign: 'center',
    color: '#94a3b8',
    fontSize: '0.9rem',
  },
};

function DocumentsPage() {
  const [documents, setDocuments] = useState([]);
  const [clientInfo, setClientInfo] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const [docs, info] = await Promise.all([getDocuments(), getClientInfo()]);
      setDocuments(docs);
      setClientInfo(info);
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setMessage(null);

    try {
      const result = await uploadDocument(file);
      setMessage({
        type: 'success',
        text: `${result.filename} uploaded successfully (~${result.tokenEstimate.toLocaleString()} tokens)`,
      });
      await loadData();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function handleToggle(id) {
    try {
      await toggleDocument(id);
      await loadData();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }

  async function handleDelete(id, filename) {
    if (!window.confirm(`Delete "${filename}"? This cannot be undone.`)) return;
    try {
      await deleteDocument(id);
      setMessage({ type: 'success', text: `${filename} deleted` });
      await loadData();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }

  const activeDocs = documents.filter((d) => d.is_active);
  const totalTokens = activeDocs.reduce((sum, d) => sum + d.token_estimate, 0);

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Document Manager</h1>
          <div style={styles.subtitle}>
            Upload competitive analysis reports to power the battle card assistant
          </div>
        </div>
      </div>

      <div style={styles.statsBar}>
        <div style={styles.stat}>
          <div style={styles.statLabel}>Active Reports</div>
          <div style={styles.statValue}>{activeDocs.length}</div>
        </div>
        <div style={styles.stat}>
          <div style={styles.statLabel}>Total Documents</div>
          <div style={styles.statValue}>{documents.length}</div>
        </div>
        <div style={styles.stat}>
          <div style={styles.statLabel}>Context Tokens</div>
          <div style={styles.statValue}>{totalTokens.toLocaleString()}</div>
        </div>
      </div>

      {message && <div style={styles.alert(message.type)}>{message.text}</div>}

      <label style={styles.uploadZone}>
        <div style={styles.uploadIcon}>📎</div>
        <div style={styles.uploadText}>
          {uploading ? 'Uploading and parsing...' : 'Click to upload a research report'}
        </div>
        <div style={styles.uploadHint}>.docx and .pdf files supported (up to 50MB)</div>
        <input
          type="file"
          accept=".docx,.pdf"
          onChange={handleUpload}
          style={styles.fileInput}
          disabled={uploading}
        />
      </label>

      <div style={styles.docList}>
        {documents.map((doc) => (
          <div key={doc.id} style={styles.docCard(doc.is_active)}>
            <div style={styles.docIcon}>{doc.filename.endsWith('.pdf') ? '📕' : '📘'}</div>
            <div style={styles.docInfo}>
              <div style={styles.docName}>{doc.filename}</div>
              <div style={styles.docMeta}>
                <span>~{doc.token_estimate.toLocaleString()} tokens</span>
                <span>{new Date(doc.uploaded_at).toLocaleDateString()}</span>
                <span>{doc.is_active ? 'Active' : 'Inactive'}</span>
              </div>
            </div>
            <div style={styles.docActions}>
              <button
                style={styles.toggleBtn(doc.is_active)}
                onClick={() => handleToggle(doc.id)}
              >
                {doc.is_active ? 'Disable' : 'Enable'}
              </button>
              <button
                style={styles.deleteBtn}
                onClick={() => handleDelete(doc.id, doc.filename)}
              >
                Delete
              </button>
            </div>
          </div>
        ))}

        {documents.length === 0 && (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
            No documents uploaded yet. Upload your first competitive analysis report above.
          </div>
        )}
      </div>
    </div>
  );
}

export default DocumentsPage;
