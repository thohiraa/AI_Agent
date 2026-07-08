import { useEffect, useState, useRef } from 'react';
import { createWebSocket } from '../api';

interface ImportProgressCardProps {
  runId: string;
  onNext: () => void;
  onCancel: () => void;
}

export default function ImportProgressCard({ runId, onNext, onCancel }: ImportProgressCardProps) {
  const [progress, setProgress] = useState<any>({ percent: 0, success_count: 0, skipped_count: 0, failed_count: 0 });
  const [error, setError] = useState<string | null>(null);
  const wsInitialized = useRef(false);

  useEffect(() => {
    if (wsInitialized.current) return;
    wsInitialized.current = true;
    
    const ws = createWebSocket(runId);

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'progress') {
        setProgress(data);
      } else if (data.type === 'complete') {
        ws.close();
        onNext();
      } else if (data.type === 'error') {
        setError(data.detail);
        ws.close();
      }
    };

    ws.onerror = (e) => {
      console.error('WebSocket Error', e);
      setError('WebSocket connection error.');
    };

    return () => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
  }, [runId, onNext]);

  return (
    <div className="wizard-card step-7">
      <h3>Import Execution</h3>
      {error && <div className="error-alert">{error}</div>}

      <div className="progress-container">
        <div className="progress-bar-large">
          <div className="progress-fill" style={{ width: `${progress.percent}%` }}></div>
        </div>
        <p className="text-center">{progress.percent}% Complete</p>

        <div className="stats-row mt-4">
          <div className="stat success">
            <span>Success</span>
            <strong>{progress.success_count}</strong>
          </div>
          <div className="stat skipped">
            <span>Skipped</span>
            <strong>{progress.skipped_count}</strong>
          </div>
          <div className="stat failed">
            <span>Failed</span>
            <strong>{progress.failed_count}</strong>
          </div>
        </div>
      </div>

      <div className="card-footer">
        <button className="cancel-btn" onClick={onCancel}>Cancel this step</button>
      </div>
    </div>
  );
}
