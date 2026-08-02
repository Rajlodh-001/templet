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
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl border border-slate-200/80 p-6 flex flex-col w-full max-w-[650px] max-h-[85vh] transform transition-all select-none" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h2 className="text-slate-900 font-bold text-lg margin-0">Handlebars HTML Template</h2>
          <button className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-md cursor-pointer transition-colors" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <p className="text-xs leading-relaxed text-slate-500 mt-2">
          Puppeteer-ready HTML with absolute positioning. Placeholders are preserved — sample
          data is never substituted.
        </p>
        <div className="flex items-center gap-2 mt-4 pb-4 border-b border-slate-100">
          <button className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:border-slate-350 hover:bg-slate-50 text-slate-700 rounded-md text-xs font-medium cursor-pointer transition-all shadow-xs" onClick={copy}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:border-slate-350 hover:bg-slate-50 text-slate-700 rounded-md text-xs font-medium cursor-pointer transition-all shadow-xs"
            onClick={() => downloadTextFile('template.hbs.html', html, 'text/html')}
          >
            <Download size={14} />
            Download
          </button>
        </div>
        <pre className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-700 overflow-auto max-h-[350px] select-text">{html}</pre>
      </div>
    </div>
  );
}
