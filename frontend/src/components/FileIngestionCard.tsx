import { useRef, useState } from 'react';
import { Folder } from 'lucide-react';
import { apiCall } from '../api';

interface IngestedSheet {
  name: string;
  file_name?: string;
  original_name?: string;
  rows: number;
  columns: number;
}

interface IngestResponse {
  run_id: string;
  sheet_count: number;
  sheets: IngestedSheet[];
}

interface FileIngestionCardProps {
  onNext: (runId: string) => void;
  onCancel: () => void;
}

export default function FileIngestionCard({ onNext, onCancel }: FileIngestionCardProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [ingestResult, setIngestResult] = useState<IngestResponse | null>(null);
  const [selectedSheets, setSelectedSheets] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFiles = async (files: File[]) => {
    setLoading(true);
    setError(null);
    const formData = new FormData();
    files.forEach(file => formData.append('file', file));

    try {
      const response: IngestResponse = await apiCall('/sharesync/ingest', formData, true);
      if (response.sheet_count === 1) {
        onNext(response.run_id);
        return;
      }
      setIngestResult(response);
      setSelectedSheets(response.sheets.map(sheet => sheet.name));
      setLoading(false);
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length) await processFiles(files);
  };

  const handleDrag = (event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(event.type === 'dragenter' || event.type === 'dragover');
  };

  const handleDrop = async (event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);

    const files = Array.from(event.dataTransfer.files ?? []);
    if (!files.length) return;
    const invalid = files.some(file => !['xlsx', 'csv'].includes(file.name.split('.').pop()?.toLowerCase() ?? ''));
    if (invalid) {
      setError('Only .xlsx and .csv files are supported.');
      return;
    }
    await processFiles(files);
  };

  const toggleSheet = (sheetName: string) => {
    setSelectedSheets(current =>
      current.includes(sheetName)
        ? current.filter(name => name !== sheetName)
        : [...current, sheetName],
    );
  };

  const continueWithSheets = async () => {
    if (!ingestResult || !selectedSheets.length) return;
    setLoading(true);
    setError(null);
    try {
      await apiCall('/sharesync/select-sheet', {
        run_id: ingestResult.run_id,
        sheet_names: selectedSheets,
        mode: selectedSheets.length > 1 ? 'merge' : 'single',
      });
      onNext(ingestResult.run_id);
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="wizard-card step-1">
      <h3>File Ingestion</h3>
      {error && <div className="error-alert">{error}</div>}

      {loading ? (
        <div className="skeleton-container">
          <div className="skeleton" style={{ height: '20px', width: '100%', marginBottom: '10px' }} />
          <div className="skeleton" style={{ height: '60px', width: '100%' }} />
        </div>
      ) : ingestResult ? (
        <div className="sheet-selection">
          <p className="sheet-selection-title">Choose the sheets to import</p>
          {ingestResult.sheets.map(sheet => (
            <label className="sheet-option" key={sheet.name}>
              <input
                type="checkbox"
                checked={selectedSheets.includes(sheet.name)}
                onChange={() => toggleSheet(sheet.name)}
              />
              <span>
                <strong>{sheet.original_name || sheet.name}</strong>
                {sheet.file_name && <small>{sheet.file_name}</small>}
                <small>{sheet.rows} rows × {sheet.columns} columns</small>
              </span>
            </label>
          ))}
        </div>
      ) : (
        <div
          className={`drop-zone ${dragActive ? 'active' : ''}`}
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <Folder size={48} className="folder-icon" />
          <p className="drop-title">Drop your files here</p>
          <p className="drop-subtitle">or click to browse — .xlsx or .csv</p>
          <input
            type="file"
            multiple
            accept=".xlsx,.csv"
            id="wizard-file-upload"
            ref={fileInputRef}
            onChange={handleUpload}
            style={{ display: 'none' }}
          />
        </div>
      )}

      <div className="card-footer">
        <button className="cancel-btn" onClick={onCancel} disabled={loading}>Cancel this step</button>
        {ingestResult && (
          <button
            className="primary-btn"
            onClick={continueWithSheets}
            disabled={loading || selectedSheets.length === 0}
          >
            Continue
          </button>
        )}
      </div>
    </div>
  );
}
