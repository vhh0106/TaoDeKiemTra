import React, { useState, useEffect, useRef } from 'react';
import {
  Trophy,
  Gift,
  RotateCw,
  Zap,
  Sparkles,
  Download,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Users,
  Plus,
  CheckCircle2,
  XCircle,
  Loader2,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import {
  runTeacherTool,
  safeParseAiJson,
  exportToQuizizzExcel,
  exportToKahootExcel,
  exportToGoogleFormsExcel,
  type ClassroomQuizQuestion,
  type ClassroomQuizDeck,
} from '../services/teacherToolsService';
import { renderMathInHtml } from '../services/mathRenderer';

type GameMode = 'millionaire' | 'mysteryBox' | 'wheel' | 'trueFalse';

interface ClassroomGameStudioProps {
  initialQuestions?: ClassroomQuizQuestion[];
  initialTitle?: string;
  initialSubject?: string;
  initialGrade?: string;
  sourceLessonPlanText?: string;
  sourceExamText?: string;
  sourceExamAnswerText?: string;
  onImportFromExam?: () => ClassroomQuizQuestion[];
}

const SAMPLE_QUESTIONS: ClassroomQuizQuestion[] = [
  {
    id: 's1',
    question: 'Hành động nào giúp bảo vệ tài khoản học tập trực tuyến an toàn nhất?',
    options: [
      'Đặt mật khẩu mạnh và không chia sẻ cho người lạ',
      'Đặt mật khẩu là 123456 cho dễ nhớ',
      'Gửi mật khẩu cho bạn cùng lớp giữ hộ',
      'Đăng mật khẩu lên nhóm chat lớp',
    ],
    correctIndex: 0,
    isTrueFalseStatement: 'Nên đặt mật khẩu giống nhau cho tất cả các trang web để dễ nhớ.',
    isTrueAnswer: false,
    explanation: 'Mật khẩu mạnh, riêng biệt và giữ bí mật giúp bảo vệ thông tin cá nhân trên mạng.',
    points: 100,
  },
  {
    id: 's2',
    question: 'Giá trị của phân số 3/4 viết dưới dạng số thập phân là bao nhiêu?',
    options: ['0,25', '0,5', '0,75', '0,85'],
    correctIndex: 2,
    isTrueFalseStatement: 'Phân số 3/4 bằng với số thập phân 0,75.',
    isTrueAnswer: true,
    explanation: 'Ta lấy 3 chia 4 được 0,75.',
    points: 100,
  },
  {
    id: 's3',
    question: 'Khi dùng công cụ AI hỗ trợ tìm hiểu bài học, học sinh cần lưu ý điều gì nhất?',
    options: [
      'Tin tuyệt đối mọi câu trả lời của AI',
      'Kiểm chứng lại thông tin bằng SGK và hỏi thầy cô',
      'Chép nguyên văn không cần đọc hiểu',
      'Nhập số điện thoại và địa chỉ nhà cho AI',
    ],
    correctIndex: 1,
    isTrueFalseStatement: 'AI có thể đưa ra thông tin chưa chính xác nên học sinh luôn cần kiểm chứng lại.',
    isTrueAnswer: true,
    explanation: 'AI chỉ là công cụ hỗ trợ, học sinh cần tư duy phản biện và đối chiếu với kiến thức chuẩn.',
    points: 150,
  },
  {
    id: 's4',
    question: 'Một hình chữ nhật có chiều dài 8 cm, chiều rộng 5 cm. Diện tích của hình chữ nhật đó là:',
    options: ['13 cm²', '26 cm²', '40 cm²', '45 cm²'],
    correctIndex: 2,
    isTrueFalseStatement: 'Diện tích hình chữ nhật có chiều dài 8 cm và chiều rộng 5 cm là 26 cm².',
    isTrueAnswer: false,
    explanation: 'Diện tích hình chữ nhật bằng chiều dài nhân chiều rộng: 8 × 5 = 40 (cm²).',
    points: 150,
  },
  {
    id: 's5',
    question: 'Trong quá trình quang hợp, cây xanh hấp thụ khí nào để tạo ra chất hữu cơ và khí ô-xi?',
    options: ['Khí các-bô-níc (CO₂)', 'Khí ni-tơ (N₂)', 'Khí hi-đrô (H₂)', 'Hơi muối'],
    correctIndex: 0,
    isTrueFalseStatement: 'Trong quang hợp dưới ánh sáng mặt trời, cây xanh hấp thụ CO₂ và thải ra O₂.',
    isTrueAnswer: true,
    explanation: 'Cây xanh sử dụng ánh sáng, nước và khí CO₂ để quang hợp và giải phóng khí O₂.',
    points: 200,
  },
  {
    id: 's6',
    question: 'Khi nhận được tin nhắn từ người lạ dụ bấm vào đường link nhận quà miễn phí, em nên làm gì?',
    options: [
      'Bấm ngay kẻo hết quà',
      'Chia sẻ cho nhiều bạn cùng bấm',
      'Không bấm vào đường link và báo ngay cho thầy cô hoặc bố mẹ',
      'Trả lời tin nhắn hỏi thêm chi tiết',
    ],
    correctIndex: 2,
    isTrueFalseStatement: 'Đường link lạ hứa tặng quà miễn phí trên mạng thường là chiêu trò lừa đảo.',
    isTrueAnswer: true,
    explanation: 'Tuyệt đối không bấm link lạ, luôn kiểm tra và báo với người lớn đáng tin cậy.',
    points: 200,
  },
];

const WHEEL_COLORS = ['#4f46e5', '#0d9488', '#d97706', '#dc2626', '#2563eb', '#059669', '#7c3aed', '#ea580c'];

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playTone(type: 'correct' | 'wrong' | 'spin' | 'win', muted: boolean) {
  if (muted || typeof window === 'undefined') return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const beep = (freq: number, startOffset: number, dur: number, oscType: OscillatorType = 'sine') => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = oscType;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.12, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + dur);
    };

    if (type === 'correct') {
      beep(523.25, 0, 0.14);
      beep(659.25, 0.12, 0.14);
      beep(783.99, 0.24, 0.26);
    } else if (type === 'wrong') {
      beep(240, 0, 0.2, 'sawtooth');
      beep(180, 0.18, 0.3, 'sawtooth');
    } else if (type === 'spin') {
      beep(420, 0, 0.06, 'triangle');
    } else if (type === 'win') {
      beep(523.25, 0, 0.12);
      beep(659.25, 0.12, 0.12);
      beep(783.99, 0.24, 0.12);
      beep(1046.5, 0.36, 0.35);
    }
  } catch {}
}

