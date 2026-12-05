import React, { useState, useEffect } from 'react';
import type { LessonPlanFormData } from '../types';
import {
  SCHOOL_LEVELS,
  GRADES_BY_LEVEL,
  SUBJECTS_BY_LEVEL,
  DIGITAL_COMPETENCE_DOMAINS,
  DIGITAL_LEVEL_BY_GRADE,
  DIGITAL_LEVEL_CODE_BY_GRADE,
  ATM_GROUPS_CV6206,
  PEDAGOGICAL_METHODS,
  AI_EDUCATION_STRANDS_QDD2422,
  AI_QDD2422_CODES_BY_GRADE,
  AI_STAGES_BY_LEVEL,
  RECOMMENDED_AI_TOOLS,
  QPAN_FOCUS_SUBJECTS_BY_LEVEL,
  QPAN_THEMES_BY_GRADE,
  QPAN_METHODS_OPTIONS,
  isEnglishSubject,
} from '../constants';
import DocumentUploadModal from './DocumentUploadModal';

interface LessonPlanFormProps {
  formData: LessonPlanFormData;
  setFormData: React.Dispatch<React.SetStateAction<LessonPlanFormData>>;
  onSubmit: (data: LessonPlanFormData) => void;
  isLoading: boolean;
  onOpenHistory: () => void;
  historyCount: number;
}

