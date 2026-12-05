import React, { useState } from 'react';
import {
  CalendarRange,
  Award,
  Users,
  FileUp,
  Sparkles,
  Loader2,
  Presentation,
  FileCheck,
} from 'lucide-react';
import mammoth from 'mammoth';
import PptxGenJS from 'pptxgenjs';
import MarkdownResultPanel from './MarkdownResultPanel';
import { runTeacherTool } from '../services/teacherToolsService';
import type { CloudDocType } from '../services/cloudLibraryService';

type DocsSubTab = 'curriculum' | 'skkn' | 'classScript' | 'upgradeDoc';

interface ProfessionalDocsHubProps {
  onSaveDocToCloud?: (doc: {
    docType: CloudDocType;
    title: string;
    subject: string;
    grade: string;
    content: string;
  }) => void;
  isSavingCloud?: boolean;
}

const SCRIPT_PRESETS = [
  'Sinh hoạt lớp chủ điểm: An toàn mạng & Ứng xử văn minh trên không gian số (ATM)',
  'Sinh hoạt lớp chủ điểm: Phòng chống bạo lực học đường & Xây dựng tình bạn đẹp',
  'Sinh hoạt lớp chủ điểm: An toàn giao thông đường bộ cho học sinh',
  'Họp phụ huynh đầu năm học: Đồng hành cùng con phát triển phẩm chất & năng lực',
  'Họp phụ huynh cuối học kì I: Sơ kết tích cực & Kế hoạch bứt phá học kì II',
];

