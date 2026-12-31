import React from 'react';
import { X, ExternalLink, FileText } from 'lucide-react';
import { resolveAssetUrl } from '../api';

export default function PdfPreviewModal({ paper, onClose }) {
  if (!paper) return null;
  const pdfUrl = resolveAssetUrl(paper.file_path);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl h-[86vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-[#0f1c36] text-white">
          <div className="flex items-center gap-3 min-w-0">
            <FileText className="w-5 h-5 text-gold-400 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-semibold text-base truncate">{paper.title}</h3>
              <p className="text-xs text-slate-300 truncate">
                {paper.category_name} • {String(paper.mode).toUpperCase()} • {paper.file_name}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={pdfUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-gold-400 transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open PDF
            </a>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition"
              aria-label="Close preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        <div className="flex-1 bg-slate-100">
          <iframe
            src={pdfUrl}
            title={paper.title}
            className="w-full h-full border-0"
          />
        </div>
      </div>
    </div>
  );
}

