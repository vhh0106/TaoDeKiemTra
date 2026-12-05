
import React, { useState, useEffect } from 'react';
import type { ExamResult, QuestionItem } from '../types';
import ExamShuffleModal from './ExamShuffleModal';
import QualityCheckModal from './QualityCheckModal';
import RichTextEditor, { isHtmlContent } from './RichTextEditor';
import { saveMultipleQuestionsToBank } from '../services/questionBankService';
import { extractQuestionsFromExam } from '../services/qualityCheckerService';
import { renderMathInHtml, renderMathForWordExport } from '../services/mathRenderer';

import {
    extractMcqQuestionsFromExamText,
    exportToQuizizzExcel,
    exportToKahootExcel,
    exportToGoogleFormsExcel,
    runInlineAiEdit,
    type ClassroomQuizQuestion,
} from '../services/teacherToolsService';
import { CloudUpload, Gamepad2, FileSpreadsheet, Wand2, Loader2, X } from 'lucide-react';

declare const JSZip: any;

interface ResultsDisplayProps {
    result: ExamResult;
    onRegenerate: () => void;
    onLaunchGameWithQuestions?: (questions: ClassroomQuizQuestion[]) => void;
    onSaveToCloud?: (combinedContent: string) => void;
    onSaveQuestionsToCloud?: (questions: QuestionItem[]) => void;
    isSavingCloud?: boolean;
}

type Tab = 'exam' | 'answerKey' | 'gradingGuide' | 'matrix' | 'specification';

const tabConfig: { id: Tab; label: string; icon: string }[] = [
    { id: 'exam', label: 'TAB 1 – ĐỀ KIỂM TRA', icon: '📝' },
    { id: 'answerKey', label: 'TAB 2 – ĐÁP ÁN', icon: '🔑' },
    { id: 'gradingGuide', label: 'TAB 3 – HƯỚNG DẪN CHẤM', icon: '📋' },
    { id: 'matrix', label: 'TAB 4 – MA TRẬN', icon: '📊' },
    { id: 'specification', label: 'TAB 5 – BẢN ĐẶC TẢ', icon: '📑' },
];

interface ParsedTable {
    headers: string[];
    rows: string[][];
}

const parseMarkdownTable = (content: string): ParsedTable | null => {
    if (!content) return null;
    const lines = content.split('\n').filter(line => line.trim() !== '');
    const tableLines = lines.filter(line => line.trim().startsWith('|') && line.trim().endsWith('|'));
    if (tableLines.length < 2) { return null; }

    const tableData = tableLines.map(line => line.split('|').slice(1, -1).map(cell => cell.trim()));
    const separatorIndex = tableData.findIndex(cells => cells.every(cell => /^-+$/.test(cell.replace(/:/g, ''))));
    let headers: string[] = [];
    let rows: string[][] = [];

    if (separatorIndex > 0) {
        headers = tableData[separatorIndex - 1];
        rows = tableData.slice(separatorIndex + 1);
    } else if (tableData.length > 0) {
        headers = tableData[0];
        rows = tableData.slice(1);
    }

    if (headers.length === 0) { return null; }
    rows = rows.filter(row => !row.every(cell => /^-+$/.test(cell.replace(/:/g, ''))) && row.some(cell => cell.trim() !== ''));
    return { headers, rows };
};


const convertContentToHtml = (content: string): string => {
    if (!content) return '';
    if (isHtmlContent(content)) {
        return `<div style="font-family: 'Times New Roman', serif; font-size: 12pt; line-height: 1.5; color: #000;">${renderMathForWordExport(content)}</div>`;
    }
    const wordSafeContent = renderMathForWordExport(content);
    const lines = wordSafeContent.split('\n');
    let html = '<div style="font-family: \'Times New Roman\', serif; font-size: 12pt; line-height: 1.5; color: #000;">';
    let tableRows: string[][] = [];

    const flushTable = () => {
        if (tableRows.length === 0) return;
        const validRows = tableRows.filter(row => !row.every(cell => /^-+$/.test(cell.replace(/:/g, '').trim())) && row.some(cell => cell.trim() !== ''));
        tableRows = [];
        if (validRows.length === 0) return;
        const headers = validRows[0];
        const rows = validRows.slice(1);
        html += '<table border="1" style="border-collapse: collapse; width: 100%; margin: 10px 0; font-family: \'Times New Roman\', serif; font-size: 12pt;">';
        html += '<thead><tr style="background-color: #f2f2f2; font-weight: bold;">';
        headers.forEach(cell => { html += `<th style="padding: 8px; text-align: left; vertical-align: top; border: 1px solid #ccc;">${cell}</th>`; });
        html += '</tr></thead>';
        if (rows.length > 0) {
            html += '<tbody>';
            rows.forEach(row => {
                html += '<tr>';
                for (let i = 0; i < headers.length; i++) {
                    const cell = row[i] || '';
                    html += `<td style="padding: 8px; text-align: left; vertical-align: top; border: 1px solid #ccc;">${cell.replace(/\n/g, '<br>')}</td>`;
                }
                html += '</tr>';
            });
            html += '</tbody>';
        }
        html += '</table>';
    };

    for (const rawLine of lines) {
        const trimmed = rawLine.trim();
        if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
            tableRows.push(trimmed.split('|').slice(1, -1).map(c => c.trim()));
            continue;
        }
        if (tableRows.length > 0) flushTable();
        if (!trimmed) {
            html += '<br>';
        } else {
            html += `<p style="margin: 3px 0;">${trimmed}</p>`;
        }
    }
    if (tableRows.length > 0) flushTable();
    html += '</div>';
    return html;
};


