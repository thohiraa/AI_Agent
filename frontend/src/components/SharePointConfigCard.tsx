import { useState } from 'react';
import { apiCall } from '../api';

interface SharePointConfigCardProps {
  runId: string;
  onNext: (listName: string) => void;
  onCancel: () => void;
}

export default function SharePointConfigCard({ runId, onNext, onCancel }: SharePointConfigCardProps) {
  const [listName, setListName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleNext = async () => {
    if (!listName.trim()) return;
    setLoading(true);
    try {
      await apiCall('/sharesync/sp-config', { run_id: runId, list_name: listName });
      onNext(listName);
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="wizard-card step-4">
      <h3>SharePoint Configuration</h3>
      {error && <div className="error-alert">{error}</div>}

      <div className="config-form">
        <label>
          Target List Name
          <input
            type="text"
            value={listName}
            onChange={e => setListName(e.target.value)}
            placeholder="e.g. MigrationData"
            disabled={loading}
          />
        </label>

        <p className="help-text">We'll connect to the default SharePoint site automatically.</p>

        <button className="primary-btn" onClick={handleNext} disabled={loading || !listName.trim()}>
          {loading ? 'Connecting...' : 'Next'}
        </button>
      </div>

      <div className="card-footer">
        <button className="cancel-btn" onClick={onCancel} disabled={loading}>Cancel this step</button>
      </div>
    </div>
  );
}
