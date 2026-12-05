import React, { useState, useRef } from 'react';
import {
  FileText,
  Printer,
  Copy,
  Check,
  CloudUpload,
  Table as TableIcon,
  Wand2,
  Loader2,
  X,
} from 'lucide-react';
import { renderMathInHtml } from '../services/mathRenderer';
import {
  exportMarkdownToWordDoc,
  exportMarkdownTableToExcel,
  runInlineAiEdit,
} from '../services/teacherToolsService';

interface MarkdownResultPanelProps {
  title: string;
  subtitle?: string;
  content: string;
  onContentChange?: (nextContent: string) => void;
  exportFilename: string;
  allowExcelTableExport?: boolean;
  onSaveToCloud?: (content: string) => void;
  isSavingCloud?: boolean;
  docContext?: string;
  extraActions?: React.ReactNode;
}

const QUICK_AI_ACTIONS = [
  { label: 'Làm ngắn gọn hơn', instruction: 'Viết lại đoạn này súc tích, ngắn gọn hơn nhưng vẫn giữ đủ ý chính và đúng cấu trúc.' },
  { label: 'Đổi câu hỏi / ví dụ khác', instruction: 'Thay thế bằng câu hỏi hoặc ví dụ mới tương đương về mức độ nhưng sinh động, gắn thực tế hơn.' },
  { label: 'Thêm trò chơi / tương tác', instruction: 'Bổ sung một hoạt động tương tác hoặc trò chơi học tập ngắn (3–5 phút) lồng ghép vào đoạn này.' },
  { label: 'Tăng độ khó / vận dụng', instruction: 'Nâng mức độ tư duy của đoạn này lên mức vận dụng, gắn tình huống thực tiễn.' },
];

