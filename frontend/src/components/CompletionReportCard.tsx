import { useEffect, useState } from 'react';
import { apiGet } from '../api';
import { FileText, Download } from 'lucide-react';

interface CompletionReportCardProps {
  runId: string;
  onComplete: () => void;
}

export default function CompletionReportCard({ runId, onComplete }: CompletionReportCardProps) {
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiGet(`/sharesync/report/${runId}`)
      .then(res => setReport(res))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [runId]);

  return (
    <div className="wizard-card step-8">
      <h3>Completion Report</h3>
      {error && <div className="error-alert">{error}</div>}

      {loading ? (
        <div className="skeleton-container">
          <div className="skeleton" style={{ height: '100px', width: '100%' }}></div>
        </div>
      ) : report ? (
        <div className="report-container">
          <div className="stats-summary">
            <p>Total Rows: <strong>{report.total_rows}</strong></p>
            <p>Duration: <strong>{report.duration}</strong></p>
          </div>

          <div className="mt-4 flex gap-2">
            <a href={report.audit_json_url} target="_blank" className="secondary-btn" rel="noreferrer">
              <FileText size={16} className="mr-2" /> JSON Report
            </a>
            <a href={report.audit_md_url} target="_blank" className="secondary-btn" rel="noreferrer">
              <Download size={16} className="mr-2" /> Markdown Report
            </a>
          </div>

          <button className="primary-btn mt-6" onClick={onComplete}>Finish</button>
        </div>
      ) : null}
    </div>
  );
}