const LessonPlanForm: React.FC<LessonPlanFormProps> = ({
  formData,
  setFormData,
  onSubmit,
  isLoading,
  onOpenHistory,
  historyCount,
}) => {
  const [grades, setGrades] = useState<string[]>(GRADES_BY_LEVEL[formData.schoolLevel]);
  const [subjects, setSubjects] = useState<string[]>(SUBJECTS_BY_LEVEL[formData.schoolLevel]);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [showLegalBanner, setShowLegalBanner] = useState(false);
  const [showEnglishGuide, setShowEnglishGuide] = useState(false);
  const [activeIntegrationTab, setActiveIntegrationTab] = useState<'nls' | 'ai' | 'qpan'>('nls');
  const [showIntegrationDetails, setShowIntegrationDetails] = useState(false);

  useEffect(() => {
    const newGrades = GRADES_BY_LEVEL[formData.schoolLevel] || [];
    const newSubjects = SUBJECTS_BY_LEVEL[formData.schoolLevel] || [];
    setGrades(newGrades);
    setSubjects(newSubjects);

    if (!newGrades.includes(formData.grade)) {
      handleChange('grade', newGrades[0] || 'Lớp 1');
    }
    if (!newSubjects.includes(formData.subject)) {
      handleChange('subject', newSubjects[0] || 'Toán');
    }
  }, [formData.schoolLevel]);

  // Cố định bộ sách Kết nối tri thức với cuộc sống
  useEffect(() => {
    if (formData.textbook !== 'Kết nối tri thức với cuộc sống') {
      handleChange('textbook', 'Kết nối tri thức với cuộc sống');
    }
  }, []);

  const handleChange = (field: keyof LessonPlanFormData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleToggleIntegration = (type: 'nls' | 'ai' | 'qpan', enabled: boolean) => {
    setFormData((prev) => {
      if (type === 'nls') {
        const defaultDomains = [
          'Miền 1: Khai thác dữ liệu và thông tin',
        ];
        return {
          ...prev,
          integrateNls: enabled,
          integrateDigitalCompetence: enabled,
          digitalDomains: enabled
            ? (prev.digitalDomains && prev.digitalDomains.length > 0 ? prev.digitalDomains : defaultDomains)
            : [],
          integrateAtm: enabled ? Boolean(prev.integrateAtm) : false,
          atmGroups: enabled ? (prev.atmGroups || []) : [],
        };
      }
      if (type === 'ai') {
        const defaultStrands = [
          'Mạch A: Tư duy lấy con người làm trung tâm (Human-centred mindset)',
        ];
        return {
          ...prev,
          integrateAi2422: enabled,
          aiStrands: enabled
            ? (prev.aiStrands && prev.aiStrands.length > 0 ? prev.aiStrands : defaultStrands)
            : [],
          suggestedAiTools: enabled
            ? (prev.suggestedAiTools || [])
            : [],
        };
      }
      if (type === 'qpan') {
        const themesForGrade = QPAN_THEMES_BY_GRADE[prev.grade] || QPAN_THEMES_BY_GRADE['Lớp 4'] || [];
        const defaultTheme = themesForGrade[0]?.title || 'Tình yêu quê hương, đất nước, niềm tự hào dân tộc';
        return {
          ...prev,
          integrateQpan08: enabled,
          qpanThemes: enabled
            ? (prev.qpanThemes && prev.qpanThemes.length > 0 ? prev.qpanThemes : [defaultTheme])
            : [],
          qpanMethods: enabled
            ? (prev.qpanMethods && prev.qpanMethods.length > 0 ? prev.qpanMethods : ['Quan sát tranh ảnh, bản đồ chủ quyền & Video tư liệu'])
            : [],
        };
      }
      return prev;
    });
  };

  const handleToggleDomain = (domainName: string) => {
    setFormData((prev) => {
      const exists = prev.digitalDomains.includes(domainName);
      const updated = exists
        ? prev.digitalDomains.filter((d) => d !== domainName)
        : [...prev.digitalDomains, domainName];
      return {
        ...prev,
        digitalDomains: updated,
        integrateNls: updated.length > 0,
        integrateDigitalCompetence: updated.length > 0,
        integrateAtm: updated.length > 0 ? Boolean(prev.integrateAtm) : false,
        atmGroups: updated.length > 0 ? (prev.atmGroups || []) : [],
      };
    });
  };

  const getSuggestedAtmForDomains = (domains: string[]): string[] => {
    const suggested = new Set<string>();
    domains.forEach((dName) => {
      const found = DIGITAL_COMPETENCE_DOMAINS.find((d) => d.name === dName);
      if (found) {
        found.atmRefs.forEach((ref) => suggested.add(ref));
      }
    });
    const list = Array.from(suggested);
    return list.length > 0 ? [list[0]] : ['ATM1'];
  };

  const handleToggleAtmEnabled = (enabled: boolean) => {
    setFormData((prev) => ({
      ...prev,
      integrateAtm: enabled,
      atmGroups: enabled
        ? (prev.atmGroups && prev.atmGroups.length > 0
            ? prev.atmGroups
            : getSuggestedAtmForDomains(prev.digitalDomains || []))
        : [],
    }));
  };

  const handleToggleAtmGroup = (atmCode: string) => {
    setFormData((prev) => {
      const current = prev.atmGroups || [];
      const exists = current.includes(atmCode);
      const updated = exists
        ? current.filter((c) => c !== atmCode)
        : [...current, atmCode];
      return {
        ...prev,
        atmGroups: updated,
        integrateAtm: updated.length > 0,
      };
    });
  };

  const handleSyncAtmFromDomains = () => {
    setFormData((prev) => {
      const suggested = new Set<string>();
      (prev.digitalDomains || []).forEach((dName) => {
        const found = DIGITAL_COMPETENCE_DOMAINS.find((d) => d.name === dName);
        if (found) {
          found.atmRefs.forEach((ref) => suggested.add(ref));
        }
      });
      const updated = Array.from(suggested);
      return {
        ...prev,
        integrateAtm: updated.length > 0,
        atmGroups: updated.length > 0 ? updated : ['ATM1'],
      };
    });
  };

  const handleToggleAiStrand = (strandName: string) => {
    setFormData((prev) => {
      const currentList = prev.aiStrands || [];
      const exists = currentList.includes(strandName);
      const updated = exists
        ? currentList.filter((s) => s !== strandName)
        : [...currentList, strandName];
      return {
        ...prev,
        aiStrands: updated,
        integrateAi2422: updated.length > 0,
      };
    });
  };

  const handleToggleAiTool = (toolName: string) => {
    setFormData((prev) => {
      const currentTools = prev.suggestedAiTools || [];
      const exists = currentTools.includes(toolName);
      const updated = exists
        ? currentTools.filter((t) => t !== toolName)
        : [...currentTools, toolName];
      return { ...prev, suggestedAiTools: updated };
    });
  };

  const handleToggleQpanTheme = (themeTitle: string) => {
    setFormData((prev) => {
      const current = prev.qpanThemes || [];
      const exists = current.includes(themeTitle);
      const updated = exists
        ? current.filter((t) => t !== themeTitle)
        : [...current, themeTitle];
      return {
        ...prev,
        qpanThemes: updated,
        integrateQpan08: updated.length > 0,
      };
    });
  };

  const handleToggleQpanMethod = (methodName: string) => {
    setFormData((prev) => {
      const current = prev.qpanMethods || [];
      const exists = current.includes(methodName);
      const updated = exists
        ? current.filter((m) => m !== methodName)
        : [...current, methodName];
      return { ...prev, qpanMethods: updated };
    });
  };

  const [formError, setFormError] = useState<string | null>(null);

  const loadLessonPlanSample = (type: 'tinhoc4' | 'toan4' | 'tv4' | 'tienganh5') => {
    setFormError(null);
    if (type === 'tienganh5') {
      setFormData((prev) => ({
        ...prev,
        schoolLevel: 'Tiểu học',
        grade: 'Lớp 5',
        subject: 'Ngoại ngữ 1 (Tiếng Anh)',
        textbook: 'Kết nối tri thức với cuộc sống',
        themeName: 'Unit 1: ALL ABOUT ME!',
        lessonName: 'Lesson 1 (1, 2, 3)',
        durationInPeriods: 1,
        periodNumber: 'Period 5',
        week: 'Week 2',
        classesTaught: '5A, 5B',
        schoolName: 'Truong Quang Trong Primary School',
        teacherName: 'Vo Thi Lac',
        approverName: 'BGH duyệt',
        prepDate: 'September 7th, 2026',
        teachDate: 'September 9th-13th, 2026',
        knowledgeContent: 'Vocabulary: city, class, countryside, province, address, hometown.\nStructures:\nA: Where do you live?\nB: I live in / at...\nCompetences: Pair work, asking and answering about address correctly and fluently.',
        integrateDigitalCompetence: true,
        integrateNls: true,
        digitalDomains: [
          'Miền 2: Giao tiếp và hợp tác trong môi trường số',
          'Miền 4: An toàn số'
        ],
        integrateAtm: true,
        atmGroups: ['ATM2', 'ATM3'],
        integrateAi2422: false,
        aiStrands: [],
        suggestedAiTools: [],
        integrateQpan08: true,
        qpanThemes: ['Tình yêu quê hương đất nước, tự hào về quê hương và ý thức chấp hành kỷ luật'],
        qpanMethods: [
          'Quan sát tranh ảnh, bản đồ chủ quyền & Video tư liệu',
          'Thảo luận nhóm & Liên hệ thực tế giữ gìn an ninh trật tự'
        ],
        pedagogicalMethod: 'Phương pháp giao tiếp (Communicative Language Teaching - CLT)',
        additionalRequirements: 'Warm-up with "Pass the teddy bears" game, 2-column table procedures (Teacher’s activities | Students’ activities), drill pictures, and Fun corner wrap-up.'
      }));
    } else if (type === 'tinhoc4') {
      setFormData((prev) => ({
        ...prev,
        schoolLevel: 'Tiểu học',
        grade: 'Lớp 4',
        subject: 'Tin học',
        textbook: 'Kết nối tri thức với cuộc sống',
        lessonName: 'Bài 1: Phần cứng và phần mềm máy tính',
        durationInPeriods: 1,
        periodNumber: '1',
        week: 'Tuần 1',
        classesTaught: '4A, 4B',
        schoolName: 'Trường Tiểu học',
        teacherName: 'Giáo viên',
        knowledgeContent: 'Nhận biết và phân biệt được phần cứng và phần mềm máy tính; nêu được mối quan hệ gắn bó giữa phần cứng và phần mềm qua ví dụ thực tế.',
        integrateDigitalCompetence: true,
        integrateNls: true,
        digitalDomains: [
          'Miền 4: An toàn số',
          'Miền 5: Giải quyết vấn đề'
        ],
        integrateAtm: true,
        atmGroups: ['ATM4', 'ATM5'],
        integrateAi2422: true,
        aiStrands: [
          'Mạch A: Tư duy lấy con người làm trung tâm (Human-centred mindset)',
          'Mạch C: Kỹ thuật và Ứng dụng AI (AI Techniques & Applications)'
        ],
        suggestedAiTools: ['Quick, Draw! / AutoDraw'],
        integrateQpan08: false,
        qpanThemes: [],
        qpanMethods: [],
        pedagogicalMethod: 'Dạy học khám phá và giải quyết vấn đề',
        additionalRequirements: 'Có trò chơi tương tác khởi động, tích hợp câu hỏi liên hệ thực tế và hướng dẫn an toàn khi sử dụng thiết bị.'
      }));
    } else if (type === 'toan4') {
      setFormData((prev) => ({
        ...prev,
        schoolLevel: 'Tiểu học',
        grade: 'Lớp 4',
        subject: 'Toán',
        textbook: 'Kết nối tri thức với cuộc sống',
        lessonName: 'Bài 25: Tìm hai số khi biết tổng và hiệu của hai số đó (Tiết 1)',
        durationInPeriods: 1,
        periodNumber: '1',
        week: 'Tuần 12',
        classesTaught: '4A',
        schoolName: 'Trường Tiểu học',
        teacherName: 'Giáo viên',
        knowledgeContent: 'Biết cách vẽ sơ đồ đoạn thẳng để biểu diễn bài toán; tìm được hai số khi biết tổng và hiệu của chúng bằng hai cách giải cơ bản.',
        integrateDigitalCompetence: true,
        integrateNls: true,
        digitalDomains: [
          'Miền 1: Khai thác dữ liệu và thông tin'
        ],
        integrateAtm: true,
        atmGroups: ['ATM1'],
        integrateAi2422: false,
        aiStrands: [],
        suggestedAiTools: [],
        integrateQpan08: false,
        qpanThemes: [],
        qpanMethods: [],
        pedagogicalMethod: 'Dạy học phát hiện và giải quyết vấn đề',
        additionalRequirements: 'Thiết kế hoạt động trải nghiệm thực tế với đồ dùng học tập trực quan.'
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        schoolLevel: 'Tiểu học',
        grade: 'Lớp 4',
        subject: 'Tiếng Việt',
        textbook: 'Kết nối tri thức với cuộc sống',
        lessonName: 'Luyện từ và câu: Luyện tập về từ đơn và từ phức',
        durationInPeriods: 1,
        periodNumber: '1',
        week: 'Tuần 3',
        classesTaught: '4A',
        schoolName: 'Trường Tiểu học',
        teacherName: 'Giáo viên',
        knowledgeContent: 'Phân biệt được từ đơn và từ phức; nhận biết từ ghép và từ láy trong văn bản; vận dụng đặt câu với các từ ngữ đã học.',
        integrateDigitalCompetence: true,
        integrateNls: true,
        digitalDomains: [
          'Miền 2: Giao tiếp và hợp tác trong môi trường số',
          'Miền 3: Sáng tạo nội dung số'
        ],
        integrateAtm: true,
        atmGroups: ['ATM2', 'ATM6'],
        integrateAi2422: true,
        aiStrands: [
          'Mạch B: Đạo đức Trí tuệ nhân tạo (AI Ethics)'
        ],
        suggestedAiTools: [],
        integrateQpan08: true,
        qpanThemes: ['Bài hát, câu chuyện và hình ảnh về biển, đảo thiêng liêng của Tổ quốc'],
        qpanMethods: [
          'Kể chuyện lịch sử & Gương anh hùng liệt sĩ',
          'Hát bài hát truyền thống & Tác phẩm nghệ thuật'
        ],
        pedagogicalMethod: 'Dạy học hợp tác theo nhóm & Kỹ thuật mảnh ghép',
        additionalRequirements: 'Tổ chức trò chơi ghép từ nhanh trên bảng nhóm tương tác.'
      }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.lessonName.trim()) {
      setFormError('Vui lòng nhập Tên bài học trước khi tạo!');
      return;
    }
    setFormError(null);
    onSubmit(formData);
  };

  const isEnglish = isEnglishSubject(formData.subject);
  const currentDigitalLevel = DIGITAL_LEVEL_BY_GRADE[formData.grade] || 'Cơ bản';
  const availableThemes = QPAN_THEMES_BY_GRADE[formData.grade] || QPAN_THEMES_BY_GRADE['Lớp 4'] || [];
  const focusSubjects = QPAN_FOCUS_SUBJECTS_BY_LEVEL[formData.schoolLevel] || [];

  return (
    <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-8 animate-fade-in">
      {/* Top Banner Notice - Gọn gàng & Click để xem quy định */}
      <div className={`p-3 sm:p-4 rounded-2xl border transition-colors shadow-2xs ${
        isEnglish
          ? 'bg-gradient-to-r from-rose-50/70 via-red-50/40 to-orange-50/40 dark:from-slate-850 dark:via-rose-950/20 dark:to-slate-850 border-rose-200 dark:border-rose-900/60'
          : formData.schoolLevel === 'Tiểu học'
          ? 'bg-gradient-to-r from-emerald-50/70 via-teal-50/40 to-blue-50/40 dark:from-slate-850 dark:via-slate-800 dark:to-slate-850 border-emerald-200 dark:border-slate-700'
          : 'bg-gradient-to-r from-blue-50/70 via-indigo-50/40 to-purple-50/40 dark:from-slate-850 dark:via-indigo-950/20 dark:to-slate-850 border-indigo-200 dark:border-slate-700'
      }`}>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl text-white shrink-0 shadow-2xs ${
              isEnglish ? 'bg-rose-600' : formData.schoolLevel === 'Tiểu học' ? 'bg-emerald-600' : 'bg-indigo-600'
            }`}>
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <h2 className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">
                  {isEnglish
                    ? 'Kế Hoạch Bài Dạy Môn Tiếng Anh'
                    : `Soạn Kế Hoạch Bài Dạy Chuẩn ${formData.schoolLevel === 'Tiểu học' ? 'CV 2345' : 'CV 5512'}`}
                </h2>
                <span className="bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 text-[10px] font-bold px-2 py-0.5 rounded-md">
                  Kết nối tri thức
                </span>
                {isEnglish && (
                  <span className="bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 text-[10px] font-bold px-2 py-0.5 rounded-md">
                    Global Success
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setShowLegalBanner(!showLegalBanner)}
              className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750 transition cursor-pointer flex items-center gap-1 shadow-2xs"
            >
              <span>{showLegalBanner ? 'Thu gọn' : 'Căn cứ quy định'}</span>
              <span>{showLegalBanner ? '▴' : '▾'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenHistory}
              className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-slate-700 hover:bg-indigo-50 dark:hover:bg-slate-750 transition cursor-pointer flex items-center gap-1 shadow-2xs"
            >
              <span>🕒 Lịch sử ({historyCount})</span>
            </button>
          </div>
        </div>

        {showLegalBanner && (
          <div className="mt-2.5 pt-2 border-t border-slate-200/60 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 leading-relaxed animate-fadeIn">
            {isEnglish
              ? 'Soạn 100% bằng tiếng Anh theo mẫu chuẩn văn bản quốc tế, bám sát CT GDPT 2018 và SGK Global Success (A. Objectives, B. Teaching Aids, C. Procedures bảng 2 cột, D. Adjustments). Chỉ tích hợp các nội dung NLS / ATM / AI / GDQP-AN khi thầy cô chủ động bật chọn.'
              : 'Hỗ trợ tích hợp theo đúng lựa chọn của giáo viên: Năng lực số (TT 02/2025/TT-BGDĐT, CV 3456/BGDĐT-GDPT), Giáo dục An toàn mạng toàn diện ATM1–ATM8 (CV 6206/BGDĐT-GDPT, Luật 91/2025/QH15), Giáo dục Trí tuệ nhân tạo AI (QĐ 2422/QĐ-BGDĐT, CV 5588/BGDĐT-GDPT) và GDQP-AN (TT 08/2024/TT-BGDĐT) với bộ mã chuẩn hóa.'}
          </div>
        )}
      </div>

      {/* Card 1: Thông tin hành chính & Bài học (Theo định dạng mẫu văn bản PDF) */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl shadow-md border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 space-y-4 text-slate-800 dark:text-slate-100 transition-colors">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-indigo-700 dark:text-indigo-400">
              1. Thông tin bài dạy &amp; Hành chính
            </h3>
          </div>
          <span className="hidden sm:inline-block px-2.5 py-0.5 bg-indigo-50 dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 font-semibold text-xs rounded-full border border-indigo-100 dark:border-slate-700">
            {isEnglish ? 'Global Success (KNTT)' : 'Sách Kết nối tri thức'}
          </span>
        </div>

        {/* Thanh nạp bài mẫu nhanh */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 sm:p-3 bg-gradient-to-r from-emerald-50/80 via-teal-50/80 to-blue-50/80 dark:from-slate-850 dark:via-slate-800 dark:to-slate-850 rounded-2xl border border-emerald-100 dark:border-slate-700 shadow-2xs">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-sm">🪄</span>
            <span className="text-xs font-bold text-emerald-950 dark:text-emerald-300">
              Mẫu nhanh:
            </span>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            <button
              type="button"
              onClick={() => loadLessonPlanSample('tienganh5')}
              className="px-2 py-1 text-xs font-semibold rounded-lg bg-white dark:bg-slate-850 hover:bg-rose-50 dark:hover:bg-slate-800 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-slate-700 shadow-2xs transition active:scale-95 whitespace-nowrap shrink-0 flex items-center gap-1 cursor-pointer"
            >
              <span>🇬🇧 Tiếng Anh 5</span>
            </button>
            <button
              type="button"
              onClick={() => loadLessonPlanSample('tinhoc4')}
              className="px-2 py-1 text-xs font-semibold rounded-lg bg-white dark:bg-slate-850 hover:bg-emerald-100 dark:hover:bg-slate-800 text-emerald-900 dark:text-emerald-300 border border-emerald-300 dark:border-slate-700 shadow-2xs transition active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
            >
              💻 Tin học 4
            </button>
            <button
              type="button"
              onClick={() => loadLessonPlanSample('toan4')}
              className="px-2 py-1 text-xs font-semibold rounded-lg bg-white dark:bg-slate-850 hover:bg-indigo-50 dark:hover:bg-slate-800 text-indigo-800 dark:text-indigo-300 border border-indigo-200 dark:border-slate-700 shadow-2xs transition active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
            >
              📐 Toán 4
            </button>
            <button
              type="button"
              onClick={() => loadLessonPlanSample('tv4')}
              className="px-2 py-1 text-xs font-semibold rounded-lg bg-white dark:bg-slate-850 hover:bg-purple-50 dark:hover:bg-slate-800 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-slate-700 shadow-2xs transition active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
            >
              📖 Tiếng Việt 4
            </button>
          </div>
        </div>

        {/* Thông báo riêng môn Tiếng Anh - Tinh gọn */}
        {isEnglish && (
          <div className="p-2.5 sm:p-3 bg-rose-50/80 dark:bg-slate-850 border border-rose-200/80 dark:border-rose-900/40 rounded-xl text-xs flex items-center justify-between gap-2 text-rose-950 dark:text-rose-200">
            <div className="flex items-center gap-2">
              <span className="text-base">🇬🇧</span>
              <span className="font-bold">Chuẩn Tiếng Anh:</span>
              <span className="text-rose-800 dark:text-rose-300 text-xs hidden sm:inline">
                Soạn 100% Tiếng Anh • SGK Global Success • Tiến trình bảng 2 cột
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowEnglishGuide(!showEnglishGuide)}
              className="text-[11px] text-rose-700 dark:text-rose-300 font-semibold hover:underline shrink-0 flex items-center gap-0.5 cursor-pointer"
            >
              <span>{showEnglishGuide ? 'Thu gọn' : 'Xem quy chuẩn'}</span>
              <span>{showEnglishGuide ? '▴' : '▾'}</span>
            </button>
          </div>
        )}

        {isEnglish && showEnglishGuide && (
          <div className="p-3 bg-white dark:bg-slate-800 border border-rose-200 dark:border-slate-700 rounded-xl text-xs text-rose-900 dark:text-rose-200 leading-relaxed space-y-1 animate-fadeIn">
            <p><strong>Cấu trúc chuẩn quốc tế:</strong> A. OBJECTIVES (1. Knowledge, 2. Competences, 3. Qualities), B. TEACHING AIDS, C. PROCEDURES (Bảng 2 cột Teacher’s activities | Students’ activities với Warm-up song/game, Presentation, Practice drill, Production, Wrap-up), D. ADJUSTMENTS và khối ký duyệt.</p>
          </div>
        )}

        {/* Hàng 1: Trường, Tuần, Môn, Cấp học */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Cơ sở giáo dục (Trường)
            </label>
            <input
              type="text"
              value={formData.schoolName || ''}
              onChange={(e) => handleChange('schoolName', e.target.value)}
              placeholder={isEnglish ? "VD: Truong Quang Trong Primary School" : "VD: Trường TH Sơn Hạ"}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Tuần thực hiện
            </label>
            <input
              type="text"
              value={formData.week || ''}
              onChange={(e) => handleChange('week', e.target.value)}
              placeholder={isEnglish ? "VD: Week 2" : "VD: TUẦN 04"}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Cấp học <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.schoolLevel}
              onChange={(e) => handleChange('schoolLevel', e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
            >
              {SCHOOL_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>{lvl}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Khối lớp <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.grade}
              onChange={(e) => handleChange('grade', e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
            >
              {grades.map((gr) => (
                <option key={gr} value={gr}>{gr}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Hàng 2: Môn học, Bộ sách áp dụng, Tiết số, Lớp dạy */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 pt-1">
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Môn học <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.subject}
              onChange={(e) => handleChange('subject', e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
            >
              {subjects.map((sub) => (
                <option key={sub} value={sub}>{sub}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Bộ sách giáo khoa
            </label>
            <div className="px-3 py-2 border border-indigo-200 dark:border-slate-700 rounded-xl bg-indigo-50/70 dark:bg-slate-800 text-indigo-900 dark:text-indigo-300 font-bold text-sm flex items-center gap-1.5">
              <span>📘</span>
              <span className="truncate">{isEnglish ? 'Tiếng Anh Global Success (KNTT)' : 'Kết nối tri thức với cuộc sống'}</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Tiết số
            </label>
            <input
              type="text"
              value={formData.periodNumber || ''}
              onChange={(e) => handleChange('periodNumber', e.target.value)}
              placeholder={isEnglish ? "VD: Period 5 (hoặc 5)" : "VD: tiết 1 (hoặc tiết 2)"}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Lớp dạy
            </label>
            <input
              type="text"
              value={formData.classesTaught || ''}
              onChange={(e) => handleChange('classesTaught', e.target.value)}
              placeholder={isEnglish ? "VD: 5A, 5B" : "VD: 3A, 3B, 3C (hoặc 4A, 4B)"}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
            />
          </div>
        </div>

        {/* Hàng 3: Ngày soạn, Ngày dạy, Giáo viên, Người ký duyệt */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 pt-1">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Ngày soạn
            </label>
            <input
              type="text"
              value={formData.prepDate || ''}
              onChange={(e) => handleChange('prepDate', e.target.value)}
              placeholder={isEnglish ? "VD: September 7th, 2026" : "VD: 20/09/2026"}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Ngày dạy
            </label>
            <input
              type="text"
              value={formData.teachDate || ''}
              onChange={(e) => handleChange('teachDate', e.target.value)}
              placeholder={isEnglish ? "VD: September 9th-13th, 2026" : "VD: 28-29-30/09/2026"}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Giáo viên giảng dạy
            </label>
            <input
              type="text"
              value={formData.teacherName || ''}
              onChange={(e) => handleChange('teacherName', e.target.value)}
              placeholder={isEnglish ? "VD: Vo Thi Lac" : "VD: Vũ Hoàng Hiệp"}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Người ký duyệt (BGH/Tổ trưởng)
            </label>
            <input
              type="text"
              value={formData.approverName || ''}
              onChange={(e) => handleChange('approverName', e.target.value)}
              placeholder={isEnglish ? "VD: BGH duyệt" : "VD: Nguyễn Thị Pô Ly"}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
            />
          </div>
        </div>

        {/* Hàng 4: Chủ đề & Tên bài học */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 pt-1">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Chủ đề (Tùy chọn)
            </label>
            <input
              type="text"
              value={formData.themeName || ''}
              onChange={(e) => handleChange('themeName', e.target.value)}
              placeholder={isEnglish ? "VD: Unit 1: ALL ABOUT ME!" : "VD: CHỦ ĐỀ 1: CÔNG NGHỆ VÀ ĐỜI SỐNG"}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Tên bài học <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.lessonName}
              onChange={(e) => handleChange('lessonName', e.target.value)}
              placeholder={isEnglish ? "VD: Lesson 1 (1, 2, 3) hoặc Lesson 2 (1, 2, 3)" : "VD: Bài 2: MỘT SỐ LOẠI HOA, CÂY CẢNH PHỔ BIẾN (hoặc Bài 2: Xử lý thông tin...)"}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 font-medium"
            />
          </div>
        </div>
      </section>

      {/* Card 2: Tùy chọn Tích hợp chuyên đề: Năng lực số (kèm ATM), Giáo dục AI & GDQP-AN - Hoàn toàn độc lập */}
      {(() => {
        const isNlsActive = Boolean((formData.integrateNls ?? formData.integrateDigitalCompetence) && (formData.digitalDomains || []).length > 0);
        const isAtmActive = Boolean(isNlsActive && formData.integrateAtm && (formData.atmGroups || []).length > 0);
        const isAiActive = Boolean(formData.integrateAi2422 && (formData.aiStrands || []).length > 0);
        const isQpanActive = Boolean(formData.integrateQpan08 && (formData.qpanThemes || []).length > 0);
        const activeCount = (isNlsActive ? 1 : 0) + (isAiActive ? 1 : 0) + (isQpanActive ? 1 : 0);
        const currentLevelCode = DIGITAL_LEVEL_CODE_BY_GRADE[formData.grade] || 'CB2';
        const isInformatics = (formData.subject || '').toLowerCase().includes('tin học');
        const gradeAiCodes = AI_QDD2422_CODES_BY_GRADE[formData.grade] || AI_QDD2422_CODES_BY_GRADE['Lớp 4'];
        const selectedDomainNumbers = (formData.digitalDomains || [])
          .map((name) => DIGITAL_COMPETENCE_DOMAINS.find((d) => d.name === name)?.domainNumber)
          .filter((n): n is number => typeof n === 'number');

        return (
          <section className="bg-white dark:bg-slate-900 rounded-2xl shadow-md border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 space-y-5 text-slate-800 dark:text-slate-100 transition-colors">
            {/* Header Section 2 */}
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-md text-xs font-bold">
                    TÙY CHỌN TÍCH HỢP
                  </span>
                  <h3 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100">
                    2. Tích hợp Năng lực số (kèm ATM), Giáo dục AI &amp; GDQP-AN
                  </h3>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  💡 <strong>Quy tắc cam kết:</strong> Thầy/Cô tích chọn nội dung nào thì hệ thống <strong>CHỈ sử dụng nội dung đó</strong>. Nội dung tắt sẽ tuyệt đối không xuất hiện trong giáo án.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
                  activeCount > 0
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                }`}>
                  {activeCount > 0 ? `Đang bật ${activeCount}/3 tích hợp` : 'Tiến trình chuẩn (0 tích hợp)'}
                </span>
              </div>
            </div>

            {/* 3 THẺ ĐIỀU KHIỂN TÍCH HỢP ĐỘC LẬP LỚN */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Thẻ 1: Năng lực số & An toàn mạng (TT 02 + CV 3456 + CV 6206) */}
              <div
                className={`p-3.5 rounded-2xl border transition-all flex flex-col justify-between ${
                  isNlsActive
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-400 dark:border-emerald-600 shadow-2xs'
                    : 'bg-slate-50/70 dark:bg-slate-850/60 border-slate-200 dark:border-slate-750 opacity-80 hover:opacity-100'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">💻</span>
                      <div>
                        <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100">
                          1. Năng lực số &amp; ATM
                        </h4>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                          TT 02/2025 · CV 3456 · CV 6206
                        </p>
                      </div>
                    </div>

                    <label className="inline-flex items-center cursor-pointer shrink-0" title="Bật/Tắt tích hợp Năng lực số & ATM">
                      <input
                        type="checkbox"
                        checked={isNlsActive}
                        onChange={(e) => handleToggleIntegration('nls', e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="relative w-9 h-5 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-slate-300 dark:after:border-slate-600 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
                    </label>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                    6 miền NLS mức <strong>{currentLevelCode}</strong> kèm 08 nhóm An toàn mạng (ATM1–ATM8) neo theo chỉ báo chuẩn.
                  </p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-200/60 dark:border-slate-700 flex items-center justify-between text-xs">
                  <span className={`font-semibold ${isNlsActive ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}`}>
                    {isNlsActive
                      ? `✓ ${(formData.digitalDomains || []).length} miền${isAtmActive ? ` + ${(formData.atmGroups || []).length} ATM` : ''}`
                      : '✕ Đang tắt'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveIntegrationTab('nls')}
                    className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    Tùy chỉnh ▾
                  </button>
                </div>
              </div>

              {/* Thẻ 2: Giáo dục AI QĐ 2422 & CV 5588 */}
              <div
                className={`p-3.5 rounded-2xl border transition-all flex flex-col justify-between ${
                  isAiActive
                    ? 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-400 dark:border-indigo-600 shadow-2xs'
                    : 'bg-slate-50/70 dark:bg-slate-850/60 border-slate-200 dark:border-slate-750 opacity-80 hover:opacity-100'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">🤖</span>
                      <div>
                        <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100">
                          2. Giáo dục AI
                        </h4>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                          QĐ 2422 (18/8/2026) · CV 5588
                        </p>
                      </div>
                    </div>

                    <label className="inline-flex items-center cursor-pointer shrink-0" title="Bật/Tắt tích hợp Giáo dục AI">
                      <input
                        type="checkbox"
                        checked={isAiActive}
                        onChange={(e) => handleToggleIntegration('ai', e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="relative w-9 h-5 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-slate-300 dark:after:border-slate-600 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                    </label>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                    4 mạch kiến thức AI (A–D, 13 chủ đề) với bộ mã YCCĐ chính xác theo từng khối lớp ({formData.grade}).
                  </p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-200/60 dark:border-slate-700 flex items-center justify-between text-xs">
                  <span className={`font-semibold ${isAiActive ? 'text-indigo-700 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'}`}>
                    {isAiActive ? `✓ Đang bật (${(formData.aiStrands || []).length} mạch)` : '✕ Đang tắt'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveIntegrationTab('ai')}
                    className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    Tùy chỉnh ▾
                  </button>
                </div>
              </div>

              {/* Thẻ 3: GDQP-AN TT 08 */}
              <div
                className={`p-3.5 rounded-2xl border transition-all flex flex-col justify-between ${
                  isQpanActive
                    ? 'bg-rose-50/70 dark:bg-rose-950/30 border-red-400 dark:border-red-600 shadow-2xs'
                    : 'bg-slate-50/70 dark:bg-slate-850/60 border-slate-200 dark:border-slate-750 opacity-80 hover:opacity-100'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">🇻🇳</span>
                      <div>
                        <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100">
                          3. GDQP-AN
                        </h4>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                          TT 08/2024/TT-BGDĐT
                        </p>
                      </div>
                    </div>

                    <label className="inline-flex items-center cursor-pointer shrink-0" title="Bật/Tắt tích hợp GDQP-AN">
                      <input
                        type="checkbox"
                        checked={isQpanActive}
                        onChange={(e) => handleToggleIntegration('qpan', e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="relative w-9 h-5 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-slate-300 dark:after:border-slate-600 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-red-600"></div>
                    </label>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                    Lồng ghép tình yêu Tổ quốc, chủ quyền biển đảo &amp; ý thức kỷ luật.
                  </p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-200/60 dark:border-slate-700 flex items-center justify-between text-xs">
                  <span className={`font-semibold ${isQpanActive ? 'text-red-700 dark:text-red-400' : 'text-slate-400 dark:text-slate-500'}`}>
                    {isQpanActive ? `✓ Đang bật (${(formData.qpanThemes || []).length} chủ đề)` : '✕ Đang tắt'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveIntegrationTab('qpan')}
                    className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    Tùy chỉnh ▾
                  </button>
                </div>
              </div>
            </div>

            {/* VÙNG CHI TIẾT TỪNG TAB */}
            <div className="space-y-4 pt-1">
              {/* Thanh Tab điều hướng & Nút xem quy định */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setActiveIntegrationTab('nls')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0 ${
                      activeIntegrationTab === 'nls'
                        ? 'bg-white dark:bg-slate-700 text-emerald-800 dark:text-emerald-300 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <span>💻</span>
                    <span>1. NLS &amp; ATM (TT 02 · CV 6206)</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      isNlsActive
                        ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                    }`}>
                      {isNlsActive ? `${formData.digitalDomains.length}${isAtmActive ? `+${(formData.atmGroups || []).length}` : ''}` : 'Tắt'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveIntegrationTab('ai')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0 ${
                      activeIntegrationTab === 'ai'
                        ? 'bg-white dark:bg-slate-700 text-indigo-800 dark:text-indigo-300 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <span>🤖</span>
                    <span>2. Giáo dục AI (QĐ 2422)</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      isAiActive
                        ? 'bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                    }`}>
                      {isAiActive ? (formData.aiStrands || []).length : 'Tắt'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveIntegrationTab('qpan')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0 ${
                      activeIntegrationTab === 'qpan'
                        ? 'bg-white dark:bg-slate-700 text-rose-800 dark:text-rose-300 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <span>🇻🇳</span>
                    <span>3. GDQP-AN (TT 08)</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      isQpanActive
                        ? 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                    }`}>
                      {isQpanActive ? (formData.qpanThemes || []).length : 'Tắt'}
                    </span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowIntegrationDetails(!showIntegrationDetails)}
                  className="self-end sm:self-auto px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-750 transition cursor-pointer flex items-center gap-1 shrink-0"
                >
                  <span>{showIntegrationDetails ? 'Thu gọn căn cứ' : 'Xem căn cứ pháp lý'}</span>
                  <span>{showIntegrationDetails ? '▴' : '▾'}</span>
                </button>
              </div>

              {/* Khung căn cứ pháp lý tổng hợp */}
              {showIntegrationDetails && (
                <div className="p-3 sm:p-4 bg-gradient-to-r from-emerald-50/70 via-indigo-50/40 to-rose-50/40 dark:from-slate-850 dark:via-slate-800 dark:to-slate-850 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 space-y-2.5 animate-fadeIn">
                  <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100">
                    <span className="text-base">⚖️</span>
                    <span>Căn cứ pháp lý &amp; Bộ mã chuẩn hóa mới nhất của Bộ GD&amp;ĐT:</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                    <div className="p-2.5 bg-white/90 dark:bg-slate-800/90 rounded-xl border border-emerald-200 dark:border-slate-700 space-y-1 shadow-2xs">
                      <p className="font-bold text-emerald-900 dark:text-emerald-300">1. TT 02/2025 · CV 3456 · CV 6206</p>
                      <p className="text-slate-600 dark:text-slate-300">
                        Khung NLS 6 miền (24 NL, mức <strong>{currentLevelCode}</strong> cho {formData.grade}) kèm 08 nhóm Giáo dục An toàn mạng toàn diện <strong>ATM1–ATM8</strong> neo trực tiếp vào chỉ báo NLS &amp; Luật BVDLCN 91/2025/QH15.
                      </p>
                    </div>
                    <div className="p-2.5 bg-white/90 dark:bg-slate-800/90 rounded-xl border border-indigo-200 dark:border-slate-700 space-y-1 shadow-2xs">
                      <p className="font-bold text-indigo-950 dark:text-indigo-300">2. QĐ 2422 (18/8/2026) · CV 5588</p>
                      <p className="text-slate-600 dark:text-slate-300">
                        Khung nội dung giáo dục AI phổ thông 4 mạch (A, B, C, D – 13 chủ đề), bộ mã YCCĐ chuẩn theo từng lớp (không tăng YCCĐ môn học, không tạo đầu điểm riêng).
                      </p>
                    </div>
                    <div className="p-2.5 bg-white/90 dark:bg-slate-800/90 rounded-xl border border-rose-200 dark:border-slate-700 space-y-1 shadow-2xs">
                      <p className="font-bold text-rose-950 dark:text-rose-300">3. TT 08/2024/TT-BGDĐT</p>
                      <p className="text-slate-600 dark:text-slate-300">
                        Lồng ghép Giáo dục Quốc phòng và An ninh trong môn học và hoạt động giáo dục phổ thông.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 1: NĂNG LỰC SỐ (TT 02 & CV 3456) KÈM AN TOÀN MẠNG TOÀN DIỆN ATM1–ATM8 (CV 6206) */}
              {activeIntegrationTab === 'nls' && (
                <div className="space-y-3.5 animate-fadeIn">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 p-2.5 bg-emerald-50/60 dark:bg-slate-850 rounded-xl border border-emerald-100 dark:border-slate-750">
                    <div className="flex items-center gap-2">
                      <span className="text-base">💻</span>
                      <div>
                        <p className="text-xs font-bold text-emerald-950 dark:text-emerald-200">
                          Tích hợp Khung năng lực số (TT 02/2025 &amp; CV 3456) kèm An toàn mạng (CV 6206)
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Mức chuẩn {formData.grade}: <strong>{currentDigitalLevel}</strong>
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleIntegration('nls', !isNlsActive)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                        isNlsActive
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs'
                          : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {isNlsActive ? '✓ Đang bật (Bấm để tắt)' : '+ Bật tích hợp NLS'}
                    </button>
                  </div>

                  {!isNlsActive ? (
                    <div className="p-4 bg-slate-50 dark:bg-slate-850/80 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-2">
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        ✕ Tích hợp Năng lực số &amp; An toàn mạng (ATM) đang TẮT
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                        Kế hoạch bài dạy sinh ra sẽ hoàn toàn thuần túy chuyên môn, KHÔNG có mục Năng lực số và KHÔNG xuất hiện bộ mã NLS hay ATM.
                      </p>
                      <button
                        type="button"
                        onClick={() => handleToggleIntegration('nls', true)}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <span>+ Bật Năng lực số cho bài dạy này</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Phần A: Chọn Miền NLS TT 02/2025 */}
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            A. Chọn miền Năng lực số (TT 02/2025 – mã mức <span className="font-mono text-emerald-700 dark:text-emerald-400">{currentLevelCode}</span>, nên chọn 1–2 miền/tiết):
                          </p>
                          {currentLevelCode === 'CB1' && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                              Lưu ý CB1 (L1–3): Miền 6 dùng 6.2 &amp; 6.3 (chưa có 6.1)
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                          {DIGITAL_COMPETENCE_DOMAINS.map((domain) => {
                            const isChecked = formData.digitalDomains.includes(domain.name);
                            return (
                              <div
                                key={domain.id}
                                onClick={() => handleToggleDomain(domain.name)}
                                className={`p-2.5 rounded-xl border cursor-pointer transition-all ${
                                  isChecked
                                    ? 'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-500 ring-1 ring-emerald-400 text-emerald-950 dark:text-emerald-200 shadow-2xs'
                                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300'
                                }`}
                              >
                                <div className="flex items-start gap-2">
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => {}}
                                    className="h-4 w-4 mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300 dark:border-slate-600"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center justify-between gap-1">
                                      <p className="font-bold text-xs leading-tight">{domain.name}</p>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1 mt-1">
                                      <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-emerald-100/80 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                                        NL {domain.componentRange}
                                      </span>
                                      <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-teal-100/80 dark:bg-teal-950 text-teal-800 dark:text-teal-300">
                                        Neo: {domain.atmRefs.join(', ')}
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 leading-snug line-clamp-1">{domain.desc}</p>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Phần B: Kèm theo Giáo dục An toàn mạng toàn diện (ATM1–ATM8 theo CV 6206/BGDĐT-GDPT) */}
                      <div className="p-3 sm:p-3.5 rounded-2xl border border-teal-200/90 dark:border-teal-800/70 bg-gradient-to-br from-teal-50/60 via-cyan-50/40 to-emerald-50/40 dark:from-slate-850 dark:via-teal-950/20 dark:to-slate-850 space-y-2.5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex items-start gap-2">
                            <span className="text-base mt-0.5">🛡️</span>
                            <div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="text-xs font-bold text-teal-950 dark:text-teal-200">
                                  B. Kèm Giáo dục An toàn mạng toàn diện (ATM1–ATM8)
                                </p>
                                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                                  CV 6206/BGDĐT-GDPT
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                                ATM được neo trực tiếp vào chỉ báo NLS ({isInformatics ? 'Tin học: [B]/[KK]ATMx – Mã NLS' : 'Các môn học: Mã NLS – ATMx'}), tuân thủ Luật BVDLCN 91/2025/QH15.
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                            {isAtmActive && (
                              <button
                                type="button"
                                onClick={handleSyncAtmFromDomains}
                                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-800 text-teal-800 dark:text-teal-300 border border-teal-300 dark:border-teal-700 hover:bg-teal-50 dark:hover:bg-slate-700 transition cursor-pointer"
                                title="Tự động chọn các nhóm ATM tương ứng với miền NLS đã chọn ở trên"
                              >
                                🔗 Chọn ATM theo miền NLS
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleToggleAtmEnabled(!isAtmActive)}
                              className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                                isAtmActive
                                  ? 'bg-teal-600 hover:bg-teal-700 text-white shadow-2xs'
                                  : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 hover:bg-teal-50 dark:hover:bg-slate-600'
                              }`}
                            >
                              {isAtmActive ? `✓ Đang bật (${(formData.atmGroups || []).length} ATM)` : '+ Kèm ATM (CV 6206)'}
                            </button>
                          </div>
                        </div>

                        {!isAtmActive ? (
                          <div className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-dashed border-teal-200 dark:border-slate-700 text-[11px] text-slate-500 dark:text-slate-400 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <span>
                              ✕ Phần An toàn mạng (ATM) đang TẮT — giáo án chỉ dùng mã NLS thuần túy (TT 02/2025 &amp; CV 3456), KHÔNG xuất hiện mã ATM1–ATM8.
                            </span>
                            <button
                              type="button"
                              onClick={() => handleToggleAtmEnabled(true)}
                              className="text-teal-700 dark:text-teal-300 font-bold hover:underline shrink-0 cursor-pointer self-start sm:self-auto"
                            >
                              + Bật kèm ATM ngay
                            </button>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-0.5">
                            {ATM_GROUPS_CV6206.map((atm) => {
                              const isSelected = (formData.atmGroups || []).includes(atm.code);
                              const isLinkedToSelectedDomain = atm.domainNumbers.some((dn) =>
                                selectedDomainNumbers.includes(dn)
                              );
                              const gradeFocus =
                                currentLevelCode === 'CB1'
                                  ? atm.cb1Focus
                                  : currentLevelCode === 'CB2'
                                  ? atm.cb2Focus
                                  : atm.secondaryFocus;

                              return (
                                <div
                                  key={atm.id}
                                  onClick={() => handleToggleAtmGroup(atm.code)}
                                  className={`p-2.5 rounded-xl border cursor-pointer transition-all ${
                                    isSelected
                                      ? 'bg-teal-50 dark:bg-teal-950/50 border-teal-500 dark:border-teal-400 ring-1 ring-teal-400 text-teal-950 dark:text-teal-100 shadow-2xs'
                                      : isLinkedToSelectedDomain
                                      ? 'bg-white dark:bg-slate-800 border-teal-200 dark:border-teal-800/80 hover:bg-teal-50/40 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300'
                                      : 'bg-white/90 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300'
                                  }`}
                                  title={`${atm.title}\nNeo vào NL: ${atm.nlsAnchors.join(', ')}\nTrọng tâm ${formData.grade}: ${gradeFocus}`}
                                >
                                  <div className="flex items-start justify-between gap-1.5 mb-1">
                                    <div className="flex flex-wrap items-center gap-1">
                                      <span className={`font-mono text-[10px] font-bold px-1.5 py-0.2 rounded ${
                                        isSelected
                                          ? 'bg-teal-600 text-white'
                                          : 'bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300'
                                      }`}>
                                        {isInformatics ? `[${atm.informaticsLevel}]${atm.code}` : atm.code}
                                      </span>
                                      <span className="font-mono text-[9.5px] text-slate-500 dark:text-slate-400">
                                        NL {atm.nlsAnchors.join(', ')}
                                      </span>
                                    </div>
                                    <input
                                      type="checkbox"
                                      checked={isSelected}
                                      onChange={() => {}}
                                      className="h-3.5 w-3.5 mt-0.5 rounded text-teal-600 focus:ring-teal-500 border-slate-300 dark:border-slate-600 shrink-0"
                                    />
                                  </div>
                                  <p className="font-bold text-[11px] leading-snug line-clamp-1">
                                    {atm.shortTitle}
                                  </p>
                                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug line-clamp-2">
                                    {gradeFocus}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: GIÁO DỤC TRÍ TUỆ NHÂN TẠO AI (QĐ 2422 & CV 5588) */}
              {activeIntegrationTab === 'ai' && (
                <div className="space-y-3.5 animate-fadeIn">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 p-2.5 bg-indigo-50/60 dark:bg-slate-850 rounded-xl border border-indigo-100 dark:border-slate-750">
                    <div className="flex items-center gap-2">
                      <span className="text-base">🤖</span>
                      <div>
                        <p className="text-xs font-bold text-indigo-950 dark:text-indigo-200">
                          {AI_STAGES_BY_LEVEL[formData.schoolLevel]?.stageName || 'Khung giáo dục AI'} (QĐ 2422 &amp; CV 5588)
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                          {AI_STAGES_BY_LEVEL[formData.schoolLevel]?.description}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleIntegration('ai', !isAiActive)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition shrink-0 ${
                        isAiActive
                          ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs'
                          : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {isAiActive ? '✓ Đang bật (Bấm để tắt)' : '+ Bật tích hợp AI'}
                    </button>
                  </div>

                  {!isAiActive ? (
                    <div className="p-4 bg-slate-50 dark:bg-slate-850/80 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-2">
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        ✕ Tích hợp Giáo dục Trí tuệ nhân tạo (AI) đang TẮT
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                        Kế hoạch bài dạy sinh ra sẽ hoàn toàn thuần túy chuyên môn, KHÔNG có mục AI, KHÔNG có mã QĐ 2422 và KHÔNG đưa công cụ AI vào bài dạy.
                      </p>
                      <button
                        type="button"
                        onClick={() => handleToggleIntegration('ai', true)}
                        className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <span>+ Bật Giáo dục AI cho bài dạy này</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {AI_EDUCATION_STRANDS_QDD2422.map((strand) => {
                          const isSelected = (formData.aiStrands || []).includes(strand.name);
                          const strandGradeEntry = gradeAiCodes?.[strand.codePrefix];
                          const coreCodes = strandGradeEntry?.core || [];
                          const codeDisplay =
                            coreCodes.length > 0
                              ? coreCodes.length <= 3
                                ? coreCodes.join(', ')
                                : `${coreCodes[0]} – ${coreCodes[coreCodes.length - 1]}`
                              : `${strand.codePrefix}1.1`;
                          return (
                            <div
                              key={strand.id}
                              onClick={() => handleToggleAiStrand(strand.name)}
                              className={`p-2.5 rounded-xl border cursor-pointer transition-all ${
                                isSelected
                                  ? 'bg-indigo-50/60 dark:bg-slate-800 border-indigo-400 dark:border-indigo-400 ring-1 ring-indigo-400 text-indigo-950 dark:text-indigo-200 shadow-2xs'
                                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              <div className="flex items-start gap-2">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => {}}
                                  className="h-4 w-4 mt-0.5 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-600"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center justify-between gap-1">
                                    <p className="font-bold text-xs text-indigo-900 dark:text-indigo-300">
                                      Mạch {strand.codePrefix}: {strand.title}
                                    </p>
                                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300">
                                      {formData.grade}: {codeDisplay}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                                    {strand.desc}
                                  </p>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Công cụ AI sư phạm (tùy chọn) */}
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-1 mb-1.5">
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Công cụ AI sư phạm đề xuất ({formData.schoolLevel}) — Tùy chọn:
                          </label>
                          <span className="text-[10.5px] text-slate-500 dark:text-slate-400">
                            {(formData.suggestedAiTools || []).length === 0
                              ? 'Không chọn = không đưa tên công cụ AI cụ thể vào kế hoạch'
                              : `Đã chọn ${(formData.suggestedAiTools || []).length} công cụ`}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(RECOMMENDED_AI_TOOLS[formData.schoolLevel] || []).map((tool) => {
                            const isToolSelected = (formData.suggestedAiTools || []).includes(tool.name);
                            return (
                              <button
                                key={tool.name}
                                type="button"
                                onClick={() => handleToggleAiTool(tool.name)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition flex items-center gap-1 border cursor-pointer ${
                                  isToolSelected
                                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                                    : 'bg-white dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                                }`}
                                title={tool.desc}
                              >
                                <span>{isToolSelected ? '✓' : '+'}</span>
                                <span>{tool.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: GIÁO DỤC QUỐC PHÒNG VÀ AN NINH (TT 08) */}
              {activeIntegrationTab === 'qpan' && (
                <div className="space-y-3.5 animate-fadeIn">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 p-2.5 bg-rose-50/60 dark:bg-slate-850 rounded-xl border border-rose-100 dark:border-slate-750">
                    <div className="flex items-center gap-2">
                      <span className="text-base">🇻🇳</span>
                      <div>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          Lồng ghép GDQP-AN theo Thông tư số 08/2024/TT-BGDĐT
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Áp dụng chuẩn theo khối lớp {formData.grade}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleIntegration('qpan', !isQpanActive)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                        isQpanActive
                          ? 'bg-red-600 hover:bg-red-700 text-white shadow-2xs'
                          : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {isQpanActive ? '✓ Đang bật (Bấm để tắt)' : '+ Bật lồng ghép GDQP-AN'}
                    </button>
                  </div>

                  {!isQpanActive ? (
                    <div className="p-4 bg-slate-50 dark:bg-slate-850/80 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-2">
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        ✕ Lồng ghép Giáo dục Quốc phòng &amp; An ninh đang TẮT
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                        Kế hoạch bài dạy sinh ra sẽ hoàn toàn thuần túy chuyên môn, KHÔNG chứa bất kỳ nội dung, mục tiêu hay chú thích lồng ghép GDQP-AN nào.
                      </p>
                      <button
                        type="button"
                        onClick={() => handleToggleIntegration('qpan', true)}
                        className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <span>+ Bật lồng ghép GDQP-AN cho bài dạy này</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {/* Chủ đề lồng ghép */}
                      <div>
                        <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
                          Chủ đề lồng ghép chuẩn cho {formData.grade}:
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                          {availableThemes.map((th) => {
                            const isSelected = (formData.qpanThemes || []).includes(th.title);
                            return (
                              <div
                                key={th.id}
                                onClick={() => handleToggleQpanTheme(th.title)}
                                className={`p-2.5 rounded-xl border text-left cursor-pointer transition ${
                                  isSelected
                                    ? 'bg-rose-50/90 dark:bg-rose-950/40 border-red-500 dark:border-red-400 shadow-2xs ring-1 ring-red-400 text-slate-800 dark:text-slate-100'
                                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1 mb-1">
                                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                                    {th.focusCode}
                                  </span>
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => {}}
                                    className="h-3.5 w-3.5 text-red-600 rounded border-slate-300"
                                  />
                                </div>
                                <p className="font-bold text-xs leading-snug line-clamp-2">
                                  {th.title}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Phương pháp lồng ghép */}
                      <div>
                        <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
                          Hình thức &amp; Phương pháp lồng ghép:
                        </label>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {QPAN_METHODS_OPTIONS.map((m) => {
                            const isSelected = (formData.qpanMethods || []).includes(m.name);
                            return (
                              <button
                                key={m.name}
                                type="button"
                                onClick={() => handleToggleQpanMethod(m.name)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition flex items-center gap-1 border cursor-pointer ${
                                  isSelected
                                    ? 'bg-red-600 text-white border-red-600 shadow-2xs'
                                    : 'bg-white dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                                }`}
                                title={m.desc}
                              >
                                <span>{m.icon}</span>
                                <span>{m.name}</span>
                                <span className="text-[10px]">{isSelected ? '✓' : '+'}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* THANH TỔNG HỢP TRẠNG THÁI CUỐI SECTION 2 */}
            <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-200 dark:border-slate-800 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  📋 Tích hợp xuất ra giáo án:
                </span>
                {isNlsActive ? (
                  <span className="px-2 py-0.5 rounded-md font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
                    ✓ NLS TT 02 ({(formData.digitalDomains || []).length} miền · {currentLevelCode})
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-md text-slate-400 dark:text-slate-500 bg-slate-200/60 dark:bg-slate-800">
                    ✕ NLS (Tắt)
                  </span>
                )}
                {isAtmActive ? (
                  <span className="px-2 py-0.5 rounded-md font-bold bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 border border-teal-300 dark:border-teal-700">
                    ✓ ATM CV 6206 ({(formData.atmGroups || []).join(', ')})
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-md text-slate-400 dark:text-slate-500 bg-slate-200/60 dark:bg-slate-800">
                    ✕ ATM (Tắt)
                  </span>
                )}
                {isAiActive ? (
                  <span className="px-2 py-0.5 rounded-md font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-700">
                    ✓ Giáo dục AI QĐ 2422 ({(formData.aiStrands || []).length} mạch)
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-md text-slate-400 dark:text-slate-500 bg-slate-200/60 dark:bg-slate-800">
                    ✕ AI (Tắt)
                  </span>
                )}
                {isQpanActive ? (
                  <span className="px-2 py-0.5 rounded-md font-bold bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-700">
                    ✓ GDQP-AN TT 08
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-md text-slate-400 dark:text-slate-500 bg-slate-200/60 dark:bg-slate-800">
                    ✕ GDQP-AN (Tắt)
                  </span>
                )}
              </div>

              <span className="text-[11px] text-slate-500 dark:text-slate-400 italic">
                {activeCount === 0 ? 'Kế hoạch bài dạy chuẩn GDPT 2018' : 'Chỉ tích hợp các mục được bật'}
              </span>
            </div>
          </section>
        );
      })()}

      {/* Card 3: Nội dung bài dạy & Tiến trình sư phạm */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl shadow-md border border-slate-200/80 dark:border-slate-800 p-5 sm:p-7 space-y-5 text-slate-800 dark:text-slate-100 transition-colors">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="text-lg sm:text-xl font-bold text-indigo-700 dark:text-indigo-400">
            3. Nội dung bài học & Phương pháp sư phạm
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Cung cấp nội dung hoặc mục tiêu cốt lõi từ sách giáo khoa Kết nối tri thức
          </p>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
              Nội dung bài học / Kiến thức trọng tâm / Yêu cầu cần đạt
            </label>
            <button
              type="button"
              onClick={() => setIsUploadModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-slate-800 hover:bg-emerald-100 dark:hover:bg-slate-700 rounded-lg border border-emerald-200 dark:border-slate-700 shadow-2xs transition active:scale-95 cursor-pointer"
              title="Trích xuất văn bản từ file Word .docx hoặc .txt"
            >
              <span>📎</span>
              <span>Tải file Word / Text</span>
            </button>
          </div>
          <textarea
            rows={4}
            value={formData.knowledgeContent}
            onChange={(e) => handleChange('knowledgeContent', e.target.value)}
            placeholder="Ví dụ: Nêu các nội dung kiến thức trong bài (VD: Nhận biết đặc điểm, lợi ích của hoa hồng, hoa đào; cách chăm sóc và sử dụng an toàn; tra cứu kĩ thuật chăm sóc cây cảnh trong nhà và bảo vệ môi trường học đường...)"
            className="w-full px-3.5 py-2.5 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 shadow-xs"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Phương pháp & Kỹ thuật dạy học ưu tiên
            </label>
            <select
              value={formData.pedagogicalMethod || PEDAGOGICAL_METHODS[0]}
              onChange={(e) => handleChange('pedagogicalMethod', e.target.value)}
              className="w-full px-3 py-2.5 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
            >
              {PEDAGOGICAL_METHODS.map((method) => (
                <option key={method} value={method}>{method}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Yêu cầu bổ sung của thầy/cô (Tùy chọn)
            </label>
            <input
              type="text"
              value={formData.additionalRequirements || ''}
              onChange={(e) => handleChange('additionalRequirements', e.target.value)}
              placeholder="VD: Trò chơi 'Ai nhanh hơn', phiếu bài tập nhóm, video minh họa..."
              className="w-full px-3 py-2.5 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 text-sm bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
            />
          </div>
        </div>

        {formError && (
          <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-xl text-xs sm:text-sm text-red-700 dark:text-red-300 font-semibold flex items-center gap-2 animate-shake">
            <span>⚠️</span>
            <span>{formError}</span>
          </div>
        )}

        <div className="pt-4 flex flex-col sm:flex-row items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
          <button
            type="submit"
            disabled={isLoading}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 hover:from-emerald-700 hover:to-indigo-700 text-white font-bold text-base rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 transform active:scale-95 disabled:opacity-50 disabled:cursor-wait cursor-pointer"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>AI Đang Soạn Giáo Án Chuẩn Mẫu...</span>
              </>
            ) : (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                </svg>
                <span>🚀 Soạn Kế Hoạch Bài Dạy Chuẩn Mẫu Ngay!</span>
              </>
            )}
          </button>
        </div>
      </section>

      <DocumentUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onApplyText={(text) => handleChange('knowledgeContent', text)}
        targetFieldTitle="Nội dung bài học"
      />
    </form>
  );
};

export default LessonPlanForm;
