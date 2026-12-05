import React, { useState } from 'react';
import { Gamepad2, FileSpreadsheet, ClipboardCheck, FlaskConical, Sparkles, Loader2 } from 'lucide-react';
import ClassroomGameStudio from './ClassroomGameStudio';
import MarkdownResultPanel from './MarkdownResultPanel';
import { runTeacherTool, type ClassroomQuizQuestion } from '../services/teacherToolsService';
import type { CloudDocType } from '../services/cloudLibraryService';

type SubTool = 'games' | 'worksheet' | 'rubric' | 'stem';

interface ClassroomToolsHubProps {
  initialSubTool?: SubTool;
  initialQuizQuestions?: ClassroomQuizQuestion[];
  sourceLessonPlanText?: string;
  defaultSubject?: string;
  defaultGrade?: string;
  defaultLessonName?: string;
  onImportFromExam?: () => ClassroomQuizQuestion[];
  onSaveDocToCloud?: (doc: {
    docType: CloudDocType;
    title: string;
    subject: string;
    grade: string;
    content: string;
  }) => void;
  isSavingCloud?: boolean;
}

const ClassroomToolsHub: React.FC<ClassroomToolsHubProps> = ({
  initialSubTool = 'games',
  initialQuizQuestions,
  sourceLessonPlanText,
  defaultSubject = 'Toán',
  defaultGrade = 'Lớp 5',
  defaultLessonName = '',
  onImportFromExam,
  onSaveDocToCloud,
  isSavingCloud = false,
}) => {
  const [subTool, setSubTool] = useState<SubTool>(initialSubTool);

  // Worksheet state
  const [wsSubject, setWsSubject] = useState(defaultSubject);
  const [wsGrade, setWsGrade] = useState(defaultGrade);
  const [wsLesson, setWsLesson] = useState(defaultLessonName || 'Phân số và phép cộng phân số');
  const [wsType, setWsType] = useState('Cá nhân & Nhóm (3 mức độ Cơ bản – Khá – Vận dụng)');
  const [wsUseLessonPlan, setWsUseLessonPlan] = useState(Boolean(sourceLessonPlanText));
  const [wsExtra, setWsExtra] = useState('');
  const [wsResult, setWsResult] = useState('');
  const [wsLoading, setWsLoading] = useState(false);

  // Rubric state
  const [rbSubject, setRbSubject] = useState(defaultSubject);
  const [rbGrade, setRbGrade] = useState(defaultGrade);
  const [rbActivity, setRbActivity] = useState('Thuyết trình sản phẩm thảo luận nhóm');
  const [rbMode, setRbMode] = useState('Rubric đánh giá thuyết trình & sản phẩm nhóm');
  const [rbScale, setRbScale] = useState('4 mức độ (Xuất sắc – Tốt – Đạt – Cần cố gắng)');
  const [rbCriteria, setRbCriteria] = useState('');
  const [rbResult, setRbResult] = useState('');
  const [rbLoading, setRbLoading] = useState(false);

  // STEM state
  const [stemLevel, setStemLevel] = useState('Tiểu học');
  const [stemGrade, setStemGrade] = useState(defaultGrade);
  const [stemSubject, setStemSubject] = useState('Khoa học / Công nghệ');
  const [stemTopic, setStemTopic] = useState('Chế tạo mô hình lọc nước sạch mini từ vật liệu tái chế');
  const [stemPeriods, setStemPeriods] = useState(2);
  const [stemBudget, setStemBudget] = useState('Vật liệu tái chế, giá rẻ, an toàn, dễ kiếm tại địa phương');
  const [stemResult, setStemResult] = useState('');
  const [stemLoading, setStemLoading] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGenerateWorksheet = async (e: React.FormEvent) => {
    e.preventDefault();
    setWsLoading(true);
    setErrorMsg(null);
    try {
      const res = await runTeacherTool('worksheet', {
        subject: wsSubject,
        grade: wsGrade,
        lessonName: wsLesson,
        worksheetType: wsType,
        extraRequirements: wsExtra,
        lessonPlanContent: wsUseLessonPlan ? sourceLessonPlanText : undefined,
      });
      setWsResult(res);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể tạo phiếu học tập.');
    } finally {
      setWsLoading(false);
    }
  };

  const handleGenerateRubric = async (e: React.FormEvent) => {
    e.preventDefault();
    setRbLoading(true);
    setErrorMsg(null);
    try {
      const res = await runTeacherTool('rubric', {
        subject: rbSubject,
        grade: rbGrade,
        activityName: rbActivity,
        rubricMode: rbMode,
        scaleType: rbScale,
        criteriaHint: rbCriteria,
      });
      setRbResult(res);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể tạo Rubric đánh giá.');
    } finally {
      setRbLoading(false);
    }
  };

  const handleGenerateStem = async (e: React.FormEvent) => {
    e.preventDefault();
    setStemLoading(true);
    setErrorMsg(null);
    try {
      const res = await runTeacherTool('stem', {
        schoolLevel: stemLevel,
        grade: stemGrade,
        mainSubject: stemSubject,
        topic: stemTopic,
        periods: stemPeriods,
        budgetNote: stemBudget,
      });
      setStemResult(res);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể tạo kế hoạch bài học STEM.');
    } finally {
      setStemLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Sub-navigation bar */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
        {[
          { id: 'games' as SubTool, label: 'Trò chơi & Xuất Quizizz/Kahoot', icon: Gamepad2 },
          { id: 'worksheet' as SubTool, label: 'Phiếu học tập phân hóa A4', icon: FileSpreadsheet },
          { id: 'rubric' as SubTool, label: 'Rubric & Bảng kiểm đánh giá', icon: ClipboardCheck },
          { id: 'stem' as SubTool, label: 'Thiết kế Bài học STEM (5E)', icon: FlaskConical },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTool === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSubTool(tab.id);
                setErrorMsg(null);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {subTool === 'games' && (
        <ClassroomGameStudio
          initialQuestions={initialQuizQuestions}
          initialSubject={defaultSubject}
          initialGrade={defaultGrade}
          sourceLessonPlanText={sourceLessonPlanText}
          onImportFromExam={onImportFromExam}
        />
      )}

      {subTool === 'worksheet' && (
        <div className="space-y-6">
          <form
            onSubmit={handleGenerateWorksheet}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4"
          >
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Tạo Phiếu học tập (Worksheet) phân hóa 3 mức độ sẵn sàng in A4
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Tự động chia 3 mức Cơ bản – Khá – Vận dụng, có sẵn khung kẻ dòng/ô trống để học sinh làm trực tiếp và đáp án chấm nhanh cho giáo viên.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Môn học</label>
                <input
                  type="text"
                  required
                  value={wsSubject}
                  onChange={(e) => setWsSubject(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Khối lớp</label>
                <input
                  type="text"
                  required
                  value={wsGrade}
                  onChange={(e) => setWsGrade(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Hình thức phiếu</label>
                <select
                  value={wsType}
                  onChange={(e) => setWsType(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option>Cá nhân &amp; Nhóm (3 mức độ Cơ bản – Khá – Vận dụng)</option>
                  <option>Phiếu bài tập cá nhân cuối tiết</option>
                  <option>Phiếu thảo luận nhóm 4 học sinh</option>
                  <option>Phiếu giao bài về nhà ôn tập</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Tên bài học / Chủ đề</label>
              <input
                type="text"
                required
                value={wsLesson}
                onChange={(e) => setWsLesson(e.target.value)}
                placeholder="VD: Diện tích hình tam giác, Bảo vệ môi trường..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            {sourceLessonPlanText && (
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={wsUseLessonPlan}
                  onChange={(e) => setWsUseLessonPlan(e.target.checked)}
                  className="rounded border-slate-300"
                />
                <span>Bám sát trực tiếp nội dung Kế hoạch bài dạy vừa soạn ở Tab 2</span>
              </label>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Yêu cầu bổ sung (tùy chọn)</label>
              <input
                type="text"
                value={wsExtra}
                onChange={(e) => setWsExtra(e.target.value)}
                placeholder="VD: Có thêm 1 bài toán đố vui gắn thực tế mua sắm..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <button
              type="submit"
              disabled={wsLoading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition cursor-pointer disabled:opacity-60"
            >
              {wsLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{wsLoading ? 'AI đang thiết kế Phiếu học tập...' : 'Tạo Phiếu học tập A4'}</span>
            </button>
          </form>

          {wsResult && (
            <MarkdownResultPanel
              title={`Phiếu học tập – ${wsLesson}`}
              subtitle={`${wsSubject} · ${wsGrade} · Phân hóa 3 mức độ`}
              content={wsResult}
              onContentChange={setWsResult}
              exportFilename={`PhieuHocTap_${wsSubject}_${wsGrade}`}
              onSaveToCloud={
                onSaveDocToCloud
                  ? (c) =>
                      onSaveDocToCloud({
                        docType: 'worksheet',
                        title: `Phiếu học tập: ${wsLesson}`,
                        subject: wsSubject,
                        grade: wsGrade,
                        content: c,
                      })
                  : undefined
              }
              isSavingCloud={isSavingCloud}
            />
          )}
        </div>
      )}

      {subTool === 'rubric' && (
        <div className="space-y-6">
          <form
            onSubmit={handleGenerateRubric}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4"
          >
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Thiết kế Rubric &amp; Bảng kiểm đánh giá (Chuẩn TT 27 &amp; TT 22)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Tạo bảng tiêu chí định lượng, bảng kiểm tích nhanh trên lớp và phiếu đánh giá đồng đẳng dành cho học sinh.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Môn học</label>
                <input
                  type="text"
                  required
                  value={rbSubject}
                  onChange={(e) => setRbSubject(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Khối lớp</label>
                <input
                  type="text"
                  required
                  value={rbGrade}
                  onChange={(e) => setRbGrade(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Thang đánh giá</label>
                <select
                  value={rbScale}
                  onChange={(e) => setRbScale(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option>4 mức độ (Xuất sắc – Tốt – Đạt – Cần cố gắng)</option>
                  <option>3 mức độ TT 27 (Hoàn thành tốt – Hoàn thành – Chưa hoàn thành)</option>
                  <option>Thang điểm 10 chi tiết theo trọng số</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Loại công cụ đánh giá</label>
                <select
                  value={rbMode}
                  onChange={(e) => setRbMode(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option>Rubric đánh giá thuyết trình &amp; sản phẩm nhóm</option>
                  <option>Rubric đánh giá sản phẩm dự án / STEM / Poster</option>
                  <option>Bảng kiểm quan sát kỹ năng thực hành trên lớp</option>
                  <option>Phiếu đánh giá đồng đẳng giữa các nhóm HS</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Tên nhiệm vụ / Sản phẩm</label>
                <input
                  type="text"
                  required
                  value={rbActivity}
                  onChange={(e) => setRbActivity(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Tiêu chí ưu tiên (tùy chọn)</label>
              <input
                type="text"
                value={rbCriteria}
                onChange={(e) => setRbCriteria(e.target.value)}
                placeholder="VD: Nội dung chính xác, hợp tác nhóm, sáng tạo, ứng dụng công cụ số an toàn..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <button
              type="submit"
              disabled={rbLoading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition cursor-pointer disabled:opacity-60"
            >
              {rbLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{rbLoading ? 'AI đang xây dựng Rubric...' : 'Tạo Rubric & Bảng kiểm'}</span>
            </button>
          </form>

          {rbResult && (
            <MarkdownResultPanel
              title={`Rubric đánh giá – ${rbActivity}`}
              subtitle={`${rbSubject} · ${rbGrade} · ${rbScale}`}
              content={rbResult}
              onContentChange={setRbResult}
              exportFilename={`Rubric_${rbSubject}_${rbGrade}`}
              allowExcelTableExport
              onSaveToCloud={
                onSaveDocToCloud
                  ? (c) =>
                      onSaveDocToCloud({
                        docType: 'rubric',
                        title: `Rubric: ${rbActivity}`,
                        subject: rbSubject,
                        grade: rbGrade,
                        content: c,
                      })
                  : undefined
              }
              isSavingCloud={isSavingCloud}
            />
          )}
        </div>
      )}

      {subTool === 'stem' && (
        <div className="space-y-6">
          <form
            onSubmit={handleGenerateStem}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4"
          >
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Trợ lý thiết kế Bài học STEM &amp; Hoạt động trải nghiệm (CV 909 / CV 3089)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Xây dựng tiến trình 5E / Quy trình thiết kế kỹ thuật kèm danh mục vật liệu dễ tìm, lưu ý an toàn và Rubric đánh giá sản phẩm.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Cấp học</label>
                <select
                  value={stemLevel}
                  onChange={(e) => setStemLevel(e.target.value)}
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
                  required
                  value={stemGrade}
                  onChange={(e) => setStemGrade(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Môn chủ đạo</label>
                <input
                  type="text"
                  required
                  value={stemSubject}
                  onChange={(e) => setStemSubject(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Số tiết</label>
                <input
                  type="number"
                  min={1}
                  max={6}
                  value={stemPeriods}
                  onChange={(e) => setStemPeriods(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Chủ đề / Sản phẩm STEM</label>
              <input
                type="text"
                required
                value={stemTopic}
                onChange={(e) => setStemTopic(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Điều kiện vật liệu &amp; địa phương</label>
              <input
                type="text"
                value={stemBudget}
                onChange={(e) => setStemBudget(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <button
              type="submit"
              disabled={stemLoading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition cursor-pointer disabled:opacity-60"
            >
              {stemLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{stemLoading ? 'AI đang thiết kế bài học STEM...' : 'Thiết kế Bài học STEM (5E)'}</span>
            </button>
          </form>

          {stemResult && (
            <MarkdownResultPanel
              title={`Kế hoạch bài học STEM – ${stemTopic}`}
              subtitle={`${stemLevel} · ${stemGrade} · ${stemPeriods} tiết`}
              content={stemResult}
              onContentChange={setStemResult}
              exportFilename={`BaiHocSTEM_${stemGrade}`}
              onSaveToCloud={
                onSaveDocToCloud
                  ? (c) =>
                      onSaveDocToCloud({
                        docType: 'stem',
                        title: `STEM: ${stemTopic}`,
                        subject: stemSubject,
                        grade: stemGrade,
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

export default ClassroomToolsHub;
