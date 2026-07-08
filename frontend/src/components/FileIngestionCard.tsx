import { useState, useRef } from 'react';
import { apiCall } from '../api';
import { Folder } from 'lucide-react';

interface FileIngestionCardProps {
  onNext: (runId: string) => void;
  onCancel: () => void;
}

export default function FileIngestionCard({ onNext, onCancel }: FileIngestionCardProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = async (file: File) => {
    setLoading(true);
    setError(null);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await apiCall('/sharesync/ingest', formData, true);
      setTimeout(() => {
        onNext(response.run_id);
      }, 500);
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processFile(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (ext === 'xlsx' || ext === 'csv') {
        await processFile(file);
      } else {
        setError('Only .xlsx and .csv files are supported.');
      }
    }
  };

  return (
    <div className="wizard-card step-1">
      <h3>File Ingestion</h3>
      {error && <div className="error-alert">{error}</div>}

      {loading ? (
        <div className="skeleton-container">
          <div className="skeleton" style={{ height: '20px', width: '100%', marginBottom: '10px' }}></div>
          <div className="skeleton" style={{ height: '60px', width: '100%' }}></div>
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
          <p className="drop-title">Drop your file here</p>
          <p className="drop-subtitle">or click to browse — .xlsx or .csv</p>
          <input
            type="file"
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
      </div>
    </div>
  );
}
