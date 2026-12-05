import React, { useState, useMemo, useEffect } from 'react';
import {
  FileCheck2,
  BarChart3,
  Upload,
  Download,
  Plus,
  Trash2,
  Sparkles,
  Copy,
  Check,
  Loader2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import MarkdownResultPanel from './MarkdownResultPanel';
import {
  runTeacherTool,
  safeParseAiJson,
  exportReportCommentsToExcel,
  parseSpreadsheetRows,
  type StudentCommentInput,
  type StudentCommentOutput,
} from '../services/teacherToolsService';
import type { CloudDocType } from '../services/cloudLibraryService';

type AssessmentTab = 'comments' | 'analytics';

interface AssessmentAnalyticsHubProps {
  onSaveDocToCloud?: (doc: {
    docType: CloudDocType;
    title: string;
    subject: string;
    grade: string;
    content: string;
  }) => void;
  isSavingCloud?: boolean;
}

const SAMPLE_STUDENTS: StudentCommentInput[] = [
  { id: 'hs1', name: 'Nguyễn Minh An', level: 'Hoàn thành tốt', strengths: 'Tính nhẩm nhanh, tích cực phát biểu', improvements: 'Cần trình bày chữ viết cẩn thận hơn' },
  { id: 'hs2', name: 'Trần Bảo Ngọc', level: 'Hoàn thành tốt', strengths: 'Nắm vững kiến thức, hỗ trợ bạn tốt', improvements: 'Mạnh dạn hơn khi thuyết trình trước lớp' },
  { id: 'hs3', name: 'Lê Hoàng Nam', level: 'Hoàn thành', strengths: 'Chăm chỉ làm bài tập trên lớp', improvements: 'Cần rèn thêm kỹ năng giải toán có lời văn' },
  { id: 'hs4', name: 'Phạm Gia Hân', level: 'Hoàn thành', strengths: 'Hợp tác nhóm tốt, lễ phép', improvements: 'Cần chú ý đọc kỹ đề trước khi tính toán' },
  { id: 'hs5', name: 'Đặng Quốc Bảo', level: 'Chưa hoàn thành', strengths: 'Có tiến bộ trong thái độ học tập', improvements: 'Cần ôn lại bảng nhân chia và luyện tính cộng trừ có nhớ' },
  { id: 'hs6', name: 'Vũ Khánh Linh', level: 'Hoàn thành tốt', strengths: 'Tư duy sáng tạo, hoàn thành bài nhanh', improvements: 'Tiếp tục phát huy và thử sức bài tập nâng cao' },
];

const SAMPLE_SCORES_TEXT = `Nguyễn Minh An - 9.5
Trần Bảo Ngọc - 9.0
Lê Hoàng Nam - 7.5
Phạm Gia Hân - 7.0
Đặng Quốc Bảo - 4.0
Vũ Khánh Linh - 8.5
Hoàng Gia Huy - 6.0
Ngô Thảo Vy - 8.0
Bùi Đức Anh - 4.5
Đỗ Hà My - 6.5
Phan Tuấn Kiệt - 5.5
Lý Ngọc Diệp - 9.25
Trương Minh Quân - 3.5
Đinh Bảo Châu - 7.75
Cao Thanh Tùng - 5.0
Mai Phương Linh - 8.75`;

const PIE_COLORS = ['#059669', '#2563eb', '#d97706', '#dc2626'];

interface ParsedScoreItem {
  name: string;
  score: number;
}

function parseScoresInput(raw: string): ParsedScoreItem[] {
  const lines = raw
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const items: ParsedScoreItem[] = [];

  lines.forEach((line, idx) => {
    const match = line.match(/^(.*?)[\t,:;\-–|]+\s*(\d+(?:[.,]\d+)?)\s*$/);
    if (match) {
      const name = match[1].trim() || `Học sinh ${idx + 1}`;
      const score = parseFloat(match[2].replace(',', '.'));
      if (Number.isFinite(score) && score >= 0 && score <= 10) {
        items.push({ name, score });
      }
      return;
    }
    const pureNum = parseFloat(line.replace(',', '.'));
    if (Number.isFinite(pureNum) && pureNum >= 0 && pureNum <= 10) {
      items.push({ name: `Học sinh ${idx + 1}`, score: pureNum });
    }
  });
  return items;
}

const AssessmentAnalyticsHub: React.FC<AssessmentAnalyticsHubProps> = ({
  onSaveDocToCloud,
  isSavingCloud = false,
}) => {
  const [activeTab, setActiveTab] = useState<AssessmentTab>('comments');

  // --- Tab 1: Report Card Comments ---
  const [rcLevel, setRcLevel] = useState('Tiểu học');
  const [rcGrade, setRcGrade] = useState('Lớp 5');
  const [rcSubject, setRcSubject] = useState('Toán');
  const [rcPeriod, setRcPeriod] = useState('Cuối học kì I');
  const [rcStyle, setRcStyle] = useState('Ấm áp, khích lệ, chuẩn Thông tư 27/22, không trùng lặp câu chữ');
  const [students, setStudents] = useState<StudentCommentInput[]>(SAMPLE_STUDENTS);
  const [generatedComments, setGeneratedComments] = useState<StudentCommentOutput[]>([]);
  const [isGeneratingComments, setIsGeneratingComments] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // --- Tab 2: Grade Distribution & Remedial Plan ---
  const [gaLevel, setGaLevel] = useState('THCS');
  const [gaGrade, setGaGrade] = useState('Lớp 7');
  const [gaSubject, setGaSubject] = useState('Toán');
  const [gaExamTitle, setGaExamTitle] = useState('Kiểm tra giữa học kì I');
  const [scoresText, setScoresText] = useState(SAMPLE_SCORES_TEXT);
  const [analysisReport, setAnalysisReport] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const levelOptions = useMemo(
    () =>
      rcLevel === 'Tiểu học'
        ? ['Hoàn thành tốt', 'Hoàn thành', 'Chưa hoàn thành']
        : ['Giỏi (Tốt)', 'Khá', 'Đạt', 'Chưa đạt'],
    [rcLevel]
  );

  useEffect(() => {
    setStudents((prev) =>
      prev.map((s) => {
        if (levelOptions.includes(s.level)) return s;
        if (rcLevel === 'Tiểu học') {
          if (s.level.includes('Giỏi') || s.level.includes('Tốt')) return { ...s, level: 'Hoàn thành tốt' };
          if (s.level.includes('Chưa')) return { ...s, level: 'Chưa hoàn thành' };
          return { ...s, level: 'Hoàn thành' };
        }
        if (s.level === 'Hoàn thành tốt') return { ...s, level: 'Giỏi (Tốt)' };
        if (s.level === 'Chưa hoàn thành') return { ...s, level: 'Chưa đạt' };
        return { ...s, level: 'Đạt' };
      })
    );
  }, [rcLevel, levelOptions]);

  const handleUploadStudentsExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const rows = await parseSpreadsheetRows(file);
      const parsed: StudentCommentInput[] = [];
      rows.forEach((row, idx) => {
        if (idx === 0 && /tên|họ|stt/i.test(row.join(' '))) return;
        const offset = /^\d+$/.test(row[0]) ? 1 : 0;
        const name = row[offset] || '';
        if (!name) return;
        parsed.push({
          id: `imp_${idx}`,
          name,
          level: row[offset + 1] || levelOptions[1],
          strengths: row[offset + 2] || 'Chăm chỉ, có ý thức học tập',
          improvements: row[offset + 3] || 'Cần rèn luyện thêm kỹ năng trình bày',
        });
      });
      if (parsed.length > 0) {
        setStudents(parsed.slice(0, 60));
        setErrorMsg(null);
      } else {
        setErrorMsg('Không đọc được danh sách học sinh từ file Excel/CSV. Kiểm tra cột: Họ tên | Mức độ | Điểm mạnh | Cần rèn.');
      }
    } catch {
      setErrorMsg('Lỗi đọc file bảng tính. Vui lòng thử định dạng .xlsx hoặc .csv.');
    }
    e.target.value = '';
  };

  const handleGenerateComments = async () => {
    const valid = students.filter((s) => s.name.trim().length > 0);
    if (valid.length === 0) {
      setErrorMsg('Vui lòng nhập ít nhất 1 học sinh.');
      return;
    }
    setIsGeneratingComments(true);
    setErrorMsg(null);
    try {
      const raw = await runTeacherTool('report_comments', {
        schoolLevel: rcLevel,
        grade: rcGrade,
        subject: rcSubject,
        period: rcPeriod,
        style: rcStyle,
        students: valid,
      });
      const parsed = safeParseAiJson<{ comments: StudentCommentOutput[] }>(raw);
      if (!Array.isArray(parsed?.comments)) {
        throw new Error('Không phân tích được danh sách nhận xét.');
      }
      setGeneratedComments(parsed.comments);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể tạo nhận xét hàng loạt. Vui lòng thử lại!');
    } finally {
      setIsGeneratingComments(false);
    }
  };

  const handleUploadScoresExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const rows = await parseSpreadsheetRows(file);
      const lines: string[] = [];
      rows.forEach((row, idx) => {
        if (idx === 0 && /tên|họ|điểm|stt/i.test(row.join(' '))) return;
        const startCol = row.length >= 3 && /^\d+$/.test(row[0]) ? 1 : 0;
        const candidateCells = row.slice(startCol);
        let scoreCell: string | undefined;
        for (let i = candidateCells.length - 1; i >= 0; i--) {
          const cell = candidateCells[i];
          if (/^\d+(?:[.,]\d+)?$/.test(cell)) {
            const num = parseFloat(cell.replace(',', '.'));
            if (num >= 0 && num <= 10) {
              scoreCell = cell;
              break;
            }
          }
        }
        const nameCell = candidateCells.find((cell) => cell !== scoreCell && !/^\d+(?:[.,]\d+)?$/.test(cell) && cell.length > 1);
        if (scoreCell !== undefined) {
          lines.push(`${nameCell || `Học sinh ${idx + 1}`} - ${scoreCell.replace(',', '.')}`);
        }
      });
      if (lines.length > 0) {
        setScoresText(lines.join('\n'));
        setErrorMsg(null);
      } else {
        setErrorMsg('Không tìm thấy cột điểm hợp lệ (0–10) trong tệp Excel/CSV.');
      }
    } catch {
      setErrorMsg('Lỗi đọc file bảng điểm Excel/CSV.');
    }
    e.target.value = '';
  };

  const scoreItems = useMemo(() => parseScoresInput(scoresText), [scoresText]);

  const gradeStats = useMemo(() => {
    const total = scoreItems.length;
    if (total === 0) {
      return {
        total: 0,
        avg: 0,
        median: 0,
        min: 0,
        max: 0,
        stdDev: 0,
        excellent: 0,
        good: 0,
        average: 0,
        weak: 0,
        excellentPct: 0,
        goodPct: 0,
        averagePct: 0,
        weakPct: 0,
        histogram: [] as { range: string; count: number }[],
        pieData: [] as { name: string; value: number }[],
        weakStudents: [] as ParsedScoreItem[],
        strongStudents: [] as ParsedScoreItem[],
      };
    }

    const nums = scoreItems.map((s) => s.score).sort((a, b) => a - b);
    const sum = nums.reduce((acc, v) => acc + v, 0);
    const avg = sum / total;
    const median = total % 2 === 0 ? (nums[total / 2 - 1] + nums[total / 2]) / 2 : nums[Math.floor(total / 2)];
    const variance = nums.reduce((acc, v) => acc + Math.pow(v - avg, 2), 0) / total;
    const stdDev = Math.sqrt(variance);

    const excellent = scoreItems.filter((s) => s.score >= 8).length;
    const good = scoreItems.filter((s) => s.score >= 6.5 && s.score < 8).length;
    const average = scoreItems.filter((s) => s.score >= 5 && s.score < 6.5).length;
    const weak = scoreItems.filter((s) => s.score < 5).length;

    const pct = (n: number) => Number(((n / total) * 100).toFixed(1));

    const buckets = [
      { range: '0 - <3', min: 0, max: 3 },
      { range: '3 - <5', min: 3, max: 5 },
      { range: '5 - <6.5', min: 5, max: 6.5 },
      { range: '6.5 - <8', min: 6.5, max: 8 },
      { range: '8 - <9', min: 8, max: 9 },
      { range: '9 - 10', min: 9, max: 10.01 },
    ];
    const histogram = buckets.map((b) => ({
      range: b.range,
      count: scoreItems.filter((s) => s.score >= b.min && s.score < b.max).length,
    }));

    const pieData = [
      { name: 'Giỏi (≥ 8.0)', value: excellent },
      { name: 'Khá (6.5–<8)', value: good },
      { name: 'Đạt (5.0–<6.5)', value: average },
      { name: 'Chưa đạt (< 5.0)', value: weak },
    ].filter((d) => d.value > 0);

    return {
      total,
      avg: Number(avg.toFixed(2)),
      median: Number(median.toFixed(2)),
      min: nums[0],
      max: nums[nums.length - 1],
      stdDev: Number(stdDev.toFixed(2)),
      excellent,
      good,
      average,
      weak,
      excellentPct: pct(excellent),
      goodPct: pct(good),
      averagePct: pct(average),
      weakPct: pct(weak),
      histogram,
      pieData,
      weakStudents: scoreItems.filter((s) => s.score < 5).sort((a, b) => a.score - b.score),
      strongStudents: scoreItems.filter((s) => s.score >= 8.5).sort((a, b) => b.score - a.score),
    };
  }, [scoreItems]);

  const handleRunGradeAnalysis = async () => {
    if (gradeStats.total === 0) {
      setErrorMsg('Vui lòng nhập hoặc tải bảng điểm hợp lệ trước khi phân tích.');
      return;
    }
    setIsAnalyzing(true);
    setErrorMsg(null);
    try {
      const res = await runTeacherTool('grade_analysis', {
        schoolLevel: gaLevel,
        grade: gaGrade,
        subject: gaSubject,
        examTitle: gaExamTitle,
        stats: gradeStats,
        weakStudents: gradeStats.weakStudents,
        strongStudents: gradeStats.strongStudents,
      });
      setAnalysisReport(res);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể phân tích phổ điểm lúc này.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => {
            setActiveTab('comments');
            setErrorMsg(null);
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition cursor-pointer whitespace-nowrap ${
            activeTab === 'comments'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <FileCheck2 className="w-4 h-4" />
          <span>Nhận xét Học bạ / Sổ liên lạc (VNEDU · SMAS)</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('analytics');
            setErrorMsg(null);
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition cursor-pointer whitespace-nowrap ${
            activeTab === 'analytics'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Phân tích Phổ điểm &amp; Kế hoạch Phụ đạo</span>
        </button>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {/* TAB 1: REPORT CARD COMMENTS */}
      {activeTab === 'comments' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Tạo nhận xét Học bạ &amp; Sổ liên lạc hàng loạt (Chuẩn TT 27 &amp; TT 22)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Sinh câu nhận xét tự nhiên, cá nhân hóa cho từng học sinh, tránh lặp máy móc và xuất sẵn Excel để dán vào VNEDU / SMAS.
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer whitespace-nowrap shrink-0">
                <Upload className="w-4 h-4" />
                <span>Nhập từ Excel / CSV</span>
                <input type="file" accept=".xlsx,.xls,.csv" onChange={handleUploadStudentsExcel} className="hidden" />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Cấp học</label>
                <select
                  value={rcLevel}
                  onChange={(e) => setRcLevel(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option>Tiểu học</option>
                  <option>THCS</option>
                  <option>THPT</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Khối lớp</label>
                <input
                  type="text"
                  value={rcGrade}
                  onChange={(e) => setRcGrade(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Môn / Phẩm chất &amp; Năng lực</label>
                <input
                  type="text"
                  value={rcSubject}
                  onChange={(e) => setRcSubject(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Kỳ đánh giá</label>
                <input
                  type="text"
                  value={rcPeriod}
                  onChange={(e) => setRcPeriod(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Văn phong mong muốn</label>
              <input
                type="text"
                value={rcStyle}
                onChange={(e) => setRcStyle(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            {/* Editable Student Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 text-left">
                    <th className="px-3 py-2.5 w-10">STT</th>
                    <th className="px-3 py-2.5 min-w-[160px]">Họ và tên học sinh</th>
                    <th className="px-3 py-2.5 min-w-[140px]">Mức đạt được</th>
                    <th className="px-3 py-2.5 min-w-[180px]">Điểm mạnh</th>
                    <th className="px-3 py-2.5 min-w-[180px]">Điểm cần rèn</th>
                    <th className="px-3 py-2.5 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {students.map((st, idx) => (
                    <tr key={st.id}>
                      <td className="px-3 py-2 text-slate-500 tabular-nums">{idx + 1}</td>
                      <td className="px-2 py-1.5">
                        <input
                          type="text"
                          value={st.name}
                          onChange={(e) =>
                            setStudents((prev) => prev.map((x) => (x.id === st.id ? { ...x, name: e.target.value } : x)))
                          }
                          placeholder="Họ tên học sinh"
                          className="w-full px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <select
                          value={st.level}
                          onChange={(e) =>
                            setStudents((prev) => prev.map((x) => (x.id === st.id ? { ...x, level: e.target.value } : x)))
                          }
                          className="w-full px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          {levelOptions.map((lv) => (
                            <option key={lv} value={lv}>{lv}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="text"
                          value={st.strengths}
                          onChange={(e) =>
                            setStudents((prev) => prev.map((x) => (x.id === st.id ? { ...x, strengths: e.target.value } : x)))
                          }
                          className="w-full px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="text"
                          value={st.improvements}
                          onChange={(e) =>
                            setStudents((prev) => prev.map((x) => (x.id === st.id ? { ...x, improvements: e.target.value } : x)))
                          }
                          className="w-full px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </td>
                      <td className="px-2 py-1.5 text-center">
                        <button
                          type="button"
                          onClick={() => setStudents((prev) => prev.filter((x) => x.id !== st.id))}
                          className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                          title="Xóa dòng"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() =>
                  setStudents((prev) => [
                    ...prev,
                    {
                      id: `hs_${Date.now()}`,
                      name: '',
                      level: levelOptions[1],
                      strengths: 'Chăm chỉ, tham gia hoạt động tốt',
                      improvements: 'Cần ôn tập đều đặn hơn',
                    },
                  ])
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm học sinh</span>
              </button>

              <button
                type="button"
                disabled={isGeneratingComments}
                onClick={handleGenerateComments}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition cursor-pointer disabled:opacity-60"
              >
                {isGeneratingComments ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>{isGeneratingComments ? 'Đang tạo nhận xét cho cả lớp...' : `Tạo nhận xét hàng loạt (${students.length} HS)`}</span>
              </button>
            </div>
          </div>

          {generatedComments.length > 0 && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white">
                    Kết quả nhận xét ({generatedComments.length} học sinh)
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Có thể sửa trực tiếp từng dòng hoặc xuất Excel dán thẳng vào VNEDU / SMAS.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => exportReportCommentsToExcel(generatedComments, `${rcSubject}_${rcGrade}_${rcPeriod}`)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Xuất Excel VNEDU / SMAS (.xlsx)</span>
                </button>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {generatedComments.map((item, idx) => (
                  <div key={item.id || idx} className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 text-sm">
                        <span className="font-mono text-xs text-slate-400 tabular-nums">{idx + 1}.</span>
                        <span className="font-bold text-slate-900 dark:text-white">{item.name}</span>
                        <span className="text-slate-400">·</span>
                        <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">{item.level}</span>
                      </div>
                      <textarea
                        value={item.comment}
                        onChange={(e) =>
                          setGeneratedComments((prev) =>
                            prev.map((c, i) => (i === idx ? { ...c, comment: e.target.value } : c))
                          )
                        }
                        rows={2}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(item.comment);
                        setCopiedId(item.id || String(idx));
                        setTimeout(() => setCopiedId(null), 1500);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
                    >
                      {copiedId === (item.id || String(idx)) ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedId === (item.id || String(idx)) ? 'Đã chép' : 'Chép'}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: GRADE ANALYTICS & REMEDIAL PLAN */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Phân tích Phổ điểm &amp; Lập kế hoạch Phụ đạo – Bồi dưỡng
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Dán danh sách điểm hoặc tải bảng điểm Excel để xem biểu đồ phân bố tức thì và tạo kế hoạch phụ đạo cá nhân hóa.
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer whitespace-nowrap shrink-0">
                <Upload className="w-4 h-4" />
                <span>Tải bảng điểm Excel / CSV</span>
                <input type="file" accept=".xlsx,.xls,.csv" onChange={handleUploadScoresExcel} className="hidden" />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <select
                value={gaLevel}
                onChange={(e) => setGaLevel(e.target.value)}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option>Tiểu học</option>
                <option>THCS</option>
                <option>THPT</option>
              </select>
              <input
                type="text"
                value={gaGrade}
                onChange={(e) => setGaGrade(e.target.value)}
                placeholder="Khối lớp"
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="text"
                value={gaSubject}
                onChange={(e) => setGaSubject(e.target.value)}
                placeholder="Môn học"
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="text"
                value={gaExamTitle}
                onChange={(e) => setGaExamTitle(e.target.value)}
                placeholder="Kỳ kiểm tra"
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Danh sách điểm (mỗi dòng dạng: <code className="font-mono">Họ tên - Điểm</code> hoặc chỉ nhập số điểm):
              </label>
              <textarea
                value={scoresText}
                onChange={(e) => setScoresText(e.target.value)}
                rows={7}
                className="w-full font-mono text-xs sm:text-sm p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          {/* KPI Strip */}
          {gradeStats.total > 0 && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Sĩ số / Điểm TB', value: `${gradeStats.total} HS · ${gradeStats.avg}`, sub: `Trung vị: ${gradeStats.median} · ĐLC: ${gradeStats.stdDev}` },
                  { label: 'Giỏi (≥ 8.0)', value: `${gradeStats.excellent} (${gradeStats.excellentPct}%)`, sub: `Cao nhất: ${gradeStats.max} điểm` },
                  { label: 'Khá & Đạt (5.0–<8)', value: `${gradeStats.good + gradeStats.average} (${Number((gradeStats.goodPct + gradeStats.averagePct).toFixed(1))}%)`, sub: `Khá: ${gradeStats.good} · Đạt: ${gradeStats.average}` },
                  { label: 'Chưa đạt (< 5.0)', value: `${gradeStats.weak} (${gradeStats.weakPct}%)`, sub: `Thấp nhất: ${gradeStats.min} điểm` },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4"
                  >
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{kpi.label}</div>
                    <div className="text-xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{kpi.value}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">{kpi.sub}</div>
                  </div>
                ))}
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Biểu đồ phổ điểm theo khoảng</h4>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={gradeStats.histogram} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
                        <XAxis dataKey="range" tick={{ fontSize: 12 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="count" name="Số học sinh" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Cơ cấu xếp loại học lực</h4>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={gradeStats.pieData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={80}
                          label
                        >
                          {gradeStats.pieData.map((_, idx) => (
                            <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Student Grouping & AI Remedial Plan Button */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5 text-xs sm:text-sm">
                  <div>
                    <strong className="text-red-600 dark:text-red-400">Nhóm cần phụ đạo ({gradeStats.weakStudents.length} HS): </strong>
                    <span className="text-slate-700 dark:text-slate-300">
                      {gradeStats.weakStudents.length > 0
                        ? gradeStats.weakStudents.map((s) => `${s.name} (${s.score})`).join(', ')
                        : 'Không có học sinh dưới 5.0'}
                    </span>
                  </div>
                  <div>
                    <strong className="text-emerald-700 dark:text-emerald-400">Nhóm bồi dưỡng nâng cao ({gradeStats.strongStudents.length} HS): </strong>
                    <span className="text-slate-700 dark:text-slate-300">
                      {gradeStats.strongStudents.length > 0
                        ? gradeStats.strongStudents.map((s) => `${s.name} (${s.score})`).join(', ')
                        : 'Chưa có học sinh ≥ 8.5'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={handleRunGradeAnalysis}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition cursor-pointer disabled:opacity-60 shrink-0 whitespace-nowrap"
                >
                  {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  <span>{isAnalyzing ? 'AI đang lập kế hoạch phụ đạo...' : 'AI Phân tích & Lập kế hoạch phụ đạo'}</span>
                </button>
              </div>
            </>
          )}

          {analysisReport && (
            <MarkdownResultPanel
              title={`Phân tích phổ điểm & Kế hoạch phụ đạo – ${gaSubject} ${gaGrade}`}
              subtitle={`${gaExamTitle} · ${gradeStats.total} HS · ĐTB ${gradeStats.avg}`}
              content={analysisReport}
              onContentChange={setAnalysisReport}
              exportFilename={`PhanTichPhoDiem_${gaSubject}_${gaGrade}`}
              onSaveToCloud={
                onSaveDocToCloud
                  ? (c) =>
                      onSaveDocToCloud({
                        docType: 'curriculum',
                        title: `Phân tích phổ điểm ${gaSubject} ${gaGrade} – ${gaExamTitle}`,
                        subject: gaSubject,
                        grade: gaGrade,
                        content: c,
                      })
                  : undefined
              }
              isSavingCloud={isSavingCloud}
            />
          )}
        </div>
      )}
    </div>
  );
};

export default AssessmentAnalyticsHub;
