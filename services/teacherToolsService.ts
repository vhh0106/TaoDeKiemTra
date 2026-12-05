import * as XLSX from 'xlsx';
import { postAiStream } from './apiStreamClient';
import { trackInteraction } from './analyticsService';
import { renderMathForWordExport } from './mathRenderer';
import type { TeacherToolType } from './teacherToolsPromptBuilder';

export interface ClassroomQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  isTrueFalseStatement?: string;
  isTrueAnswer?: boolean;
  explanation?: string;
  points?: number;
}

export interface ClassroomQuizDeck {
  title: string;
  subject: string;
  grade: string;
  questions: ClassroomQuizQuestion[];
}

export interface StudentCommentInput {
  id: string;
  name: string;
  level: string;
  strengths: string;
  improvements: string;
}

export interface StudentCommentOutput {
  id: string;
  name: string;
  level: string;
  comment: string;
}

export async function runTeacherTool(
  toolType: TeacherToolType,
  payload: Record<string, any>,
  options?: { pdfBase64?: string; pdfMimeType?: string }
): Promise<string> {
  const result = await postAiStream(
    '/api/teacher-tool',
    {
      toolType,
      payload,
      ...(options?.pdfBase64
        ? { pdfBase64: options.pdfBase64, pdfMimeType: options.pdfMimeType || 'application/pdf' }
        : {}),
    },
    'Không thể hoàn thành yêu cầu AI. Vui lòng thử lại!'
  );
  trackInteraction();
  return result;
}

export async function runInlineAiEdit(params: {
  selectedText: string;
  actionLabel: string;
  customInstruction?: string;
  docContext?: string;
}): Promise<string> {
  const result = await postAiStream(
    '/api/ai-inline-edit',
    params,
    'Không thể chỉnh sửa đoạn nội dung này. Vui lòng thử lại!'
  );
  return result.trim();
}

export function safeParseAiJson<T>(rawText: string): T {
  let cleaned = rawText.trim();
  const fence = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (fence && fence[1]) cleaned = fence[1].trim();
  const first = cleaned.indexOf('{');
  const last = cleaned.lastIndexOf('}');
  if (first !== -1 && last !== -1 && last > first) {
    cleaned = cleaned.slice(first, last + 1);
  }
  cleaned = cleaned.replace(/,\s*([\]}])/g, '$1');
  return JSON.parse(cleaned) as T;
}

