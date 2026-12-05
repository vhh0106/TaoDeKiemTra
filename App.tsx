import React, { useState, useEffect, useRef } from 'react';
import type {
  ExamFormData,
  ExamResult,
  SavedExamItem,
  LessonPlanFormData,
  SavedLessonPlanItem,
} from './types';
import ExamForm from './components/ExamForm';
import ResultsDisplay from './components/ResultsDisplay';
import ExamHistoryModal from './components/ExamHistoryModal';
import LessonPlanForm from './components/LessonPlanForm';
import LessonPlanDisplay from './components/LessonPlanDisplay';
import LessonPlanHistoryModal from './components/LessonPlanHistoryModal';

import { generateExam } from './services/geminiService';
import { generateLessonPlan } from './services/lessonPlanService';
import { runQualityCheck, extractQuestionsFromExam } from './services/qualityCheckerService';
import {
  getSavedExams,
  saveExamToHistory,
  deleteExamFromHistory,
  clearAllExamHistory,
} from './services/examHistoryService';
import {
  getSavedLessonPlans,
  saveLessonPlanToHistory,
  deleteLessonPlanFromHistory,
  clearAllLessonPlanHistory,
} from './services/lessonPlanHistoryService';
import {
  trackPageView,
  trackInteraction,
  fetchGlobalStats,
  STATS_UPDATED_EVENT,
  type GlobalStats,
} from './services/analyticsService';
import FeedbackModal from './components/FeedbackModal';
import ClassroomToolsHub from './components/ClassroomToolsHub';
import AssessmentAnalyticsHub from './components/AssessmentAnalyticsHub';
import ProfessionalDocsHub from './components/ProfessionalDocsHub';
import CloudLibraryHub from './components/CloudLibraryHub';
import ErrorBoundary from './components/ErrorBoundary';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from './services/firebase';
import {
  type CloudDocType,
  type CloudLibraryItem,
  saveCloudLibraryItem,
  saveCloudQuestion,
  signInTeacherWithGoogle,
  signOutTeacher,
} from './services/cloudLibraryService';
import {
  extractMcqQuestionsFromExamText,
  type ClassroomQuizQuestion,
} from './services/teacherToolsService';
import {
  FileText,
  BookOpen,
  Gamepad2,
  BarChart3,
  FolderKanban,
  Cloud,
  LogIn,
} from 'lucide-react';

type MainMenuTab = 'exam' | 'lessonPlan' | 'classroom' | 'assessment' | 'docs' | 'cloud';

