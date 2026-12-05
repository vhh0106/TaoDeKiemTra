export interface QuestionTypeDistribution {
    percentage: number;
    score: number;
    questionCount: number;
}

export interface EnglishSkillsConfig {
    listeningTypes?: string[];
    speakingTypes?: string[];
    readingTypes?: string[];
    writingTypes?: string[];
    languageFocusTypes?: string[];
    includeSpeaking?: boolean;
}

/* =========================================================
   CÁC LOẠI HÌNH CÂU HỎI & MỨC ĐỘ NHẬN THỨC MỚI
   ========================================================= */

export type CognitiveLevel = 'Nhận biết' | 'Thông hiểu' | 'Vận dụng' | 'Vận dụng cao';

export interface CognitiveDistribution {
    mode: 'count' | 'percentage';
    recognition: number; // Nhận biết
    comprehension: number; // Thông hiểu
    application: number; // Vận dụng
    highApplication: number; // Vận dụng cao
}

export type ExamType =
    | 'regular' // Kiểm tra thường xuyên
    | '15min' // Kiểm tra 15 phút
    | 'midterm' // Kiểm tra giữa kỳ
    | 'final' // Kiểm tra cuối kỳ
    | 'review' // Đề ôn tập
    | 'practice' // Đề luyện tập
    | 'survey' // Đề khảo sát
    | 'selection' // Đề tuyển chọn học sinh
    | 'custom'; // Đề tự tạo

export interface ReferenceDocumentConfig {
    text: string;
    fileName?: string;
    fileType?: string;
    mode: 'only_document' | 'document_and_curriculum' | 'teacher_input';
}

export interface QuestionItem {
    id: string; // "Q01", "Q02", ...
    subject: string;
    grade: string;
    topic: string;
    questionType: string;
    level: CognitiveLevel;
    question: string;
    options?: string[]; // ["A. ...", "B. ...", "C. ...", "D. ..."]
    correctAnswer: string;
    explanation?: string;
    score: number;
    learningOutcome?: string;
    isLocked?: boolean; // Khi giáo viên chọn "Giữ nguyên câu hỏi đã nhập"
    needsReview?: boolean; // Đánh dấu "⚠ Cần giáo viên kiểm tra" nếu AI chưa chắc chắn
    reviewReason?: string;
}

export interface TestCodeVariant {
    code: string; // "101", "102", "103", "104"
    questions: QuestionItem[];
    examText: string;
    answerKeyText: string;
}

export interface QualityCheckIssue {
    rule: string;
    status: 'pass' | 'warning' | 'fail';
    message: string;
}

export interface QualityCheckReport {
    timestamp: string;
    passed: boolean;
    issues: QualityCheckIssue[];
}

export interface ExamFormData {
    schoolLevel: string; // 'Tiểu học' | 'THCS' | 'THPT'
    schoolName?: string;
    teacherName?: string;
    subject: string;
    customSubject?: string; // Ô "Nhập tên môn học khác"
    grade: string;
    textbook: string; // Sách giáo khoa
    
    // Bước 4: Chi tiết nội dung kiến thức
    topicName?: string; // Tên bài/chủ đề
    chapterName?: string; // Chương
    knowledgeScope?: string; // Phạm vi kiến thức
    testFocus?: string; // Nội dung cần kiểm tra
    learningOutcomes?: string; // Yêu cầu cần đạt
    teacherNotes?: string; // Ghi chú của giáo viên
    knowledgeContent: string; // Vùng văn bản lớn dán nội dung bài học

    // Mục 3: Tài liệu tham chiếu
    referenceDoc?: ReferenceDocumentConfig;

    // Mục 4: Loại đề & Thời gian làm bài
    examType?: ExamType;
    examTitle?: string;
    duration: number;

    // Mục 5: Hình thức câu hỏi & số lượng từng dạng
    questionCounts?: Record<string, number>;
    totalQuestions?: number;

    // Mục 6: Thiết lập mức độ câu hỏi (4 mức)
    cognitiveDistribution?: CognitiveDistribution;

    // Mục 7: Thang điểm
    totalScore?: number; // 10, 20, 100 hoặc tự nhập

    // Mục 17: Số mã đề (1, 2, 3, 4)
    testCodeCount?: number;

    // Mục 21 & 22: Nhập câu hỏi giáo viên & Giữ nguyên câu hỏi đã nhập
    fixedQuestions?: QuestionItem[];
    lockFixedQuestions?: boolean;
    importedMatrix?: string;

    // Tương thích ngược
    multipleChoice: QuestionTypeDistribution;
    trueFalse: QuestionTypeDistribution;
    shortAnswer: QuestionTypeDistribution;
    essay: QuestionTypeDistribution;
    additionalRequirements: string;
    examFormat?: string;
    englishSkillsConfig?: EnglishSkillsConfig;
}

