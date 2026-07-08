import { useEffect, useState } from 'react';
import { apiGet, apiCall } from '../api';

interface PreImportReviewCardProps {
  runId: string;
  onNext: () => void;
  onCancel: () => void;
  onGoBack: (step: number, endpoint: string) => void;
}

export default function PreImportReviewCard({ runId, onNext, onCancel, onGoBack }: PreImportReviewCardProps) {
  const [loading, setLoading] = useState(true);
  const [review, setReview] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiGet(`/sharesync/review/${runId}`)
      .then(res => setReview(res))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [runId]);

  const handleStartImport = async () => {
    setLoading(true);
    try {
      await apiCall('/sharesync/confirm-import', { run_id: runId, confirm: true });
      onNext();
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="wizard-card step-6">
      <h3>Pre-Import Review</h3>
      {error && <div className="error-alert">{error}</div>}

      {loading ? (
        <div className="skeleton-container">
          <div className="skeleton" style={{ height: '200px', width: '100%' }}></div>
        </div>
      ) : review ? (
        <div className="review-container">
          <table className="review-table">
            <tbody>
              <tr><th>File</th><td>{review.file}</td></tr>
              <tr><th>Destination</th><td>{review.destination}</td></tr>
              <tr><th>List Name</th><td>{review.list_name}</td></tr>
              <tr><th>Rows</th><td>{review.rows}</td></tr>
              <tr><th>Columns</th><td>{review.columns}</td></tr>
            </tbody>
          </table>

          <div className="review-actions mt-4">
            <button className="secondary-btn" onClick={() => onGoBack(3, 'column-analysis')}>Edit Columns</button>
            <button className="primary-btn pulse" onClick={handleStartImport}>Start Import</button>
          </div>
        </div>
      ) : null}

      <div className="card-footer">
        <button className="cancel-btn" onClick={onCancel} disabled={loading}>Cancel this step</button>
      </div>
    </div>
  );
}
