import { useEffect, useRef, useState } from 'react';
import { apiCall } from '../api';
import { CheckCircle } from 'lucide-react';

interface ListValidationCardProps {
  runId: string;
  listName: string;
  onNext: () => void;
  onCancel: () => void;
}

export default function ListValidationCard({ runId, listName, onNext, onCancel }: ListValidationCardProps) {
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const onNextRef = useRef(onNext);

  useEffect(() => {
    onNextRef.current = onNext;
  }, [onNext]);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    setLoading(true);
    apiCall('/sharesync/validate-list', { run_id: runId, list_name: listName })
      .then(res => {
        if (cancelled) return;
        setResult(res);
        timer = setTimeout(() => onNextRef.current(), 1500); // Auto-advance after showing success
      })
      .catch(err => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [runId, listName]);

  return (
    <div className="wizard-card step-5">
      <h3>List Validation</h3>
      {error && <div className="error-alert">{error}</div>}

      {loading ? (
        <div className="skeleton-container">
          <div className="skeleton" style={{ height: '40px', width: '100%' }}></div>
        </div>
      ) : result ? (
        <div className="validation-success">
          <CheckCircle size={32} className="success-icon" />
          <p>{result.created ? '🆕 Creating new list...' : '✅ List exists and is ready.'}</p>
        </div>
      ) : null}

      <div className="card-footer">
        <button className="cancel-btn" onClick={onCancel} disabled={loading}>Cancel this step</button>
      </div>
    </div>
  );
}