function renderMarkdownBlocks(markdown: string): React.ReactNode {
  const lines = markdown.split('\n');
  const nodes: React.ReactNode[] = [];
  let tableRows: string[][] = [];
  let idxKey = 0;

  const formatInline = (text: string) => {
    const html = text
      .replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold text-slate-900 dark:text-white">$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`(.*?)`/g, '<code class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-xs font-mono">$1</code>');
    return renderMathInHtml(html);
  };

  const flushTable = () => {
    if (tableRows.length === 0) return;
    const validRows = tableRows.filter((r) => !r.every((c) => /^[-:\s]+$/.test(c)));
    if (validRows.length === 0) {
      tableRows = [];
      return;
    }
    const headers = validRows[0];
    const bodyRows = validRows.slice(1);
    nodes.push(
      <div key={`tbl-${idxKey++}`} className="my-4 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-slate-100/90 dark:bg-slate-800/90 text-slate-900 dark:text-slate-100">
              {headers.map((h, i) => (
                <th
                  key={i}
                  className="px-3 py-2.5 text-left font-semibold border-b border-r last:border-r-0 border-slate-200 dark:border-slate-700 align-top"
                  dangerouslySetInnerHTML={{ __html: formatInline(h) }}
                />
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900">
            {bodyRows.map((row, rIdx) => (
              <tr key={rIdx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                {headers.map((_, cIdx) => (
                  <td
                    key={cIdx}
                    className="px-3 py-2.5 border-r last:border-r-0 border-slate-200/80 dark:border-slate-800 align-top text-slate-700 dark:text-slate-300 leading-relaxed"
                    dangerouslySetInnerHTML={{
                      __html: formatInline((row[cIdx] || '').replace(/<br\s*\/?>/gi, '<br/>')),
                    }}
                  />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
    tableRows = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.startsWith('|') && line.endsWith('|')) {
      tableRows.push(line.split('|').slice(1, -1).map((c) => c.trim()));
      continue;
    }
    if (tableRows.length > 0) flushTable();

    if (!line) {
      nodes.push(<div key={`sp-${idxKey++}`} className="h-2" />);
    } else if (line.startsWith('```')) {
      continue;
    } else if (line.startsWith('# ')) {
      nodes.push(
        <h2
          key={`h1-${idxKey++}`}
          className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mt-4 mb-2 pb-1.5 border-b border-slate-200 dark:border-slate-800"
          dangerouslySetInnerHTML={{ __html: formatInline(line.slice(2)) }}
        />
      );
    } else if (line.startsWith('## ')) {
      nodes.push(
        <h3
          key={`h2-${idxKey++}`}
          className="text-base sm:text-lg font-bold text-indigo-800 dark:text-indigo-300 mt-5 mb-2"
          dangerouslySetInnerHTML={{ __html: formatInline(line.slice(3)) }}
        />
      );
    } else if (line.startsWith('### ')) {
      nodes.push(
        <h4
          key={`h3-${idxKey++}`}
          className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 mt-3.5 mb-1.5"
          dangerouslySetInnerHTML={{ __html: formatInline(line.slice(4)) }}
        />
      );
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      nodes.push(
        <div key={`li-${idxKey++}`} className="flex items-start gap-2 pl-2 my-1 text-sm sm:text-[15px] leading-relaxed text-slate-700 dark:text-slate-300">
          <span className="text-indigo-500 mt-0.5 shrink-0">•</span>
          <span dangerouslySetInnerHTML={{ __html: formatInline(line.slice(2)) }} />
        </div>
      );
    } else {
      nodes.push(
        <p
          key={`p-${idxKey++}`}
          className="my-1.5 text-sm sm:text-[15px] leading-relaxed text-slate-700 dark:text-slate-300"
          dangerouslySetInnerHTML={{ __html: formatInline(line) }}
        />
      );
    }
  }
  if (tableRows.length > 0) flushTable();
  return nodes;
}

const MarkdownResultPanel: React.FC<MarkdownResultPanelProps> = ({
  title,
  subtitle,
  content,
  onContentChange,
  exportFilename,
  allowExcelTableExport = false,
  onSaveToCloud,
  isSavingCloud = false,
  docContext,
  extraActions,
}) => {
  const [copied, setCopied] = useState(false);
  const [isEditingRaw, setIsEditingRaw] = useState(false);
  const [selectedText, setSelectedText] = useState('');
  const [customAiPrompt, setCustomAiPrompt] = useState('');
  const [isAiRewriting, setIsAiRewriting] = useState(false);
  const [aiEditError, setAiEditError] = useState<string | null>(null);
  const contentContainerRef = useRef<HTMLDivElement>(null);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  const handleTextSelection = () => {
    if (!onContentChange) return;
    const sel = window.getSelection()?.toString().trim() || '';
    if (sel.length >= 12) {
      setSelectedText(sel);
      setAiEditError(null);
    }
  };

  const handleApplyInlineAiEdit = async (actionLabel: string, customInstruction?: string) => {
    if (!selectedText || !onContentChange) return;
    setIsAiRewriting(true);
    setAiEditError(null);
    try {
      const replacement = await runInlineAiEdit({
        selectedText,
        actionLabel,
        customInstruction,
        docContext: docContext || title,
      });

      if (replacement) {
        if (content.includes(selectedText)) {
          onContentChange(content.replace(selectedText, replacement));
        } else {
          // So khớp linh hoạt bỏ ký tự Markdown
          const firstLine = selectedText.split('\n')[0].trim().slice(0, 40);
          const lines = content.split('\n');
          const matchIdx = lines.findIndex((l) => l.replace(/[*_`#]/g, '').includes(firstLine));
          if (matchIdx !== -1) {
            lines.splice(matchIdx, 1, replacement);
            onContentChange(lines.join('\n'));
          } else {
            onContentChange(`${content}\n\n---\n${replacement}`);
          }
        }
        setSelectedText('');
        setCustomAiPrompt('');
      }
    } catch (err: any) {
      setAiEditError(err?.message || 'Không thể chỉnh sửa đoạn này.');
    } finally {
      setIsAiRewriting(false);
    }
  };

  const hasTable = content.includes('|') && content.includes('---');

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      {/* Header Toolbar */}
      <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-900">
        <div className="min-w-0">
          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">{title}</h3>
          {subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {extraActions}

          {onContentChange && (
            <button
              type="button"
              onClick={() => setIsEditingRaw((prev) => !prev)}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer whitespace-nowrap"
            >
              {isEditingRaw ? 'Xem bản trình bày' : 'Sửa trực tiếp'}
            </button>
          )}

          <button
            type="button"
            onClick={() => exportMarkdownToWordDoc(content, exportFilename, title)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Xuất Word (.doc)</span>
          </button>

          {allowExcelTableExport && hasTable && (
            <button
              type="button"
              onClick={() => exportMarkdownTableToExcel(content, exportFilename)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition cursor-pointer whitespace-nowrap"
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>Xuất Excel</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>In A4</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer whitespace-nowrap"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
          </button>

          {onSaveToCloud && (
            <button
              type="button"
              onClick={() => onSaveToCloud(content)}
              disabled={isSavingCloud}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              {isSavingCloud ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CloudUpload className="w-3.5 h-3.5" />}
              <span>Lưu Đám mây</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline AI Quick-Edit Bar when text is highlighted */}
      {onContentChange && selectedText && !isEditingRaw && (
        <div className="px-4 sm:px-6 py-3 bg-indigo-50/90 dark:bg-indigo-950/50 border-b border-indigo-200 dark:border-indigo-900 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-900 dark:text-indigo-200">
              <Wand2 className="w-4 h-4 shrink-0" />
              <span>Chỉnh sửa nhanh bằng AI cho đoạn đang chọn ({selectedText.length} ký tự)</span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedText('')}
              className="text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white cursor-pointer"
              aria-label="Đóng thanh chỉnh sửa AI"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_AI_ACTIONS.map((act) => (
              <button
                key={act.label}
                type="button"
                disabled={isAiRewriting}
                onClick={() => handleApplyInlineAiEdit(act.label, act.instruction)}
                className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition cursor-pointer disabled:opacity-50"
              >
                {act.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={customAiPrompt}
              onChange={(e) => setCustomAiPrompt(e.target.value)}
              placeholder="Hoặc nhập yêu cầu chỉnh sửa riêng (VD: đổi sang bài toán thực tế lớp 5)..."
              className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="button"
              disabled={isAiRewriting || !customAiPrompt.trim()}
              onClick={() => handleApplyInlineAiEdit('Yêu cầu tùy chỉnh', customAiPrompt)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {isAiRewriting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
              <span>Áp dụng</span>
            </button>
          </div>
          {aiEditError && <p className="text-xs text-red-600 dark:text-red-400">{aiEditError}</p>}
        </div>
      )}

      {/* Hint bar */}
      {onContentChange && !selectedText && !isEditingRaw && (
        <div className="px-4 sm:px-6 py-2 bg-slate-50/50 dark:bg-slate-900/60 border-b border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
          Mẹo: Bôi đen bất kỳ câu hỏi hoặc hoạt động nào bên dưới để chỉnh sửa nhanh từng phần bằng AI mà không cần tạo lại cả bài.
        </div>
      )}

      {/* Body */}
      <div
        id="print-area"
        ref={contentContainerRef}
        onMouseUp={handleTextSelection}
        className="p-4 sm:p-6 lg:p-8"
      >
        {isEditingRaw && onContentChange ? (
          <textarea
            value={content}
            onChange={(e) => onContentChange(e.target.value)}
            rows={22}
            className="w-full font-mono text-xs sm:text-sm p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        ) : (
          <div className="max-w-none">{renderMarkdownBlocks(content)}</div>
        )}
      </div>
    </div>
  );
};

export default MarkdownResultPanel;
