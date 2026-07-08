import { useEffect, useState } from 'react';
import { apiCall } from '../api';

interface ColumnMappingTableProps {
  runId: string;
  onNext: () => void;
  onCancel: () => void;
}

export default function ColumnMappingTable({ runId, onNext, onCancel }: ColumnMappingTableProps) {
  const [loading, setLoading] = useState(true);
  const [columns, setColumns] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiCall('/sharesync/column-analysis', { run_id: runId })
      .then(res => setColumns(res.columns))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [runId]);

  const handleConfirm = async () => {
    setLoading(true);
    try {
      await apiCall('/sharesync/confirm-columns', { run_id: runId, columns });
      onNext();
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  const updateColumn = (index: number, field: string, value: string) => {
    const newCols = [...columns];
    newCols[index] = { ...newCols[index], [field]: value };
    setColumns(newCols);
  };

  return (
    <div className="wizard-card step-3">
      <h3>Column Analysis</h3>
      {error && <div className="error-alert">{error}</div>}

      {loading ? (
        <div className="skeleton-container">
          <div className="skeleton" style={{ height: '150px', width: '100%' }}></div>
        </div>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Display Name</th>
                <th>Type</th>
                <th>SP Field</th>
                <th>Default</th>
              </tr>
            </thead>
            <tbody>
              {columns.map((col, idx) => (
                <tr key={idx}>
                  <td>{col.display_name}</td>
                  <td>
                    <select value={col.detected_type} onChange={e => updateColumn(idx, 'detected_type', e.target.value)}>
                      <option value="string">String</option>
                      <option value="integer">Integer</option>
                      <option value="date">Date</option>
                      <option value="boolean">Boolean</option>
                      <option value="general">General</option>
                    </select>
                  </td>
                  <td>{col.sp_field_type}</td>
                  <td>{col.default || 'None'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <button className="primary-btn mt-4" onClick={handleConfirm}>Confirm Columns</button>
        </div>
      )}

      <div className="card-footer">
        <button className="cancel-btn" onClick={onCancel} disabled={loading}>Cancel this step</button>
      </div>
    </div>
  );
}