/* --------------------------- Header --------------------------- */
const Header: React.FC<{
  activeMenu: MainMenuTab;
  setActiveMenu: (menu: MainMenuTab) => void;
  onGuideClick: () => void;
  onHistoryClick: () => void;
  onFeedbackClick: () => void;
  examHistoryCount: number;
  lessonPlanHistoryCount: number;
  globalVisits: number;
  globalInteractions: number;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  cloudUser: User | null;
  onSignInGoogle: () => void;
}> = ({
  activeMenu,
  setActiveMenu,
  onGuideClick,
  onHistoryClick,
  onFeedbackClick,
  examHistoryCount,
  lessonPlanHistoryCount,
  isDarkMode,
  onToggleDarkMode,
  cloudUser,
  onSignInGoogle,
}) => (
  <header
    className="
      bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-2xl shadow-lg
      border border-slate-200/90 dark:border-slate-800 mb-4 sm:mb-6 lg:mb-8
      sticky top-0 lg:top-4 z-40
      px-safe transition-colors duration-200
    "
    role="banner"
  >
    <div className="p-3 sm:p-4">
      {/* Top Header Row */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="bg-gradient-to-br from-indigo-600 to-blue-600 p-2 sm:p-2.5 rounded-xl text-white shadow-md shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 24 24" className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                EduAI
              </h1>
              <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">
                Trợ lý Soạn Đề &amp; Giáo án Chuẩn GD
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Nút Chế độ tối / sáng (Dark Mode) */}
          <button
            onClick={onToggleDarkMode}
            className="p-2 sm:px-2.5 sm:py-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer text-xs font-medium flex items-center gap-1.5"
            title={isDarkMode ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
            aria-label={isDarkMode ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
          >
            {isDarkMode ? '☀️' : '🌙'}
            <span className="hidden md:inline">{isDarkMode ? 'Sáng' : 'Tối'}</span>
          </button>

          {/* Nút Lịch sử */}
          <button
            onClick={onHistoryClick}
            className="px-2.5 py-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-800 transition cursor-pointer text-xs sm:text-sm font-semibold flex items-center gap-1.5 border border-slate-200 dark:border-slate-700"
            title="Xem lại lịch sử nội dung đã tạo"
          >
            <span>🕒</span>
            <span className="hidden sm:inline">Lịch sử</span>
            <span className="bg-indigo-600 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
              {activeMenu === 'exam' ? examHistoryCount : lessonPlanHistoryCount}
            </span>
          </button>

          {/* Nút Hướng dẫn */}
          <button
            onClick={onGuideClick}
            className="px-2.5 py-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer text-xs sm:text-sm font-semibold flex items-center gap-1 border border-slate-200 dark:border-slate-700"
            title="Hướng dẫn sử dụng"
          >
            <span>💡</span>
            <span className="hidden sm:inline">Hướng dẫn</span>
          </button>

          {/* Nút Góp ý */}
          <button
            onClick={onFeedbackClick}
            className="px-2.5 py-1.5 rounded-lg text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-slate-800 transition cursor-pointer text-xs sm:text-sm font-semibold flex items-center gap-1 border border-indigo-200 dark:border-slate-700"
            title="Góp ý cho tác giả (vhh0106@gmail.com)"
          >
            <span>💬</span>
            <span className="hidden sm:inline">Góp ý</span>
          </button>

          {/* Cloud Auth quick button */}
          {cloudUser ? (
            <button
              type="button"
              onClick={() => setActiveMenu('cloud')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 hover:bg-sky-100 dark:hover:bg-sky-900/60 transition cursor-pointer text-xs font-semibold whitespace-nowrap"
              title={`Đã đăng nhập: ${cloudUser.email || cloudUser.displayName}`}
            >
              {cloudUser.photoURL ? (
                <img
                  src={cloudUser.photoURL}
                  alt={cloudUser.displayName || 'GV'}
                  className="w-4 h-4 rounded-full"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <Cloud className="w-3.5 h-3.5" />
              )}
              <span className="hidden md:inline max-w-[100px] truncate">{cloudUser.displayName || 'Đám mây'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignInGoogle}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition cursor-pointer text-xs font-semibold whitespace-nowrap"
              title="Đăng nhập Google để đồng bộ Giáo án & Ngân hàng câu hỏi lên Đám mây"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Đăng nhập</span>
            </button>
          )}

          {/* Avatar link */}
          <a
            href="https://www.facebook.com/vhh0106/"
            target="_blank"
            rel="noopener noreferrer"
            className="h-7 w-7 sm:h-8 sm:w-8 rounded-full bg-indigo-600 text-white font-bold text-xs flex items-center justify-center shadow-xs transition hover:scale-105 shrink-0"
            title="Tác giả: Vũ Hoàng Hiệp"
          >
            <span>VHH</span>
          </a>
        </div>
      </div>

      {/* 6 Navigation Menus - Single Line Scrollable */}
      <nav aria-label="Chức năng chính" className="mt-2.5 pt-2.5 border-t border-slate-200/80 dark:border-slate-800 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-1.5 sm:gap-2 w-max min-w-full">
          {[
            { id: 'exam' as MainMenuTab, label: 'Đề kiểm tra', icon: FileText, activeClass: 'bg-indigo-600 text-white shadow-sm' },
            { id: 'lessonPlan' as MainMenuTab, label: 'Soạn KHBD', icon: BookOpen, activeClass: 'bg-emerald-600 text-white shadow-sm' },
            { id: 'classroom' as MainMenuTab, label: 'Dạy học & Trò chơi', icon: Gamepad2, activeClass: 'bg-rose-600 text-white shadow-sm' },
            { id: 'assessment' as MainMenuTab, label: 'Đánh giá & Phổ điểm', icon: BarChart3, activeClass: 'bg-amber-600 text-white shadow-sm' },
            { id: 'docs' as MainMenuTab, label: 'Hồ sơ & Cải tiến', icon: FolderKanban, activeClass: 'bg-violet-600 text-white shadow-sm' },
            { id: 'cloud' as MainMenuTab, label: 'Thư viện Đám mây', icon: Cloud, activeClass: 'bg-sky-600 text-white shadow-sm' },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeMenu === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveMenu(tab.id)}
                className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl font-bold text-xs sm:text-sm transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? tab.activeClass
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  </header>
);

/* ------------------------ User Guide Modal ------------------------ */
const UserGuideModal: React.FC<{ isOpen: boolean; onClose: () => void; onOpenFeedback: () => void }> = ({
  isOpen,
  onClose,
  onOpenFeedback,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const examSteps = [
    { title: "1. Chọn Cấp học & Quy định", description: "Tiểu học áp dụng Thông tư 27/2020/TT-BGDĐT (3 mức độ nhận thức 1, 2, 3; điểm số không thập phân); THCS & THPT áp dụng Công văn 7991/BGDĐT-GDTrH (4 mức độ nhận thức)." },
    { title: "2. Cấu trúc Đề thi & Ma trận", description: "Thiết lập phân bổ câu hỏi: TNKQ, Đúng/Sai, Trả lời ngắn, Tự luận. Hệ thống tự động cân đối điểm số và %." },
    { title: "3. Trình soạn thảo Rich Text & Xuất file", description: "Bấm nút 'Soạn thảo (Rich Text)' ngay tại màn hình kết quả để chỉnh sửa trực tiếp câu hỏi, thay đổi đáp án, định dạng phông Times New Roman chuẩn, kẻ thêm bảng trước khi xuất Word (.docx) hoặc Tải ZIP." }
  ];

  const lessonPlanSteps = [
    { title: "1. Quy chuẩn Kế hoạch bài dạy", description: "Tiểu học chuẩn hóa theo Công văn 2345/BGDĐT-GDTH (Phụ lục 3); THCS/THPT theo Công văn 5512/BGDĐT-GDTrH." },
    { title: "2. Tích hợp Năng Lực Số (TT 02/2025 · CV 3456), ATM (CV 6206) & Giáo Dục AI (QĐ 2422 · CV 5588)", description: "Tích hợp Khung năng lực số (TT 02/2025, CV 3456) kèm 08 nhóm Giáo dục An toàn mạng toàn diện ATM1–ATM8 (CV 6206/BGDĐT-GDPT) và Khung nội dung giáo dục Trí tuệ nhân tạo (QĐ 2422 ngày 18/8/2026 & CV 5588) với 4 mạch kiến thức A–D cùng bộ mã định danh chuẩn xác theo từng khối lớp." },
    { title: "3. Lồng ghép Giáo dục Quốc phòng và An ninh (TT 08/2024/TT-BGDĐT)", description: "Quy định theo Điều 2, Điều 3, Điều 4 Thông tư số 08/2024/TT-BGDĐT ngày 15/05/2024 của Bộ GD&ĐT (có hiệu lực từ 01/07/2024): Lồng ghép tự nhiên, ngắn gọn vào Mục I.4 (Phẩm chất yêu nước & trách nhiệm), Mục II (Đồ dùng dạy học: tranh ảnh, bản đồ, video tư liệu) và Mục III (Bảng hoạt động dạy học của GV & HS) với chủ đề chuẩn theo từng khối lớp (tình yêu Tổ quốc, hình ảnh người lính, chủ quyền biển đảo Hoàng Sa - Trường Sa, an toàn số)." },
    { title: "4. 4 Hoạt động dạy học chuẩn", description: "Soạn thảo chi tiết 4 hoạt động: Mở đầu/Khởi động, Hình thành kiến thức mới, Luyện tập/Thực hành, Vận dụng/Trải nghiệm (rõ mục tiêu, nội dung, sản phẩm, tổ chức thực hiện GV & HS)." },
    { title: "5. Trình soạn thảo Rich Text & Xuất Slide / Word", description: "Tích hợp sẵn Trình soạn thảo trực quan (Rich Text Editor) cho phép thầy/cô chỉnh sửa, định dạng lại giáo án, thêm bảng hoạt động trước khi xuất Word (.docx), In hoặc chuyển hóa thành Slide bài giảng PowerPoint." }
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 dark:bg-black/80 transition-opacity duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Hướng dẫn sử dụng"
    >
      <div
        className="
          relative bg-white dark:bg-slate-900 w-full max-w-4xl
          h-[92vh] sm:h-auto sm:max-h-[90vh]
          rounded-t-2xl sm:rounded-2xl shadow-2xl
          overflow-y-auto
          p-5 sm:p-8 m-0 sm:m-4
          border border-transparent dark:border-slate-800
          animate-scale-in text-slate-800 dark:text-slate-100
        "
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-3 right-3 sm:top-4 sm:right-4 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-full cursor-pointer"
          aria-label="Đóng hướng dẫn"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12"/>
          </svg>
        </button>

        <div className="text-center mb-6">
          <h2 className="text-2xl sm:text-3xl font-black text-indigo-700 dark:text-indigo-400">Hướng dẫn sử dụng EduAI</h2>
          <p className="mt-1 text-sm sm:text-base text-slate-600 dark:text-slate-300">Trợ lý sư phạm toàn diện cho giáo viên Việt Nam</p>
        </div>

        <div className="space-y-6">
          {/* Menu 1 */}
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-200 mb-3 flex items-center gap-2">
              <span className="p-1.5 bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 rounded-lg text-sm">📝</span>
              <span>1. Tạo Đề Kiểm Tra (CV 7991 & TT 27)</span>
            </h3>
            <div className="space-y-2.5">
              {examSteps.map((step, i) => (
                <div key={i} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-850/70 text-xs sm:text-sm">
                  <p className="font-bold text-indigo-700 dark:text-indigo-400">{step.title}</p>
                  <p className="text-slate-600 dark:text-slate-300 mt-0.5">{step.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Menu 2 */}
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-200 mb-3 flex items-center gap-2">
              <span className="p-1.5 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 rounded-lg text-sm">📚</span>
              <span>2. Soạn Kế Hoạch Bài Dạy (CV 2345, CV 5512 & Khung NLS TT 02/2025)</span>
            </h3>
            <div className="space-y-2.5">
              {lessonPlanSteps.map((step, i) => (
                <div key={i} className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-slate-850/70 text-xs sm:text-sm">
                  <p className="font-bold text-emerald-800 dark:text-emerald-400">{step.title}</p>
                  <p className="text-slate-600 dark:text-slate-300 mt-0.5">{step.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Section 3: Góp ý & Phản hồi cho tác giả */}
          <div className="p-4 sm:p-5 rounded-2xl border border-purple-200 dark:border-purple-900/60 bg-gradient-to-r from-purple-50/90 via-indigo-50/50 to-slate-50 dark:from-slate-850 dark:via-purple-950/20 dark:to-slate-850">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-sm sm:text-base font-bold text-purple-900 dark:text-purple-300 flex items-center gap-2">
                  <span>💬</span>
                  <span>3. Góp ý &amp; Hỗ trợ trực tiếp từ Tác giả</span>
                </h4>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
                  Mọi ý kiến đóng góp, đề xuất tính năng, báo lỗi hoặc yêu cầu định dạng, xin thầy/cô gửi về email tác giả:
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <a
                    href="mailto:vhh0106@gmail.com?subject=[EduAI]%20Góp%20ý%20phần%20mềm"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-400 font-mono text-xs sm:text-sm font-bold rounded-lg border border-indigo-200 dark:border-slate-700 hover:underline"
                  >
                    <span>✉️</span>
                    <span>vhh0106@gmail.com</span>
                  </a>
                  <span className="text-xs text-slate-500 dark:text-slate-400">• Zalo: 0348554851</span>
                </div>
              </div>
              <button
                onClick={() => {
                  onClose();
                  onOpenFeedback();
                }}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md transition active:scale-95 shrink-0 cursor-pointer"
              >
                <span>📝</span>
                <span>Gửi Góp Ý Ngay</span>
              </button>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-dashed border-slate-200 dark:border-slate-800 text-center">
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Hệ thống hỗ trợ xuất file Word (.docx), sao chép và tự động lưu trữ lịch sử trên trình duyệt.
          </p>
        </div>
      </div>
    </div>
  );
};

/* --------------------------- Footer --------------------------- */
const Footer: React.FC<{ visits: number; clicks: number; onOpenFeedback: () => void }> = ({ visits, clicks, onOpenFeedback }) => (
  <footer className="text-center py-8 mt-10 sm:mt-12 border-t border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs sm:text-sm">
    <p>
      Phát triển bởi:{' '}
      <a
        href="https://www.facebook.com/vhh0106/"
        target="_blank"
        rel="noopener noreferrer"
        className="text-indigo-600 dark:text-indigo-400 hover:underline font-semibold"
      >
        Vũ Hoàng Hiệp
      </a>{' '}
      | Email:{' '}
      <a
        href="mailto:vhh0106@gmail.com"
        className="text-indigo-600 dark:text-indigo-400 hover:underline font-semibold font-mono"
      >
        vhh0106@gmail.com
      </a>{' '}
      | Zalo: 0348554851
    </p>
    <div className="mt-2 flex items-center justify-center gap-2">
      <button
        onClick={onOpenFeedback}
        className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-semibold inline-flex items-center gap-1 cursor-pointer"
      >
        <span>💬</span>
        <span>Gửi góp ý &amp; phản hồi cho tác giả</span>
      </button>
    </div>
    <div className="mt-3 inline-flex flex-wrap items-center justify-center gap-2 sm:gap-3 px-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-full text-slate-700 dark:text-slate-300 font-medium text-xs sm:text-sm shadow-2xs">
      <span className="flex items-center gap-1.5 text-emerald-800 dark:text-emerald-400 font-semibold">
        <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
        Trực tuyến toàn quốc
      </span>
      <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">|</span>
      <span>👁️ <strong>{visits > 0 ? visits.toLocaleString('vi-VN') : '---'}</strong> lượt truy cập</span>
      <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">|</span>
      <span>⚡ <strong>{clicks > 0 ? clicks.toLocaleString('vi-VN') : '---'}</strong> lượt tạo thành công</span>
    </div>
  </footer>
);

/* ---------------------- Loading Indicator ---------------------- */
const LoadingIndicator: React.FC<{
  onCancel: () => void;
  isLessonPlan?: boolean;
  isQpanEnabled?: boolean;
  isNlsEnabled?: boolean;
  isAtmEnabled?: boolean;
  isAiEnabled?: boolean;
}> = ({
  onCancel,
  isLessonPlan,
  isQpanEnabled = false,
  isNlsEnabled = false,
  isAtmEnabled = false,
  isAiEnabled = false,
}) => {
  const steps = isLessonPlan
    ? [
        { text: 'Đang gửi thông tin bài dạy đến AI...', duration: 1500, progress: 10 },
        { text: 'AI đang phân tích mục tiêu & yêu cầu cần đạt...', duration: 5000, progress: 28 },
        isNlsEnabled
          ? {
              text: isAtmEnabled
                ? 'Đang chuẩn hóa mã Năng lực số (TT 02 · CV 3456) & An toàn mạng ATM (CV 6206)...'
                : 'Đang chuẩn hóa bộ mã Năng lực số (TT 02/2025 & CV 3456)...',
              duration: 4500,
              progress: 45,
            }
          : { text: 'Đang thiết lập năng lực chung & năng lực đặc thù...', duration: 4500, progress: 45 },
        isAiEnabled
          ? { text: 'Đang tích hợp Giáo dục Trí tuệ nhân tạo (QĐ 2422 & CV 5588)...', duration: 4500, progress: 62 }
          : { text: 'Đang thiết kế tiến trình sư phạm...', duration: 4500, progress: 62 },
        isQpanEnabled
          ? { text: 'Đang lồng ghép GDQP&AN theo Thông tư số 08/2024/TT-BGDĐT...', duration: 5000, progress: 78 }
          : { text: 'Đang thiết kế đồ dùng dạy học trực quan...', duration: 5000, progress: 78 },
        { text: 'AI đang soạn tiến trình 4 hoạt động dạy học...', duration: 6000, progress: 92 },
        { text: 'Đang hoàn thiện kế hoạch bài dạy...', duration: 2500, progress: 100 },
      ]
    : [
        { text: 'Đang gửi yêu cầu đến AI...', duration: 1500, progress: 10 },
        { text: 'AI đang phân tích cấu trúc đề...', duration: 8000, progress: 35 },
        { text: 'AI đang tạo Ma trận & Bản đặc tả...', duration: 9000, progress: 70 },
        { text: 'AI đang soạn câu hỏi & đáp án...', duration: 7000, progress: 95 },
        { text: 'Sắp xong! Đang hoàn thiện kết quả...', duration: 2500, progress: 100 },
      ];

  const [i, setI] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    setProgress(steps[i].progress);
    if (i < steps.length - 1) {
      const t = setTimeout(() => setI((p) => p + 1), steps[i].duration);
      return () => clearTimeout(t);
    }
  }, [i]);

  return (
    <div
      className="
        flex flex-col items-center justify-center
        p-5 sm:p-8 bg-white dark:bg-slate-900 rounded-xl sm:rounded-2xl shadow-xl
        border border-slate-200/80 dark:border-slate-800 w-full transition-colors duration-200
      "
      role="status"
      aria-live="polite"
    >
      <svg className="animate-spin h-10 w-10 sm:h-12 sm:w-12 text-indigo-600 dark:text-indigo-400 mb-4 sm:mb-6" viewBox="0 0 24 24" aria-hidden="true">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>

      <h3 className="text-lg sm:text-xl font-bold text-slate-800 dark:text-slate-100 mb-2 sm:mb-4 text-center">
        {steps[i].text}
      </h3>

      <div className="w-full max-w-md bg-slate-200 dark:bg-slate-800 rounded-full h-3 sm:h-4 overflow-hidden shadow-inner my-2" aria-label="Tiến trình tạo">
        <div
          className={`h-full rounded-full transition-all duration-1000 ease-in-out ${
            isLessonPlan
              ? 'bg-gradient-to-r from-emerald-500 to-teal-600'
              : 'bg-gradient-to-r from-blue-500 to-indigo-600'
          }`}
          style={{ width: `${progress}%` }}
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          role="progressbar"
        />
      </div>

      <p className={`mt-1 sm:mt-2 text-sm sm:text-base font-semibold ${isLessonPlan ? 'text-emerald-700 dark:text-emerald-400' : 'text-indigo-700 dark:text-indigo-400'}`}>
        {progress}%
      </p>
      <p className="mt-4 sm:mt-6 text-xs sm:text-sm text-slate-500 dark:text-slate-400 text-center">
        Quá trình AI xử lý có thể mất khoảng một phút. Vui lòng không đóng tab.
      </p>

      <button
        onClick={onCancel}
        className="
          mt-6 sm:mt-8 px-5 py-2.5 text-sm sm:text-base font-semibold rounded-lg
          text-red-700 dark:text-red-300 bg-red-100 dark:bg-red-950/60 hover:bg-red-200 dark:hover:bg-red-900/60
          focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 dark:ring-offset-slate-900
          transition cursor-pointer
        "
      >
        Hủy bỏ
      </button>
    </div>
  );
};

/* ------------------------- Error Message ------------------------- */
const ErrorMessage: React.FC<{ message: string; onRetry?: () => void }> = ({ message, onRetry }) => {
  const isJsonOrHtmlSyntax =
    message.toLowerCase().includes("unexpected token") ||
    message.toLowerCase().includes("<!doctype") ||
    message.toLowerCase().includes("not valid json") ||
    message.toLowerCase().includes("json.parse");

  const displayMessage = isJsonOrHtmlSyntax
    ? 'Hệ thống AI hoặc máy chủ phản hồi định dạng không hợp lệ do đang chịu tải cao (High Demand). Vui lòng bấm nút "Thử lại ngay" để kết nối lại!'
    : message.startsWith("{") && message.includes("message")
    ? (() => {
        try {
          const parsed = JSON.parse(message);
          return parsed.error?.message || message;
        } catch {
          return message;
        }
      })()
    : message;

  return (
    <div className="p-5 sm:p-6 bg-red-50/90 dark:bg-slate-900 border border-red-200 dark:border-red-900/60 border-l-4 border-l-red-500 text-red-900 dark:text-red-200 rounded-xl shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-colors">
      <div className="flex items-start gap-3 sm:gap-4 min-w-0">
        <div className="shrink-0 mt-0.5">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 sm:h-6 sm:w-6 text-red-500" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
        </div>
        <div className="min-w-0">
          <p className="font-bold text-base sm:text-lg text-red-800 dark:text-red-300">
            Thông báo từ hệ thống AI
          </p>
          <p className="mt-1 text-sm sm:text-base break-words text-slate-700 dark:text-slate-300 leading-relaxed">
            {displayMessage}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {onRetry && (
          <button
            onClick={onRetry}
            className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-medium text-sm px-4 py-2.5 rounded-lg shadow-sm transition active:scale-95"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Thử lại ngay
          </button>
        )}
      </div>
    </div>
  );
};

/* ------------------------------ App ------------------------------ */
const App: React.FC = () => {
  const [activeMenu, setActiveMenu] = useState<MainMenuTab>('exam');

  /* ---------- CLOUD AUTH & CROSS-TAB HANDOFF STATE ---------- */
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [isSavingCloud, setIsSavingCloud] = useState<boolean>(false);
  const [cloudRefreshTrigger, setCloudRefreshTrigger] = useState<number>(0);

  const [classroomInitialSubTool, setClassroomInitialSubTool] = useState<'games' | 'worksheet' | 'rubric' | 'stem'>('games');
  const [classroomQuizQuestions, setClassroomQuizQuestions] = useState<ClassroomQuizQuestion[] | undefined>(undefined);
  const [classroomSourcePlan, setClassroomSourcePlan] = useState<string>('');
  const [classroomMountKey, setClassroomMountKey] = useState<number>(0);

  /* ---------- EXAM STATE ---------- */
  const [formData, setFormData] = useState<ExamFormData>({
    schoolLevel: 'Tiểu học',
    subject: 'Toán',
    grade: 'Lớp 4',
    textbook: 'Kết nối tri thức với cuộc sống',
    knowledgeContent: '',
    duration: 40,
    multipleChoice: { percentage: 40, score: 4.0, questionCount: 8 },
    trueFalse: { percentage: 20, score: 2.0, questionCount: 2 },
    shortAnswer: { percentage: 20, score: 2.0, questionCount: 2 },
    essay: { percentage: 20, score: 2.0, questionCount: 1 },
    additionalRequirements: '',
  });

  const [examResult, setExamResult] = useState<ExamResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [savedExams, setSavedExams] = useState<SavedExamItem[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  /* ---------- LESSON PLAN STATE ---------- */
  const [lessonPlanFormData, setLessonPlanFormData] = useState<LessonPlanFormData>({
    schoolLevel: 'Tiểu học',
    grade: 'Lớp 4',
    subject: 'Tin học',
    textbook: 'Kết nối tri thức với cuộc sống',
    lessonName: 'Bài 1: Phần cứng và phần mềm máy tính',
    durationInPeriods: 1,
    week: 'Tuần 1',
    schoolName: '',
    teacherName: '',
    knowledgeContent: 'Nhận biết chức năng của phần cứng và phần mềm máy tính; mối quan hệ giữa phần cứng và phần mềm.',
    integrateDigitalCompetence: true,
    integrateNls: true,
    digitalDomains: [
      'Miền 1: Khai thác dữ liệu và thông tin'
    ],
    integrateAtm: false,
    atmGroups: [],
    integrateAi2422: false,
    aiStrands: [],
    suggestedAiTools: [],
    integrateQpan08: false,
    qpanThemes: [],
    qpanMethods: [],
    pedagogicalMethod: 'Dạy học khám phá và giải quyết vấn đề',
    additionalRequirements: 'Có trò chơi tương tác khởi động, tích hợp câu hỏi liên hệ thực tế.',
  });

  const [lessonPlanResult, setLessonPlanResult] = useState<string | null>(null);
  const [isLessonPlanLoading, setIsLessonPlanLoading] = useState<boolean>(false);
  const [lessonPlanError, setLessonPlanError] = useState<string | null>(null);
  const [savedLessonPlans, setSavedLessonPlans] = useState<SavedLessonPlanItem[]>([]);
  const [isLessonPlanHistoryOpen, setIsLessonPlanHistoryOpen] = useState(false);

  /* ---------- SHARED STATE ---------- */
  const [pageVisits, setPageVisits] = useState<number>(0);
  const [generationClicks, setGenerationClicks] = useState<number>(0);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'info' } | null>(null);

  // Dark Mode Theme State (sử dụng class CSS của Tailwind)
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('eduai_theme');
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      if (isDarkMode) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('eduai_theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('eduai_theme', 'light');
      }
    } catch (e) {}
  }, [isDarkMode]);

  const toggleDarkMode = () => {
    setIsDarkMode((prev) => !prev);
  };

  const isCancelledRef = useRef(false);

  useEffect(() => {
    // Đồng bộ thống kê lượt truy cập & lượt tạo thành công từ máy chủ
    trackPageView().then(({ visits, interactions }) => {
      setPageVisits(visits);
      setGenerationClicks(interactions);
    });

    const handleStatsUpdated = (event: Event) => {
      const detail = (event as CustomEvent<GlobalStats>).detail;
      if (detail) {
        setPageVisits(detail.visits);
        setGenerationClicks(detail.interactions);
      }
    };

    const handleWindowFocus = () => {
      fetchGlobalStats().then(({ visits, interactions }) => {
        setPageVisits(visits);
        setGenerationClicks(interactions);
      });
    };

    window.addEventListener(STATS_UPDATED_EVENT, handleStatsUpdated);
    window.addEventListener('focus', handleWindowFocus);
    const pollInterval = window.setInterval(handleWindowFocus, 60000);

    // Load histories
    setSavedExams(getSavedExams());
    setSavedLessonPlans(getSavedLessonPlans());

    // Firebase Auth observer
    const unsubscribeAuth = onAuthStateChanged(auth, (u) => {
      setCloudUser(u);
      setAuthLoading(false);
    });

    return () => {
      window.removeEventListener(STATS_UPDATED_EVENT, handleStatsUpdated);
      window.removeEventListener('focus', handleWindowFocus);
      window.clearInterval(pollInterval);
      unsubscribeAuth();
    };
  }, []);

  /* ---------- CLOUD AUTH & SAVE HANDLERS ---------- */
  const handleSignInGoogle = async () => {
    try {
      const signedInUser = await signInTeacherWithGoogle();
      setCloudUser(signedInUser);
      setCloudRefreshTrigger((n) => n + 1);
      setToastMessage({
        text: `Chào mừng ${signedInUser.displayName || signedInUser.email}! Đã kết nối Thư viện Đám mây.`,
        type: 'success',
      });
    } catch (err) {
      setToastMessage({
        text: err instanceof Error ? err.message : 'Không thể đăng nhập Google lúc này.',
        type: 'info',
      });
    }
  };

  const handleSignOutGoogle = async () => {
    try {
      await signOutTeacher();
      setCloudUser(null);
      setToastMessage({ text: 'Đã đăng xuất khỏi Thư viện Đám mây.', type: 'info' });
    } catch {
      // ignore
    }
  };

  const handleSaveDocToCloud = async (doc: {
    docType: CloudDocType;
    title: string;
    subject: string;
    grade: string;
    chapter?: string;
    tags?: string[];
    content: string;
  }) => {
    let targetUser = cloudUser;
    if (!targetUser) {
      try {
        targetUser = await signInTeacherWithGoogle();
        setCloudUser(targetUser);
      } catch {
        setToastMessage({
          text: 'Thầy/cô cần đăng nhập Google để lưu tài liệu lên Thư viện Đám mây.',
          type: 'info',
        });
        return;
      }
    }

    setIsSavingCloud(true);
    try {
      await saveCloudLibraryItem(targetUser, doc);
      setCloudRefreshTrigger((n) => n + 1);
      setToastMessage({
        text: `Đã lưu "${doc.title}" lên Thư viện Đám mây!`,
        type: 'success',
      });
    } catch (err) {
      setToastMessage({
        text: err instanceof Error ? err.message : 'Lưu Đám mây thất bại, vui lòng thử lại.',
        type: 'info',
      });
    } finally {
      setIsSavingCloud(false);
    }
  };

  const handleSaveQuestionsToCloud = async (questions: import('./types').QuestionItem[]) => {
    if (!cloudUser || questions.length === 0) return;
    try {
      const batch = questions.slice(0, 20);
      await Promise.all(
        batch.map((q) => {
          const cogLevel =
            q.level === 'Thông hiểu'
              ? 'Hiểu'
              : q.level === 'Vận dụng'
                ? 'Vận dụng'
                : q.level === 'Vận dụng cao'
                  ? 'Vận dụng cao'
                  : 'Biết';
          const qType =
            q.questionType.includes('Đúng') || q.questionType.includes('Sai')
              ? 'Đúng/Sai'
              : q.questionType.includes('ngắn')
                ? 'Trả lời ngắn'
                : q.questionType.includes('Tự luận')
                  ? 'Tự luận'
                  : 'TNKQ';
          return saveCloudQuestion(cloudUser, {
            subject: q.subject || formData.subject,
            grade: q.grade || formData.grade,
            chapter: q.topic || formData.knowledgeContent.slice(0, 80),
            cognitiveLevel: cogLevel,
            questionType: qType,
            questionText: q.question,
            options: q.options,
            answer: q.correctAnswer,
          });
        })
      );
      setCloudRefreshTrigger((n) => n + 1);
    } catch {
      // Local question bank already succeeded; cloud sync is best-effort
    }
  };

  const handleOpenCloudLibraryItem = (item: CloudLibraryItem) => {
    if (item.docType === 'lessonPlan') {
      setLessonPlanFormData((prev) => ({
        ...prev,
        subject: item.subject || prev.subject,
        grade: item.grade || prev.grade,
        lessonName: item.title || prev.lessonName,
      }));
      setLessonPlanResult(item.content);
      setActiveMenu('lessonPlan');
      setToastMessage({ text: `Đã mở lại KHBD "${item.title}" từ Đám mây.`, type: 'info' });
    } else if (item.docType === 'exam') {
      setExamResult({
        exam: item.content,
        answerKey: 'Xem trong nội dung bộ đề đã lưu hoặc dùng tab Đề kiểm tra.',
        gradingGuide: 'Xem trong nội dung bộ đề đã lưu.',
        matrix: 'Xem trong nội dung bộ đề đã lưu.',
        specification: 'Xem trong nội dung bộ đề đã lưu.',
      });
      setActiveMenu('exam');
      setToastMessage({ text: `Đã mở lại đề "${item.title}" từ Đám mây.`, type: 'info' });
    }
  };

  const handleLaunchGameFromExam = (questions: ClassroomQuizQuestion[]) => {
    setClassroomInitialSubTool('games');
    setClassroomQuizQuestions(questions.length > 0 ? questions : undefined);
    setClassroomMountKey((k) => k + 1);
    setActiveMenu('classroom');
    setToastMessage({
      text:
        questions.length > 0
          ? `Đã nạp ${questions.length} câu hỏi từ đề kiểm tra sang Trò chơi trên lớp!`
          : 'Đang mở Trò chơi trên lớp — thầy/cô có thể nhờ AI sinh nhanh bộ câu hỏi mới.',
      type: 'success',
    });
  };

  const handleOpenClassroomFromLessonPlan = (subTool: 'worksheet' | 'games', planText: string) => {
    setClassroomInitialSubTool(subTool);
    setClassroomSourcePlan(planText);
    setClassroomMountKey((k) => k + 1);
    setActiveMenu('classroom');
    setToastMessage({
      text:
        subTool === 'worksheet'
          ? 'Đã chuyển giáo án sang công cụ tạo Phiếu học tập A4 phân hóa!'
          : 'Đã mở Trò chơi ôn bài — sẵn sàng tạo câu hỏi từ bài dạy!',
      type: 'info',
    });
  };

  // Auto-dismiss toast
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage(null);
      }, 4500);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  /* ---------- EXAM HANDLERS ---------- */
  const handleCancelLoading = () => {
    isCancelledRef.current = true;
    setIsLoading(false);
    setIsLessonPlanLoading(false);
  };

  const handleStartExamGeneration = async (data: ExamFormData) => {
    setIsLoading(true);
    setError(null);
    setExamResult(null);
    isCancelledRef.current = false;

    try {
      const resultText = await generateExam(data);
      if (isCancelledRef.current) return;

      const cleanText = (text: string) =>
        text.replace(/\*\*/g, '').replace(/<br>/gi, '\n').replace(/^---+\s*$/gm, '').trim();

      // Phân tách linh hoạt 5 phần từ văn bản sinh ra
      // Hỗ trợ cả định dạng mới 5 phần (Đề, Đáp án, Hướng dẫn chấm, Ma trận, Bản đặc tả)
      // và định dạng cũ 4 phần (Ma trận, Bản đặc tả, Đề thi, Đáp án & Hướng dẫn chấm)
      let examPart = '';
      let answerKeyPart = '';
      let gradingGuidePart = '';
      let matrixPart = '';
      let specPart = '';

      // Pattern 1: Chuẩn 5 PHẦN
      const headerPatterns = [
        { key: 'exam', regex: /(?:#{1,3}\s*|\*{0,2}\s*)(?:PHẦN\s*1\s*[:\.]\s*ĐỀ\s*KIỂM\s*TRA|PART\s*1\s*[:\.]\s*EXAM\s*PAPER|ĐỀ\s*KIỂM\s*TRA|TAB\s*1\s*–\s*ĐỀ\s*KIỂM\s*TRA)/i },
        { key: 'answerKey', regex: /(?:#{1,3}\s*|\*{0,2}\s*)(?:PHẦN\s*2\s*[:\.]\s*ĐÁP\s*ÁN|PART\s*2\s*[:\.]\s*ANSWER\s*KEY|BẢNG\s*ĐÁP\s*ÁN|ĐÁP\s*ÁN\s*CHI\s*TIẾT|TAB\s*2\s*–\s*ĐÁP\s*ÁN)/i },
        { key: 'gradingGuide', regex: /(?:#{1,3}\s*|\*{0,2}\s*)(?:PHẦN\s*3\s*[:\.]\s*HƯỚNG\s*DẪN\s*CHẤM|PART\s*3\s*[:\.]\s*GRADING\s*GUIDE|BIỂU\s*ĐIỂM|HƯỚNG\s*DẪN\s*CHẤM\s*CHI\s*TIẾT|TAB\s*3\s*–\s*HƯỚNG\s*DẪN\s*CHẤM)/i },
        { key: 'matrix', regex: /(?:#{1,3}\s*|\*{0,2}\s*)(?:PHẦN\s*4\s*[:\.]\s*MA\s*TRẬN\s*ĐỀ|PART\s*4\s*[:\.]\s*EXAM\s*MATRIX|MA\s*TRẬN\s*ĐỀ\s*KIỂM\s*TRA|TAB\s*4\s*–\s*MA\s*TRẬN)/i },
        { key: 'specification', regex: /(?:#{1,3}\s*|\*{0,2}\s*)(?:PHẦN\s*5\s*[:\.]\s*BẢN\s*ĐẶC\s*TẢ|PART\s*5\s*[:\.]\s*TEST\s*SPECIFICATION|BẢN\s*ĐẶC\s*TẢ\s*CHI\s*TIẾT|TAB\s*5\s*–\s*BẢN\s*ĐẶC\s*TẢ)/i },
      ];

      // Tìm vị trí các header
      const matchesWithIndices: { key: string; index: number; matchLength: number }[] = [];
      for (const p of headerPatterns) {
        const match = resultText.match(p.regex);
        if (match && match.index !== undefined) {
          matchesWithIndices.push({ key: p.key, index: match.index, matchLength: match[0].length });
        }
      }

      if (matchesWithIndices.length >= 3) {
        // Sắp xếp theo vị trí xuất hiện
        matchesWithIndices.sort((a, b) => a.index - b.index);
        const sections: Record<string, string> = {};
        for (let i = 0; i < matchesWithIndices.length; i++) {
          const current = matchesWithIndices[i];
          const startIndex = current.index + current.matchLength;
          const endIndex = i + 1 < matchesWithIndices.length ? matchesWithIndices[i + 1].index : resultText.length;
          sections[current.key] = cleanText(resultText.slice(startIndex, endIndex));
        }

        examPart = sections['exam'] || '';
        answerKeyPart = sections['answerKey'] || '';
        gradingGuidePart = sections['gradingGuide'] || sections['answerKey'] || '';
        matrixPart = sections['matrix'] || '';
        specPart = sections['specification'] || '';
      } else {
        // Fallback: Thử tìm theo cấu trúc 4 phần cũ (Ma trận -> Bản đặc tả -> Đề kiểm tra -> Đáp án & HD Chấm)
        const oldMatrixRegex = /(?:PHẦN 1|PART 1)[^\n]*?(?:MA TRẬN|MATRIX)([\s\S]*?)(?=(?:PHẦN 2|PART 2)|$)/i;
        const oldSpecRegex = /(?:PHẦN 2|PART 2)[^\n]*?(?:ĐẶC TẢ|SPECIFICATION)([\s\S]*?)(?=(?:PHẦN 3|PART 3)|$)/i;
        const oldExamRegex = /(?:PHẦN 3|PART 3)[^\n]*?(?:ĐỀ KIỂM TRA|EXAM PAPER)([\s\S]*?)(?=(?:PHẦN 4|PART 4)|$)/i;
        const oldKeyRegex = /(?:PHẦN 4|PART 4)[^\n]*?(?:HƯỚNG DẪN CHẤM|ANSWER KEY)([\s\S]*)$/i;

        const mMatrix = resultText.match(oldMatrixRegex);
        const mSpec = resultText.match(oldSpecRegex);
        const mExam = resultText.match(oldExamRegex);
        const mKey = resultText.match(oldKeyRegex);

        if (mExam || mKey) {
          matrixPart = mMatrix ? cleanText(mMatrix[1]) : '';
          specPart = mSpec ? cleanText(mSpec[1]) : '';
          examPart = mExam ? cleanText(mExam[1]) : cleanText(resultText);
          answerKeyPart = mKey ? cleanText(mKey[1]) : '';
          gradingGuidePart = answerKeyPart;
        } else {
          // Fallback đơn giản: hiển thị toàn bộ
          examPart = cleanText(resultText);
          answerKeyPart = 'Xem nội dung đáp án trong đề thi hoặc chỉnh sửa trực tiếp.';
          gradingGuidePart = 'Xem hướng dẫn chấm và thang điểm trong phần đáp án.';
          matrixPart = 'Xem ma trận trong nội dung kết quả sinh.';
          specPart = 'Xem bản đặc tả chi tiết trong nội dung kết quả sinh.';
        }
      }

      // Trích xuất danh sách câu hỏi phục vụ Ngân hàng câu hỏi và Trộn đề
      const parsedQuestions = extractQuestionsFromExam(examPart, answerKeyPart, data);

      // Chạy bộ kiểm tra chất lượng tự động (Requirement 16)
      const qualityReport = runQualityCheck(data, parsedQuestions, data.totalScore || 10);

      const finalResult: ExamResult = {
        matrix: matrixPart || 'Đang cập nhật ma trận đề thi...',
        specification: specPart || 'Đang cập nhật bản đặc tả chi tiết...',
        exam: examPart || cleanText(resultText),
        answerKey: answerKeyPart || 'Đang cập nhật đáp án...',
        gradingGuide: gradingGuidePart || answerKeyPart,
        questions: parsedQuestions,
        qualityReport,
      };

      setExamResult(finalResult);
      trackInteraction().then((count) => setGenerationClicks(count));

      const savedItem = saveExamToHistory(data, finalResult);
      setSavedExams(getSavedExams());
      setToastMessage({
        text: `Đã tự động lưu "${savedItem.title}" vào lịch sử!`,
        type: 'success',
      });

      setTimeout(() => {
        document.getElementById('results-section')?.scrollIntoView({ behavior: 'smooth' });
      }, 150);

    } catch (err) {
      if (!isCancelledRef.current) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred.');
      }
    } finally {
      if (!isCancelledRef.current) setIsLoading(false);
    }
  };

  const handleViewExamFromHistory = (item: SavedExamItem) => {
    setFormData(item.formData);
    setExamResult(item.result);
    setError(null);
    setIsHistoryOpen(false);
    setToastMessage({
      text: `Đang xem lại kết quả: ${item.title}`,
      type: 'info',
    });
    setTimeout(() => {
      document.getElementById('results-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 150);
  };

  const handleApplyExamParameters = (item: SavedExamItem) => {
    setFormData(item.formData);
    setIsHistoryOpen(false);
    setToastMessage({
      text: `Đã nạp toàn bộ thông số của "${item.title}". Bạn có thể chỉnh sửa trước khi tạo đề!`,
      type: 'info',
    });
    setTimeout(() => {
      document.getElementById('exam-form-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 150);
  };

  /* ---------- LESSON PLAN HANDLERS ---------- */
  const handleStartLessonPlanGeneration = async (data: LessonPlanFormData) => {
    setIsLessonPlanLoading(true);
    setLessonPlanError(null);
    setLessonPlanResult(null);
    isCancelledRef.current = false;

    try {
      const resultText = await generateLessonPlan(data);
      if (isCancelledRef.current) return;

      setLessonPlanResult(resultText);
      trackInteraction().then((count) => setGenerationClicks(count));

      const savedItem = saveLessonPlanToHistory(data, resultText);
      setSavedLessonPlans(getSavedLessonPlans());
      setToastMessage({
        text: `Đã tự động lưu kế hoạch bài dạy "${savedItem.title}" vào lịch sử!`,
        type: 'success',
      });

      setTimeout(() => {
        document.getElementById('lesson-plan-result-section')?.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    } catch (err) {
      if (!isCancelledRef.current) {
        setLessonPlanError(err instanceof Error ? err.message : 'An unknown error occurred.');
      }
    } finally {
      if (!isCancelledRef.current) setIsLessonPlanLoading(false);
    }
  };

  const handleViewLessonPlanFromHistory = (item: SavedLessonPlanItem) => {
    setLessonPlanFormData(item.formData);
    setLessonPlanResult(item.content);
    setLessonPlanError(null);
    setIsLessonPlanHistoryOpen(false);
    setToastMessage({
      text: `Đang xem lại kế hoạch bài dạy: ${item.title}`,
      type: 'info',
    });
    setTimeout(() => {
      document.getElementById('lesson-plan-result-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 150);
  };

  const handleApplyLessonPlanParameters = (item: SavedLessonPlanItem) => {
    setLessonPlanFormData(item.formData);
    setIsLessonPlanHistoryOpen(false);
    setToastMessage({
      text: `Đã nạp thông số bài "${item.title}". Bạn có thể chỉnh sửa trước khi soạn lại!`,
      type: 'info',
    });
    setTimeout(() => {
      document.getElementById('lesson-plan-form-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 150);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans flex flex-col transition-colors duration-200">
      <div className="container mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-6 lg:py-8 max-w-7xl flex-grow">
        <Header
          activeMenu={activeMenu}
          setActiveMenu={setActiveMenu}
          onGuideClick={() => setIsGuideOpen(true)}
          onHistoryClick={() => {
            if (activeMenu === 'exam') setIsHistoryOpen(true);
            else setIsLessonPlanHistoryOpen(true);
          }}
          onFeedbackClick={() => setIsFeedbackOpen(true)}
          examHistoryCount={savedExams.length}
          lessonPlanHistoryCount={savedLessonPlans.length}
          globalVisits={pageVisits}
          globalInteractions={generationClicks}
          isDarkMode={isDarkMode}
          onToggleDarkMode={toggleDarkMode}
          cloudUser={cloudUser}
          onSignInGoogle={handleSignInGoogle}
        />

        <ErrorBoundary>

        {/* ========================================================================= */}
        {/* MENU 1: TẠO ĐỀ KIỂM TRA (CV 7991 & TT 27) */}
        {/* ========================================================================= */}
        {activeMenu === 'exam' && (
          <div className="space-y-6 sm:space-y-8 animate-fade-in">
            {/* Quick Recent Exam Bar if history exists */}
            {savedExams.length > 0 && (
              <div className="bg-gradient-to-r from-indigo-50/90 via-purple-50/70 to-blue-50/80 dark:from-slate-900 dark:via-slate-850 dark:to-slate-900 border border-indigo-100/90 dark:border-slate-800 rounded-xl p-3 sm:p-4 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-indigo-900 dark:text-indigo-400 uppercase tracking-wider">Đề vừa tạo:</span>
                      <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">{savedExams[0].title}</span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {savedExams[0].formData.duration} phút • {savedExams[0].formData.knowledgeContent ? `Nội dung: ${savedExams[0].formData.knowledgeContent.slice(0, 60)}...` : 'Toàn bộ nội dung'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 w-full md:w-auto justify-end">
                  <button
                    onClick={() => handleViewExamFromHistory(savedExams[0])}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-white dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-slate-750 border border-indigo-200 dark:border-slate-700 rounded-lg shadow-xs transition active:scale-95 cursor-pointer"
                  >
                    Xem lại đề này
                  </button>

                  <button
                    onClick={() => handleApplyExamParameters(savedExams[0])}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-slate-800 hover:bg-amber-100 dark:hover:bg-slate-750 border border-amber-200 dark:border-slate-700 rounded-lg shadow-xs transition active:scale-95 cursor-pointer"
                  >
                    Dùng lại thông số
                  </button>

                  <button
                    onClick={() => setIsHistoryOpen(true)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition active:scale-95 cursor-pointer"
                  >
                    <span>Tất cả ({savedExams.length})</span>
                  </button>
                </div>
              </div>
            )}

            <main className="space-y-6 sm:space-y-8">
              <div id="exam-form-section">
                <ExamForm
                  formData={formData}
                  setFormData={setFormData}
                  onSubmit={handleStartExamGeneration}
                  isLoading={isLoading}
                />
              </div>

              <div id="results-section" className="mt-6 sm:mt-10">
                {isLoading && <LoadingIndicator onCancel={handleCancelLoading} />}
                {error && !isLoading && (
                  <ErrorMessage
                    message={error}
                    onRetry={() => handleStartExamGeneration(formData)}
                  />
                )}
                {examResult && !isLoading && (
                  <ResultsDisplay
                    result={examResult}
                    onRegenerate={() => handleStartExamGeneration(formData)}
                    onLaunchGameWithQuestions={handleLaunchGameFromExam}
                    onSaveQuestionsToCloud={handleSaveQuestionsToCloud}
                    isSavingCloud={isSavingCloud}
                    onSaveToCloud={(combined) =>
                      handleSaveDocToCloud({
                        docType: 'exam',
                        title: `Đề ${formData.subject} ${formData.grade} (${formData.duration} phút)`,
                        subject: formData.subject,
                        grade: formData.grade,
                        chapter: formData.knowledgeContent.slice(0, 100),
                        content: combined,
                      })
                    }
                  />
                )}
              </div>
            </main>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MENU 2: SOẠN KẾ HOẠCH BÀI DẠY (CV 2345 / CV 5512 & KHUNG NLS TT 02/2025) */}
        {/* ========================================================================= */}
        {activeMenu === 'lessonPlan' && (
          <div className="space-y-6 sm:space-y-8 animate-fade-in">
            {/* Quick Recent Lesson Plan Bar if history exists */}
            {savedLessonPlans.length > 0 && (
              <div className="bg-gradient-to-r from-emerald-50/90 via-teal-50/70 to-blue-50/80 dark:from-slate-900 dark:via-slate-850 dark:to-slate-900 border border-emerald-200/90 dark:border-slate-800 rounded-xl p-3 sm:p-4 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-emerald-900 dark:text-emerald-400 uppercase tracking-wider">Giáo án vừa soạn:</span>
                      <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">{savedLessonPlans[0].title}</span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {savedLessonPlans[0].formData.schoolLevel} • {savedLessonPlans[0].formData.durationInPeriods} tiết • {savedLessonPlans[0].formData.integrateDigitalCompetence ? 'Tích hợp Khung NLS TT 02/2025' : 'Tiến trình chuẩn'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 w-full md:w-auto justify-end">
                  <button
                    onClick={() => handleViewLessonPlanFromHistory(savedLessonPlans[0])}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-white dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-slate-750 border border-emerald-200 dark:border-slate-700 rounded-lg shadow-xs transition active:scale-95 cursor-pointer"
                  >
                    Xem lại giáo án này
                  </button>

                  <button
                    onClick={() => handleApplyLessonPlanParameters(savedLessonPlans[0])}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-slate-800 hover:bg-amber-100 dark:hover:bg-slate-750 border border-amber-200 dark:border-slate-700 rounded-lg shadow-xs transition active:scale-95 cursor-pointer"
                  >
                    Dùng lại thông số
                  </button>

                  <button
                    onClick={() => setIsLessonPlanHistoryOpen(true)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs transition active:scale-95 cursor-pointer"
                  >
                    <span>Tất cả ({savedLessonPlans.length})</span>
                  </button>
                </div>
              </div>
            )}

            <main className="space-y-6 sm:space-y-8">
              <div id="lesson-plan-form-section">
                <LessonPlanForm
                  formData={lessonPlanFormData}
                  setFormData={setLessonPlanFormData}
                  onSubmit={handleStartLessonPlanGeneration}
                  isLoading={isLessonPlanLoading}
                  onOpenHistory={() => setIsLessonPlanHistoryOpen(true)}
                  historyCount={savedLessonPlans.length}
                />
              </div>

              <div id="lesson-plan-result-section" className="mt-6 sm:mt-10">
                {isLessonPlanLoading && (
                  <LoadingIndicator
                    onCancel={handleCancelLoading}
                    isLessonPlan
                    isNlsEnabled={
                      Boolean(
                        (lessonPlanFormData.integrateNls ?? lessonPlanFormData.integrateDigitalCompetence) &&
                        (lessonPlanFormData.digitalDomains || []).length > 0
                      )
                    }
                    isAtmEnabled={
                      Boolean(
                        (lessonPlanFormData.integrateNls ?? lessonPlanFormData.integrateDigitalCompetence) &&
                        (lessonPlanFormData.digitalDomains || []).length > 0 &&
                        lessonPlanFormData.integrateAtm &&
                        (lessonPlanFormData.atmGroups || []).length > 0
                      )
                    }
                    isAiEnabled={
                      Boolean(
                        lessonPlanFormData.integrateAi2422 &&
                        (lessonPlanFormData.aiStrands || []).length > 0
                      )
                    }
                    isQpanEnabled={
                      Boolean(
                        lessonPlanFormData.integrateQpan08 &&
                        (lessonPlanFormData.qpanThemes || []).length > 0
                      )
                    }
                  />
                )}
                {lessonPlanError && !isLessonPlanLoading && (
                  <ErrorMessage
                    message={lessonPlanError}
                    onRetry={() => handleStartLessonPlanGeneration(lessonPlanFormData)}
                  />
                )}
                {lessonPlanResult && !isLessonPlanLoading && (
                  <LessonPlanDisplay
                    content={lessonPlanResult}
                    formData={lessonPlanFormData}
                    onRegenerate={() => handleStartLessonPlanGeneration(lessonPlanFormData)}
                    onEditParameters={() => {
                      document.getElementById('lesson-plan-form-section')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    onOpenWorksheetFromPlan={(planText) => handleOpenClassroomFromLessonPlan('worksheet', planText)}
                    onOpenGameFromPlan={(planText) => handleOpenClassroomFromLessonPlan('games', planText)}
                    isSavingCloud={isSavingCloud}
                    onSaveToCloud={(planText) =>
                      handleSaveDocToCloud({
                        docType: 'lessonPlan',
                        title: `${lessonPlanFormData.lessonName} (${lessonPlanFormData.subject} ${lessonPlanFormData.grade})`,
                        subject: lessonPlanFormData.subject,
                        grade: lessonPlanFormData.grade,
                        chapter: lessonPlanFormData.week || '',
                        content: planText,
                      })
                    }
                  />
                )}
              </div>
            </main>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MENU 3: DẠY HỌC & TRÒ CHƠI (Game, Phiếu A4 phân hóa, Rubric, STEM 5E) */}
        {/* ========================================================================= */}
        {activeMenu === 'classroom' && (
          <div className="animate-fade-in">
            <ClassroomToolsHub
              key={classroomMountKey}
              initialSubTool={classroomInitialSubTool}
              initialQuizQuestions={classroomQuizQuestions}
              sourceLessonPlanText={classroomSourcePlan || lessonPlanResult || ''}
              defaultSubject={lessonPlanFormData.subject || formData.subject}
              defaultGrade={lessonPlanFormData.grade || formData.grade}
              defaultLessonName={lessonPlanFormData.lessonName}
              onImportFromExam={() =>
                examResult ? extractMcqQuestionsFromExamText(examResult.exam, examResult.answerKey) : []
              }
              onSaveDocToCloud={handleSaveDocToCloud}
              isSavingCloud={isSavingCloud}
            />
          </div>
        )}

        {/* ========================================================================= */}
        {/* MENU 4: ĐÁNH GIÁ & PHỔ ĐIỂM (Nhận xét học bạ TT27/TT22 & Phân tích điểm) */}
        {/* ========================================================================= */}
        {activeMenu === 'assessment' && (
          <div className="animate-fade-in">
            <AssessmentAnalyticsHub
              onSaveDocToCloud={handleSaveDocToCloud}
              isSavingCloud={isSavingCloud}
            />
          </div>
        )}

        {/* ========================================================================= */}
        {/* MENU 5: HỒ SƠ & CẢI TIẾN (KHDH PL1/PL3, SKKN, Kịch bản SHL/PH, Word/PDF) */}
        {/* ========================================================================= */}
        {activeMenu === 'docs' && (
          <div className="animate-fade-in">
            <ProfessionalDocsHub
              onSaveDocToCloud={handleSaveDocToCloud}
              isSavingCloud={isSavingCloud}
            />
          </div>
        )}

        {/* ========================================================================= */}
        {/* MENU 6: THƯ VIỆN ĐÁM MÂY & NGÂN HÀNG CÂU HỎI (Firebase Auth + Firestore) */}
        {/* ========================================================================= */}
        {activeMenu === 'cloud' && (
          <div className="animate-fade-in">
            <CloudLibraryHub
              user={cloudUser}
              authLoading={authLoading}
              onSignIn={handleSignInGoogle}
              onSignOut={handleSignOutGoogle}
              onOpenLibraryItem={handleOpenCloudLibraryItem}
              refreshTrigger={cloudRefreshTrigger}
            />
          </div>
        )}
        </ErrorBoundary>
      </div>

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm sm:max-w-md bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center justify-between gap-3 animate-scale-in border border-slate-700">
          <div className="flex items-center gap-2.5 min-w-0">
            {toastMessage.type === 'success' ? (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-indigo-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            )}
            <p className="text-xs sm:text-sm font-medium break-words">{toastMessage.text}</p>
          </div>
          <button
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-white p-1 rounded-md transition"
            aria-label="Đóng thông báo"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {/* Modals */}
      <ExamHistoryModal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        historyList={savedExams}
        onViewExam={handleViewExamFromHistory}
        onApplyParameters={handleApplyExamParameters}
        onDeleteItem={(id) => {
          const updated = deleteExamFromHistory(id);
          setSavedExams(updated);
        }}
        onClearAll={() => {
          clearAllExamHistory();
          setSavedExams([]);
          setToastMessage({ text: 'Đã xóa toàn bộ lịch sử đề thi.', type: 'info' });
        }}
      />

      <LessonPlanHistoryModal
        isOpen={isLessonPlanHistoryOpen}
        onClose={() => setIsLessonPlanHistoryOpen(false)}
        historyList={savedLessonPlans}
        onViewPlan={handleViewLessonPlanFromHistory}
        onApplyParameters={handleApplyLessonPlanParameters}
        onDeleteItem={(id) => {
          const updated = deleteLessonPlanFromHistory(id);
          setSavedLessonPlans(updated);
        }}
        onClearAll={() => {
          clearAllLessonPlanHistory();
          setSavedLessonPlans([]);
          setToastMessage({ text: 'Đã xóa toàn bộ lịch sử kế hoạch bài dạy.', type: 'info' });
        }}
      />

      {/* Floating Feedback Button ở góc dưới (Bottom-Left) */}
      <button
        onClick={() => setIsFeedbackOpen(true)}
        className="fixed bottom-5 left-5 z-40 bg-white/95 dark:bg-slate-900/95 hover:bg-indigo-50 dark:hover:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-indigo-200/90 dark:border-indigo-900/80 shadow-lg hover:shadow-xl backdrop-blur-md px-3.5 py-2 rounded-full text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer ring-2 ring-indigo-500/20"
        title="Góp ý & phản hồi cho tác giả (vhh0106@gmail.com)"
        aria-label="Góp ý cho tác giả"
      >
        <span className="text-sm sm:text-base">💬</span>
        <span>Góp ý</span>
      </button>

      <UserGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        onOpenFeedback={() => setIsFeedbackOpen(true)}
      />

      <FeedbackModal
        isOpen={isFeedbackOpen}
        onClose={() => setIsFeedbackOpen(false)}
        authorEmail="vhh0106@gmail.com"
      />

      <Footer
        visits={pageVisits}
        clicks={generationClicks}
        onOpenFeedback={() => setIsFeedbackOpen(true)}
      />
    </div>
  );
};

export default App;