/* ---------------------- Word Export Helper ---------------------- */
export function exportMarkdownToWordDoc(markdown: string, filename: string, docTitle: string): void {
  const safeMath = renderMathForWordExport(markdown);
  const lines = safeMath.split('\n');
  let html = '';
  let inTable = false;
  let tableRows: string[][] = [];

  const fmt = (s: string) =>
    s
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`(.*?)`/g, '<code style="background:#f1f5f9;padding:1px 4px;border-radius:3px;">$1</code>');

  const flushTable = () => {
    if (!tableRows.length) return;
    html +=
      '<table border="1" style="border-collapse:collapse;width:100%;margin:10px 0;font-family:\'Times New Roman\',serif;font-size:11.5pt;">';
    tableRows.forEach((row, idx) => {
      if (row.every((c) => /^[-:\s]+$/.test(c))) return;
      if (idx === 0) {
        html += '<tr style="background:#f1f5f9;font-weight:bold;">';
        row.forEach((c) => {
          html += `<th style="border:1px solid #475569;padding:6px 8px;text-align:left;vertical-align:top;">${fmt(c)}</th>`;
        });
        html += '</tr>';
      } else {
        html += '<tr>';
        row.forEach((c) => {
          html += `<td style="border:1px solid #64748b;padding:6px 8px;text-align:left;vertical-align:top;">${fmt(c).replace(/<br\s*\/?>/gi, '<br/>')}</td>`;
        });
        html += '</tr>';
      }
    });
    html += '</table>';
    tableRows = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.startsWith('|') && line.endsWith('|')) {
      inTable = true;
      tableRows.push(line.split('|').slice(1, -1).map((c) => c.trim()));
      continue;
    }
    if (inTable) {
      flushTable();
      inTable = false;
    }
    if (!line) {
      html += '<br/>';
    } else if (line.startsWith('### ')) {
      html += `<h3 style="font-size:12.5pt;font-weight:bold;color:#0f172a;margin:10px 0 4px;">${fmt(line.slice(4))}</h3>`;
    } else if (line.startsWith('## ')) {
      html += `<h2 style="font-size:13.5pt;font-weight:bold;color:#1e3a8a;border-bottom:1px solid #cbd5e1;padding-bottom:2px;margin:14px 0 6px;">${fmt(line.slice(3))}</h2>`;
    } else if (line.startsWith('# ')) {
      html += `<h1 style="font-size:15.5pt;font-weight:bold;color:#1e3a8a;text-align:center;margin:10px 0 8px;">${fmt(line.slice(2))}</h1>`;
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      html += `<p style="margin:3px 0 3px 16px;">• ${fmt(line.slice(2))}</p>`;
    } else {
      html += `<p style="margin:4px 0;">${fmt(line)}</p>`;
    }
  }
  if (inTable) flushTable();

  const safeTitle = docTitle.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const fullHtml = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
      <meta charset='utf-8'>
      <title>${safeTitle}</title>
      <style>
        @page { size: A4; margin: 2cm 2cm 2cm 2.5cm; }
        body { font-family: 'Times New Roman', serif; font-size: 12.5pt; line-height: 1.45; color: #000; }
        table { border-collapse: collapse; width: 100%; }
      </style>
    </head>
    <body>${html}</body>
    </html>`;

  const blob = new Blob(['\ufeff', fullHtml], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.doc') ? filename : `${filename}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/* ---------------------- Quizizz / Kahoot / Google Forms Excel Exporters ---------------------- */
export function exportToQuizizzExcel(questions: ClassroomQuizQuestion[], title: string): void {
  const rows = [
    [
      'Question Text',
      'Question Type',
      'Option 1',
      'Option 2',
      'Option 3',
      'Option 4',
      'Option 5',
      'Correct Answer',
      'Time in seconds',
      'Image Link',
      'Answer explanation',
    ],
    ...questions.map((q) => [
      q.question,
      'Multiple Choice',
      q.options[0] || '',
      q.options[1] || '',
      q.options[2] || '',
      q.options[3] || '',
      '',
      (q.correctIndex ?? 0) + 1,
      30,
      '',
      q.explanation || '',
    ]),
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 48 }, { wch: 16 }, { wch: 24 }, { wch: 24 }, { wch: 24 }, { wch: 24 }, { wch: 10 }, { wch: 14 }, { wch: 15 }, { wch: 14 }, { wch: 36 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Quizizz_Import');
  XLSX.writeFile(wb, `Quizizz_${title.replace(/[^a-zA-Z0-9_\u00C0-\u1EF9]+/g, '_').slice(0, 40)}.xlsx`);
}

export function exportToKahootExcel(questions: ClassroomQuizQuestion[], title: string): void {
  const rows = [
    [
      'Question - max 120 characters',
      'Answer 1 - max 75 characters',
      'Answer 2 - max 75 characters',
      'Answer 3 - max 75 characters',
      'Answer 4 - max 75 characters',
      'Time limit (sec) – 5, 10, 20, 30, 60, 90, 120, or 240 secs',
      'Correct answer(s) - choose at least one',
    ],
    ...questions.map((q) => [
      q.question.slice(0, 120),
      (q.options[0] || '').slice(0, 75),
      (q.options[1] || '').slice(0, 75),
      (q.options[2] || '').slice(0, 75),
      (q.options[3] || '').slice(0, 75),
      20,
      (q.correctIndex ?? 0) + 1,
    ]),
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 48 }, { wch: 24 }, { wch: 24 }, { wch: 24 }, { wch: 24 }, { wch: 20 }, { wch: 16 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Kahoot_Import');
  XLSX.writeFile(wb, `Kahoot_${title.replace(/[^a-zA-Z0-9_\u00C0-\u1EF9]+/g, '_').slice(0, 40)}.xlsx`);
}

export function exportToGoogleFormsExcel(questions: ClassroomQuizQuestion[], title: string): void {
  const letters = ['A', 'B', 'C', 'D'];
  const rows = [
    ['STT', 'Câu hỏi', 'Đáp án A', 'Đáp án B', 'Đáp án C', 'Đáp án D', 'Đáp án đúng', 'Điểm', 'Giải thích'],
    ...questions.map((q, idx) => [
      idx + 1,
      q.question,
      q.options[0] || '',
      q.options[1] || '',
      q.options[2] || '',
      q.options[3] || '',
      letters[q.correctIndex ?? 0] || 'A',
      1,
      q.explanation || '',
    ]),
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 6 }, { wch: 48 }, { wch: 24 }, { wch: 24 }, { wch: 24 }, { wch: 24 }, { wch: 12 }, { wch: 8 }, { wch: 36 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'GoogleForms_Quiz');
  XLSX.writeFile(wb, `GoogleForms_${title.replace(/[^a-zA-Z0-9_\u00C0-\u1EF9]+/g, '_').slice(0, 40)}.xlsx`);
}

export function exportReportCommentsToExcel(comments: StudentCommentOutput[], metaTitle: string): void {
  const rows = [
    ['STT', 'Họ và tên học sinh', 'Mức đạt được', 'Nhận xét học bạ / Sổ liên lạc (VNEDU / SMAS)'],
    ...comments.map((c, idx) => [idx + 1, c.name, c.level, c.comment]),
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 6 }, { wch: 28 }, { wch: 18 }, { wch: 70 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'NhanXet_VNEDU');
  XLSX.writeFile(wb, `NhanXet_${metaTitle.replace(/[^a-zA-Z0-9_\u00C0-\u1EF9]+/g, '_').slice(0, 40)}.xlsx`);
}

export function exportMarkdownTableToExcel(markdown: string, filename: string): void {
  const lines = markdown
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.startsWith('|') && l.endsWith('|'));
  const rows = lines
    .map((l) => l.split('|').slice(1, -1).map((c) => c.trim().replace(/<br\s*\/?>/gi, '\n')))
    .filter((cells) => !cells.every((c) => /^[-:\s]+$/.test(c)));
  if (rows.length === 0) return;
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'KeHoachDayHoc');
  XLSX.writeFile(wb, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export async function parseSpreadsheetRows(file: File): Promise<string[][]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) return [];
  const sheet = wb.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<any[]>(sheet, { header: 1, defval: '' });
  return rawRows
    .map((row) => (Array.isArray(row) ? row.map((cell) => String(cell ?? '').trim()) : []))
    .filter((row) => row.some((c) => c.length > 0));
}

/**
 * Trích xuất câu hỏi trắc nghiệm từ văn bản đề thi & đáp án để chạy Trò chơi hoặc xuất Quizizz/Kahoot ngay lập tức.
 */
export function extractMcqQuestionsFromExamText(examText: string, answerText = ''): ClassroomQuizQuestion[] {
  const clean = examText.replace(/\*\*/g, '').replace(/<[^>]+>/g, '\n');
  const answerMap = new Map<number, number>();
  const letterToIdx: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 };

  // Tìm đáp án kiểu "Câu 1: A", "1. B", "1-C", "| 1 | B |"
  const ansPatterns = [
    /(?:Câu|Question)\s*(\d+)\s*[:.\-–]?\s*([A-D])\b/gi,
    /\b(\d+)\s*[:.\-–]\s*([A-D])\b/g,
    /\|\s*(\d+)\s*\|\s*([A-D])\s*\|/gi,
  ];
  for (const regex of ansPatterns) {
    let m: RegExpExecArray | null;
    while ((m = regex.exec(answerText)) !== null) {
      const qNum = parseInt(m[1], 10);
      const idx = letterToIdx[m[2].toUpperCase()];
      if (Number.isFinite(qNum) && idx !== undefined && !answerMap.has(qNum)) {
        answerMap.set(qNum, idx);
      }
    }
  }

  const blocks = clean.split(/(?=(?:^|\n)\s*(?:Câu|CÂU|Question|QUESTION)\s+\d+\s*[:.])/g);
  const results: ClassroomQuizQuestion[] = [];

  for (const block of blocks) {
    const headerMatch = block.match(/^\s*(?:Câu|CÂU|Question|QUESTION)\s+(\d+)\s*[:.]\s*([\s\S]+)/i);
    if (!headerMatch) continue;
    const qNum = parseInt(headerMatch[1], 10);
    const body = headerMatch[2].trim();

    const optMatch = body.match(
      /([\s\S]*?)(?:^|\s)A[.)]\s*([\s\S]*?)(?:^|\s)B[.)]\s*([\s\S]*?)(?:^|\s)C[.)]\s*([\s\S]*?)(?:^|\s)D[.)]\s*([\s\S]*?)(?:\n\s*(?:Đáp án|ĐÁP ÁN|Answer|ANSWER|Hướng dẫn|Giải thích)|$)/
    );
    if (!optMatch) continue;

    const questionText = optMatch[1].replace(/\s+/g, ' ').trim();
    const options = [optMatch[2], optMatch[3], optMatch[4], optMatch[5]].map((o) =>
      o.replace(/\s+/g, ' ').trim()
    );

    if (!questionText || options.some((o) => !o)) continue;

    const inlineAns = body.match(/(?:Đáp án|Answer)\s*[:.]?\s*([A-D])\b/i);
    const correctIndex = inlineAns
      ? letterToIdx[inlineAns[1].toUpperCase()] ?? 0
      : answerMap.get(qNum) ?? 0;

    results.push({
      id: `exam_q_${qNum}_${results.length}`,
      question: questionText,
      options,
      correctIndex,
      isTrueFalseStatement: `${questionText} → Đáp án đúng là: ${options[correctIndex]}`,
      isTrueAnswer: true,
      explanation: `Đáp án đúng là ${['A', 'B', 'C', 'D'][correctIndex]}: ${options[correctIndex]}`,
      points: 100,
    });
  }

  return results;
}
