import { useEffect, useState } from 'react';
import { apiCall } from '../api';

interface SectionSelectionCardProps {
  runId: string;
  onNext: () => void;
  onCancel: () => void;
}

export default function SectionSelectionCard({ runId, onNext, onCancel }: SectionSelectionCardProps) {
  const [loading, setLoading] = useState(true);
  const [sections, setSections] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Step 2 has two parts: decompose, then select strategy
    apiCall('/sharesync/decompose', { run_id: runId })
      .then(res => {
        setSections(res.sections);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [runId]);

  const handleStrategySelect = async (strategy: string) => {
    setLoading(true);
    try {
      await apiCall('/sharesync/select-strategy', { run_id: runId, strategy });
      onNext();
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="wizard-card step-2">
      <h3>Structural Decomposition</h3>
      {error && <div className="error-alert">{error}</div>}

      {loading ? (
        <div className="skeleton-container">
          <div className="skeleton" style={{ height: '40px', width: '100%', marginBottom: '10px' }}></div>
          <div className="skeleton" style={{ height: '40px', width: '100%', marginBottom: '10px' }}></div>
        </div>
      ) : (
        <div className="sections-container">
          <p>We found {sections.length} sections in your sheet.</p>
          <div className="strategies">
            <button className="strategy-card" onClick={() => handleStrategySelect('primary')}>
              <h4>Primary Table Only</h4>
              <p>Import just the main data table.</p>
            </button>
            <button className="strategy-card" onClick={() => handleStrategySelect('with_metadata')}>
              <h4>Data + Metadata</h4>
              <p>Include metadata as extra columns.</p>
            </button>
            <button className="strategy-card" onClick={() => handleStrategySelect('separate_lists')}>
              <h4>All Sections</h4>
              <p>Import everything detected.</p>
            </button>
          </div>
        </div>
      )}

      <div className="card-footer">
        <button className="cancel-btn" onClick={onCancel} disabled={loading}>Cancel this step</button>
      </div>
    </div>
  );
}