const ContentRenderer: React.FC<{ content: string }> = ({ content }) => {
    if (isHtmlContent(content)) {
        return (
            <div 
                className="font-serif text-slate-800 dark:text-slate-100 text-sm sm:text-base leading-relaxed bg-white dark:bg-slate-900 select-text transition-colors p-2"
                dangerouslySetInnerHTML={{ __html: renderMathInHtml(content) }}
            />
        );
    }

    const lines = content.split('\n');
    const blocks: React.ReactNode[] = [];
    let tableBuffer: string[] = [];
    let blockKey = 0;

    const flushTableBlock = () => {
        if (tableBuffer.length === 0) return;
        const parsed = parseMarkdownTable(tableBuffer.join('\n'));
        const rawLines = [...tableBuffer];
        tableBuffer = [];

        if (!parsed) {
            rawLines.forEach((rawLine) => {
                blocks.push(
                    <p key={`raw-${blockKey++}`} className="my-0.5 leading-relaxed break-words text-slate-700 dark:text-slate-300" dangerouslySetInnerHTML={{ __html: renderMathInHtml(rawLine.trim()) }} />
                );
            });
            return;
        }

        const { headers, rows } = parsed;
        blocks.push(
            <div key={`tbl-${blockKey++}`} className="my-3 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xs">
                <div className="sm:hidden bg-indigo-50/90 dark:bg-slate-800 border-b border-indigo-100 dark:border-slate-700 px-3 py-1.5 text-[11px] text-indigo-800 dark:text-indigo-300 font-semibold flex items-center justify-between">
                    <span>👉 Vuốt ngang để xem đủ cột bảng</span>
                    <span className="text-[10px] text-indigo-500 dark:text-indigo-400 uppercase tracking-wider font-bold">Bảng</span>
                </div>
                <div className="overflow-x-auto -mx-1 px-1 sm:mx-0 sm:px-0">
                    <table className="min-w-[640px] w-full border-collapse text-xs sm:text-sm md:text-base border-separate border-spacing-0">
                        <thead className="bg-slate-100/90 dark:bg-slate-800/90 sticky top-0">
                            <tr>
                                {headers.map((cell, cellIndex) => (
                                    <th key={cellIndex} scope="col" className="p-2 sm:p-3 text-left font-bold text-slate-800 dark:text-slate-100 border-b-2 border-slate-300 dark:border-slate-700 align-top" dangerouslySetInnerHTML={{ __html: renderMathInHtml(cell) }} />
                                ))}
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-slate-900">
                            {rows.map((row, rowIndex) => (
                                <tr key={rowIndex} className="even:bg-white dark:even:bg-slate-900 odd:bg-slate-50/70 dark:odd:bg-slate-850/60 hover:bg-indigo-50/60 dark:hover:bg-slate-800/80 transition-colors">
                                    {row.map((cell, cellIndex) => (
                                        <td key={cellIndex} className="p-2 sm:p-3 border-t border-slate-200 dark:border-slate-800 align-top whitespace-pre-wrap text-slate-700 dark:text-slate-300 leading-relaxed break-words" dangerouslySetInnerHTML={{ __html: renderMathInHtml(cell) }} />
                                    ))}
                                    {row.length < headers.length && Array.from({ length: headers.length - row.length }).map((_, i) => (
                                        <td key={`pad-${rowIndex}-${i}`} className="p-2 sm:p-3 border-t border-slate-200 dark:border-slate-800 align-top"></td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    };

    lines.forEach((line) => {
        const trimmed = line.trim();
        if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
            tableBuffer.push(trimmed);
            return;
        }
        if (tableBuffer.length > 0) flushTableBlock();

        if (!trimmed) {
            blocks.push(<div key={`sp-${blockKey++}`} className="h-1.5" />);
            return;
        }

        if (
            trimmed.startsWith('PHẦN') ||
            trimmed.startsWith('Phần') ||
            trimmed.startsWith('PART') ||
            trimmed.startsWith('Part') ||
            trimmed.startsWith('SECTION') ||
            trimmed.startsWith('Section') ||
            trimmed.startsWith('##') ||
            trimmed.startsWith('#')
        ) {
            const cleanHeading = trimmed.replace(/^#+\s*/, '');
            blocks.push(
                <div
                    key={`hd-${blockKey++}`}
                    className="mt-4 mb-2 p-2 sm:p-2.5 bg-indigo-50/90 dark:bg-slate-800/90 rounded-xl border border-indigo-200/80 dark:border-indigo-900/60 font-bold text-xs sm:text-sm md:text-base text-indigo-950 dark:text-indigo-200 flex items-center gap-2"
                >
                    <span className="p-1 bg-indigo-600 text-white rounded-md text-[10px] sm:text-xs">📌</span>
                    <span className="break-words" dangerouslySetInnerHTML={{ __html: renderMathInHtml(cleanHeading) }} />
                </div>
            );
            return;
        }

        if (/^(Câu|CÂU|Question|QUESTION)\s+\d+[:.]/i.test(trimmed)) {
            blocks.push(
                <div
                    key={`q-${blockKey++}`}
                    className="mt-3 pt-2 font-bold text-xs sm:text-sm md:text-base text-indigo-900 dark:text-indigo-300 border-t border-slate-100 dark:border-slate-800 flex items-start gap-1.5"
                >
                    <span className="break-words leading-relaxed" dangerouslySetInnerHTML={{ __html: renderMathInHtml(trimmed) }} />
                </div>
            );
            return;
        }

        if (/^[A-D]\.\s+/.test(trimmed)) {
            const optLetter = trimmed[0].toUpperCase();
            const optText = trimmed.substring(2).trim();
            blocks.push(
                <div
                    key={`opt-${blockKey++}`}
                    className="flex items-start gap-2 pl-2 sm:pl-4 py-0.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300"
                >
                    <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-bold text-[11px] shrink-0 mt-0.5">
                        {optLetter}
                    </span>
                    <span className="break-words leading-relaxed" dangerouslySetInnerHTML={{ __html: renderMathInHtml(optText) }} />
                </div>
            );
            return;
        }

        blocks.push(
            <p key={`p-${blockKey++}`} className="my-0.5 leading-relaxed break-words text-slate-700 dark:text-slate-300" dangerouslySetInnerHTML={{ __html: renderMathInHtml(trimmed) }} />
        );
    });

    if (tableBuffer.length > 0) flushTableBlock();

    return (
        <div className="space-y-1 font-sans text-xs sm:text-sm md:text-base leading-relaxed text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 select-text transition-colors">
            {blocks}
        </div>
    );
};


const ResultsDisplay: React.FC<ResultsDisplayProps> = ({
    result,
    onRegenerate,
    onLaunchGameWithQuestions,
    onSaveToCloud,
    onSaveQuestionsToCloud,
    isSavingCloud = false,
}) => {
    const [activeTab, setActiveTab] = useState<Tab>('exam');
    const [isEditing, setIsEditing] = useState<boolean>(false);
    const [editedResults, setEditedResults] = useState<ExamResult>(result);
    const [copyStatus, setCopyStatus] = useState<'idle' | 'success' | 'error'>('idle');
    const [isZipping, setIsZipping] = useState<boolean>(false);
    const [isShuffleModalOpen, setIsShuffleModalOpen] = useState<boolean>(false);
    const [isQualityModalOpen, setIsQualityModalOpen] = useState<boolean>(false);
    const [bankSaveSuccess, setBankSaveSuccess] = useState<string | null>(null);
    const [showPlatformExport, setShowPlatformExport] = useState<boolean>(false);

    // Inline AI Quick-Edit state
    const [selectedText, setSelectedText] = useState<string>('');
    const [customAiPrompt, setCustomAiPrompt] = useState<string>('');
    const [isAiEditing, setIsAiEditing] = useState<boolean>(false);
    const [aiEditError, setAiEditError] = useState<string | null>(null);

    useEffect(() => {
        // Đảm bảo có mục gradingGuide nếu đề cũ chưa có
        const updated = { ...result };
        if (!updated.gradingGuide) {
            updated.gradingGuide = updated.answerKey || 'Xem đáp án và biểu điểm ở mục Đáp án.';
        }
        setEditedResults(updated);
    }, [result]);

    const contentToDisplay = editedResults[activeTab] || '';

    const handleContentChange = (newHtml: string) => {
        setEditedResults(prev => ({
            ...prev,
            [activeTab]: newHtml,
        }));
    };

    const handleResetCurrentTab = () => {
        if (window.confirm(`Khôi phục nội dung gốc cho mục "${tabConfig.find(t => t.id === activeTab)?.label}"?`)) {
            setEditedResults(prev => ({
                ...prev,
                [activeTab]: result[activeTab] || '',
            }));
        }
    };

    useEffect(() => {
        if (copyStatus !== 'idle') {
            const timer = setTimeout(() => setCopyStatus('idle'), 2000);
            return () => clearTimeout(timer);
        }
    }, [copyStatus]);

    const handleCopy = () => {
        let textToCopy = contentToDisplay;
        if (isHtmlContent(contentToDisplay)) {
            const tmp = document.createElement('div');
            tmp.innerHTML = contentToDisplay
                .replace(/<br\s*\/?>/gi, '\n')
                .replace(/<\/p>/gi, '\n')
                .replace(/<\/div>/gi, '\n')
                .replace(/<\/tr>/gi, '\n')
                .replace(/<\/li>/gi, '\n');
            textToCopy = tmp.innerText || tmp.textContent || '';
        }

        navigator.clipboard.writeText(textToCopy).then(() => {
            setCopyStatus('success');
        }, () => {
            setCopyStatus('error');
        });
    };

    const handleExportDocx = () => {
        const tabLabel = tabConfig.find(t => t.id === activeTab)?.label || 'Export';
        const filename = `${tabLabel.replace(/[\\/:*?"<>|]+/g, '').replace(/ & /g, '_').replace(/\s+/g, '-')}.doc`;

        const header = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>${tabLabel}</title></head><body>`;
        const footer = "</body></html>";
        const sourceHTML = header + convertContentToHtml(contentToDisplay) + footer;

        const blob = new Blob(['\ufeff', sourceHTML], { type: 'application/msword;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const fileDownload = document.createElement("a");
        document.body.appendChild(fileDownload);
        fileDownload.href = url;
        fileDownload.download = filename;
        fileDownload.click();
        document.body.removeChild(fileDownload);
        URL.revokeObjectURL(url);
    };

    const handleDownloadZip = async () => {
        if (!editedResults) return;
        if (typeof JSZip === 'undefined') {
            alert('Thư viện nén ZIP đang tải hoặc bị chặn bởi mạng. Vui lòng kiểm tra kết nối mạng và thử lại!');
            return;
        }
        setIsZipping(true);

        try {
            const zip = new JSZip();

            const createDocContent = (title: string, content: string) => {
                const header = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>${title}</title></head><body>`;
                const footer = "</body></html>";
                return '\ufeff' + header + convertContentToHtml(content) + footer;
            };

            const files = [
                { name: '01_De-kiem-tra.doc', title: 'Đề kiểm tra', content: editedResults.exam },
                { name: '02_Dap-an.doc', title: 'Đáp án', content: editedResults.answerKey },
                { name: '03_Huong-dan-cham.doc', title: 'Hướng dẫn chấm', content: editedResults.gradingGuide || editedResults.answerKey },
                { name: '04_Ma-tran-de.doc', title: 'Ma trận đề', content: editedResults.matrix },
                { name: '05_Ban-dac-ta.doc', title: 'Bản đặc tả', content: editedResults.specification },
            ];

            for (const file of files) {
                const docContent = createDocContent(file.title, file.content);
                zip.file(file.name, docContent);
            }

            const zipBlob = await zip.generateAsync({ type: 'blob' });

            const link = document.createElement('a');
            link.href = URL.createObjectURL(zipBlob);
            link.download = 'Bo-de-kiem-tra-5-phan.zip';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(link.href);

        } catch (error) {
            console.error("Error creating ZIP file:", error);
        } finally {
            setIsZipping(false);
        }
    };

    const handleSaveToQuestionBank = () => {
        const questions = editedResults.questions && editedResults.questions.length > 0
            ? editedResults.questions
            : extractQuestionsFromExam(editedResults.exam, editedResults.answerKey);

        if (questions.length === 0) {
            alert('Chưa trích xuất được câu hỏi từ đề này. Thầy/cô vui lòng kiểm tra nội dung.');
            return;
        }

        const count = saveMultipleQuestionsToBank(questions, 'THCS');
        if (onSaveQuestionsToCloud) {
            onSaveQuestionsToCloud(questions);
        }
        setBankSaveSuccess(`Đã lưu thành công ${count} câu hỏi vào Ngân hàng!`);
        setTimeout(() => setBankSaveSuccess(null), 3000);
    };

    const getExtractedMcqs = () =>
        extractMcqQuestionsFromExamText(editedResults.exam, editedResults.answerKey);

    const handleExportQuizPlatform = (platform: 'quizizz' | 'kahoot' | 'gforms') => {
        const mcqs = getExtractedMcqs();
        if (mcqs.length === 0) {
            setBankSaveSuccess('Đề hiện tại chưa có câu trắc nghiệm 4 lựa chọn A/B/C/D để xuất.');
            setTimeout(() => setBankSaveSuccess(null), 3500);
            setShowPlatformExport(false);
            return;
        }
        if (platform === 'quizizz') exportToQuizizzExcel(mcqs, 'De_Kiem_Tra');
        else if (platform === 'kahoot') exportToKahootExcel(mcqs, 'De_Kiem_Tra');
        else exportToGoogleFormsExcel(mcqs, 'De_Kiem_Tra');
        setShowPlatformExport(false);
        setBankSaveSuccess(`Đã xuất ${mcqs.length} câu hỏi sang mẫu ${platform === 'quizizz' ? 'Quizizz' : platform === 'kahoot' ? 'Kahoot' : 'Google Forms'} (.xlsx)!`);
        setTimeout(() => setBankSaveSuccess(null), 3000);
    };

    const handleLaunchClassroomGame = () => {
        if (!onLaunchGameWithQuestions) return;
        const mcqs = getExtractedMcqs();
        onLaunchGameWithQuestions(mcqs);
    };

    const handleSaveExamCloud = () => {
        if (!onSaveToCloud) return;
        const combined = [
            '# PHẦN 1: ĐỀ KIỂM TRA',
            editedResults.exam,
            '# PHẦN 2: ĐÁP ÁN',
            editedResults.answerKey,
            '# PHẦN 3: HƯỚNG DẪN CHẤM',
            editedResults.gradingGuide || '',
            '# PHẦN 4: MA TRẬN ĐỀ',
            editedResults.matrix,
            '# PHẦN 5: BẢN ĐẶC TẢ',
            editedResults.specification,
        ].join('\n\n');
        onSaveToCloud(combined);
    };

    const handleSelectionCapture = () => {
        if (isEditing) return;
        const sel = window.getSelection();
        const text = sel ? sel.toString().trim() : '';
        if (text.length >= 10 && text.length <= 2500) {
            setSelectedText(text);
            setAiEditError(null);
        }
    };

    const handleRunInlineAiEdit = async (actionLabel: string, customInstruction?: string) => {
        if (!selectedText.trim()) return;
        setIsAiEditing(true);
        setAiEditError(null);
        try {
            const rewritten = await runInlineAiEdit({
                selectedText,
                actionLabel,
                customInstruction,
                docContext: `Đề kiểm tra – ${tabConfig.find((t) => t.id === activeTab)?.label || activeTab}`,
            });
            if (rewritten) {
                const current = editedResults[activeTab] || '';
                let nextContent: string;
                if (current.includes(selectedText)) {
                    nextContent = current.replace(selectedText, rewritten);
                } else {
                    const firstLine = selectedText.split('\n')[0].trim().slice(0, 40);
                    const lines = current.split('\n');
                    const matchIdx = firstLine
                        ? lines.findIndex((l) => l.replace(/[*_`#]/g, '').includes(firstLine))
                        : -1;
                    if (matchIdx !== -1) {
                        lines.splice(matchIdx, 1, rewritten);
                        nextContent = lines.join('\n');
                    } else {
                        nextContent = `${current}\n\n---\n${rewritten}`;
                    }
                }
                setEditedResults((prev) => ({
                    ...prev,
                    [activeTab]: nextContent,
                }));
                setSelectedText('');
                setCustomAiPrompt('');
                setBankSaveSuccess('AI đã cập nhật đoạn nội dung vừa chọn!');
                setTimeout(() => setBankSaveSuccess(null), 3000);
            }
        } catch (err) {
            setAiEditError(err instanceof Error ? err.message : 'Không thể sửa bằng AI lúc này.');
        } finally {
            setIsAiEditing(false);
        }
    };

    const handlePrint = () => {
        window.print();
    };

    const copyButtonText = {
        idle: 'Sao chép',
        success: 'Đã sao chép!',
        error: 'Lỗi!',
    };

    const copyButtonIcon = {
        idle: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />,
        success: <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />,
        error: <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    };

    return (
        <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden transition-colors">
            {/* Thanh thông báo lưu ngân hàng thành công */}
            {bankSaveSuccess && (
                <div className="bg-emerald-600 text-white text-xs sm:text-sm font-bold px-4 py-2 text-center animate-fadeIn">
                    ✓ {bankSaveSuccess}
                </div>
            )}

            {/* Thanh điều hướng và tác vụ được thiết kế tách biệt 2 hàng rõ ràng, chống đè lên nhau */}
            <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-850/90 divide-y divide-slate-200/60 dark:divide-slate-800">
                {/* Hàng 1: 5 Tabs hiển thị rõ ràng, scroll mượt mà không bị nút che */}
                <div className="p-2 sm:p-3 overflow-x-auto no-scrollbar">
                    <div className="flex items-center gap-1.5 sm:gap-2 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-2xl w-max min-w-full sm:min-w-0">
                        {tabConfig.map(({ id, label, icon }) => (
                            <button
                                key={id}
                                onClick={() => setActiveTab(id)}
                                className={`shrink-0 px-3.5 sm:px-4 py-2 font-bold text-xs sm:text-sm rounded-xl transition-all whitespace-nowrap focus:outline-none cursor-pointer flex items-center gap-1.5 ${
                                    activeTab === id
                                        ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-300 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600'
                                        : 'text-slate-600 dark:text-slate-300 hover:bg-white/50 dark:hover:bg-slate-700/50 hover:text-slate-900 dark:hover:text-white'
                                }`}
                            >
                                <span className="text-base">{icon}</span>
                                <span>{label}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Hàng 2: Thanh công cụ hành động gọn gàng, chia 2 nhóm rõ ràng */}
                <div className="p-2.5 sm:p-3 flex flex-wrap items-center justify-between gap-2 bg-white/60 dark:bg-slate-900/40">
                    {/* Nhóm công cụ sư phạm: Kiểm tra đề, Lưu ngân hàng, Soạn thảo, Trộn đề */}
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        {/* Nút Kiểm tra chất lượng (12 tiêu chí) */}
                        <button
                            onClick={() => setIsQualityModalOpen(true)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-2 rounded-xl transition shadow-2xs font-bold text-xs sm:text-sm bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800 cursor-pointer active:scale-95"
                            title="Xem báo cáo thẩm định 12 tiêu chí sư phạm tự động"
                        >
                            <span>🛡️</span>
                            <span>Kiểm tra đề (12 tiêu chí)</span>
                        </button>

                        {/* Nút Lưu vào Ngân hàng câu hỏi */}
                        <button
                            onClick={handleSaveToQuestionBank}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-2 bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800 rounded-xl transition shadow-2xs font-bold text-xs sm:text-sm active:scale-95 cursor-pointer"
                            title="Trích xuất và lưu toàn bộ câu hỏi trong đề này vào Ngân hàng câu hỏi cá nhân"
                        >
                            <span>🏦</span>
                            <span>Lưu ngân hàng</span>
                        </button>

                        {/* Nút Chuyển chế độ Soạn thảo / Xem trước */}
                        <button
                            onClick={() => setIsEditing(!isEditing)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-2 rounded-xl transition shadow-2xs font-bold text-xs sm:text-sm active:scale-95 cursor-pointer ${
                                isEditing
                                    ? 'bg-amber-600 hover:bg-amber-700 text-white'
                                    : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                            }`}
                            title={isEditing ? 'Lưu và xem trước văn bản' : 'Mở trình soạn thảo Rich Text để chỉnh sửa câu hỏi, đáp án, ma trận'}
                        >
                            <span>{isEditing ? '👁️' : '✏️'}</span>
                            <span>{isEditing ? 'Xem trước' : 'Soạn thảo'}</span>
                        </button>

                        {/* Nút Trộn đề 4 mã */}
                        <button
                            onClick={() => setIsShuffleModalOpen(true)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl transition shadow-2xs font-bold text-xs sm:text-sm active:scale-95 cursor-pointer whitespace-nowrap"
                            title="Trộn đề thành 4 mã đề (101, 102, 103, 104) kèm ma trận đáp án"
                        >
                            <span>🔀</span>
                            <span>Trộn đề (4 Mã)</span>
                        </button>

                        {/* Xuất Quizizz / Kahoot / Google Forms */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setShowPlatformExport((v) => !v)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-2 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 rounded-xl transition shadow-2xs font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap"
                                title="Xuất file Excel mẫu chuẩn cho Quizizz, Kahoot, Google Forms"
                            >
                                <FileSpreadsheet className="w-4 h-4" />
                                <span>Quizizz / Kahoot</span>
                            </button>
                            {showPlatformExport && (
                                <div className="absolute left-0 mt-1.5 w-52 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 py-1.5 z-30">
                                    <button
                                        type="button"
                                        onClick={() => handleExportQuizPlatform('quizizz')}
                                        className="w-full text-left px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-800 cursor-pointer"
                                    >
                                        Xuất mẫu Quizizz (.xlsx)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleExportQuizPlatform('kahoot')}
                                        className="w-full text-left px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-800 cursor-pointer"
                                    >
                                        Xuất mẫu Kahoot (.xlsx)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleExportQuizPlatform('gforms')}
                                        className="w-full text-left px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-800 cursor-pointer"
                                    >
                                        Xuất mẫu Google Forms (.xlsx)
                                    </button>
                                </div>
                            )}
                        </div>

                        {onLaunchGameWithQuestions && (
                            <button
                                type="button"
                                onClick={handleLaunchClassroomGame}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-2 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 rounded-xl transition shadow-2xs font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap"
                                title="Đưa câu hỏi của đề này vào Trò chơi tương tác trên lớp"
                            >
                                <Gamepad2 className="w-4 h-4" />
                                <span>Chơi Game</span>
                            </button>
                        )}
                    </div>

                    {/* Nhóm xuất file và thao tác: Lưu Đám mây, Sao chép, In ấn, .Docx, Tải ZIP, Tạo lại */}
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        {onSaveToCloud && (
                            <button
                                type="button"
                                onClick={handleSaveExamCloud}
                                disabled={isSavingCloud}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl transition shadow-2xs text-xs sm:text-sm font-semibold active:scale-95 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                                title="Lưu bộ đề này lên Thư viện Đám mây Firebase"
                            >
                                {isSavingCloud ? <Loader2 className="w-4 h-4 animate-spin" /> : <CloudUpload className="w-4 h-4" />}
                                <span>Lưu Đám mây</span>
                            </button>
                        )}

                        {/* Nút Sao chép */}
                        <button
                            onClick={handleCopy}
                            disabled={copyStatus !== 'idle'}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-2 text-white rounded-xl transition shadow-2xs text-xs sm:text-sm font-semibold active:scale-95 disabled:cursor-wait cursor-pointer ${copyStatus === 'success' ? 'bg-emerald-600' : copyStatus === 'error' ? 'bg-red-600' : 'bg-blue-600 hover:bg-blue-700'}`}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">{copyButtonIcon[copyStatus]}</svg>
                            <span>{copyButtonText[copyStatus]}</span>
                        </button>

                        {/* Nút In đề */}
                        <button
                            onClick={handlePrint}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-xl transition shadow-2xs text-xs sm:text-sm font-semibold active:scale-95 cursor-pointer"
                            title="In ấn đề kiểm tra ra giấy hoặc xuất PDF"
                        >
                            <span>🖨️</span>
                            <span>In ấn</span>
                        </button>

                        {/* Nút .Docx */}
                        <button
                            onClick={handleExportDocx}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-2 bg-slate-700 hover:bg-slate-800 text-white rounded-xl transition shadow-2xs text-xs sm:text-sm font-semibold active:scale-95 cursor-pointer"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                            <span>.Docx</span>
                        </button>

                        {/* Nút Tải ZIP */}
                        <button
                            onClick={handleDownloadZip}
                            disabled={isZipping}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition shadow-2xs text-xs sm:text-sm font-semibold active:scale-95 disabled:bg-slate-400 disabled:cursor-wait cursor-pointer"
                            title="Tải trọn bộ 5 file Word (.doc) nén trong 1 file ZIP"
                        >
                            {isZipping ? (
                                <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                            ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                            )}
                            <span>{isZipping ? 'Đang nén...' : 'Tải ZIP'}</span>
                        </button>

                        {/* Nút Tạo lại */}
                        <button
                            onClick={onRegenerate}
                            title="Tạo lại đề mới"
                            className="p-2 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-800 dark:hover:text-white transition shadow-2xs active:scale-95 cursor-pointer"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-4 w-4">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0011.664 0l3.181-3.183m-4.991-2.695v.001" />
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
            
            {isEditing ? (
                <div className="p-3 sm:p-5 bg-slate-50 dark:bg-slate-950">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <span className="px-2.5 py-1 bg-indigo-100 dark:bg-indigo-900/60 text-indigo-800 dark:text-indigo-300 rounded-lg text-xs font-bold">
                                ✏️ Đang soạn thảo: {tabConfig.find(t => t.id === activeTab)?.label}
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">
                                (Mọi chỉnh sửa tự động đồng bộ khi xuất file .Docx hoặc Tải ZIP)
                            </span>
                        </div>
                        {editedResults[activeTab] !== result[activeTab] && (
                            <button
                                onClick={handleResetCurrentTab}
                                className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                            >
                                🔄 Khôi phục nội dung gốc mục này
                            </button>
                        )}
                    </div>
                    <RichTextEditor
                        key={activeTab}
                        initialContent={editedResults[activeTab] || ''}
                        onChange={handleContentChange}
                        onSave={() => setIsEditing(false)}
                        onReset={editedResults[activeTab] !== result[activeTab] ? handleResetCurrentTab : undefined}
                        title={tabConfig.find(t => t.id === activeTab)?.label}
                        minHeight="540px"
                        placeholder={`Chỉnh sửa ${tabConfig.find(t => t.id === activeTab)?.label} tại đây...`}
                    />
                </div>
            ) : (
                <div id="print-area" onMouseUp={handleSelectionCapture} className="p-3.5 sm:p-6 bg-white dark:bg-slate-900 transition-colors">
                    {/* Inline AI Quick-Edit Hint & Floating Bar */}
                    <div className="mb-3 print:hidden flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 text-xs text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                            <Wand2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                            Mẹo: Bôi đen bất kỳ câu hỏi hoặc đoạn văn nào bên dưới để AI sửa nhanh tại chỗ.
                        </span>
                    </div>

                    {selectedText && (
                        <div className="mb-4 print:hidden p-3.5 rounded-2xl bg-indigo-50/90 dark:bg-slate-800 border border-indigo-200 dark:border-indigo-700 shadow-sm space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                    <p className="text-xs font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
                                        <Wand2 className="w-3.5 h-3.5" />
                                        Chỉnh sửa nhanh bằng AI (đã chọn {selectedText.length} ký tự)
                                    </p>
                                    <p className="text-xs text-slate-600 dark:text-slate-400 truncate mt-0.5">
                                        “{selectedText.slice(0, 140)}{selectedText.length > 140 ? '...' : ''}”
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setSelectedText('')}
                                    className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                                    aria-label="Đóng thanh sửa AI"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {[
                                    'Đổi câu hỏi khác cùng mức độ',
                                    'Tăng độ khó (Vận dụng)',
                                    'Làm ngắn gọn, dễ hiểu hơn',
                                    'Chỉnh sửa câu hỏi gắn thực tế',
                                ].map((preset) => (
                                    <button
                                        key={preset}
                                        type="button"
                                        disabled={isAiEditing}
                                        onClick={() => handleRunInlineAiEdit(preset)}
                                        className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 hover:bg-indigo-600 hover:text-white text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                                    >
                                        {preset}
                                    </button>
                                ))}
                            </div>
                            <div className="flex items-center gap-2">
                                <input
                                    type="text"
                                    value={customAiPrompt}
                                    onChange={(e) => setCustomAiPrompt(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && customAiPrompt.trim() && !isAiEditing) {
                                            handleRunInlineAiEdit('Tùy chỉnh theo yêu cầu giáo viên', customAiPrompt);
                                        }
                                    }}
                                    placeholder="Hoặc nhập yêu cầu riêng (VD: Đổi số liệu khác và giữ nguyên đáp án B)..."
                                    className="flex-1 px-3 py-1.5 rounded-lg border border-indigo-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                                <button
                                    type="button"
                                    disabled={isAiEditing || !customAiPrompt.trim()}
                                    onClick={() => handleRunInlineAiEdit('Tùy chỉnh theo yêu cầu giáo viên', customAiPrompt)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer whitespace-nowrap"
                                >
                                    {isAiEditing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                                    <span>Sửa ngay</span>
                                </button>
                            </div>
                            {aiEditError && <p className="text-xs text-rose-600 dark:text-rose-400">{aiEditError}</p>}
                        </div>
                    )}

                    <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-4 print:block hidden">{tabConfig.find(t=>t.id === activeTab)?.label}</h2>
                    <div className="prose max-w-none">
                        <ContentRenderer content={contentToDisplay} />
                    </div>
                    <div className="mt-6 pt-4 border-t border-dashed border-slate-300 dark:border-slate-700 print:hidden">
                        <p className="italic font-bold text-red-600 dark:text-red-400 text-sm text-center">
                            Lưu ý: Giáo viên cần kiểm tra nội dung trước khi sử dụng nội dung này !
                        </p>
                    </div>
                </div>
            )}

            <ExamShuffleModal
                isOpen={isShuffleModalOpen}
                onClose={() => setIsShuffleModalOpen(false)}
                examContent={editedResults.exam}
                answerKeyContent={editedResults.answerKey}
                subject="Đề kiểm tra"
            />

            <QualityCheckModal
                isOpen={isQualityModalOpen}
                onClose={() => setIsQualityModalOpen(false)}
                report={editedResults.qualityReport}
            />
        </div>
    );
};

export default ResultsDisplay;