export interface ExamResult {
    matrix: string;
    specification: string;
    exam: string;
    answerKey: string;
    gradingGuide?: string; // TAB 3: Hướng dẫn chấm chi tiết
    questions?: QuestionItem[]; // Danh sách câu hỏi có cấu trúc
    variants?: TestCodeVariant[]; // Các mã đề (101, 102, 103, 104)
    activeVariantCode?: string;
    qualityReport?: QualityCheckReport; // Báo cáo kiểm tra chất lượng tự động
}

export interface SavedExamItem {
    id: string;
    createdAt: string;
    title: string;
    formData: ExamFormData;
    result: ExamResult;
}

/* =========================================================
   TYPES DÀNH CHO: SOẠN KẾ HOẠCH BÀI DẠY (GIÁO ÁN)
   Format chuẩn hóa theo mẫu văn bản thực tế (CV 2345 / CV 5512)
   Áp dụng Bộ sách Kết nối tri thức với cuộc sống
   - Tích hợp Khung năng lực số (TT 02/2025/TT-BGDĐT, CV 3456/BGDĐT-GDPT)
     kèm Giáo dục An toàn mạng toàn diện (CV 6206/BGDĐT-GDPT: ATM1–ATM8)
   - Tích hợp Khung nội dung giáo dục Trí tuệ nhân tạo AI (QĐ 2422/QĐ-BGDĐT, CV 5588/BGDĐT-GDPT)
   - Tích hợp Lồng ghép Giáo dục Quốc phòng và An ninh (TT 08/2024/TT-BGDĐT)
   ========================================================= */

export interface LessonPlanFormData {
    schoolLevel: string; // 'Tiểu học' | 'THCS' | 'THPT'
    grade: string;
    subject: string;
    textbook: string; // Cố định: "Kết nối tri thức với cuộc sống"
    themeName?: string; // Ví dụ: "CHỦ ĐỀ 1: CÔNG NGHỆ VÀ ĐỜI SỐNG"
    lessonName: string; // Ví dụ: "BÀI 2: MỘT SỐ LOẠI HOA, CÂY CẢNH PHỔ BIẾN"
    periodNumber?: string; // Ví dụ: "tiết 1" hoặc "tiết 2"
    durationInPeriods: number; // Số tiết (1, 2...)
    week: string; // Ví dụ: "TUẦN 04"
    prepDate?: string; // Ngày soạn (VD: 20/09/2026)
    teachDate?: string; // Ngày dạy (VD: 28-29-30/09/2026)
    classesTaught?: string; // Lớp dạy (VD: 4A, 4B, 4C, 4D)
    schoolName?: string; // Trường (VD: Trường TH Sơn Hạ)
    teacherName?: string; // Giáo viên (VD: Vũ Hoàng Hiệp)
    approverName?: string; // Người ký duyệt (VD: Nguyễn Thị Pô Ly)
    knowledgeContent: string;
    integrateDigitalCompetence: boolean; // Tương thích ngược
    integrateNls?: boolean; // Tích hợp Khung năng lực số (Thông tư 02/2025/TT-BGDĐT & CV 3456/BGDĐT-GDPT)
    digitalDomains: string[]; // Các miền năng lực số từ TT 02/2025
    integrateAtm?: boolean; // Kèm theo Giáo dục An toàn mạng toàn diện (CV 6206/BGDĐT-GDPT: ATM1–ATM8)
    atmGroups?: string[]; // Danh sách mã nhóm ATM đã chọn: ['ATM1', 'ATM2', ...]
    integrateAi2422?: boolean; // Tích hợp Khung nội dung giáo dục Trí tuệ nhân tạo theo QĐ 2422/QĐ-BGDĐT & CV 5588
    aiStrands?: string[]; // 4 mạch kiến thức AI theo QĐ 2422 (Mạch A, Mạch B, Mạch C, Mạch D)
    suggestedAiTools?: string[]; // Công cụ AI đề xuất (tùy chọn)
    aiPedagogyFocus?: string; // Trọng tâm sư phạm AI (Đạo đức AI, kiểm chứng thông tin, con người làm chủ)
    integrateQpan08?: boolean; // Tích hợp GDQP&AN theo Thông tư số 08/2024/TT-BGDĐT
    qpanThemes?: string[]; // Chủ đề lồng ghép GDQP&AN theo TT 08
    qpanMethods?: string[]; // Hình thức/phương pháp lồng ghép (kể chuyện, tranh ảnh tư liệu, video, liên hệ...)
    pedagogicalMethod?: string; // Dạy học giải quyết vấn đề, STEM, Trạm, Mảnh ghép, Trò chơi...
    additionalRequirements?: string;
}

export interface SavedLessonPlanItem {
    id: string;
    createdAt: string;
    title: string;
    formData: LessonPlanFormData;
    content: string;
}
