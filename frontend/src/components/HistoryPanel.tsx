import { useEffect, useState } from 'react';
import { apiGet } from '../api';

interface HistoryItem {
  run_id: string;
  file_name: string;
  status: string;
  created_at: string;
}

export default function HistoryPanel() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiGet('/sharesync/history')
      .then((data) => {
        setHistory(data.history);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return <div style={{ padding: '16px', textAlign: 'center' }}>Loading history...</div>;
  }

  if (error) {
    return <div className="error-alert" style={{ margin: '16px' }}>Error loading history: {error}</div>;
  }

  if (history.length === 0) {
    return (
      <div style={{ padding: '16px', textAlign: 'center', color: 'var(--sw-text-muted)' }}>
        No upload history found.
      </div>
    );
  }

  return (
    <div className="history-panel" style={{ padding: '16px' }}>
      <div className="history-list" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {history.map((item) => (
          <div key={item.run_id} className="history-card" style={{
            background: 'white',
            border: '1px solid var(--sw-border)',
            borderRadius: '8px',
            padding: '12px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <strong>{item.file_name}</strong>
              <span className={`status-badge ${item.status.toLowerCase()}`} style={{
                fontSize: '0.8em',
                padding: '2px 8px',
                borderRadius: '12px',
                background: item.status.includes('COMPLETED') ? '#e6f4ea' : '#fce8e6',
                color: item.status.includes('COMPLETED') ? '#1e8e3e' : '#d93025'
              }}>
                {item.status.replace(/_/g, ' ')}
              </span>
            </div>
            <div style={{ fontSize: '0.85em', color: 'var(--sw-text-muted)' }}>
              Date: {new Date(item.created_at).toLocaleString()}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
