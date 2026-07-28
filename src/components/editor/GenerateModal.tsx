import { useState } from 'react';
import { X, Copy, Download, Check } from 'lucide-react';
import { downloadTextFile } from '../../utils/elements';

interface Props {
  html: string;
  onClose: () => void;
}

export function GenerateModal({ html, onClose }: Props) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(html);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Handlebars HTML Template</h2>
          <button className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <p className="modal-desc">
          Puppeteer-ready HTML with absolute positioning. Placeholders are preserved — sample
          data is never substituted.
        </p>
        <div className="modal-actions">
          <button className="btn-secondary" onClick={copy}>
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            className="btn-secondary"
            onClick={() => downloadTextFile('template.hbs.html', html, 'text/html')}
          >
            <Download size={16} />
            Download
          </button>
        </div>
        <pre className="html-preview">{html}</pre>
      </div>
    </div>
  );
}