function exportScriptSlidesToPptx(markdown: string, title: string) {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';

  const cover = pptx.addSlide();
  cover.background = { color: '1E3A8A' };
  cover.addText(title, {
    x: 0.8,
    y: 2.0,
    w: 8.4,
    h: 1.5,
    fontSize: 28,
    bold: true,
    color: 'FFFFFF',
    align: 'center',
  });
  cover.addText('Kịch bản trình chiếu dành cho Giáo viên chủ nhiệm · EduAI', {
    x: 0.8,
    y: 3.7,
    w: 8.4,
    h: 0.6,
    fontSize: 14,
    color: 'CBD5E1',
    align: 'center',
  });

  // Tách các mục ## hoặc ### thành từng slide rõ ràng
  const sections = markdown
    .split(/\n(?=##\s+|###\s+)/)
    .map((s) => s.trim())
    .filter((s) => s.length > 25)
    .slice(0, 10);

  sections.forEach((sec) => {
    const lines = sec.split('\n').map((l) => l.trim()).filter(Boolean);
    const heading = (lines[0] || 'Nội dung').replace(/^#+\s*/, '').replace(/\*\*/g, '');
    const bullets = lines
      .slice(1)
      .map((l) => l.replace(/^[-*•]\s*/, '').replace(/\*\*/g, ''))
      .filter((l) => l.length > 3)
      .slice(0, 6);

    const slide = pptx.addSlide();
    slide.background = { color: 'F8FAFC' };
    slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 10, h: 0.9, fill: { color: '1E40AF' } });
    slide.addText(heading.slice(0, 85), {
      x: 0.5,
      y: 0.15,
      w: 9.0,
      h: 0.6,
      fontSize: 18,
      bold: true,
      color: 'FFFFFF',
    });

    if (bullets.length > 0) {
      slide.addText(
        bullets.map((b) => ({ text: b.slice(0, 180), options: { bullet: true, breakLine: true, paraSpaceAfter: 8 } })),
        {
          x: 0.6,
          y: 1.2,
          w: 8.8,
          h: 4.0,
          fontSize: 14,
          color: '1E293B',
          valign: 'top',
        }
      );
    }
  });

  pptx.writeFile({ fileName: `Slide_${title.replace(/[^a-zA-Z0-9_\u00C0-\u1EF9]+/g, '_').slice(0, 35)}.pptx` });
}

const ProfessionalDocsHub: React.FC<ProfessionalDocsHubProps> = ({
  onSaveDocToCloud,
  isSavingCloud = false,
}) => {
  const [subTab, setSubTab] = useState<DocsSubTab>('curriculum');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 1. Curriculum Plan state
  const [cpLevel, setCpLevel] = useState('THCS');
  const [cpAppendix, setCpAppendix] = useState<'pl1' | 'pl3'>('pl3');
  const [cpGrade, setCpGrade] = useState('Lớp 6');
  const [cpSubject, setCpSubject] = useState('Tin học');
  const [cpTextbook, setCpTextbook] = useState('Kết nối tri thức với cuộc sống');
  const [cpSemester, setCpSemester] = useState('Học kì I (18 tuần)');
  const [cpIntegrations, setCpIntegrations] = useState<string[]>(['Năng lực số (TT 02/CV 3456)', 'An toàn mạng ATM (CV 6206)']);
  const [cpLessonList, setCpLessonList] = useState('');
  const [cpResult, setCpResult] = useState('');
  const [cpLoading, setCpLoading] = useState(false);

  // 2. SKKN state
  const [skLevel, setSkLevel] = useState('Tiểu học');
  const [skGrade, setSkGrade] = useState('Lớp 4–5');
  const [skSubject, setSkSubject] = useState('Toán / Tin học');
  const [skFocus, setSkFocus] = useState('Ứng dụng AI và tích hợp Năng lực số – An toàn mạng (TT 02, CV 6206, QĐ 2422) nâng cao hứng thú học tập');
  const [skTitle, setSkTitle] = useState('');
  const [skMode, setSkMode] = useState<'suggest_topics' | 'full_outline' | 'survey_and_data'>('full_outline');
  const [skResult, setSkResult] = useState('');
  const [skLoading, setSkLoading] = useState(false);

  // 3. Class Script state
  const [csLevel, setCsLevel] = useState('Tiểu học');
  const [csGrade, setCsGrade] = useState('Lớp 5');
  const [csCategory, setCsCategory] = useState('Sinh hoạt lớp theo chủ điểm tháng');
  const [csTopic, setCsTopic] = useState(SCRIPT_PRESETS[0]);
  const [csDuration, setCsDuration] = useState('35 phút');
  const [csNotes, setCsNotes] = useState('');
  const [csResult, setCsResult] = useState('');
  const [csLoading, setCsLoading] = useState(false);

  // 4. Upgrade Old Doc state
  const [upDocKind, setUpDocKind] = useState('Kế hoạch bài dạy (Giáo án)');
  const [upLevel, setUpLevel] = useState('Tiểu học');
  const [upGrade, setUpGrade] = useState('Lớp 4');
  const [upSubject, setUpSubject] = useState('Toán');
  const [upTargets, setUpTargets] = useState<string[]>(['nls', 'atm']);
  const [upOriginalText, setUpOriginalText] = useState('');
  const [upPdfBase64, setUpPdfBase64] = useState<string | null>(null);
  const [upFileName, setUpFileName] = useState<string>('');
  const [upCustomNote, setUpCustomNote] = useState('');
  const [upResult, setUpResult] = useState('');
  const [upLoading, setUpLoading] = useState(false);

  const toggleArr = (list: string[], value: string, setter: React.Dispatch<React.SetStateAction<string[]>>) => {
    setter(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
  };

  const handleUploadOldDocument = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setUpFileName(file.name);
    setUpPdfBase64(null);

    const ext = file.name.split('.').pop()?.toLowerCase();
    try {
      if (ext === 'docx') {
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer });
        setUpOriginalText(result.value || '');
      } else if (ext === 'pdf') {
        if (file.size > 15 * 1024 * 1024) {
          setErrorMsg('Tệp PDF vượt quá 15MB. Vui lòng chọn tệp nhẹ hơn.');
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = String(reader.result || '');
          const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
          setUpPdfBase64(base64);
          setUpOriginalText('');
        };
        reader.readAsDataURL(file);
      } else if (ext === 'txt' || ext === 'md') {
        const text = await file.text();
        setUpOriginalText(text);
      } else {
        setErrorMsg('Vui lòng chọn tệp định dạng .docx, .pdf hoặc .txt.');
      }
    } catch {
      setErrorMsg('Không thể đọc tệp tải lên. Vui lòng thử lại hoặc dán trực tiếp nội dung.');
    }
    e.target.value = '';
  };

  const handleRunCurriculum = async (e: React.FormEvent) => {
    e.preventDefault();
    setCpLoading(true);
    setErrorMsg(null);
    try {
      const res = await runTeacherTool('curriculum_plan', {
        schoolLevel: cpLevel,
        appendixType: cpAppendix,
        grade: cpGrade,
        subject: cpSubject,
        textbook: cpTextbook,
        semester: cpSemester,
        integrations: cpIntegrations,
        lessonList: cpLessonList,
      });
      setCpResult(res);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể lập kế hoạch dạy học.');
    } finally {
      setCpLoading(false);
    }
  };

  const handleRunSkkn = async (e: React.FormEvent) => {
    e.preventDefault();
    setSkLoading(true);
    setErrorMsg(null);
    try {
      const res = await runTeacherTool('skkn', {
        schoolLevel: skLevel,
        grade: skGrade,
        subject: skSubject,
        focusArea: skFocus,
        topicTitle: skTitle,
        mode: skMode,
      });
      setSkResult(res);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể tạo nội dung SKKN.');
    } finally {
      setSkLoading(false);
    }
  };

  const handleRunClassScript = async (e: React.FormEvent) => {
    e.preventDefault();
    setCsLoading(true);
    setErrorMsg(null);
    try {
      const res = await runTeacherTool('class_script', {
        schoolLevel: csLevel,
        grade: csGrade,
        scriptCategory: csCategory,
        topic: csTopic,
        duration: csDuration,
        classNotes: csNotes,
      });
      setCsResult(res);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể tạo kịch bản.');
    } finally {
      setCsLoading(false);
    }
  };

  const handleRunUpgradeDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!upOriginalText.trim() && !upPdfBase64) {
      setErrorMsg('Vui lòng tải file Word (.docx), PDF (.pdf) hoặc dán nội dung giáo án/đề cũ cần cải tiến.');
      return;
    }
    setUpLoading(true);
    setErrorMsg(null);
    try {
      const res = await runTeacherTool(
        'upgrade_doc',
        {
          docKind: upDocKind,
          schoolLevel: upLevel,
          grade: upGrade,
          subject: upSubject,
          upgradeTargets: upTargets,
          originalText: upOriginalText,
          customNote: upCustomNote,
        },
        upPdfBase64 ? { pdfBase64: upPdfBase64, pdfMimeType: 'application/pdf' } : undefined
      );
      setUpResult(res);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể cải tiến tài liệu lúc này.');
    } finally {
      setUpLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
        {[
          { id: 'curriculum' as DocsSubTab, label: 'Kế hoạch dạy học (PL 1 & PL 3)', icon: CalendarRange },
          { id: 'skkn' as DocsSubTab, label: 'Sáng kiến kinh nghiệm (SKKN)', icon: Award },
          { id: 'classScript' as DocsSubTab, label: 'Sinh hoạt lớp & Họp phụ huynh', icon: Users },
          { id: 'upgradeDoc' as DocsSubTab, label: 'Nhập & Cải tiến Giáo án/Đề cũ', icon: FileUp },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSubTab(tab.id);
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

      {/* TAB 1: CURRICULUM PLAN */}
      {subTab === 'curriculum' && (
        <div className="space-y-6">
          <form
            onSubmit={handleRunCurriculum}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4"
          >
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Soạn Kế hoạch dạy học môn học (Phụ lục 1 &amp; 3 – CV 5512 / KHGD Tiểu học)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Lập bảng kế hoạch theo tuần kèm cột địa chỉ tích hợp NLS, ATM, AI, GDQP-AN và thiết bị dạy học; xuất trực tiếp ra Word &amp; Excel.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <select
                value={cpLevel}
                onChange={(e) => setCpLevel(e.target.value)}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option>Tiểu học</option>
                <option>THCS</option>
                <option>THPT</option>
              </select>
              {cpLevel !== 'Tiểu học' && (
                <select
                  value={cpAppendix}
                  onChange={(e) => setCpAppendix(e.target.value as 'pl1' | 'pl3')}
                  className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="pl3">Phụ lục 3 (KHGD Giáo viên)</option>
                  <option value="pl1">Phụ lục 1 (KHDH Tổ chuyên môn)</option>
                </select>
              )}
              <input
                type="text"
                required
                value={cpGrade}
                onChange={(e) => setCpGrade(e.target.value)}
                placeholder="Khối lớp"
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="text"
                required
                value={cpSubject}
                onChange={(e) => setCpSubject(e.target.value)}
                placeholder="Môn học"
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="text"
                value={cpSemester}
                onChange={(e) => setCpSemester(e.target.value)}
                placeholder="Học kì / Số tuần"
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Bộ sách giáo khoa</label>
              <input
                type="text"
                value={cpTextbook}
                onChange={(e) => setCpTextbook(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Nội dung tích hợp muốn đưa vào cột Địa chỉ tích hợp (chỉ tích hợp mục được chọn):
              </span>
              <div className="flex flex-wrap gap-2">
                {[
                  'Năng lực số (TT 02/CV 3456)',
                  'An toàn mạng ATM (CV 6206)',
                  'Giáo dục AI (QĐ 2422)',
                  'GDQP-AN (TT 08/2024)',
                ].map((opt) => {
                  const active = cpIntegrations.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => toggleArr(cpIntegrations, opt, setCpIntegrations)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition cursor-pointer ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {active ? '✓ ' : '+ '}
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Danh sách bài học / Phân phối chương trình (tùy chọn – để trống AI sẽ lập theo SGK):
              </label>
              <textarea
                value={cpLessonList}
                onChange={(e) => setCpLessonList(e.target.value)}
                rows={4}
                placeholder="Dán danh sách tên bài học theo tuần của tổ chuyên môn nếu có..."
                className="w-full p-3 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>

            <button
              type="submit"
              disabled={cpLoading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition cursor-pointer disabled:opacity-60"
            >
              {cpLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{cpLoading ? 'AI đang lập Kế hoạch dạy học...' : 'Tạo Kế hoạch dạy học theo tuần'}</span>
            </button>
          </form>

          {cpResult && (
            <MarkdownResultPanel
              title={`Kế hoạch dạy học môn ${cpSubject} ${cpGrade}`}
              subtitle={`${cpLevel} · ${cpTextbook} · ${cpSemester}`}
              content={cpResult}
              onContentChange={setCpResult}
              exportFilename={`KHDH_${cpSubject}_${cpGrade}`}
              allowExcelTableExport
              onSaveToCloud={
                onSaveDocToCloud
                  ? (c) =>
                      onSaveDocToCloud({
                        docType: 'curriculum',
                        title: `KHDH ${cpSubject} ${cpGrade} (${cpSemester})`,
                        subject: cpSubject,
                        grade: cpGrade,
                        content: c,
                      })
                  : undefined
              }
              isSavingCloud={isSavingCloud}
            />
          )}
        </div>
      )}

      {/* TAB 2: SKKN */}
      {subTab === 'skkn' && (
        <div className="space-y-6">
          <form
            onSubmit={handleRunSkkn}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4"
          >
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Sáng kiến kinh nghiệm (SKKN) &amp; Báo cáo biện pháp nâng cao chất lượng
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Gợi ý đề tài mới gắn AI / NLS / ATM, xây dựng đề cương 4 biện pháp chuẩn Sở/Phòng GD, tạo phiếu khảo sát trước–sau và bảng số liệu minh họa.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { id: 'suggest_topics' as const, label: '1. Gợi ý 10 tên đề tài mới' },
                { id: 'full_outline' as const, label: '2. Lập đề cương & 4 biện pháp chi tiết' },
                { id: 'survey_and_data' as const, label: '3. Tạo phiếu khảo sát & bảng số liệu' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSkMode(m.id)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition cursor-pointer ${
                    skMode === m.id
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={skLevel}
                onChange={(e) => setSkLevel(e.target.value)}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option>Tiểu học</option>
                <option>THCS</option>
                <option>THPT</option>
              </select>
              <input
                type="text"
                value={skGrade}
                onChange={(e) => setSkGrade(e.target.value)}
                placeholder="Khối lớp"
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="text"
                value={skSubject}
                onChange={(e) => setSkSubject(e.target.value)}
                placeholder="Môn học / Công tác chủ nhiệm"
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Tên đề tài SKKN (nếu đã có – để trống nếu đang nhờ gợi ý):
              </label>
              <input
                type="text"
                value={skTitle}
                onChange={(e) => setSkTitle(e.target.value)}
                placeholder="VD: Một số biện pháp tích hợp Năng lực số và Giáo dục An toàn mạng trong môn Tin học lớp 4"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Hướng trọng tâm / Bối cảnh thực tế</label>
              <input
                type="text"
                value={skFocus}
                onChange={(e) => setSkFocus(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <button
              type="submit"
              disabled={skLoading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition cursor-pointer disabled:opacity-60"
            >
              {skLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{skLoading ? 'AI đang biên soạn SKKN...' : 'Tạo nội dung SKKN'}</span>
            </button>
          </form>

          {skResult && (
            <MarkdownResultPanel
              title={skTitle || `Sáng kiến kinh nghiệm – ${skSubject} ${skGrade}`}
              subtitle={`${skLevel} · ${skMode === 'suggest_topics' ? 'Gợi ý tên đề tài' : skMode === 'survey_and_data' ? 'Phiếu khảo sát & số liệu' : 'Đề cương & 4 biện pháp'}`}
              content={skResult}
              onContentChange={setSkResult}
              exportFilename={`SKKN_${skSubject}_${skGrade}`}
              onSaveToCloud={
                onSaveDocToCloud
                  ? (c) =>
                      onSaveDocToCloud({
                        docType: 'skkn',
                        title: skTitle || `SKKN ${skSubject} ${skGrade}`,
                        subject: skSubject,
                        grade: skGrade,
                        content: c,
                      })
                  : undefined
              }
              isSavingCloud={isSavingCloud}
            />
          )}
        </div>
      )}

      {/* TAB 3: CLASS SCRIPT & PARENT MEETING */}
      {subTab === 'classScript' && (
        <div className="space-y-6">
          <form
            onSubmit={handleRunClassScript}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4"
          >
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Soạn kịch bản Sinh hoạt lớp / Hoạt động trải nghiệm / Họp phụ huynh
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Có sẵn lời dẫn tự nhiên, tình huống đóng vai cho học sinh và nút xuất ngay bộ Slide PowerPoint (.pptx) trình chiếu.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <select
                value={csLevel}
                onChange={(e) => setCsLevel(e.target.value)}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option>Tiểu học</option>
                <option>THCS</option>
                <option>THPT</option>
              </select>
              <input
                type="text"
                value={csGrade}
                onChange={(e) => setCsGrade(e.target.value)}
                placeholder="Khối lớp"
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <select
                value={csCategory}
                onChange={(e) => setCsCategory(e.target.value)}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option>Sinh hoạt lớp theo chủ điểm tháng</option>
                <option>Sinh hoạt dưới cờ / Hoạt động trải nghiệm</option>
                <option>Họp phụ huynh đầu năm / giữa kì / cuối năm</option>
              </select>
              <input
                type="text"
                value={csDuration}
                onChange={(e) => setCsDuration(e.target.value)}
                placeholder="Thời lượng (VD: 35 phút)"
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Chủ đề trọng tâm</label>
              <input
                type="text"
                required
                value={csTopic}
                onChange={(e) => setCsTopic(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {SCRIPT_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setCsTopic(preset);
                      if (preset.includes('Họp phụ huynh')) {
                        setCsCategory('Họp phụ huynh đầu năm / giữa kì / cuối năm');
                      }
                    }}
                    className="px-2.5 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-indigo-400 cursor-pointer"
                  >
                    {preset.split(':')[0]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Đặc điểm lớp học / Nội dung cần nhấn mạnh (tùy chọn)
              </label>
              <input
                type="text"
                value={csNotes}
                onChange={(e) => setCsNotes(e.target.value)}
                placeholder="VD: Lớp có 36 HS, năng nổ, cần nhắc nhở hạn chế dùng điện thoại khuya..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <button
              type="submit"
              disabled={csLoading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition cursor-pointer disabled:opacity-60"
            >
              {csLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{csLoading ? 'AI đang soạn kịch bản...' : 'Soạn Kịch bản & Dàn ý Slide'}</span>
            </button>
          </form>

          {csResult && (
            <MarkdownResultPanel
              title={csTopic}
              subtitle={`${csCategory} · ${csGrade} · ${csDuration}`}
              content={csResult}
              onContentChange={setCsResult}
              exportFilename={`KichBan_${csGrade}`}
              extraActions={
                <button
                  type="button"
                  onClick={() => exportScriptSlidesToPptx(csResult, csTopic)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-700 text-white transition cursor-pointer whitespace-nowrap"
                >
                  <Presentation className="w-3.5 h-3.5" />
                  <span>Xuất Slide PowerPoint</span>
                </button>
              }
              onSaveToCloud={
                onSaveDocToCloud
                  ? (c) =>
                      onSaveDocToCloud({
                        docType: 'classScript',
                        title: csTopic,
                        subject: 'Chủ nhiệm / HĐTN',
                        grade: csGrade,
                        content: c,
                      })
                  : undefined
              }
              isSavingCloud={isSavingCloud}
            />
          )}
        </div>
      )}

      {/* TAB 4: IMPORT & UPGRADE OLD WORD / PDF DOC */}
      {subTab === 'upgradeDoc' && (
        <div className="space-y-6">
          <form
            onSubmit={handleRunUpgradeDoc}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4"
          >
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Nhập Giáo án / Đề cũ từ Word (.docx) hoặc PDF (.pdf) để Cải tiến &amp; Chèn tích hợp
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Giữ nguyên khung bài dạy của thầy cô, tự động rà soát và chèn chính xác mã NLS (TT 02/CV 3456), ATM (CV 6206), AI (QĐ 2422) hoặc GDQP-AN (TT 08/2024).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <select
                value={upDocKind}
                onChange={(e) => setUpDocKind(e.target.value)}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option>Kế hoạch bài dạy (Giáo án)</option>
                <option>Đề kiểm tra &amp; Đáp án</option>
              </select>
              <select
                value={upLevel}
                onChange={(e) => setUpLevel(e.target.value)}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option>Tiểu học</option>
                <option>THCS</option>
                <option>THPT</option>
              </select>
              <input
                type="text"
                required
                value={upGrade}
                onChange={(e) => setUpGrade(e.target.value)}
                placeholder="Khối lớp (VD: Lớp 4)"
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="text"
                required
                value={upSubject}
                onChange={(e) => setUpSubject(e.target.value)}
                placeholder="Môn học"
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            {/* File upload dropzone */}
            <label className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-xl border border-dashed border-indigo-300 dark:border-indigo-800 bg-indigo-50/40 dark:bg-indigo-950/20 cursor-pointer hover:bg-indigo-50/70 transition">
              <div className="flex items-center gap-3">
                {upFileName ? (
                  <FileCheck className="w-6 h-6 text-emerald-600 shrink-0" />
                ) : (
                  <FileUp className="w-6 h-6 text-indigo-600 shrink-0" />
                )}
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    {upFileName ? `Đã nạp tệp: ${upFileName}` : 'Chọn tệp Giáo án / Đề cũ (.docx, .pdf, .txt)'}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {upPdfBase64
                      ? 'Tệp PDF đã sẵn sàng gửi trực tiếp cho AI đọc toàn bộ nội dung.'
                      : 'Hỗ trợ đọc trực tiếp file Word (.docx) và PDF (.pdf) tối đa 15MB.'}
                  </div>
                </div>
              </div>
              <span className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white whitespace-nowrap">
                Chọn tệp
              </span>
              <input type="file" accept=".docx,.pdf,.txt,.md" onChange={handleUploadOldDocument} className="hidden" />
            </label>

            {!upPdfBase64 && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Hoặc dán trực tiếp nội dung tài liệu cũ vào đây:
                </label>
                <textarea
                  value={upOriginalText}
                  onChange={(e) => setUpOriginalText(e.target.value)}
                  rows={7}
                  placeholder="Nội dung giáo án / đề kiểm tra cũ của thầy cô sẽ hiện tại đây sau khi tải .docx hoặc dán tay..."
                  className="w-full p-3 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>
            )}

            <div>
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Chọn chính xác các hạng mục cần cải tiến / chèn bổ sung (mục không chọn sẽ không chèn):
              </span>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'nls', label: 'Chèn mã Năng lực số (TT 02 / CV 3456)' },
                  { id: 'atm', label: 'Chèn An toàn mạng ATM (CV 6206)' },
                  { id: 'ai', label: 'Chèn Giáo dục AI (QĐ 2422)' },
                  { id: 'qpan', label: 'Chèn GDQP-AN (TT 08/2024)' },
                  { id: 'polish', label: 'Rà soát khung sư phạm & Công thức Toán' },
                ].map((opt) => {
                  const active = upTargets.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => toggleArr(upTargets, opt.id, setUpTargets)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition cursor-pointer ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {active ? '✓ ' : '+ '}
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Ghi chú thêm cho AI (tùy chọn)</label>
              <input
                type="text"
                value={upCustomNote}
                onChange={(e) => setUpCustomNote(e.target.value)}
                placeholder="VD: Giữ nguyên phần Khởi động, chỉ chèn NLS & ATM vào Hoạt động 2 và Hoạt động 3..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <button
              type="submit"
              disabled={upLoading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition cursor-pointer disabled:opacity-60"
            >
              {upLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{upLoading ? 'AI đang rà soát & cải tiến tài liệu...' : 'Cải tiến tài liệu ngay'}</span>
            </button>
          </form>

          {upResult && (
            <MarkdownResultPanel
              title={`Bản cải tiến – ${upFileName || `${upDocKind} ${upSubject} ${upGrade}`}`}
              subtitle={`${upLevel} · ${upGrade} · ${upSubject}`}
              content={upResult}
              onContentChange={setUpResult}
              exportFilename={`CaiTien_${upSubject}_${upGrade}`}
              onSaveToCloud={
                onSaveDocToCloud
                  ? (c) =>
                      onSaveDocToCloud({
                        docType: 'upgradedDoc',
                        title: `Bản cải tiến: ${upFileName || `${upDocKind} ${upSubject} ${upGrade}`}`,
                        subject: upSubject,
                        grade: upGrade,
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

export default ProfessionalDocsHub;