const ClassroomGameStudio: React.FC<ClassroomGameStudioProps> = ({
  initialQuestions,
  initialTitle,
  initialSubject = 'Toán',
  initialGrade = 'Lớp 5',
  sourceLessonPlanText,
  onImportFromExam,
}) => {
  const [gameMode, setGameMode] = useState<GameMode>('millionaire');
  const [deckTitle, setDeckTitle] = useState(initialTitle || 'Ôn tập kiến thức trên lớp');
  const [subject, setSubject] = useState(initialSubject);
  const [grade, setGrade] = useState(initialGrade);
  const [topic, setTopic] = useState('Ôn tập tổng hợp cuối tuần');
  const [questionCount, setQuestionCount] = useState(8);
  const [questions, setQuestions] = useState<ClassroomQuizQuestion[]>(
    initialQuestions && initialQuestions.length > 0 ? initialQuestions : SAMPLE_QUESTIONS
  );

  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const spinTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      if (spinTimerRef.current !== null) {
        window.clearTimeout(spinTimerRef.current);
      }
    };
  }, []);

  // Teams
  const [teams, setTeams] = useState([
    { name: 'Đội 1', score: 0 },
    { name: 'Đội 2', score: 0 },
  ]);
  const [activeTeamIdx, setActiveTeamIdx] = useState(0);

  // Millionaire / Shared Quiz State
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [eliminatedOptions, setEliminatedOptions] = useState<number[]>([]);
  const [used5050, setUsed5050] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);

  // Mystery Box State
  const [openedBoxes, setOpenedBoxes] = useState<number[]>([]);
  const [activeBoxIdx, setActiveBoxIdx] = useState<number | null>(null);

  // Wheel State
  const [wheelEntriesText, setWheelEntriesText] = useState(
    'Nhóm Hoa Sen\nNhóm Sao Mai\nNhóm Bình Minh\nNhóm Khám Phá\nNhóm Trí Tuệ\nNhóm Sáng Tạo'
  );
  const [wheelAngle, setWheelAngle] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [wheelWinner, setWheelWinner] = useState<string | null>(null);

  // True / False Blitz State
  const [tfTimeLeft, setTfTimeLeft] = useState(15);
  const [tfRunning, setTfRunning] = useState(false);
  const [tfAnswered, setTfAnswered] = useState<boolean | null>(null);

  useEffect(() => {
    if (initialQuestions && initialQuestions.length > 0) {
      setQuestions(initialQuestions);
      setCurrentIdx(0);
      setSelectedOption(null);
      setEliminatedOptions([]);
      setOpenedBoxes([]);
      setActiveBoxIdx(null);
    }
  }, [initialQuestions]);

  // Timer for True/False Blitz
  useEffect(() => {
    if (gameMode !== 'trueFalse' || !tfRunning || tfAnswered !== null) return;
    if (tfTimeLeft <= 0) {
      setTfRunning(false);
      playTone('wrong', isMuted);
      return;
    }
    const timer = window.setTimeout(() => setTfTimeLeft((t) => t - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [gameMode, tfRunning, tfTimeLeft, tfAnswered, isMuted]);

  const activeQuestion =
    gameMode === 'mysteryBox'
      ? activeBoxIdx !== null
        ? questions[activeBoxIdx]
        : null
      : questions[currentIdx] || null;

  const awardPoints = (pts: number) => {
    setTeams((prev) =>
      prev.map((team, idx) => (idx === activeTeamIdx ? { ...team, score: team.score + pts } : team))
    );
  };

  const handleGenerateQuestions = async (useLessonPlanSource = false) => {
    setIsGenerating(true);
    setGenError(null);
    try {
      const raw = await runTeacherTool('quiz_game', {
        subject,
        grade,
        topic: useLessonPlanSource ? 'Trích xuất từ Kế hoạch bài dạy hiện tại' : topic,
        count: questionCount,
        sourceText: useLessonPlanSource ? sourceLessonPlanText : undefined,
      });
      const parsed = safeParseAiJson<ClassroomQuizDeck>(raw);
      if (!parsed.questions || parsed.questions.length === 0) {
        throw new Error('Không tìm thấy danh sách câu hỏi hợp lệ.');
      }
      setDeckTitle(parsed.title || topic);
      setQuestions(parsed.questions);
      resetGameSession();
    } catch (err: any) {
      setGenError(err?.message || 'Không thể sinh bộ câu hỏi. Vui lòng thử lại!');
    } finally {
      setIsGenerating(false);
    }
  };

  const resetGameSession = () => {
    setCurrentIdx(0);
    setSelectedOption(null);
    setEliminatedOptions([]);
    setUsed5050(false);
    setShowExplanation(false);
    setOpenedBoxes([]);
    setActiveBoxIdx(null);
    setTfTimeLeft(15);
    setTfRunning(false);
    setTfAnswered(null);
  };

  const handleChooseOption = (optIdx: number) => {
    if (!activeQuestion || selectedOption !== null || eliminatedOptions.includes(optIdx)) return;
    setSelectedOption(optIdx);
    setShowExplanation(true);

    if (optIdx === activeQuestion.correctIndex) {
      playTone('correct', isMuted);
      awardPoints(activeQuestion.points || 100);
    } else {
      playTone('wrong', isMuted);
    }
  };

  const handleUse5050 = () => {
    if (!activeQuestion || used5050 || selectedOption !== null) return;
    const wrongIndices = [0, 1, 2, 3].filter((i) => i !== activeQuestion.correctIndex);
    const shuffled = wrongIndices.sort(() => Math.random() - 0.5);
    setEliminatedOptions(shuffled.slice(0, 2));
    setUsed5050(true);
  };

  const handleNextQuestion = () => {
    setSelectedOption(null);
    setEliminatedOptions([]);
    setShowExplanation(false);
    if (gameMode === 'mysteryBox') {
      if (activeBoxIdx !== null && !openedBoxes.includes(activeBoxIdx)) {
        setOpenedBoxes((prev) => [...prev, activeBoxIdx]);
      }
      setActiveBoxIdx(null);
    } else if (currentIdx + 1 < questions.length) {
      setCurrentIdx((i) => i + 1);
      setTfTimeLeft(15);
      setTfAnswered(null);
      setTfRunning(gameMode === 'trueFalse');
    } else {
      playTone('win', isMuted);
    }
    setActiveTeamIdx((prev) => (prev + 1) % teams.length);
  };

  const handleTrueFalseAnswer = (guessTrue: boolean) => {
    if (!activeQuestion || tfAnswered !== null) return;
    const expected = activeQuestion.isTrueAnswer ?? true;
    setTfAnswered(guessTrue);
    setTfRunning(false);
    if (guessTrue === expected) {
      playTone('correct', isMuted);
      awardPoints(100 + tfTimeLeft * 5);
    } else {
      playTone('wrong', isMuted);
    }
  };

  const wheelItems = wheelEntriesText
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 12);

  const handleSpinWheel = () => {
    if (isSpinning || wheelItems.length < 2) return;
    setIsSpinning(true);
    setWheelWinner(null);
    playTone('spin', isMuted);

    const extraTurns = 1440 + Math.floor(Math.random() * 720);
    const nextAngle = wheelAngle + extraTurns;
    setWheelAngle(nextAngle);

    if (spinTimerRef.current !== null) {
      window.clearTimeout(spinTimerRef.current);
    }
    spinTimerRef.current = window.setTimeout(() => {
      spinTimerRef.current = null;
      const normalized = ((360 - (nextAngle % 360)) + 360) % 360;
      const sliceDeg = 360 / wheelItems.length;
      const winnerIdx = Math.floor(normalized / sliceDeg) % wheelItems.length;
      setWheelWinner(wheelItems[winnerIdx]);
      setIsSpinning(false);
      playTone('win', isMuted);
    }, 3200);
  };

  const toggleFullscreen = async () => {
    if (!stageRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await stageRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  };

  return (
    <div className="space-y-6">
      {/* Control Deck: AI Question Generator + Quizizz/Kahoot Export */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Thiết lập bộ câu hỏi &amp; Xuất Quizizz / Kahoot / Google Forms
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Hiện có <strong className="tabular-nums text-indigo-600 dark:text-indigo-400">{questions.length}</strong> câu hỏi sẵn sàng trình chiếu hoặc xuất file Excel mẫu.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => exportToQuizizzExcel(questions, deckTitle)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-purple-600 hover:bg-purple-700 text-white transition cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Xuất Quizizz (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={() => exportToKahootExcel(questions, deckTitle)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Xuất Kahoot (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={() => exportToGoogleFormsExcel(questions, deckTitle)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Xuất Google Forms (.xlsx)</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Môn học (VD: Toán)"
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
          <input
            type="text"
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            placeholder="Khối lớp (VD: Lớp 5)"
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Chủ đề / Tên bài ôn tập"
            className="sm:col-span-2 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
          <div className="flex items-center gap-2">
            <select
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-24 px-2.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            >
              {[6, 8, 10, 12, 15].map((n) => (
                <option key={n} value={n}>{n} câu</option>
              ))}
            </select>
            <button
              type="button"
              disabled={isGenerating}
              onClick={() => handleGenerateQuestions(false)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-500 text-white transition cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>AI Tạo câu</span>
            </button>
          </div>
        </div>

        {(sourceLessonPlanText || onImportFromExam) && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {onImportFromExam && (
              <button
                type="button"
                onClick={() => {
                  const extracted = onImportFromExam();
                  if (extracted.length > 0) {
                    setQuestions(extracted);
                    setDeckTitle('Trò chơi từ Đề kiểm tra');
                    resetGameSession();
                    setGenError(null);
                  } else {
                    setGenError('Đề kiểm tra hiện tại chưa có câu hỏi trắc nghiệm 4 lựa chọn A–D để nạp.');
                  }
                }}
                className="px-3 py-1.5 font-semibold rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 transition cursor-pointer"
              >
                Nạp câu hỏi từ Đề kiểm tra vừa tạo
              </button>
            )}
            {sourceLessonPlanText && (
              <button
                type="button"
                disabled={isGenerating}
                onClick={() => handleGenerateQuestions(true)}
                className="px-3 py-1.5 font-semibold rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 transition cursor-pointer disabled:opacity-60"
              >
                AI Trích câu hỏi từ Giáo án vừa soạn
              </button>
            )}
          </div>
        )}

        {genError && <p className="text-xs text-red-600 dark:text-red-400 font-medium">{genError}</p>}
      </div>

      {/* Interactive Stage */}
      <div
        ref={stageRef}
        className={`bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm ${
          isFullscreen ? 'p-6 flex flex-col justify-between min-h-screen' : ''
        }`}
      >
        {/* Mode Bar & Scoreboard */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-xl overflow-x-auto">
            {[
              { id: 'millionaire' as GameMode, label: 'Ai là triệu phú', icon: Trophy },
              { id: 'mysteryBox' as GameMode, label: 'Hộp quà bí mật', icon: Gift },
              { id: 'wheel' as GameMode, label: 'Vòng quay may mắn', icon: RotateCw },
              { id: 'trueFalse' as GameMode, label: 'Đúng / Sai tốc độ', icon: Zap },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setGameMode(m.id);
                    resetGameSession();
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer whitespace-nowrap ${
                    gameMode === m.id
                      ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsMuted((m) => !m)}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={resetGameSession}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="Chơi lại từ đầu"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span>{isFullscreen ? 'Thu nhỏ' : 'Trình chiếu lớn'}</span>
            </button>
          </div>
        </div>

        {/* Team Score Strip */}
        <div className="px-4 sm:px-6 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Users className="w-4 h-4 text-slate-400" />
            {teams.map((team, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveTeamIdx(idx)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer tabular-nums ${
                  activeTeamIdx === idx
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                {team.name}: {team.score} điểm
              </button>
            ))}
            {teams.length < 4 && (
              <button
                type="button"
                onClick={() => setTeams((prev) => [...prev, { name: `Đội ${prev.length + 1}`, score: 0 }])}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-dashed border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-indigo-600 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm đội</span>
              </button>
            )}
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Lượt hiện tại: <strong className="text-indigo-700 dark:text-indigo-300">{teams[activeTeamIdx]?.name}</strong>
          </span>
        </div>

        {/* Main Play Area */}
        <div className="p-5 sm:p-8">
          {/* MODE 1: MILLIONAIRE */}
          {gameMode === 'millionaire' && activeQuestion && (
            <div className="max-w-3xl mx-auto space-y-6">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
                <span className="tabular-nums">Câu {currentIdx + 1} / {questions.length} · {activeQuestion.points || 100} điểm</span>
                <button
                  type="button"
                  disabled={used5050 || selectedOption !== null}
                  onClick={handleUse5050}
                  className="px-3 py-1 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 disabled:opacity-40 cursor-pointer"
                >
                  Trợ giúp 50 : 50
                </button>
              </div>

              <div className="p-5 sm:p-6 rounded-2xl bg-slate-900 dark:bg-slate-950 text-white border border-slate-800 text-base sm:text-xl font-bold leading-relaxed text-center">
                <span dangerouslySetInnerHTML={{ __html: renderMathInHtml(activeQuestion.question) }} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activeQuestion.options.map((opt, idx) => {
                  const eliminated = eliminatedOptions.includes(idx);
                  const isCorrect = idx === activeQuestion.correctIndex;
                  const isPicked = selectedOption === idx;
                  let btnStyle =
                    'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 hover:border-indigo-500 hover:bg-indigo-50/60 dark:hover:bg-indigo-950/40';
                  if (selectedOption !== null) {
                    if (isCorrect) {
                      btnStyle = 'bg-emerald-600 border-emerald-600 text-white';
                    } else if (isPicked) {
                      btnStyle = 'bg-red-600 border-red-600 text-white';
                    } else {
                      btnStyle = 'bg-slate-100 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-400';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={eliminated || selectedOption !== null}
                      onClick={() => handleChooseOption(idx)}
                      className={`p-4 rounded-xl border text-left transition flex items-start gap-3 cursor-pointer disabled:cursor-default ${
                        eliminated ? 'opacity-20 line-through' : btnStyle
                      }`}
                    >
                      <span className="w-7 h-7 rounded-lg bg-black/10 dark:bg-white/10 font-bold text-sm flex items-center justify-center shrink-0">
                        {['A', 'B', 'C', 'D'][idx]}
                      </span>
                      <span
                        className="text-sm sm:text-base font-medium leading-snug"
                        dangerouslySetInnerHTML={{ __html: renderMathInHtml(opt) }}
                      />
                    </button>
                  );
                })}
              </div>

              {showExplanation && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="text-sm text-slate-700 dark:text-slate-200">
                    <strong className={selectedOption === activeQuestion.correctIndex ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                      {selectedOption === activeQuestion.correctIndex ? 'Chính xác! ' : 'Chưa đúng. '}
                    </strong>
                    {activeQuestion.explanation}
                  </div>
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold shrink-0 cursor-pointer"
                  >
                    <span>{currentIdx + 1 < questions.length ? 'Câu tiếp theo' : 'Hoàn thành'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* MODE 2: MYSTERY BOX */}
          {gameMode === 'mysteryBox' && (
            <div className="max-w-4xl mx-auto space-y-6">
              {activeBoxIdx === null ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {questions.map((q, idx) => {
                    const opened = openedBoxes.includes(idx);
                    return (
                      <button
                        key={q.id}
                        type="button"
                        disabled={opened}
                        onClick={() => {
                          setActiveBoxIdx(idx);
                          setSelectedOption(null);
                          setEliminatedOptions([]);
                          setShowExplanation(false);
                        }}
                        className={`aspect-[4/3] rounded-2xl border p-4 flex flex-col items-center justify-center gap-2 transition cursor-pointer ${
                          opened
                            ? 'bg-slate-100 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-400 cursor-default'
                            : 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-200 hover:-translate-y-0.5 hover:shadow-md'
                        }`}
                      >
                        <Gift className={`w-8 h-8 ${opened ? 'opacity-40' : 'text-indigo-600 dark:text-indigo-400'}`} />
                        <span className="text-sm font-bold tabular-nums">Hộp quà #{idx + 1}</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {opened ? 'Đã mở' : `${q.points || 100} điểm`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : activeQuestion ? (
                <div className="max-w-3xl mx-auto space-y-5">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>Hộp quà #{activeBoxIdx + 1} · {activeQuestion.points || 100} điểm</span>
                    <button
                      type="button"
                      onClick={() => setActiveBoxIdx(null)}
                      className="text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      Quay lại lưới hộp quà
                    </button>
                  </div>
                  <div className="p-5 rounded-2xl bg-slate-900 text-white text-lg font-bold text-center">
                    <span dangerouslySetInnerHTML={{ __html: renderMathInHtml(activeQuestion.question) }} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeQuestion.options.map((opt, idx) => {
                      const isCorrect = idx === activeQuestion.correctIndex;
                      const isPicked = selectedOption === idx;
                      let style = 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-indigo-500';
                      if (selectedOption !== null) {
                        style = isCorrect
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : isPicked
                          ? 'bg-red-600 border-red-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800/40 text-slate-400 border-slate-200 dark:border-slate-800';
                      }
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={selectedOption !== null}
                          onClick={() => handleChooseOption(idx)}
                          className={`p-4 rounded-xl border text-left flex items-start gap-3 transition cursor-pointer ${style}`}
                        >
                          <span className="font-bold">{['A', 'B', 'C', 'D'][idx]}.</span>
                          <span dangerouslySetInnerHTML={{ __html: renderMathInHtml(opt) }} />
                        </button>
                      );
                    })}
                  </div>
                  {showExplanation && (
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                      <span className="text-sm text-slate-700 dark:text-slate-200">{activeQuestion.explanation}</span>
                      <button
                        type="button"
                        onClick={handleNextQuestion}
                        className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer shrink-0"
                      >
                        Mở hộp tiếp theo
                      </button>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          )}

          {/* MODE 3: SPINNING WHEEL */}
          {gameMode === 'wheel' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center max-w-4xl mx-auto">
              <div className="lg:col-span-7 flex flex-col items-center gap-4">
                <div className="relative w-72 h-72 sm:w-80 sm:h-80">
                  {/* Top pointer */}
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-l-[12px] border-r-[12px] border-t-[20px] border-l-transparent border-r-transparent border-t-red-600" />
                  <svg
                    viewBox="0 0 200 200"
                    className="w-full h-full drop-shadow-md"
                    style={{
                      transform: `rotate(${wheelAngle}deg)`,
                      transition: isSpinning ? 'transform 3.1s cubic-bezier(0.12, 0.82, 0.2, 1)' : 'none',
                    }}
                  >
                    {wheelItems.map((label, idx) => {
                      const count = wheelItems.length;
                      const startDeg = (idx * 360) / count - 90;
                      const endDeg = ((idx + 1) * 360) / count - 90;
                      const startRad = (startDeg * Math.PI) / 180;
                      const endRad = (endDeg * Math.PI) / 180;
                      const x1 = 100 + 96 * Math.cos(startRad);
                      const y1 = 100 + 96 * Math.sin(startRad);
                      const x2 = 100 + 96 * Math.cos(endRad);
                      const y2 = 100 + 96 * Math.sin(endRad);
                      const largeArc = 360 / count > 180 ? 1 : 0;
                      const midDeg = (startDeg + endDeg) / 2;
                      return (
                        <g key={idx}>
                          <path
                            d={`M 100 100 L ${x1} ${y1} A 96 96 0 ${largeArc} 1 ${x2} ${y2} Z`}
                            fill={WHEEL_COLORS[idx % WHEEL_COLORS.length]}
                            stroke="#ffffff"
                            strokeWidth="1.5"
                          />
                          <text
                            x="100"
                            y="100"
                            fill="#ffffff"
                            fontSize="8.5"
                            fontWeight="700"
                            textAnchor="middle"
                            dominantBaseline="middle"
                            transform={`rotate(${midDeg}, 100, 100) translate(56, 0)`}
                          >
                            {label.slice(0, 14)}
                          </text>
                        </g>
                      );
                    })}
                    <circle cx="100" cy="100" r="18" fill="#ffffff" stroke="#1e293b" strokeWidth="3" />
                  </svg>
                </div>

                <button
                  type="button"
                  disabled={isSpinning || wheelItems.length < 2}
                  onClick={handleSpinWheel}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-sm transition cursor-pointer disabled:opacity-50"
                >
                  {isSpinning ? 'Đang quay...' : 'Quay vòng quay ngay'}
                </button>

                {wheelWinner && (
                  <div className="px-5 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-center">
                    <div className="text-xs font-medium">Kết quả trúng thưởng / Được gọi tên:</div>
                    <div className="text-lg font-bold mt-0.5">{wheelWinner}</div>
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 space-y-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Danh sách tên học sinh / nhóm / phần thưởng (mỗi dòng 1 mục, tối đa 12):
                </label>
                <textarea
                  value={wheelEntriesText}
                  onChange={(e) => setWheelEntriesText(e.target.value)}
                  rows={9}
                  className="w-full p-3 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          )}

          {/* MODE 4: TRUE / FALSE SPEED BLITZ */}
          {gameMode === 'trueFalse' && activeQuestion && (
            <div className="max-w-2xl mx-auto space-y-6 text-center">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span className="tabular-nums">Câu {currentIdx + 1} / {questions.length}</span>
                <span className={`tabular-nums font-bold ${tfTimeLeft <= 5 ? 'text-red-600' : 'text-indigo-600 dark:text-indigo-400'}`}>
                  Thời gian còn lại: {tfTimeLeft}s
                </span>
              </div>

              <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${tfTimeLeft <= 5 ? 'bg-red-500' : 'bg-indigo-600'}`}
                  style={{ width: `${(tfTimeLeft / 15) * 100}%` }}
                />
              </div>

              <div className="p-6 rounded-2xl bg-slate-900 text-white text-lg sm:text-xl font-bold leading-relaxed">
                <span
                  dangerouslySetInnerHTML={{
                    __html: renderMathInHtml(activeQuestion.isTrueFalseStatement || activeQuestion.question),
                  }}
                />
              </div>

              {!tfRunning && tfAnswered === null && tfTimeLeft === 15 ? (
                <button
                  type="button"
                  onClick={() => setTfRunning(true)}
                  className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm cursor-pointer"
                >
                  Bắt đầu bấm giờ (15 giây)
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    disabled={tfAnswered !== null || tfTimeLeft <= 0}
                    onClick={() => handleTrueFalseAnswer(true)}
                    className="p-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-lg flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-6 h-6" />
                    <span>ĐÚNG</span>
                  </button>
                  <button
                    type="button"
                    disabled={tfAnswered !== null || tfTimeLeft <= 0}
                    onClick={() => handleTrueFalseAnswer(false)}
                    className="p-5 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-bold text-lg flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                  >
                    <XCircle className="w-6 h-6" />
                    <span>SAI</span>
                  </button>
                </div>
              )}

              {(tfAnswered !== null || tfTimeLeft <= 0) && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-3 text-left">
                  <div className="text-sm text-slate-700 dark:text-slate-200">
                    <strong>Đáp án: {(activeQuestion.isTrueAnswer ?? true) ? 'ĐÚNG' : 'SAI'}. </strong>
                    {activeQuestion.explanation}
                  </div>
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer shrink-0"
                  >
                    {currentIdx + 1 < questions.length ? 'Câu tiếp theo' : 'Kết thúc'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ClassroomGameStudio;
