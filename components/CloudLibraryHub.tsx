import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Cloud,
  Database,
  Download,
  ExternalLink,
  FolderOpen,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  type CloudBankQuestion,
  type CloudDocType,
  type CloudLibraryItem,
  deleteCloudLibraryItem,
  deleteCloudQuestion,
  listCloudLibraryItems,
  listCloudQuestions,
  saveCloudQuestion,
} from '../services/cloudLibraryService';
import { exportMarkdownToWordDoc } from '../services/teacherToolsService';
import MarkdownResultPanel from './MarkdownResultPanel';

interface CloudLibraryHubProps {
  user: User | null;
  authLoading: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenLibraryItem?: (item: CloudLibraryItem) => void;
  refreshTrigger?: number;
}

const DOC_TYPE_LABELS: Record<CloudDocType, { label: string; tone: string }> = {
  lessonPlan: { label: 'KHBD / Giáo án', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800' },
  exam: { label: 'Đề kiểm tra', tone: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800' },
  worksheet: { label: 'Phiếu học tập', tone: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800' },
  rubric: { label: 'Rubric / Bảng kiểm', tone: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800' },
  stem: { label: 'Bài học STEM 5E', tone: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800' },
  curriculum: { label: 'KHDH Môn học', tone: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800' },
  skkn: { label: 'SKKN / Biện pháp', tone: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800' },
  classScript: { label: 'Kịch bản SHL / PH', tone: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800' },
  upgradedDoc: { label: 'Cải tiến Giáo án', tone: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-950/50 dark:text-fuchsia-300 dark:border-fuchsia-800' },
};

const CloudLibraryHub: React.FC<CloudLibraryHubProps> = ({
  user,
  authLoading,
  onSignIn,
  onSignOut,
  onOpenLibraryItem,
  refreshTrigger = 0,
}) => {
  const [activeTab, setActiveTab] = useState<'library' | 'questions'>('library');
  const [libraryItems, setLibraryItems] = useState<CloudLibraryItem[]>([]);
  const [questions, setQuestions] = useState<CloudBankQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDocType, setFilterDocType] = useState<string>('ALL');
  const [filterSubject, setFilterSubject] = useState<string>('ALL');
  const [filterGrade, setFilterGrade] = useState<string>('ALL');
  const [previewItem, setPreviewItem] = useState<CloudLibraryItem | null>(null);

  // Add manual question form
  const [showAddQuestion, setShowAddQuestion] = useState(false);
  const [qSubject, setQSubject] = useState('Toán');
  const [qGrade, setQGrade] = useState('Lớp 6');
  const [qChapter, setQChapter] = useState('');
  const [qLevel, setQLevel] = useState<CloudBankQuestion['cognitiveLevel']>('Biết');
  const [qType, setQType] = useState<CloudBankQuestion['questionType']>('TNKQ');
  const [qText, setQText] = useState('');
  const [qOptions, setQOptions] = useState(['', '', '', '']);
  const [qAnswer, setQAnswer] = useState('');
  const [qTags, setQTags] = useState('');
  const [savingQuestion, setSavingQuestion] = useState(false);

  const loadCloudData = async () => {
    if (!user) {
      setLibraryItems([]);
      setQuestions([]);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const [items, qs] = await Promise.all([
        listCloudLibraryItems(user),
        listCloudQuestions(user),
      ]);
      setLibraryItems(items);
      setQuestions(qs);
    } catch (err) {
      let raw = err instanceof Error ? err.message : 'Không tải được dữ liệu đám mây.';
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.error === 'string') {
          raw = parsed.error;
        }
      } catch {}
      const lower = raw.toLowerCase();
      if (lower.includes('permission') || lower.includes('insufficient')) {
        setErrorMsg('Chưa đủ quyền truy cập dữ liệu. Vui lòng đăng nhập lại bằng Google.');
      } else if (lower.includes('index')) {
        setErrorMsg('Cơ sở dữ liệu đám mây đang cập nhật chỉ mục tìm kiếm. Vui lòng thử lại sau vài phút.');
      } else {
        setErrorMsg(raw);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCloudData();
  }, [user?.uid, refreshTrigger]);

  const subjects = useMemo(() => {
    const set = new Set<string>();
    libraryItems.forEach((i) => i.subject && set.add(i.subject));
    questions.forEach((q) => q.subject && set.add(q.subject));
    return Array.from(set).sort();
  }, [libraryItems, questions]);

  const grades = useMemo(() => {
    const set = new Set<string>();
    libraryItems.forEach((i) => i.grade && set.add(i.grade));
    questions.forEach((q) => q.grade && set.add(q.grade));
    return Array.from(set).sort();
  }, [libraryItems, questions]);

  const filteredLibrary = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return libraryItems.filter((item) => {
      if (filterDocType !== 'ALL' && item.docType !== filterDocType) return false;
      if (filterSubject !== 'ALL' && item.subject !== filterSubject) return false;
      if (filterGrade !== 'ALL' && item.grade !== filterGrade) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.grade.toLowerCase().includes(q) ||
        (item.chapter || '').toLowerCase().includes(q) ||
        (item.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [libraryItems, searchQuery, filterDocType, filterSubject, filterGrade]);

  const filteredQuestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return questions.filter((item) => {
      if (filterSubject !== 'ALL' && item.subject !== filterSubject) return false;
      if (filterGrade !== 'ALL' && item.grade !== filterGrade) return false;
      if (!q) return true;
      return (
        item.questionText.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.grade.toLowerCase().includes(q) ||
        (item.chapter || '').toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q)
      );
    });
  }, [questions, searchQuery, filterSubject, filterGrade]);

  const handleDeleteDoc = async (id: string) => {
    if (!user) return;
    if (!window.confirm('Xóa tài liệu này khỏi thư viện đám mây?')) return;
    try {
      await deleteCloudLibraryItem(user, id);
      setLibraryItems((prev) => prev.filter((item) => item.id !== id));
      if (previewItem?.id === id) setPreviewItem(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không xóa được tài liệu.');
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    if (!user) return;
    if (!window.confirm('Xóa câu hỏi này khỏi ngân hàng đám mây?')) return;
    try {
      await deleteCloudQuestion(user, id);
      setQuestions((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không xóa được câu hỏi.');
    }
  };

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !qText.trim()) return;
    setSavingQuestion(true);
    setErrorMsg(null);
    try {
      const created = await saveCloudQuestion(user, {
        subject: qSubject,
        grade: qGrade,
        chapter: qChapter,
        cognitiveLevel: qLevel,
        questionType: qType,
        questionText: qText,
        options: qType === 'TNKQ' ? qOptions.filter((o) => o.trim()) : [],
        answer: qAnswer,
        tags: qTags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      });
      setQuestions((prev) => [created, ...prev]);
      setQText('');
      setQOptions(['', '', '', '']);
      setQAnswer('');
      setQTags('');
      setShowAddQuestion(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không lưu được câu hỏi.');
    } finally {
      setSavingQuestion(false);
    }
  };

  if (authLoading) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center">
        <RefreshCw className="w-7 h-7 animate-spin text-indigo-600 mx-auto mb-3" />
        <p className="text-sm text-slate-600 dark:text-slate-300">Đang kiểm tra trạng thái đồng bộ đám mây...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 sm:p-10">
        <div className="max-w-2xl mx-auto text-center">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto mb-4">
            <Cloud className="w-7 h-7" />
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Thư viện Giáo án &amp; Ngân hàng Câu hỏi Đám mây
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Đăng nhập bằng tài khoản Google để lưu trữ an toàn mọi Đề kiểm tra, Kế hoạch bài dạy, Phiếu học tập,
            Rubric, STEM 5E, SKKN và Ngân hàng câu hỏi theo Khối / Môn / Chương — đồng bộ tức thì giữa máy tính ở trường và ở nhà.
          </p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40">
              <p className="text-sm font-bold text-slate-900 dark:text-white">Riêng tư tuyệt đối</p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Chỉ tài khoản của thầy/cô mới đọc và chỉnh sửa được kho tài liệu cá nhân.
              </p>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40">
              <p className="text-sm font-bold text-slate-900 dark:text-white">Gắn thẻ &amp; Lọc nhanh</p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Tìm kiếm theo Môn học, Khối lớp, Chương bài, loại hồ sơ và mức độ nhận thức.
              </p>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40">
              <p className="text-sm font-bold text-slate-900 dark:text-white">Tái sử dụng 1 chạm</p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Mở xem trực tiếp, sửa bằng AI hoặc xuất lại file Word (.docx) bất cứ lúc nào.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSignIn}
            className="mt-7 inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm sm:text-base shadow-sm transition cursor-pointer whitespace-nowrap"
          >
            <LogIn className="w-5 h-5" />
            <span>Đăng nhập bằng Google để bật Đám mây</span>
          </button>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Không đăng nhập vẫn sử dụng đầy đủ mọi công cụ AI và lịch sử cục bộ trên trình duyệt này.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Account & Summary Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'Giáo viên'}
              className="w-11 h-11 rounded-full border border-slate-200 dark:border-slate-700 shrink-0"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-11 h-11 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center shrink-0">
              {(user.displayName || user.email || 'GV').slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
              {user.displayName || 'Thư viện Giáo viên'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {user.email} • Đã đồng bộ{' '}
              <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                {libraryItems.length}
              </span>{' '}
              tài liệu &amp;{' '}
              <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                {questions.length}
              </span>{' '}
              câu hỏi
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadCloudData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 transition cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Đồng bộ</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/70 text-xs sm:text-sm font-semibold text-rose-700 dark:text-rose-300 transition cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs sm:text-sm text-rose-700 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      {/* Sub-navigation + Filters */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('library')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer whitespace-nowrap ${
                activeTab === 'library'
                  ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FolderOpen className="w-4 h-4" />
              <span>Kho Giáo án &amp; Hồ sơ ({libraryItems.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('questions')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer whitespace-nowrap ${
                activeTab === 'questions'
                  ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Database className="w-4 h-4" />
              <span>Ngân hàng Câu hỏi ({questions.length})</span>
            </button>
          </div>

          {activeTab === 'questions' && (
            <button
              type="button"
              onClick={() => setShowAddQuestion((v) => !v)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold transition cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm câu hỏi mới</span>
            </button>
          )}
        </div>

        {/* Search & Filter Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên bài, chương, từ khóa..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {activeTab === 'library' && (
            <select
              value={filterDocType}
              onChange={(e) => setFilterDocType(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">Tất cả loại tài liệu</option>
              {Object.entries(DOC_TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          )}

          <select
            value={filterSubject}
            onChange={(e) => setFilterSubject(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="ALL">Tất cả môn học</option>
            {subjects.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={filterGrade}
            onChange={(e) => setFilterGrade(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="ALL">Tất cả khối lớp</option>
            {grades.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        {/* Manual Question Form */}
        {activeTab === 'questions' && showAddQuestion && (
          <form
            onSubmit={handleCreateQuestion}
            className="p-4 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-slate-800/60 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-indigo-900 dark:text-indigo-200">
                Thêm câu hỏi vào Ngân hàng Đám mây
              </h3>
              <button
                type="button"
                onClick={() => setShowAddQuestion(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <input
                type="text"
                value={qSubject}
                onChange={(e) => setQSubject(e.target.value)}
                placeholder="Môn học"
                required
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm"
              />
              <input
                type="text"
                value={qGrade}
                onChange={(e) => setQGrade(e.target.value)}
                placeholder="Khối lớp"
                required
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm"
              />
              <input
                type="text"
                value={qChapter}
                onChange={(e) => setQChapter(e.target.value)}
                placeholder="Chương / Bài"
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm"
              />
              <select
                value={qLevel}
                onChange={(e) => setQLevel(e.target.value as CloudBankQuestion['cognitiveLevel'])}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm"
              >
                <option value="Biết">Biết</option>
                <option value="Hiểu">Hiểu</option>
                <option value="Vận dụng">Vận dụng</option>
                <option value="Vận dụng cao">Vận dụng cao</option>
              </select>
              <select
                value={qType}
                onChange={(e) => setQType(e.target.value as CloudBankQuestion['questionType'])}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm"
              >
                <option value="TNKQ">TNKQ</option>
                <option value="Đúng/Sai">Đúng/Sai</option>
                <option value="Trả lời ngắn">Trả lời ngắn</option>
                <option value="Tự luận">Tự luận</option>
              </select>
            </div>
            <textarea
              rows={2}
              value={qText}
              onChange={(e) => setQText(e.target.value)}
              placeholder="Nội dung câu hỏi..."
              required
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm"
            />
            {qType === 'TNKQ' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {['A', 'B', 'C', 'D'].map((letter, idx) => (
                  <input
                    key={letter}
                    type="text"
                    value={qOptions[idx]}
                    onChange={(e) => {
                      const next = [...qOptions];
                      next[idx] = e.target.value;
                      setQOptions(next);
                    }}
                    placeholder={`Phương án ${letter}...`}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm"
                  />
                ))}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={qAnswer}
                onChange={(e) => setQAnswer(e.target.value)}
                placeholder="Đáp án đúng / Hướng dẫn chấm ngắn..."
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm"
              />
              <input
                type="text"
                value={qTags}
                onChange={(e) => setQTags(e.target.value)}
                placeholder="Thẻ gắn (phân cách dấu phẩy, VD: Giữa kì 1, NLS)"
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddQuestion(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={savingQuestion}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-60"
              >
                {savingQuestion ? 'Đang lưu...' : 'Lưu câu hỏi lên Đám mây'}
              </button>
            </div>
          </form>
        )}

        {/* Library Items List */}
        {activeTab === 'library' && (
          <div>
            {filteredLibrary.length === 0 ? (
              <div className="py-10 text-center text-slate-500 dark:text-slate-400">
                <Sparkles className="w-8 h-8 mx-auto mb-2 opacity-60" />
                <p className="text-sm font-semibold">Chưa có tài liệu nào khớp bộ lọc</p>
                <p className="text-xs mt-1">
                  Nhấn nút <strong>Lưu Đám mây</strong> ở bất kỳ Đề thi, KHBD, Phiếu học tập, STEM, Rubric hay SKKN nào để lưu tại đây.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredLibrary.map((item) => {
                  const meta = DOC_TYPE_LABELS[item.docType] || DOC_TYPE_LABELS.lessonPlan;
                  return (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:border-indigo-300 dark:hover:border-indigo-700 transition flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${meta.tone}`}>
                            {meta.label}
                          </span>
                          <span className="text-[11px] text-slate-400 tabular-nums">
                            {item.updatedAt ? new Date(item.updatedAt).toLocaleDateString('vi-VN') : ''}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-2">
                          {item.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          {item.subject} • {item.grade}
                          {item.chapter ? ` • ${item.chapter}` : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewItem(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Xem / Sửa AI</span>
                          </button>
                          {onOpenLibraryItem && (item.docType === 'lessonPlan' || item.docType === 'exam') && (
                            <button
                              type="button"
                              onClick={() => onOpenLibraryItem(item)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                            >
                              Mở lại
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => exportMarkdownToWordDoc(item.content, item.title, item.title)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Word</span>
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteDoc(item.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          title="Xóa tài liệu"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Questions Bank List */}
        {activeTab === 'questions' && (
          <div>
            {filteredQuestions.length === 0 ? (
              <div className="py-10 text-center text-slate-500 dark:text-slate-400">
                <Database className="w-8 h-8 mx-auto mb-2 opacity-60" />
                <p className="text-sm font-semibold">Ngân hàng câu hỏi đám mây đang trống</p>
                <p className="text-xs mt-1">
                  Nhấn <strong>Thêm câu hỏi mới</strong> hoặc lưu câu hỏi trực tiếp từ màn hình kết quả Đề kiểm tra.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredQuestions.map((q) => (
                  <div
                    key={q.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                        <span className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                          {q.subject} • {q.grade}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                          {q.cognitiveLevel}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                          {q.questionType}
                        </span>
                        {q.chapter && (
                          <span className="text-slate-500 dark:text-slate-400 font-medium">{q.chapter}</span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(q.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        title="Xóa câu hỏi"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 whitespace-pre-wrap">
                      {q.questionText}
                    </p>
                    {q.options && q.options.length > 0 && (
                      <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                        {q.options.map((opt, idx) => (
                          <div key={idx} className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700">
                            <span className="font-bold mr-1">{String.fromCharCode(65 + idx)}.</span>
                            {opt.replace(/^[A-D][.)]\s*/i, '')}
                          </div>
                        ))}
                      </div>
                    )}
                    {q.answer && (
                      <p className="mt-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        Đáp án: {q.answer}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Preview & Inline AI Edit Drawer */}
      {previewItem && (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Đang xem tài liệu từ Đám mây (hỗ trợ bôi đen để sửa bằng AI)
            </span>
            <button
              type="button"
              onClick={() => setPreviewItem(null)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Đóng khung xem
            </button>
          </div>
          <MarkdownResultPanel
            title={previewItem.title}
            subtitle={`${previewItem.subject} • ${previewItem.grade}`}
            content={previewItem.content}
            onContentChange={(next) => setPreviewItem((prev) => (prev ? { ...prev, content: next } : null))}
            exportFilename={previewItem.title}
            docContext={`${previewItem.docType} - ${previewItem.subject} ${previewItem.grade}`}
          />
        </div>
      )}
    </div>
  );
};

export default CloudLibraryHub;
