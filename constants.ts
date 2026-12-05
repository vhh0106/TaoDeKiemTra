export const SCHOOL_LEVELS: string[] = ["Tiểu học", "THCS", "THPT"];

export const OTHER_SUBJECT_KEY = "Môn học khác...";

export const GRADES_BY_LEVEL: Record<string, string[]> = {
    "Tiểu học": ["Lớp 1", "Lớp 2", "Lớp 3", "Lớp 4", "Lớp 5"],
    "THCS": ["Lớp 6", "Lớp 7", "Lớp 8", "Lớp 9"],
    "THPT": ["Lớp 10", "Lớp 11", "Lớp 12"],
};

export const SUBJECTS_BY_LEVEL: Record<string, string[]> = {
    "Tiểu học": [
        "Toán",
        "Tiếng Việt",
        "Ngoại ngữ 1 (Tiếng Anh)",
        "Tự nhiên và Xã hội",
        "Khoa học",
        "Lịch sử và Địa lí",
        "Tin học",
        "Công nghệ",
        "Đạo đức",
        "Âm nhạc",
        "Mĩ thuật",
        "Hoạt động trải nghiệm",
        OTHER_SUBJECT_KEY
    ],
    "THCS": [
        "Toán",
        "Ngữ văn",
        "Ngoại ngữ 1 (Tiếng Anh)",
        "Khoa học tự nhiên",
        "Lịch sử và Địa lí",
        "Vật lí",
        "Hóa học",
        "Sinh học",
        "Lịch sử",
        "Địa lí",
        "Tin học",
        "Công nghệ",
        "Giáo dục công dân",
        "Âm nhạc",
        "Mĩ thuật",
        "Hoạt động trải nghiệm, hướng nghiệp",
        OTHER_SUBJECT_KEY
    ],
    "THPT": [
        "Toán",
        "Ngữ văn",
        "Ngoại ngữ 1 (Tiếng Anh)",
        "Vật lí",
        "Hóa học",
        "Sinh học",
        "Lịch sử",
        "Địa lí",
        "Giáo dục kinh tế và pháp luật",
        "Tin học",
        "Công nghệ",
        "Giáo dục quốc phòng và an ninh",
        "Âm nhạc",
        "Mĩ thuật",
        "Hoạt động trải nghiệm, hướng nghiệp",
        OTHER_SUBJECT_KEY
    ]
};

/* =====================================================================
   CẤU HÌNH LOẠI ĐỀ, THỜI GIAN, THANG ĐIỂM & DẠNG CÂU HỎI
   ===================================================================== */

export interface ExamTypeOption {
    id: string;
    label: string;
    desc?: string;
    recommendedDuration: number;
}

export const EXAM_TYPE_OPTIONS: ExamTypeOption[] = [
    { id: 'regular', label: 'Kiểm tra thường xuyên', recommendedDuration: 15 },
    { id: '15min', label: 'Kiểm tra 15 phút', recommendedDuration: 15 },
    { id: 'midterm', label: 'Kiểm tra giữa kỳ', recommendedDuration: 45 },
    { id: 'final', label: 'Kiểm tra cuối kỳ', recommendedDuration: 60 },
    { id: 'review', label: 'Đề ôn tập', recommendedDuration: 45 },
    { id: 'practice', label: 'Đề luyện tập', recommendedDuration: 45 },
    { id: 'survey', label: 'Đề khảo sát', recommendedDuration: 60 },
    { id: 'selection', label: 'Đề tuyển chọn học sinh', recommendedDuration: 90 },
    { id: 'custom', label: 'Đề tự tạo', recommendedDuration: 45 },
];

export const DURATION_PRESETS = [10, 15, 30, 45, 60, 90, 120];
export const SCORE_SCALE_PRESETS = [10, 20, 100];

export interface QuestionTypeDefinition {
    id: string;
    label: string;
    shortLabel: string;
    category: 'objective' | 'essay';
    categoryLabel: string;
    defaultCount: number;
    defaultScore: number;
    desc: string;
}

export const QUESTION_TYPE_DEFINITIONS: QuestionTypeDefinition[] = [
    // Trắc nghiệm
    {
        id: 'mcq_4',
        label: 'Trắc nghiệm 4 lựa chọn (A/B/C/D)',
        shortLabel: 'TNKQ 4 lựa chọn',
        category: 'objective',
        categoryLabel: 'Trắc nghiệm khách quan',
        defaultCount: 12,
        defaultScore: 0.25,
        desc: 'Chọn 1 đáp án đúng trong 4 phương án A, B, C, D.'
    },
    {
        id: 'mcq_multi',
        label: 'Nhiều đáp án đúng',
        shortLabel: 'Nhiều đáp án',
        category: 'objective',
        categoryLabel: 'Trắc nghiệm khách quan',
        defaultCount: 0,
        defaultScore: 0.5,
        desc: 'Câu hỏi có thể có 2 hoặc nhiều phương án đúng.'
    },
    {
        id: 'true_false',
        label: 'Đúng / Sai (4 ý)',
        shortLabel: 'Đúng / Sai',
        category: 'objective',
        categoryLabel: 'Trắc nghiệm khách quan',
        defaultCount: 2,
        defaultScore: 0.5,
        desc: 'Mỗi câu có 4 ý a, b, c, d để học sinh xác định Đúng hoặc Sai.'
    },
    {
        id: 'matching',
        label: 'Ghép nối (Nối đôi cột A với B)',
        shortLabel: 'Ghép nối',
        category: 'objective',
        categoryLabel: 'Trắc nghiệm khách quan',
        defaultCount: 0,
        defaultScore: 0.5,
        desc: 'Nối các dữ kiện tương ứng giữa hai cột kiến thức.'
    },
    {
        id: 'fill_blank',
        label: 'Điền khuyết / Điền vào chỗ trống',
        shortLabel: 'Điền khuyết',
        category: 'objective',
        categoryLabel: 'Trắc nghiệm khách quan',
        defaultCount: 0,
        defaultScore: 0.5,
        desc: 'Điền từ, cụm từ, số hoặc công thức thích hợp vào chỗ trống.'
    },
    {
        id: 'short_answer',
        label: 'Trả lời ngắn (TNKQ điền số/kết quả)',
        shortLabel: 'Trả lời ngắn',
        category: 'objective',
        categoryLabel: 'Trắc nghiệm khách quan',
        defaultCount: 2,
        defaultScore: 0.5,
        desc: 'Học sinh tự giải và viết đáp án số hoặc từ khóa ngắn gọn.'
    },

    // Tự luận
    {
        id: 'essay_short',
        label: 'Câu hỏi ngắn',
        shortLabel: 'Câu hỏi ngắn',
        category: 'essay',
        categoryLabel: 'Tự luận',
        defaultCount: 0,
        defaultScore: 1.0,
        desc: 'Trả lời trực tiếp câu hỏi trọng tâm của bài.'
    },
    {
        id: 'essay_explain',
        label: 'Giải thích hiện tượng / khái niệm',
        shortLabel: 'Giải thích',
        category: 'essay',
        categoryLabel: 'Tự luận',
        defaultCount: 0,
        defaultScore: 1.0,
        desc: 'Nêu nguyên nhân, bản chất hoặc lý do của hiện tượng/quy luật.'
    },
    {
        id: 'essay_present',
        label: 'Trình bày nội dung / quy trình',
        shortLabel: 'Trình bày',
        category: 'essay',
        categoryLabel: 'Tự luận',
        defaultCount: 0,
        defaultScore: 1.0,
        desc: 'Mô tả rõ ràng các bước, định lý hoặc diễn biến.'
    },
    {
        id: 'essay_problem',
        label: 'Giải bài tập / Tính toán',
        shortLabel: 'Giải bài tập',
        category: 'essay',
        categoryLabel: 'Tự luận',
        defaultCount: 1,
        defaultScore: 1.5,
        desc: 'Bài toán tự luận có các bước biến đổi, công thức và đáp số.'
    },
    {
        id: 'essay_analysis',
        label: 'Phân tích nhân vật / số liệu / biểu đồ',
        shortLabel: 'Phân tích',
        category: 'essay',
        categoryLabel: 'Tự luận',
        defaultCount: 0,
        defaultScore: 1.5,
        desc: 'Mổ xẻ chi tiết các khía cạnh của dẫn chứng hoặc số liệu.'
    },
    {
        id: 'essay_compare',
        label: 'So sánh điểm giống và khác nhau',
        shortLabel: 'So sánh',
        category: 'essay',
        categoryLabel: 'Tự luận',
        defaultCount: 0,
        defaultScore: 1.0,
        desc: 'Chỉ ra điểm tương đồng và phân biệt giữa hai đối tượng.'
    },
    {
        id: 'essay_proof',
        label: 'Chứng minh định lý / luận điểm',
        shortLabel: 'Chứng minh',
        category: 'essay',
        categoryLabel: 'Tự luận',
        defaultCount: 0,
        defaultScore: 1.5,
        desc: 'Lập luận logic và dẫn chứng chặt chẽ để làm sáng tỏ vấn đề.'
    },
    {
        id: 'essay_practical',
        label: 'Vận dụng thực tế đời sống',
        shortLabel: 'Vận dụng thực tế',
        category: 'essay',
        categoryLabel: 'Tự luận',
        defaultCount: 0,
        defaultScore: 1.0,
        desc: 'Liên hệ kiến thức đã học để giải quyết vấn đề thực tiễn.'
    },
    {
        id: 'reading_comp',
        label: 'Đọc hiểu văn bản (ngữ liệu)',
        shortLabel: 'Đọc hiểu',
        category: 'essay',
        categoryLabel: 'Tự luận',
        defaultCount: 0,
        defaultScore: 2.0,
        desc: 'Trích đoạn ngữ liệu kèm hệ thống câu hỏi tìm hiểu thông điệp.'
    },
    {
        id: 'writing_passage',
        label: 'Viết đoạn văn / bài văn',
        shortLabel: 'Viết đoạn/bài',
        category: 'essay',
        categoryLabel: 'Tự luận',
        defaultCount: 0,
        defaultScore: 2.0,
        desc: 'Viết đoạn văn nghị luận hoặc bài văn hoàn chỉnh theo chủ đề.'
    }
];

export const GENERAL_TEXTBOOKS: string[] = [
    "Kết nối tri thức với cuộc sống"
];

export const TEXTBOOKS_BY_SUBJECT: Record<string, string[]> = {
    "Ngoại ngữ 1 (Tiếng Anh)": [
        "Global Success (Kết nối tri thức)"
    ],
};

/* =====================================================================
   CĂN CỨ THÔNG TƯ 02/2025/TT-BGDĐT (24/01/2025),
   CÔNG VĂN 3456/BGDĐT-GDPT (27/6/2025) & CÔNG VĂN 6206/BGDĐT-GDPT (14/9/2026)
   KHUNG NĂNG LỰC SỐ (NLS) & GIÁO DỤC AN TOÀN MẠNG TOÀN DIỆN (ATM1–ATM8)
   ===================================================================== */

export interface DigitalCompetenceDomain {
    id: string;
    domainNumber: number;
    name: string;
    componentRange: string;
    components: { code: string; title: string; cb1Suffixes?: string[]; cb2Suffixes?: string[]; note?: string }[];
    atmRefs: string[];
    desc: string;
}

export const DIGITAL_COMPETENCE_DOMAINS: DigitalCompetenceDomain[] = [
    {
        id: "domain1",
        domainNumber: 1,
        name: "Miền 1: Khai thác dữ liệu và thông tin",
        componentRange: "1.1 – 1.3",
        components: [
            { code: "1.1", title: "Duyệt, tìm kiếm và lọc dữ liệu, thông tin và nội dung số", cb1Suffixes: ["a", "b", "c"], cb2Suffixes: ["a", "b", "c", "d"] },
            { code: "1.2", title: "Đánh giá dữ liệu, thông tin và nội dung số", cb1Suffixes: ["a", "b"], cb2Suffixes: ["a", "b"] },
            { code: "1.3", title: "Quản lí dữ liệu, thông tin và nội dung số", cb1Suffixes: ["a", "b"], cb2Suffixes: ["a", "b"] }
        ],
        atmRefs: ["ATM1"],
        desc: "Duyệt, tìm kiếm, đánh giá và quản lí dữ liệu, thông tin và nội dung số an toàn, đáng tin cậy."
    },
    {
        id: "domain2",
        domainNumber: 2,
        name: "Miền 2: Giao tiếp và hợp tác trong môi trường số",
        componentRange: "2.1 – 2.6",
        components: [
            { code: "2.1", title: "Tương tác thông qua công nghệ số", cb1Suffixes: ["a", "b"], cb2Suffixes: ["a", "b"] },
            { code: "2.2", title: "Chia sẻ thông tin và nội dung thông qua công nghệ số", cb1Suffixes: ["a", "b"], cb2Suffixes: ["a", "b", "c"] },
            { code: "2.3", title: "Sử dụng công nghệ số để thực hiện trách nhiệm công dân", cb1Suffixes: ["a", "b"], cb2Suffixes: ["a", "b"] },
            { code: "2.4", title: "Hợp tác thông qua công nghệ số", cb1Suffixes: ["a"], cb2Suffixes: ["a"] },
            { code: "2.5", title: "Quy tắc ứng xử trên mạng", cb1Suffixes: ["a", "b", "c"], cb2Suffixes: ["a", "b", "c"] },
            { code: "2.6", title: "Quản lí danh tính số", cb1Suffixes: ["a", "b"], cb2Suffixes: ["a", "b"] }
        ],
        atmRefs: ["ATM2", "ATM3", "ATM8"],
        desc: "Tương tác, chia sẻ tài nguyên, hợp tác số, thực hiện trách nhiệm công dân, quy tắc ứng xử trên mạng và quản lí danh tính số."
    },
    {
        id: "domain3",
        domainNumber: 3,
        name: "Miền 3: Sáng tạo nội dung số",
        componentRange: "3.1 – 3.4",
        components: [
            { code: "3.1", title: "Phát triển nội dung số", cb1Suffixes: ["a"], cb2Suffixes: ["a"] },
            { code: "3.2", title: "Tích hợp và tạo lập lại nội dung số", cb1Suffixes: ["a"], cb2Suffixes: ["a"] },
            { code: "3.3", title: "Thực thi bản quyền và giấy phép", cb1Suffixes: ["a"], cb2Suffixes: ["a"] },
            { code: "3.4", title: "Lập trình", cb1Suffixes: ["a"], cb2Suffixes: ["a"] }
        ],
        atmRefs: ["ATM6"],
        desc: "Phát triển, chỉnh sửa, tích hợp nội dung số, thực thi bản quyền – giấy phép và lập trình cơ bản."
    },
    {
        id: "domain4",
        domainNumber: 4,
        name: "Miền 4: An toàn số",
        componentRange: "4.1 – 4.4",
        components: [
            { code: "4.1", title: "Bảo vệ thiết bị", cb1Suffixes: ["a", "b", "c"], cb2Suffixes: ["a", "b", "c"] },
            { code: "4.2", title: "Bảo vệ dữ liệu cá nhân và quyền riêng tư", cb1Suffixes: ["a", "b", "c"], cb2Suffixes: ["a", "b", "c"] },
            { code: "4.3", title: "Bảo vệ sức khỏe và an sinh số", cb1Suffixes: ["a", "b", "c"], cb2Suffixes: ["a", "b", "c"] },
            { code: "4.4", title: "Bảo vệ môi trường", cb1Suffixes: ["a"], cb2Suffixes: ["a"] }
        ],
        atmRefs: ["ATM3", "ATM4", "ATM5", "ATM8"],
        desc: "Bảo vệ thiết bị, dữ liệu cá nhân và quyền riêng tư; bảo vệ sức khỏe thể chất, tinh thần (an sinh số) và bảo vệ môi trường."
    },
    {
        id: "domain5",
        domainNumber: 5,
        name: "Miền 5: Giải quyết vấn đề",
        componentRange: "5.1 – 5.4",
        components: [
            { code: "5.1", title: "Giải quyết các vấn đề kĩ thuật", cb1Suffixes: ["a", "b"], cb2Suffixes: ["a", "b"] },
            { code: "5.2", title: "Xác định nhu cầu và giải pháp công nghệ", cb1Suffixes: ["a", "b", "c"], cb2Suffixes: ["a", "b", "c"] },
            { code: "5.3", title: "Sử dụng sáng tạo công nghệ số", cb1Suffixes: ["a", "b"], cb2Suffixes: ["a", "b"] },
            { code: "5.4", title: "Xác định các vấn đề cần cải thiện về năng lực số", cb1Suffixes: ["a", "b"], cb2Suffixes: ["a", "b"] }
        ],
        atmRefs: ["ATM4", "ATM8"],
        desc: "Giải quyết sự cố kĩ thuật, xác định nhu cầu – giải pháp công nghệ, sử dụng sáng tạo công nghệ số và tự hoàn thiện NLS."
    },
    {
        id: "domain6",
        domainNumber: 6,
        name: "Miền 6: Ứng dụng Trí tuệ nhân tạo (AI)",
        componentRange: "6.1 – 6.3",
        components: [
            { code: "6.1", title: "Hiểu biết về trí tuệ nhân tạo (trong đó có GenAI)", cb1Suffixes: [], cb2Suffixes: ["a", "b"], note: "CV 3456: Chỉ áp dụng từ CB2 (Lớp 4–5) trở lên; Lớp 1–3 KHÔNG có mã 6.1.CB1" },
            { code: "6.2", title: "Sử dụng trí tuệ nhân tạo có đạo đức và trách nhiệm", cb1Suffixes: ["a", "b", "c"], cb2Suffixes: ["a", "b", "c"] },
            { code: "6.3", title: "Đánh giá các công cụ trí tuệ nhân tạo", cb1Suffixes: ["a", "b"], cb2Suffixes: ["a", "b"] }
        ],
        atmRefs: ["ATM7"],
        desc: "Hiểu biết về AI (từ Lớp 4–5 trở lên), sử dụng AI có đạo đức – trách nhiệm và đánh giá công cụ AI an toàn."
    }
];

export const DIGITAL_LEVEL_CODE_BY_GRADE: Record<string, 'CB1' | 'CB2' | 'TC1' | 'TC2' | 'NC1'> = {
    "Lớp 1": "CB1",
    "Lớp 2": "CB1",
    "Lớp 3": "CB1",
    "Lớp 4": "CB2",
    "Lớp 5": "CB2",
    "Lớp 6": "TC1",
    "Lớp 7": "TC1",
    "Lớp 8": "TC2",
    "Lớp 9": "TC2",
    "Lớp 10": "NC1",
    "Lớp 11": "NC1",
    "Lớp 12": "NC1"
};

export const DIGITAL_LEVEL_BY_GRADE: Record<string, string> = {
    "Lớp 1": "Bậc 1 – Cơ bản 1 (CB1: Nhiệm vụ đơn giản, có sự hướng dẫn của giáo viên)",
    "Lớp 2": "Bậc 1 – Cơ bản 1 (CB1: Nhiệm vụ đơn giản, có sự hướng dẫn của giáo viên)",
    "Lớp 3": "Bậc 1 – Cơ bản 1 (CB1: Nhiệm vụ đơn giản, có sự hướng dẫn của giáo viên)",
    "Lớp 4": "Bậc 2 – Cơ bản 2 (CB2: Nhiệm vụ đơn giản/quen thuộc, tự chủ một phần và có hướng dẫn khi cần)",
    "Lớp 5": "Bậc 2 – Cơ bản 2 (CB2: Nhiệm vụ đơn giản/quen thuộc, tự chủ một phần và có hướng dẫn khi cần)",
    "Lớp 6": "Bậc 3 – Trung cấp 1 (TC1: Nhiệm vụ xác định rõ ràng, thường xuyên; tự chủ hoàn toàn)",
    "Lớp 7": "Bậc 3 – Trung cấp 1 (TC1: Nhiệm vụ xác định rõ ràng, thường xuyên; tự chủ hoàn toàn)",
    "Lớp 8": "Bậc 4 – Trung cấp 2 (TC2: Nhiệm vụ rõ ràng, không thường xuyên; độc lập theo nhu cầu cá nhân)",
    "Lớp 9": "Bậc 4 – Trung cấp 2 (TC2: Nhiệm vụ rõ ràng, không thường xuyên; độc lập theo nhu cầu cá nhân)",
    "Lớp 10": "Bậc 5 – Nâng cao 1 (NC1: Nhiệm vụ và vấn đề đa dạng; có khả năng hướng dẫn người khác)",
    "Lớp 11": "Bậc 5 – Nâng cao 1 (NC1: Nhiệm vụ và vấn đề đa dạng; có khả năng hướng dẫn người khác)",
    "Lớp 12": "Bậc 5 – Nâng cao 1 (NC1: Nhiệm vụ và vấn đề đa dạng; có khả năng hướng dẫn người khác)"
};

/* =====================================================================
   CĂN CỨ CÔNG VĂN 6206/BGDĐT-GDPT (14/9/2026) & TÀI LIỆU TẬP HUẤN BỘ GDĐT
   08 NHÓM NỘI DUNG GIÁO DỤC AN TOÀN MẠNG TOÀN DIỆN (ATM1–ATM8)
   (Neo trực tiếp vào các chỉ báo Khung NLS TT 02/2025 & CV 3456)
   ===================================================================== */

export interface AtmGroupDefinition {
    id: string;
    code: string;
    shortTitle: string;
    title: string;
    nlsAnchors: string[];
    domainNumbers: number[];
    informaticsLevel: 'B' | 'KK'; // [B] Bắt buộc | [KK] Khuyến khích (Môn Tin học Tiểu học)
    desc: string;
    cb1Focus: string;
    cb2Focus: string;
    secondaryFocus: string;
    slogans: string[];
}

export const ATM_GROUPS_CV6206: AtmGroupDefinition[] = [
    {
        id: "ATM1",
        code: "ATM1",
        shortTitle: "Khai thác & nhận diện rủi ro thông tin",
        title: "ATM1: Khai thác, đánh giá thông tin số và nhận diện rủi ro thông tin",
        nlsAnchors: ["1.1", "1.2", "1.3"],
        domainNumbers: [1],
        informaticsLevel: "B",
        desc: "Nhận diện nội dung phù hợp/không phù hợp, tin giả, liên kết lạ, chiêu dụ quà tặng và thói quen kiểm chứng nguồn tin.",
        cb1Focus: "Phân biệt nội dung phù hợp/lạ trên màn hình; nhận diện quảng cáo, quà tặng lạ; không tự ý bấm hay chia sẻ khi chưa hỏi người lớn.",
        cb2Focus: "Kiểm chứng nguồn thông tin (so chiếu SGK/GV), nhận biết tin giả/câu view/link lừa đảo; thực hành 4 bước DỪNG – NGHĨ – KIỂM TRA – KỂ NGƯỜI LỚN.",
        secondaryFocus: "Đánh giá độ tin cậy nguồn tin, đối chiếu đa nguồn (kỹ thuật SIFT), nhận diện tin giả, lừa đảo trực tuyến và thao túng thông tin.",
        slogans: ["Không biết chắc – Không chia sẻ", "DỪNG – KHÔNG CHIA SẺ – KỂ NGƯỜI LỚN", "DỪNG – NGHĨ – KIỂM TRA – KỂ NGƯỜI LỚN"]
    },
    {
        id: "ATM2",
        code: "ATM2",
        shortTitle: "Giao tiếp, ứng xử & công dân số",
        title: "ATM2: Giao tiếp, hợp tác, ứng xử và công dân số",
        nlsAnchors: ["2.1", "2.2", "2.3", "2.4", "2.5"],
        domainNumbers: [2],
        informaticsLevel: "B",
        desc: "Lời nói lịch sự, phòng tránh bắt nạt mạng, không trò chuyện/gặp gỡ người lạ qua mạng, xin phép trước khi đăng ảnh của bạn.",
        cb1Focus: "Dùng lời nói lịch sự, thân thiện khi học trực tuyến; không trêu chọc bạn; xin phép trước khi chụp/đăng ảnh bạn; từ chối lời rủ rê từ người lạ.",
        cb2Focus: "Nhận diện hành vi bắt nạt mạng, đóng vai 'nhân chứng tích cực' bảo vệ bạn; phòng tránh tiếp xúc/dụ dỗ trực tuyến; tôn trọng không gian chung.",
        secondaryFocus: "Ứng xử văn minh trên mạng xã hội, phòng chống bạo lực/quấy rối mạng, nhận diện thao túng tâm lí và thực hiện trách nhiệm công dân số.",
        slogans: ["Ảnh của bạn – Hỏi trước nhé", "Lời hay trên mạng – Bạn vui ngoài đời"]
    },
    {
        id: "ATM3",
        code: "ATM3",
        shortTitle: "Danh tính số, dữ liệu cá nhân & riêng tư",
        title: "ATM3: Quản lí danh tính số, dữ liệu cá nhân và quyền riêng tư",
        nlsAnchors: ["2.6", "4.2"],
        domainNumbers: [2, 4],
        informaticsLevel: "B",
        desc: "Phân biệt thông tin có thể chia sẻ và thông tin bí mật cá nhân (họ tên, địa chỉ, SĐT, trường lớp, ảnh riêng tư); nhận biết dấu vết số.",
        cb1Focus: "Phân biệt thông tin 'có thể chia sẻ' và 'cần giữ bí mật' (tên đầy đủ, địa chỉ nhà, SĐT bố mẹ, tên trường/lớp, ảnh cá nhân); không tự ý khai báo.",
        cb2Focus: "Hiểu về dấu vết số (mọi thứ đăng lên khó xóa hẳn); áp dụng 3 câu hỏi trước khi chia sẻ: 'Thật không? Tốt không? Cần không?'; bảo vệ dữ liệu bạn bè.",
        secondaryFocus: "Thiết lập quyền riêng tư tài khoản, bảo vệ dữ liệu cá nhân theo Luật BVDLCN 91/2025/QH15, quản trị danh tính và dấu vết số.",
        slogans: ["Thông tin riêng – Không tùy tiện đưa lên mạng", "Thật không? Tốt không? Cần không?"]
    },
    {
        id: "ATM4",
        code: "ATM4",
        shortTitle: "An toàn thiết bị, tài khoản & ứng phó sự cố",
        title: "ATM4: An toàn thiết bị, tài khoản và ứng phó sự cố",
        nlsAnchors: ["4.1", "4.2", "5.1", "5.2"],
        domainNumbers: [4, 5],
        informaticsLevel: "B",
        desc: "Bảo vệ mật khẩu, đăng xuất máy dùng chung, không cài ứng dụng/bấm link lạ và phản xạ ứng phó an toàn khi gặp sự cố.",
        cb1Focus: "Không chạm/bấm vào cửa sổ lạ, quảng cáo bất ngờ; giữ gìn thiết bị học tập; phản xạ 'Tắt – Nói – Không chia sẻ' và báo ngay thầy cô/bố mẹ.",
        cb2Focus: "Nguyên tắc tạo và giữ bí mật mật khẩu, đăng xuất máy tính dùng chung ở phòng tin; không tải tệp/ứng dụng lạ; phản xạ 'Dừng lại – Không tự xử lí – Báo người lớn'.",
        secondaryFocus: "Xác thực đa yếu tố, mật khẩu mạnh, phòng chống mã độc/phishing, sao lưu dữ liệu và quy trình xử lí sự cố an toàn thông tin.",
        slogans: ["Mật khẩu riêng – Không đưa ai", "Tắt – Nói – Không chia sẻ", "Dừng lại – Không tự xử lí – Báo người lớn"]
    },
    {
        id: "ATM5",
        code: "ATM5",
        shortTitle: "Sức khỏe số, an sinh số & cân bằng đời sống",
        title: "ATM5: Sức khỏe số, an sinh số và cân bằng đời sống số",
        nlsAnchors: ["4.3", "4.4"],
        domainNumbers: [4],
        informaticsLevel: "B",
        desc: "Tư thế ngồi, bảo vệ mắt (20–20–20), thời lượng dùng màn hình hợp lí, tránh lệ thuộc thiết bị và bảo vệ môi trường số.",
        cb1Focus: "Ngồi đúng tư thế, giữ khoảng cách mắt với màn hình; nghỉ mắt sau khi xem màn hình; không dùng thiết bị trước giờ đi ngủ; vui chơi vận động ngoài trời.",
        cb2Focus: "Thực hành quy tắc nghỉ mắt 20–20–20, tự lập thời gian biểu cân bằng học – chơi – màn hình; tiết kiệm điện và giữ gìn thiết bị chung / phân loại rác thải điện tử.",
        secondaryFocus: "Quản lí thời gian trực tuyến lành mạnh, phòng tránh nghiện game/mạng xã hội, chăm sóc sức khỏe tinh thần và giảm rác thải điện tử.",
        slogans: ["Quy tắc 20–20–20 bảo vệ đôi mắt", "Cân bằng màn hình – Vui khỏe mỗi ngày"]
    },
    {
        id: "ATM6",
        code: "ATM6",
        shortTitle: "Sáng tạo nội dung số, bản quyền & trách nhiệm",
        title: "ATM6: Sáng tạo nội dung số, bản quyền và trách nhiệm số",
        nlsAnchors: ["3.1", "3.2", "3.3"],
        domainNumbers: [3],
        informaticsLevel: "B",
        desc: "Phân biệt sản phẩm tự làm và tư liệu lấy từ mạng, ghi nguồn/tên tác giả, xin phép trước khi dùng sản phẩm của bạn và trung thực số.",
        cb1Focus: "Tôn trọng tranh vẽ, bài viết của bạn; xin phép khi muốn dùng sản phẩm của người khác; phân biệt bài mình tự làm và hình lấy từ nguồn khác.",
        cb2Focus: "Ghi rõ tên tác giả/nguồn khi sử dụng hình ảnh, thông tin số; chỉ dùng phần mềm có phép; nói rõ khi có hỗ trợ từ công cụ số/AI; không sao chép bài của bạn.",
        secondaryFocus: "Tuân thủ bản quyền, giấy phép sử dụng (Creative Commons), trích dẫn nguồn chuẩn xác và đạo đức sáng tạo nội dung số.",
        slogans: ["Dùng tư liệu – Ghi rõ nguồn", "Tôn trọng sáng tạo của bạn và tác giả"]
    },
    {
        id: "ATM7",
        code: "ATM7",
        shortTitle: "Sử dụng AI an toàn khi học tập & sinh hoạt",
        title: "ATM7: Sử dụng trí tuệ nhân tạo (AI) an toàn khi học tập và sinh hoạt",
        nlsAnchors: ["6.1", "6.2", "6.3"],
        domainNumbers: [6, 1],
        informaticsLevel: "KK",
        desc: "Thực hành 3 quy tắc vàng an toàn khi tiếp xúc AI: không đưa thông tin cá nhân, kiểm chứng thông tin AI, không để AI làm thay bài học.",
        cb1Focus: "(Mức khuyến khích – GV minh họa trên thiết bị dùng chung, HS KHÔNG tự tạo tài khoản/dùng chatbot) Nhận biết nội dung máy tạo có thể sai, không đưa thông tin cá nhân, luôn hỏi người lớn.",
        cb2Focus: "(Mức khuyến khích – có GV/cha mẹ giám sát) Thực hành 3 quy tắc vàng: (1) Không nhập thông tin cá nhân cho AI, (2) Kiểm chứng kết quả AI bằng SGK/GV, (3) Không để AI làm thay việc học.",
        secondaryFocus: "Sử dụng AI an toàn dữ liệu, nhận diện ảo giác/thiên kiến và deepfake, minh bạch nguồn hỗ trợ AI và giữ trung thực học thuật.",
        slogans: ["Không đưa thông tin cá nhân cho AI", "Kiểm chứng điều AI nói – Không để AI học thay"]
    },
    {
        id: "ATM8",
        code: "ATM8",
        shortTitle: "Tìm kiếm hỗ trợ, phục hồi & cộng đồng số",
        title: "ATM8: Tìm kiếm hỗ trợ, phục hồi và đóng góp cộng đồng số",
        nlsAnchors: ["2.3", "4.3", "5.4"],
        domainNumbers: [2, 4, 5],
        informaticsLevel: "B",
        desc: "Biết tìm kiếm sự trợ giúp từ người lớn tin cậy (cha mẹ, thầy cô, Tổng đài 111) khi gặp tình huống khó chịu/rủi ro trực tuyến và hỗ trợ bạn bè.",
        cb1Focus: "Kể tên những người lớn tin cậy (bố mẹ, ông bà, thầy cô giáo); ghi nhớ: khi thấy hình ảnh/tin nhắn khiến mình sợ hãi hay khó chịu, dừng lại và kể ngay người lớn.",
        cb2Focus: "Nhận diện kênh hỗ trợ (gia đình, GVCN, phòng tư vấn học đường, Tổng đài quốc gia bảo vệ trẻ em 111); biết báo người lớn giúp đỡ khi bạn gặp sự cố trực tuyến.",
        secondaryFocus: "Chủ động ứng phó, lưu bằng chứng, tìm kiếm hỗ trợ pháp lí/tâm lí (Tổng đài 111, cơ quan chức năng) và lan tỏa môi trường mạng tích cực.",
        slogans: ["Gặp chuyện khó chịu – Kể ngay người lớn tin cậy", "Tổng đài quốc gia bảo vệ trẻ em 111"]
    }
];

export const PEDAGOGICAL_METHODS: string[] = [
    "Dạy học khám phá và giải quyết vấn đề",
    "Dạy học tích hợp giáo dục STEM / STEAM",
    "Phương pháp Bàn tay nặn bột",
    "Dạy học theo dự án (PBL)",
    "Dạy học hợp tác theo nhóm & Kỹ thuật mảnh ghép",
    "Kỹ thuật khăn trải bàn & Trạm học tập",
    "Ứng dụng trò chơi học tập và công nghệ số tương tác (Kahoot, Quizizz, Padlet, Canva, GenAI)"
];

/* =====================================================================
   CĂN CỨ QUYẾT ĐỊNH SỐ 2422/QĐ-BGDĐT (18/8/2026) &
   CÔNG VĂN SỐ 5588/BGDĐT-GDPT (19/8/2026) CỦA BỘ GIÁO DỤC VÀ ĐÀO TẠO
   KHUNG NỘI DUNG GIÁO DỤC TRÍ TUỆ NHÂN TẠO (AI) CHO HỌC SINH PHỔ THÔNG
   (4 mạch nội dung A–D, 13 chủ đề A1–D2, bộ mã YCCĐ chính thức lớp 1–12)
   ===================================================================== */

export interface AiEducationStrand {
    id: string;
    codePrefix: 'A' | 'B' | 'C' | 'D';
    name: string;
    title: string;
    desc: string;
    focusTopics: string[];
    sampleIndicators: Record<string, string>;
}

/**
 * Bảng mã Yêu cầu cần đạt (YCCĐ) CHÍNH XÁC theo Phụ lục Quyết định 2422/QĐ-BGDĐT ngày 18/8/2026.
 * Quy ước: [Lớp].[Mã chủ đề].[STT] (Cốt lõi) | [Lớp].[Mã chủ đề].MR[STT] (Mở rộng – không bắt buộc)
 */
export const AI_QDD2422_CODES_BY_GRADE: Record<string, Record<'A' | 'B' | 'C' | 'D', { core: string[]; extended: string[] }>> = {
    "Lớp 1": {
        A: { core: ["1.A1.1", "1.A1.2", "1.A1.3", "1.A1.4", "1.A2.1", "1.A2.2", "1.A2.3"], extended: ["1.A2.MR1"] },
        B: { core: ["1.B1.1", "1.B3.1", "1.B3.2"], extended: [] },
        C: { core: ["1.C1.1", "1.C1.2", "1.C1.3", "1.C1.4"], extended: ["1.C1.MR1", "1.C1.MR2"] },
        D: { core: ["1.D1.1", "1.D2.1", "1.D2.2"], extended: ["1.D1.MR1"] }
    },
    "Lớp 2": {
        A: { core: ["2.A1.1", "2.A1.2", "2.A1.3", "2.A1.4", "2.A2.1", "2.A2.2", "2.A3.1"], extended: ["2.A2.MR1", "2.A2.MR2", "2.A2.MR3", "2.A3.MR1"] },
        B: { core: ["2.B1.1", "2.B3.1", "2.B3.2"], extended: ["2.B1.MR1", "2.B1.MR2", "2.B3.MR1", "2.B3.MR2"] },
        C: { core: ["2.C1.1", "2.C3.1", "2.C3.2"], extended: ["2.C1.MR1", "2.C3.MR1"] },
        D: { core: ["2.D1.1", "2.D1.2", "2.D2.1", "2.D2.2"], extended: ["2.D1.MR1", "2.D2.MR1"] }
    },
    "Lớp 3": {
        A: { core: ["3.A1.1", "3.A1.2", "3.A1.3", "3.A1.4", "3.A1.5", "3.A2.1", "3.A2.2", "3.A2.3", "3.A3.1", "3.A3.2"], extended: ["3.A1.MR1", "3.A1.MR2", "3.A1.MR3", "3.A2.MR1", "3.A2.MR2", "3.A2.MR3"] },
        B: { core: ["3.B2.1", "3.B3.1"], extended: ["3.B3.MR1"] },
        C: { core: ["3.C4.1", "3.C5.1", "3.C5.2", "3.C5.3", "3.C5.4"], extended: ["3.C4.MR1", "3.C5.MR1", "3.C5.MR2"] },
        D: { core: ["3.D1.1", "3.D2.1", "3.D2.2", "3.D2.3"], extended: ["3.D2.MR1"] }
    },
    "Lớp 4": {
        A: { core: ["4.A1.1", "4.A1.2", "4.A2.1", "4.A2.2", "4.A3.1"], extended: ["4.A1.MR1", "4.A3.MR1"] },
        B: { core: ["4.B2.1", "4.B2.2"], extended: ["4.B2.MR1"] },
        C: { core: ["4.C2.1"], extended: ["4.C2.MR1", "4.C5.MR1", "4.C5.MR2"] },
        D: { core: ["4.D1.1", "4.D2.1"], extended: ["4.D1.MR1"] }
    },
    "Lớp 5": {
        A: { core: ["5.A1.1", "5.A1.2", "5.A2.1", "5.A2.2", "5.A2.3", "5.A3.1", "5.A3.2"], extended: ["5.A1.MR1", "5.A2.MR1", "5.A3.MR1"] },
        B: { core: ["5.B1.1", "5.B1.2", "5.B2.1", "5.B3.1"], extended: ["5.B2.MR1"] },
        C: { core: ["5.C5.1", "5.C5.2"], extended: ["5.C5.MR1", "5.C5.MR2", "5.C5.MR3"] },
        D: { core: ["5.D1.1", "5.D2.1"], extended: ["5.D1.MR1", "5.D2.MR1"] }
    },
    "Lớp 6": {
        A: { core: ["6.A1.1", "6.A1.2", "6.A1.3", "6.A3.1", "6.A3.2", "6.A3.3", "6.A3.4"], extended: [] },
        B: { core: ["6.B1.1", "6.B2.1"], extended: [] },
        C: { core: ["6.C1.1", "6.C1.2", "6.C2.1", "6.C2.2", "6.C3.1"], extended: ["6.C1.MR1", "6.C1.MR2", "6.C1.MR3", "6.C2.MR1", "6.C3.MR1"] },
        D: { core: ["6.D1.1", "6.D2.1"], extended: ["6.D1.MR1", "6.D2.MR1", "6.D2.MR2"] }
    },
    "Lớp 7": {
        A: { core: ["7.A1.1", "7.A1.2", "7.A2.1", "7.A2.2", "7.A3.1", "7.A3.2"], extended: ["7.A1.MR1", "7.A3.MR1", "7.A3.MR2"] },
        B: { core: ["7.B2.1", "7.B2.2", "7.B3.1"], extended: [] },
        C: { core: ["7.C4.1", "7.C5.1", "7.C5.2"], extended: ["7.C4.MR1", "7.C5.MR1"] },
        D: { core: ["7.D1.1", "7.D2.1"], extended: ["7.D1.MR1", "7.D2.MR1"] }
    },
    "Lớp 8": {
        A: { core: ["8.A1.1", "8.A1.2", "8.A2.1", "8.A2.2", "8.A3.1", "8.A3.2", "8.A3.3"], extended: ["8.A3.MR1", "8.A3.MR2"] },
        B: { core: ["8.B1.1", "8.B2.1", "8.B3.1"], extended: [] },
        C: { core: ["8.C1.1", "8.C5.1"], extended: ["8.C1.MR1", "8.C5.MR1"] },
        D: { core: ["8.D1.1", "8.D2.1"], extended: ["8.D1.MR1", "8.D2.MR1", "8.D2.MR2"] }
    },
    "Lớp 9": {
        A: { core: ["9.A1.1", "9.A2.1", "9.A2.2", "9.A3.1", "9.A3.2", "9.A3.3", "9.A3.4"], extended: [] },
        B: { core: ["9.B2.1", "9.B2.2", "9.B2.3", "9.B3.1", "9.B3.2"], extended: [] },
        C: { core: ["9.C2.1", "9.C4.1"], extended: ["9.C2.MR1", "9.C4.MR1", "9.C4.MR2"] },
        D: { core: ["9.D1.1", "9.D2.1"], extended: ["9.D1.MR1", "9.D2.MR1", "9.D2.MR2"] }
    },
    "Lớp 10": {
        A: { core: ["10.A1.1", "10.A1.2", "10.A2.1", "10.A3.1"], extended: ["10.A2.MR1"] },
        B: { core: ["10.B2.1", "10.B3.1"], extended: ["10.B2.MR1"] },
        C: { core: ["10.C2.1", "10.C2.2", "10.C2.3", "10.C3.1", "10.C3.2", "10.C3.3", "10.C4.1"], extended: ["10.C2.MR1", "10.C2.MR2", "10.C3.MR1", "10.C4.MR1"] },
        D: { core: ["10.D1.1", "10.D2.1", "10.D2.2"], extended: [] }
    },
    "Lớp 11": {
        A: { core: ["11.A1.1", "11.A1.2", "11.A2.1", "11.A2.2", "11.A3.1"], extended: ["11.A3.MR1"] },
        B: { core: ["11.B2.1"], extended: ["11.B3.MR1"] },
        C: { core: ["11.C2.1", "11.C2.2", "11.C3.1", "11.C3.2", "11.C5.1", "11.C5.2"], extended: ["11.C2.MR1", "11.C3.MR1", "11.C3.MR2", "11.C3.MR3", "11.C3.MR4", "11.C5.MR1", "11.C5.MR2"] },
        D: { core: ["11.D1.1", "11.D2.1"], extended: ["11.D2.MR1"] }
    },
    "Lớp 12": {
        A: { core: ["12.A1.1", "12.A1.2", "12.A1.3", "12.A2.1", "12.A3.1"], extended: ["12.A1.MR1", "12.A2.MR1"] },
        B: { core: ["12.B2.1", "12.B3.1"], extended: ["12.B1.MR1"] },
        C: { core: ["12.C2.1", "12.C3.1", "12.C3.2"], extended: ["12.C2.MR1", "12.C3.MR1", "12.C3.MR2", "12.C3.MR3", "12.C4.MR1", "12.C4.MR2"] },
        D: { core: ["12.D1.1", "12.D2.1"], extended: ["12.D1.MR1", "12.D2.MR1", "12.D2.MR2", "12.D2.MR3"] }
    }
};

export const AI_EDUCATION_STRANDS_QDD2422: AiEducationStrand[] = [
    {
        id: "strandA",
        codePrefix: "A",
        name: "Mạch A: Tư duy lấy con người làm trung tâm (Human-centred mindset)",
        title: "Tư duy lấy con người làm trung tâm (NLa)",
        desc: "A1. Tính chủ động của con người • A2. AI vì sự tiến bộ của con người • A3. Công dân trong kỉ nguyên AI. Khẳng định con người là chủ thể ra quyết định và chịu trách nhiệm.",
        focusTopics: [
            "A1: Tính chủ động của con người (AI là công cụ, không có cảm xúc như người)",
            "A2: AI vì sự tiến bộ của con người (lợi ích, giới hạn của AI)",
            "A3: Công dân trong kỉ nguyên AI (thích ứng, hợp tác cùng công nghệ)"
        ],
        sampleIndicators: {
            "Tiểu học": "3.A1.1; 4.A1.1; 4.A2.1; 5.A3.1",
            "THCS": "6.A1.1; 7.A2.1; 8.A3.1; 9.A3.2",
            "THPT": "10.A1.1; 11.A2.1; 12.A1.1"
        }
    },
    {
        id: "strandB",
        codePrefix: "B",
        name: "Mạch B: Đạo đức Trí tuệ nhân tạo (AI Ethics)",
        title: "Đạo đức Trí tuệ nhân tạo (NLb)",
        desc: "B1. Các khía cạnh đạo đức của AI • B2. Sử dụng AI an toàn và có trách nhiệm • B3. Nguyên tắc đạo đức và trách nhiệm xã hội (bảo vệ dữ liệu cá nhân, công bằng, trung thực).",
        focusTopics: [
            "B1: Các khía cạnh đạo đức của AI (công bằng, thiên kiến, bản quyền)",
            "B2: Sử dụng AI an toàn và có trách nhiệm (bảo vệ dữ liệu, kiểm chứng)",
            "B3: Nguyên tắc đạo đức và trách nhiệm xã hội (trung thực, tôn trọng người khác)"
        ],
        sampleIndicators: {
            "Tiểu học": "3.B2.1; 4.B2.1; 4.B2.2; 5.B1.1",
            "THCS": "6.B1.1; 7.B2.1; 8.B2.1; 9.B2.1",
            "THPT": "10.B2.1; 11.B2.1; 12.B2.1"
        }
    },
    {
        id: "strandC",
        codePrefix: "C",
        name: "Mạch C: Kỹ thuật và Ứng dụng AI (AI Techniques & Applications)",
        title: "Các kĩ thuật và ứng dụng AI (NLc)",
        desc: "C1. Đặc điểm chính của AI • C2. Ứng dụng AI trong học tập và cuộc sống • C3. Công nghệ AI • C4. Dữ liệu trong AI • C5. Kĩ thuật và thuật toán AI.",
        focusTopics: [
            "C1–C2: Đặc điểm và ứng dụng AI trong học tập, đời sống",
            "C3–C4: Công nghệ AI và vai trò của dữ liệu trong huấn luyện AI",
            "C5: Kĩ thuật và thuật toán AI cơ bản (phân loại, nhận dạng)"
        ],
        sampleIndicators: {
            "Tiểu học": "3.C4.1; 3.C5.1; 4.C2.1; 5.C5.1",
            "THCS": "6.C1.1; 6.C2.1; 7.C4.1; 8.C5.1; 9.C2.1",
            "THPT": "10.C2.1; 11.C3.1; 12.C2.1"
        }
    },
    {
        id: "strandD",
        codePrefix: "D",
        name: "Mạch D: Thiết kế và giải quyết vấn đề với AI (AI System Design)",
        title: "Thiết kế hệ thống AI (NLd)",
        desc: "D1. Nhận diện và hình thành giải pháp • D2. Cấu trúc và tương tác, cải tiến hệ thống AI phục vụ học tập và đời sống.",
        focusTopics: [
            "D1: Nhận diện vấn đề thực tiễn và hình thành ý tưởng giải pháp AI",
            "D2: Tương tác, thử nghiệm, phản hồi và cải tiến hệ thống AI đơn giản"
        ],
        sampleIndicators: {
            "Tiểu học": "3.D1.1; 4.D1.1; 4.D2.1; 5.D1.1",
            "THCS": "6.D1.1; 7.D1.1; 8.D2.1; 9.D1.1",
            "THPT": "10.D1.1; 11.D2.1; 12.D1.1"
        }
    }
];

export const AI_STAGES_BY_LEVEL: Record<string, { stageName: string; description: string; evaluationNote: string }> = {
    "Tiểu học": {
        stageName: "Cấp Tiểu học – Trải nghiệm trực quan (QĐ 2422 & CV 5588)",
        description: "Hình thành nhận thức ban đầu về AI qua trải nghiệm trực quan, không cần thiết bị hoặc trên thiết bị dùng chung có GV hướng dẫn; ưu tiên Mạch A & Mạch B khi lồng ghép môn học.",
        evaluationNote: "Không tăng YCCĐ môn học, không tổ chức bài kiểm tra hay đầu điểm riêng; đánh giá thường xuyên theo TT 27/2020/TT-BGDĐT; HS không tự tạo tài khoản cá nhân."
    },
    "THCS": {
        stageName: "Cấp THCS – Hiểu biết cơ bản & ứng dụng (QĐ 2422 & CV 5588)",
        description: "Học sinh hiểu nguyên lí cơ bản, khai thác công cụ AI tạo sản phẩm số và giải quyết vấn đề học tập; rèn tư duy phản biện, kiểm chứng thông tin và trách nhiệm công dân số.",
        evaluationNote: "Lồng ghép củng cố vào đánh giá quá trình và sản phẩm học tập; không phát sinh đầu điểm riêng; chú trọng trung thực học thuật và kiểm chứng thông tin."
    },
    "THPT": {
        stageName: "Cấp THPT – Khám phá kĩ thuật & định hướng nghề nghiệp (QĐ 2422 & CV 5588)",
        description: "Học sinh khám phá kĩ thuật, tối ưu tương tác, thực hiện dự án STEM/AI giải quyết bài toán môn học; đánh giá tác động xã hội và tuân thủ đạo đức AI.",
        evaluationNote: "Đánh giá thông qua báo cáo dự án, sản phẩm học tập số, kĩ năng phản biện giải pháp AI và tuân thủ đạo đức, pháp luật về dữ liệu."
    }
};

export const RECOMMENDED_AI_TOOLS: Record<string, { name: string; tag: string; desc: string }[]> = {
    "Tiểu học": [
        { name: "Teachable Machine", tag: "Máy học trực quan (QĐ 2422)", desc: "Huấn luyện mô hình phân loại hình ảnh/âm thanh trực quan trên máy GV, không cần tài khoản HS." },
        { name: "ML for Kids tích hợp Scratch", tag: "Lập trình AI (QĐ 2422)", desc: "Trải nghiệm huấn luyện phân loại dữ liệu đơn giản và ghép khối lệnh Scratch." },
        { name: "Quick, Draw! / AutoDraw", tag: "Nhận dạng hình vẽ", desc: "Trò chơi nhận diện nét vẽ trực quan giúp HS hiểu AI học từ mẫu dữ liệu." },
        { name: "Canva Magic Studio (Edu)", tag: "Minh họa sư phạm", desc: "GV thao tác trình chiếu tạo học liệu trực quan minh họa bài học." }
    ],
    "THCS": [
        { name: "Teachable Machine", tag: "Huấn luyện mô hình", desc: "Thực hành thu thập dữ liệu, huấn luyện và kiểm thử mô hình nhận dạng." },
        { name: "ML for Kids / Scratch AI", tag: "Lập trình AI", desc: "Tạo dự án nhận dạng văn bản, hình ảnh, âm thanh bằng khối lệnh." },
        { name: "Gemini / ChatGPT có định hướng", tag: "GenAI Ngôn ngữ", desc: "Tra cứu, tóm tắt và gợi ý ý tưởng học tập có kiểm chứng nguồn." },
        { name: "Phần mềm mô phỏng ảo / PhET", tag: "Thí nghiệm số", desc: "Mô phỏng hiện tượng tự nhiên và khoa học tương tác." }
    ],
    "THPT": [
        { name: "Google Colab / Python AI", tag: "STEM & Khoa học dữ liệu", desc: "Xử lý dữ liệu thực nghiệm và xây dựng mô hình dự đoán." },
        { name: "Teachable Machine / TensorFlow", tag: "Học máy", desc: "Huấn luyện, đánh giá độ chính xác và thảo luận thiên kiến dữ liệu." },
        { name: "Gemini / Claude / Copilot", tag: "Trợ lý nghiên cứu", desc: "Hỗ trợ lập dàn ý, phản biện luận điểm, phân tích số liệu có kiểm chứng." },
        { name: "Canva / Figma AI", tag: "Thiết kế sản phẩm", desc: "Thiết kế poster, infographic báo cáo dự án học tập." }
    ]
};

/* =====================================================================
   CĂN CỨ THÔNG TƯ SỐ 08/2024/TT-BGDĐT CỦA BỘ GIÁO DỤC VÀ ĐÀO TẠO
   HƯỚNG DẪN LỒNG GHÉP NỘI DUNG GIÁO DỤC QUỐC PHÒNG VÀ AN NINH
   TRONG TRƯỜNG TIỂU HỌC, TRUNG HỌC CƠ SỞ VÀ TRƯỜNG PHỔ THÔNG NHIỀU CẤP HỌC
   (Ban hành ngày 15/05/2024, có hiệu lực từ 01/07/2024)
   ===================================================================== */

export const QPAN_FOCUS_SUBJECTS_BY_LEVEL: Record<string, string[]> = {
    "Tiểu học": [
        "Tiếng Việt",
        "Tự nhiên và Xã hội",
        "Đạo đức",
        "Lịch sử và Địa lí",
        "Nghệ thuật (Âm nhạc, Mĩ thuật)",
        "Hoạt động trải nghiệm"
    ],
    "THCS": [
        "Ngữ văn",
        "Giáo dục công dân",
        "Lịch sử và Địa lí",
        "Nghệ thuật (Âm nhạc, Mĩ thuật)",
        "Nội dung giáo dục địa phương",
        "Hoạt động trải nghiệm, hướng nghiệp"
    ],
    "THPT": [
        "Giáo dục quốc phòng và an ninh (Chính khóa)",
        "Ngữ văn",
        "Lịch sử",
        "Địa lí",
        "Giáo dục kinh tế và pháp luật",
        "Hoạt động trải nghiệm, hướng nghiệp"
    ]
};

export const QPAN_THEMES_BY_GRADE: Record<string, { id: string; title: string; desc: string; focusCode: string }[]> = {
    "Lớp 1": [
        {
            id: "qpan_1_1",
            title: "Tình yêu quê hương, yêu hòa bình, yêu Tổ quốc Việt Nam XHCN",
            desc: "Bồi dưỡng cảm xúc yêu gia đình, quê hương, mái trường và niềm tự hào Tổ quốc Việt Nam.",
            focusCode: "QPAN 1.1"
        },
        {
            id: "qpan_1_2",
            title: "Hình ảnh Quân đội nhân dân và Công an nhân dân Việt Nam",
            desc: "Giới thiệu hình ảnh chú bộ đội, chiến sĩ công an canh giữ bình yên cho đất nước và nhân dân.",
            focusCode: "QPAN 1.2"
        },
        {
            id: "qpan_1_3",
            title: "Di tích lịch sử và danh lam thắng cảnh của địa phương",
            desc: "Khám phá các di tích lịch sử, địa chỉ đỏ và cảnh đẹp quê hương gần gũi với học sinh.",
            focusCode: "QPAN 1.3"
        }
    ],
    "Lớp 2": [
        {
            id: "qpan_2_1",
            title: "Tinh thần đoàn kết toàn dân tộc & Tấm gương các chiến sĩ cách mạng",
            desc: "Giáo dục về sự hy sinh to lớn của các chiến sĩ trong kháng chiến chống Pháp và chống Mỹ.",
            focusCode: "QPAN 2.1"
        },
        {
            id: "qpan_2_2",
            title: "Nhiệm vụ bảo vệ Tổ quốc & Giữ gìn trật tự an toàn xã hội của QĐND và CAND",
            desc: "Nhận biết công việc ngày đêm bảo vệ biên cương, vùng trời, vùng biển và trật tự phố phường của bộ đội, công an.",
            focusCode: "QPAN 2.2"
        },
        {
            id: "qpan_2_3",
            title: "Yêu thương, chia sẻ, giúp đỡ và bảo vệ nhau trong học tập, cuộc sống",
            desc: "Hình thành tinh thần tương thân tương ái, kỷ luật nề nếp và đoàn kết trong tập thể lớp học.",
            focusCode: "QPAN 2.3"
        }
    ],
    "Lớp 3": [
        {
            id: "qpan_3_1",
            title: "Truyền thống chống giặc ngoại xâm của dân tộc Việt Nam",
            desc: "Giới thiệu truyền thống đánh giặc kiên cường, bất khuất của ông cha qua các thời kỳ lịch sử.",
            focusCode: "QPAN 3.1"
        },
        {
            id: "qpan_3_2",
            title: "Tấm gương dũng cảm thiếu niên, nhi đồng & Bà Mẹ Việt Nam anh hùng",
            desc: "Noi gương anh Kim Đồng, chị Võ Thị Sáu, em Lê Văn Tám... và tri ân các Bà Mẹ VNAH trong sự nghiệp cứu nước.",
            focusCode: "QPAN 3.2"
        },
        {
            id: "qpan_3_3",
            title: "Học sinh tham gia bảo vệ môi trường địa phương và trường học",
            desc: "Nâng cao ý thức giữ gìn vệ sinh, trồng và bảo vệ cây xanh, không xả rác, phòng ngừa thiên tai.",
            focusCode: "QPAN 3.3"
        }
    ],
    "Lớp 4": [
        {
            id: "qpan_4_1",
            title: "Bản đồ hành chính Việt Nam & Chủ quyền Hoàng Sa, Trường Sa",
            desc: "Khẳng định chủ quyền không thể tách rời của Việt Nam đối với hai quần đảo Hoàng Sa và Trường Sa trên bản đồ.",
            focusCode: "QPAN 4.1"
        },
        {
            id: "qpan_4_2",
            title: "Bài hát, câu chuyện và hình ảnh về biển, đảo thiêng liêng của Tổ quốc",
            desc: "Tìm hiểu vẻ đẹp, tiềm năng và niềm tự hào biển đảo quê hương qua âm nhạc, thơ ca và hội họa.",
            focusCode: "QPAN 4.2"
        },
        {
            id: "qpan_4_3",
            title: "Ý thức chấp hành pháp luật về trật tự, an toàn giao thông",
            desc: "Tuân thủ đèn tín hiệu, đi bộ đúng phần đường, đội mũ bảo hiểm, phòng tránh tai nạn giao thông học đường.",
            focusCode: "QPAN 4.3"
        }
    ],
    "Lớp 5": [
        {
            id: "qpan_5_1",
            title: "Chủ quyền, quyền chủ quyền biển, đảo của Việt Nam",
            desc: "Hiểu biết về vùng biển, thềm lục địa, hải đảo thiêng liêng của đất nước và trách nhiệm bảo vệ toàn vẹn lãnh thổ.",
            focusCode: "QPAN 5.1"
        },
        {
            id: "qpan_5_2",
            title: "Khai thác tài nguyên, hải sản gắn với bảo đảm quốc phòng, an ninh biển",
            desc: "Ngư dân bám biển vươn khơi là những cột mốc sống khẳng định chủ quyền biển đảo của Tổ quốc.",
            focusCode: "QPAN 5.2"
        },
        {
            id: "qpan_5_3",
            title: "Tấm gương dũng cảm của cán bộ, chiến sĩ QĐND và CAND trong cứu hộ, cứu nạn",
            desc: "Hình ảnh bộ đội, công an quên mình phòng chống bão lũ, thiên tai, hỏa hoạn và cứu hộ nhân dân.",
            focusCode: "QPAN 5.3"
        }
    ],
    "Lớp 6": [
        {
            id: "qpan_6_1",
            title: "Lịch sử và truyền thống vẻ vang của Quân đội nhân dân & Công an nhân dân",
            desc: "Tìm hiểu quá trình xây dựng, chiến đấu và trưởng thành của lực lượng vũ trang nhân dân Việt Nam anh hùng.",
            focusCode: "QPAN 6.1"
        },
        {
            id: "qpan_6_2",
            title: "Địa danh lịch sử gắn với các cuộc kháng chiến chống giặc ngoại xâm",
            desc: "Tìm hiểu các chiến khu, căn cứ cách mạng, di tích lịch sử chiến thắng oanh liệt của quân và dân ta.",
            focusCode: "QPAN 6.2"
        },
        {
            id: "qpan_6_3",
            title: "Nghệ thuật quân sự mưu trí, sáng tạo của quân và dân ta trong đánh giặc",
            desc: "Chiến thuật chiến tranh nhân dân, lấy ít địch nhiều, lấy yếu thắng mạnh, mưu trí dũng cảm trong lịch sử.",
            focusCode: "QPAN 6.3"
        }
    ],
    "Lớp 7": [
        {
            id: "qpan_7_1",
            title: "Hoạt động, hình ảnh bảo vệ chủ quyền biển, đảo Việt Nam",
            desc: "Tìm hiểu đời sống, nhiệm vụ trực chiến bảo vệ chủ quyền của các chiến sĩ Hải quân, Cảnh sát biển, Kiểm ngư.",
            focusCode: "QPAN 7.1"
        },
        {
            id: "qpan_7_2",
            title: "Bảo vệ an toàn thông tin cá nhân khi tham gia mạng xã hội",
            desc: "Cảnh giác trước thông tin xấu độc, không chia sẻ dữ liệu nhạy cảm, phòng chống lừa đảo trên không gian mạng.",
            focusCode: "QPAN 7.2"
        },
        {
            id: "qpan_7_3",
            title: "Chính sách tự do tín ngưỡng, tôn giáo và đại đoàn kết toàn dân tộc",
            desc: "Tôn trọng quyền tự do tín ngưỡng, giữ gìn sự hòa hợp tôn giáo, không để kẻ xấu kích động chia rẽ dân tộc.",
            focusCode: "QPAN 7.3"
        }
    ],
    "Lớp 8": [
        {
            id: "qpan_8_1",
            title: "Lòng tự hào, tự tôn dân tộc và sức mạnh khối đại đoàn kết toàn dân",
            desc: "Phát huy truyền thống yêu nước, tự tôn dân tộc, chung sức đồng lòng vượt qua thử thách lịch sử.",
            focusCode: "QPAN 8.1"
        },
        {
            id: "qpan_8_2",
            title: "Cột mốc quốc giới & Nhiệm vụ bảo vệ chủ quyền lãnh thổ, biên giới quốc gia",
            desc: "Tìm hiểu hệ thống mốc quốc giới trên đất liền, đường biên giới và ý thức bảo vệ từng tấc đất quê hương.",
            focusCode: "QPAN 8.2"
        },
        {
            id: "qpan_8_3",
            title: "Tác hại của tệ nạn xã hội & Trách nhiệm phòng chống bạo lực học đường",
            desc: "Nói không với ma túy, cờ bạc, thuốc lá điện tử; xây dựng môi trường học đường văn minh, không bạo lực.",
            focusCode: "QPAN 8.3"
        }
    ],
    "Lớp 9": [
        {
            id: "qpan_9_1",
            title: "Hậu quả chiến tranh xâm lược & Khát vọng hòa bình của dân tộc Việt Nam",
            desc: "Khắc ghi mất mát hy sinh của các thế hệ đi trước, trân trọng nền độc lập, tự do và hòa bình hôm nay.",
            focusCode: "QPAN 9.1"
        },
        {
            id: "qpan_9_2",
            title: "Phát triển kinh tế, xã hội gắn chặt với củng cố quốc phòng, an ninh",
            desc: "Xây dựng đất nước giàu mạnh đi đôi với nâng cao tiềm lực quốc phòng, bảo vệ Tổ quốc từ sớm, từ xa.",
            focusCode: "QPAN 9.2"
        },
        {
            id: "qpan_9_3",
            title: "Bài ca truyền thống vẻ vang của lực lượng vũ trang nhân dân Việt Nam",
            desc: "Cảm thụ và lan tỏa tinh thần cách mạng qua các ca khúc bất hủ ca ngợi người lính và lực lượng công an.",
            focusCode: "QPAN 9.3"
        },
        {
            id: "qpan_9_4",
            title: "Trách nhiệm của học sinh trong sự nghiệp xây dựng và bảo vệ Tổ quốc",
            desc: "Chăm chỉ học tập, rèn luyện thể lực, gương mẫu chấp hành pháp luật, sẵn sàng cống hiến cho Tổ quốc.",
            focusCode: "QPAN 9.4"
        }
    ],
    "Lớp 10": [
        {
            id: "qpan_10_1",
            title: "Truyền thống đánh giặc giữ nước & Lực lượng vũ trang nhân dân",
            desc: "Nghệ thuật quân sự Việt Nam, tổ chức biên chế Quân đội nhân dân và Công an nhân dân.",
            focusCode: "QPAN 10.1"
        },
        {
            id: "qpan_10_2",
            title: "Bảo vệ an ninh quốc gia & Giữ gìn trật tự an toàn xã hội trên không gian mạng",
            desc: "Luật An ninh mạng, phòng ngừa tội phạm công nghệ cao và bảo vệ nền tảng tư tưởng.",
            focusCode: "QPAN 10.2"
        }
    ],
    "Lớp 11": [
        {
            id: "qpan_11_1",
            title: "Bảo vệ chủ quyền lãnh thổ, biên giới quốc gia và hải đảo",
            desc: "Luật Biển Việt Nam, Luật Biên phòng Việt Nam, xây dựng nền quốc phòng toàn dân vững mạnh.",
            focusCode: "QPAN 11.1"
        },
        {
            id: "qpan_11_2",
            title: "Phòng chống chiến lược 'Diễn biến hòa bình' và tệ nạn xã hội học đường",
            desc: "Nhận diện âm mưu chống phá, xây dựng bản lĩnh chính trị và lối sống lành mạnh cho thanh thiếu niên.",
            focusCode: "QPAN 11.2"
        }
    ],
    "Lớp 12": [
        {
            id: "qpan_12_1",
            title: "Nghĩa vụ quân sự & Trách nhiệm thanh niên xây dựng, bảo vệ Tổ quốc",
            desc: "Luật Nghĩa vụ quân sự, Luật Công an nhân dân, sẵn sàng nhập ngũ và cống hiến cho đất nước.",
            focusCode: "QPAN 12.1"
        },
        {
            id: "qpan_12_2",
            title: "Bảo vệ Tổ quốc từ sớm, từ xa trong kỷ nguyên chuyển đổi số",
            desc: "Nâng cao năng lực tự vệ, bảo vệ an ninh kinh tế, an ninh văn hóa và an ninh phi truyền thống.",
            focusCode: "QPAN 12.2"
        }
    ]
};

export const QPAN_METHODS_OPTIONS = [
    { name: "Kể chuyện lịch sử & Gương anh hùng liệt sĩ", icon: "📖", desc: "Giáo viên kể chuyện ngắn truyền cảm, dẫn chứng người thật việc thật." },
    { name: "Quan sát tranh ảnh, bản đồ chủ quyền & Video tư liệu", icon: "🗺️", desc: "Chiếu bản đồ Hoàng Sa - Trường Sa, hình ảnh chú bộ đội, phim tư liệu lịch sử." },
    { name: "Hát bài hát truyền thống & Tác phẩm nghệ thuật", icon: "🎵", desc: "Lồng ghép bài hát về biển đảo, người lính, quê hương đất nước." },
    { name: "Thảo luận nhóm & Liên hệ thực tế giữ gìn an ninh trật tự", icon: "🤝", desc: "Học sinh trao đổi về an toàn giao thông, phòng chống bạo lực, bảo vệ thông tin." },
    { name: "Trò chơi tìm hiểu & Trắc nghiệm kiến thức QP-AN", icon: "🎯", desc: "Trò chơi ô chữ, giải đố nhanh về di tích lịch sử và biên cương Tổ quốc." }
];

export const isEnglishSubject = (subject?: string): boolean => {
    if (!subject) return false;
    const s = subject.toLowerCase().trim();
    return (
        s.includes('tiếng anh') ||
        s.includes('tieng anh') ||
        s.includes('english') ||
        s.includes('ngoại ngữ 1') ||
        s.includes('ngoai ngu 1')
    );
};

export interface EnglishExamFormatOption {
    id: string;
    label: string;
    description: string;
    badge: string;
    icon: string;
    defaultDuration: number;
    distribution: {
        multipleChoice: { questionCount: number; percentage: number; score: number };
        trueFalse: { questionCount: number; percentage: number; score: number };
        shortAnswer: { questionCount: number; percentage: number; score: number };
        essay: { questionCount: number; percentage: number; score: number };
    };
    promptGuideline: string;
}

export const ENGLISH_EXAM_FORMATS: EnglishExamFormatOption[] = [
    {
        id: "four_skills",
        label: "Đề kiểm tra 4 kỹ năng (Listening, Language Focus, Reading, Writing)",
        badge: "Chuẩn 4 kỹ năng ELT",
        icon: "🎧",
        description: "Bao gồm Nghe hiểu (Listening + audio script), Ngữ âm & Ngữ pháp (Language Focus), Đọc hiểu (Reading), Viết (Writing).",
        defaultDuration: 45,
        distribution: {
            multipleChoice: { questionCount: 12, percentage: 40, score: 4.0 },
            trueFalse: { questionCount: 4, percentage: 20, score: 2.0 },
            shortAnswer: { questionCount: 4, percentage: 20, score: 2.0 },
            essay: { questionCount: 2, percentage: 20, score: 2.0 }
        },
        promptGuideline: `EXAM FORMAT: 4 SKILLS TEST (Listening, Language Focus, Reading, Writing).
The exam paper MUST be structured into clear sections:
- Section I: LISTENING (Provide audio transcript and listening comprehension questions: multiple choice or true/false).
- Section II: LANGUAGE FOCUS / PHONETICS & GRAMMAR (Pronunciation/stress, vocabulary, grammar and communicative phrases).
- Section III: READING COMPREHENSION (Reading passage with comprehension questions and true/false or short answers).
- Section IV: WRITING (Sentence rearrangement, sentence rewriting/transformation, or writing a short paragraph/email).`
    },
    {
        id: "standard_cv7991",
        label: "Đề định kỳ chuẩn CV 7991 / TT 27 (4 dạng câu hỏi chuẩn Bộ GD&ĐT)",
        badge: "Chuẩn Bộ GD&ĐT",
        icon: "📋",
        description: "Phân chia chuẩn xác 4 dạng: Trắc nghiệm (Multiple Choice), Đúng/Sai (True/False), Trả lời ngắn (Short Answer), Tự luận (Writing).",
        defaultDuration: 45,
        distribution: {
            multipleChoice: { questionCount: 8, percentage: 40, score: 4.0 },
            trueFalse: { questionCount: 2, percentage: 20, score: 2.0 },
            shortAnswer: { questionCount: 2, percentage: 20, score: 2.0 },
            essay: { questionCount: 1, percentage: 20, score: 2.0 }
        },
        promptGuideline: `EXAM FORMAT: REGULATORY FORMAT (Dispatch 7991/BGDĐT-GDTrH or Circular 27/2020/TT-BGDĐT).
Follow the strict distribution of:
- Multiple choice questions
- True/False questions (context-based reading or language facts)
- Short answer questions (fill in blanks, sentence completion)
- Essay / Writing questions (sentence building or short paragraph writing).`
    },
    {
        id: "objective_multiple_choice",
        label: "Đề 100% Trắc nghiệm khách quan (Chuẩn thi Tuyển sinh 10 & Tốt nghiệp THPT)",
        badge: "100% Trắc nghiệm",
        icon: "🎯",
        description: "100% câu hỏi trắc nghiệm A, B, C, D: Ngữ âm, Ngữ pháp, Từ vựng, Giao tiếp, Điền từ Cloze test, Đọc hiểu, Tìm lỗi sai.",
        defaultDuration: 50,
        distribution: {
            multipleChoice: { questionCount: 20, percentage: 100, score: 10.0 },
            trueFalse: { questionCount: 0, percentage: 0, score: 0 },
            shortAnswer: { questionCount: 0, percentage: 0, score: 0 },
            essay: { questionCount: 0, percentage: 0, score: 0 }
        },
        promptGuideline: `EXAM FORMAT: 100% OBJECTIVE MULTIPLE CHOICE (Test format for Grade 10 Entrance / National High School Exam).
All questions must be 4-option multiple choice (A, B, C, D) covering:
1. Phonetics (Pronunciation & Word Stress)
2. Grammar and Vocabulary in Context
3. Conversational Exchanges
4. Error Identification
5. Cloze Reading Passage
6. Reading Comprehension Passage
7. Sentence Transformation / Sentence Combination.`
    },
    {
        id: "midterm",
        label: "Đề kiểm tra Giữa học kỳ (Mid-term Assessment)",
        badge: "Giữa học kỳ",
        icon: "📅",
        description: "Đánh giá toàn diện kiến thức nửa đầu học kỳ bám sát các Unit trọng tâm của SGK Global Success.",
        defaultDuration: 45,
        distribution: {
            multipleChoice: { questionCount: 10, percentage: 50, score: 5.0 },
            trueFalse: { questionCount: 2, percentage: 20, score: 2.0 },
            shortAnswer: { questionCount: 2, percentage: 15, score: 1.5 },
            essay: { questionCount: 1, percentage: 15, score: 1.5 }
        },
        promptGuideline: `EXAM FORMAT: MID-TERM EXAM (KIỂM TRA GIỮA HỌC KỲ).
The exam evaluates core competencies covered in mid-term units of Global Success (Kết nối tri thức), testing vocabulary, grammar, reading comprehension, and communicative writing.`
    },
    {
        id: "final_term",
        label: "Đề kiểm tra Cuối học kỳ (End-of-term / Semester Exam)",
        badge: "Cuối học kỳ",
        icon: "🏆",
        description: "Tổng hợp kiến thức toàn bộ học kỳ, cân đối đầy đủ các mức độ nhận thức và kỹ năng ngôn ngữ.",
        defaultDuration: 45,
        distribution: {
            multipleChoice: { questionCount: 12, percentage: 50, score: 5.0 },
            trueFalse: { questionCount: 2, percentage: 20, score: 2.0 },
            shortAnswer: { questionCount: 2, percentage: 15, score: 1.5 },
            essay: { questionCount: 1, percentage: 15, score: 1.5 }
        },
        promptGuideline: `EXAM FORMAT: FINAL SEMESTER EXAM (KIỂM TRA CUỐI HỌC KỲ).
Comprehensive semester assessment across all units, balancing recognition, comprehension, and application levels with high pedagogical accuracy.`
    },
    {
        id: "quiz_15p",
        label: "Đề kiểm tra nhanh 15 phút (Regular Quiz / 15-minute Test)",
        badge: "Kiểm tra 15 phút",
        icon: "⏱️",
        description: "Kiểm tra nhanh từ vựng, ngữ pháp trọng tâm theo từng Unit hoặc bài học cụ thể.",
        defaultDuration: 15,
        distribution: {
            multipleChoice: { questionCount: 10, percentage: 100, score: 10.0 },
            trueFalse: { questionCount: 0, percentage: 0, score: 0 },
            shortAnswer: { questionCount: 0, percentage: 0, score: 0 },
            essay: { questionCount: 0, percentage: 0, score: 0 }
        },
        promptGuideline: `EXAM FORMAT: 15-MINUTE QUIZ (KIỂM TRA THƯỜNG XUYÊN 15 PHÚT).
Focused exclusively on target vocabulary and key sentence patterns of the designated lesson/unit. Fast, clear, and direct.`
    }
];

export interface EnglishSkillQuestionType {
    id: string;
    label: string;
    englishLabel: string;
    desc: string;
    example: string;
    icon: string;
}

export interface EnglishSkillCategory {
    id: 'listening' | 'speaking' | 'reading' | 'writing' | 'languageFocus';
    title: string;
    englishTitle: string;
    icon: string;
    color: string;
    types: EnglishSkillQuestionType[];
}

export const ENGLISH_SKILL_CATEGORIES: EnglishSkillCategory[] = [
    {
        id: 'listening',
        title: 'Kỹ năng Nghe (Listening)',
        englishTitle: 'Section: Listening Comprehension',
        icon: '🎧',
        color: 'sky',
        types: [
            {
                id: 'listen_gap_fill',
                label: 'Nghe điền từ / số vào chỗ trống',
                englishLabel: 'Listen and fill in the blanks / missing words / numbers',
                desc: 'Học sinh nghe mẩu tin/hội thoại và điền 1-2 từ hoặc số còn thiếu vào chỗ trống / bảng thông tin.',
                example: 'VD: Listen and complete the sentences with ONE word or number.',
                icon: '✏️'
            },
            {
                id: 'listen_mcq',
                label: 'Nghe chọn đáp án trắc nghiệm A, B, C, D',
                englishLabel: 'Listen and choose the correct answer (A, B, C, or D)',
                desc: 'Học sinh nghe và chọn đáp án chính xác nhất giữa 3-4 phương án.',
                example: 'VD: Listen to the conversation and choose the correct answer A, B, or C.',
                icon: '🔘'
            },
            {
                id: 'listen_true_false',
                label: 'Nghe xác định Đúng (True) / Sai (False)',
                englishLabel: 'Listen and decide True (T) or False (F)',
                desc: 'Học sinh nghe văn bản và đánh dấu T (True) hoặc F (False) cho mỗi câu khẳng định.',
                example: 'VD: Listen to the audio and tick (✓) True or False for each statement.',
                icon: '⚖️'
            },
            {
                id: 'listen_matching',
                label: 'Nghe nối thông tin / ghép tranh ảnh',
                englishLabel: 'Listen and match speakers / pictures with statements',
                desc: 'Nghe và ghép nối người nói với sở thích, nghề nghiệp, địa điểm hoặc tranh vẽ tương ứng.',
                example: 'VD: Listen and match each person with their favorite activity.',
                icon: '🔗'
            },
            {
                id: 'listen_numbering',
                label: 'Nghe đánh số thứ tự diễn biến tranh',
                englishLabel: 'Listen and number the pictures in order (1, 2, 3...)',
                desc: 'Học sinh nghe bài khóa và đánh số thứ tự từ 1 đến 4/5 theo đúng trình tự các sự việc diễn ra.',
                example: 'VD: Listen and number the pictures from 1 to 4.',
                icon: '🔢'
            }
        ]
    },
    {
        id: 'speaking',
        title: 'Kỹ năng Nói (Speaking - Tùy chọn)',
        englishTitle: 'Section: Speaking Skills',
        icon: '🗣️',
        color: 'amber',
        types: [
            {
                id: 'speak_qa',
                label: 'Hỏi đáp phỏng vấn trực tiếp (Interactive Q&A)',
                englishLabel: 'Interactive Interview & Personal Questions',
                desc: 'Giáo viên hoặc bạn học hỏi 3-5 câu hỏi giao tiếp theo chủ đề, học sinh trả lời bằng tiếng Anh.',
                example: 'VD: Teacher asks 3 personal questions about daily routines/hobbies.',
                icon: '💬'
            },
            {
                id: 'speak_topic_picture',
                label: 'Thuyết trình theo chủ đề hoặc Miêu tả tranh',
                englishLabel: 'Topic Presentation / Describe a Picture',
                desc: 'Học sinh nói 1-2 phút giới thiệu về một chủ đề bài học hoặc miêu tả các chi tiết trong tranh.',
                example: 'VD: Describe the picture / Talk about your favorite school subject (1-2 mins).',
                icon: '🖼️'
            },
            {
                id: 'speak_roleplay',
                label: 'Đóng vai xử lý tình huống giao tiếp',
                englishLabel: 'Role-play Situational Dialogue',
                desc: 'Học sinh làm việc theo cặp đóng vai trong tình huống thực tế (mua sắm, hỏi đường, đặt món...).',
                example: 'VD: Role-play: At the restaurant / Asking for directions.',
                icon: '🎭'
            },
            {
                id: 'speak_read_aloud',
                label: 'Đọc to kiểm tra phát âm, trọng âm & ngữ điệu',
                englishLabel: 'Read Aloud & Pronunciation Assessment',
                desc: 'Học sinh đọc to một đoạn văn ngắn 30-50 từ để chấm điểm độ trôi chảy, phát âm đuôi -s/ed và ngữ điệu.',
                example: 'VD: Read aloud the short paragraph with correct intonation and liaison.',
                icon: '📢'
            }
        ]
    },
    {
        id: 'reading',
        title: 'Kỹ năng Đọc hiểu (Reading)',
        englishTitle: 'Section: Reading Comprehension',
        icon: '📖',
        color: 'emerald',
        types: [
            {
                id: 'read_mcq',
                label: 'Đọc chọn đáp án trắc nghiệm A, B, C, D',
                englishLabel: 'Read passage and choose the correct answer (A, B, C, or D)',
                desc: 'Đọc đoạn văn 100-200 từ và trả lời các câu hỏi đọc hiểu chọn đáp án đúng.',
                example: 'VD: Read the text and choose the best answer A, B, C or D.',
                icon: '🔘'
            },
            {
                id: 'read_cloze',
                label: 'Đọc điền từ vào chỗ trống (Cloze test)',
                englishLabel: 'Read and fill in the blanks / Cloze test with word bank',
                desc: 'Đọc đoạn văn có các chỗ trống và chọn/điền từ thích hợp từ ô từ cho trước.',
                example: 'VD: Read the passage and choose the correct word from the box to fill in each blank.',
                icon: '🧩'
            },
            {
                id: 'read_true_false',
                label: 'Đọc xác định Đúng (True) / Sai (False)',
                englishLabel: 'Read and decide True (T) or False (F)',
                desc: 'Đọc đoạn văn bản và đánh giá các câu phát biểu là Đúng (T) hay Sai (F).',
                example: 'VD: Read the text and write T (True) or F (False) for each sentence.',
                icon: '✅'
            },
            {
                id: 'read_matching',
                label: 'Đọc nối tiêu đề đoạn / nối vế câu',
                englishLabel: 'Read and match headings / sentence halves',
                desc: 'Nối các tiêu đề với từng đoạn văn tương ứng, hoặc nối vế câu bắt đầu với vế kết thúc.',
                example: 'VD: Match each heading (A-D) with the corresponding paragraph (1-4).',
                icon: '↔️'
            },
            {
                id: 'read_qa',
                label: 'Đọc trả lời câu hỏi trực tiếp (Direct Q&A)',
                englishLabel: 'Read and answer the comprehension questions',
                desc: 'Đọc văn bản và viết câu trả lời ngắn bằng tiếng Anh dựa trên dữ kiện trong bài.',
                example: 'VD: Read the passage and answer the questions in full sentences.',
                icon: '📝'
            }
        ]
    },
    {
        id: 'writing',
        title: 'Kỹ năng Viết (Writing)',
        englishTitle: 'Section: Writing',
        icon: '✍️',
        color: 'purple',
        types: [
            {
                id: 'write_rewrite',
                label: 'Viết lại câu không đổi nghĩa (Sentence rewriting)',
                englishLabel: 'Rewrite sentences keeping the same meaning',
                desc: 'Viết lại câu thứ hai bắt đầu bằng từ gợi ý sao cho nghĩa tương đương với câu gốc.',
                example: 'VD: Rewrite the sentence so that it means the same as the first one.',
                icon: '🔄'
            },
            {
                id: 'write_reorder',
                label: 'Sắp xếp từ xáo trộn thành câu hoàn chỉnh',
                englishLabel: 'Reorder words to make meaningful sentences',
                desc: 'Sắp xếp các từ/cụm từ bị xáo trộn vị trí thành một câu tiếng Anh đúng ngữ pháp.',
                example: 'VD: Reorder the given words to make complete sentences.',
                icon: '🔀'
            },
            {
                id: 'write_gap_fill',
                label: 'Cho dạng đúng của từ / Chia động từ (Word form)',
                englishLabel: 'Sentence completion / Correct form of the words in brackets',
                desc: 'Điền dạng đúng của từ trong ngoặc (danh từ, tính từ, thì động từ) để hoàn chỉnh câu.',
                example: 'VD: Supply the correct form of the word in brackets to complete each sentence.',
                icon: '🔤'
            },
            {
                id: 'write_paragraph',
                label: 'Viết đoạn văn / email ngắn 40 - 100 từ',
                englishLabel: 'Write a short paragraph / email / postcard based on prompts',
                desc: 'Viết một đoạn văn ngắn hoặc email theo câu hỏi gợi ý và số từ quy định.',
                example: 'VD: Write a short email (40-60 words) to your friend telling about your weekend.',
                icon: '📄'
            },
            {
                id: 'write_error_correction',
                label: 'Tìm và sửa lỗi sai trong câu (Error correction)',
                englishLabel: 'Find and correct the mistake in each sentence',
                desc: 'Tìm một lỗi sai về ngữ pháp, từ vựng hoặc chính tả trong câu và viết lại phần sửa đúng.',
                example: 'VD: Each sentence has ONE mistake. Find and correct it.',
                icon: '🔍'
            }
        ]
    },
    {
        id: 'languageFocus',
        title: 'Ngữ âm, Từ vựng & Ngữ pháp (Language Focus)',
        englishTitle: 'Section: Language Focus (Phonetics, Vocabulary & Grammar)',
        icon: '🔤',
        color: 'rose',
        types: [
            {
                id: 'lang_phonetics',
                label: 'Phát âm & Trọng âm (Pronunciation & Stress)',
                englishLabel: 'Phonetics: Pronunciation (-s/es, -ed, vowels) & Word Stress',
                desc: 'Chọn từ có phần gạch chân phát âm khác các từ còn lại, hoặc chọn từ có trọng âm chính khác.',
                example: 'VD: Choose the word whose underlined part is pronounced differently from the others.',
                icon: '🎙️'
            },
            {
                id: 'lang_vocab_grammar',
                label: 'Trắc nghiệm từ vựng & ngữ pháp trọng tâm',
                englishLabel: 'Vocabulary and Grammar MCQ in context',
                desc: 'Các câu hỏi trắc nghiệm hoàn thành câu kiểm tra từ vựng SGK Global Success và cấu trúc ngữ pháp.',
                example: 'VD: Choose the best option A, B, C or D to complete each sentence.',
                icon: '💡'
            },
            {
                id: 'lang_communication',
                label: 'Tình huống giao tiếp hàng ngày (Communication)',
                englishLabel: 'Everyday Conversational & Functional Exchanges',
                desc: 'Chọn câu đáp lại tự nhiên, lịch sự và phù hợp nhất trong các tình huống giao tiếp thường ngày.',
                example: 'VD: Choose the most suitable response to complete each exchange.',
                icon: '🤝'
            }
        ]
    }
];

export const DEFAULT_ENGLISH_SKILLS_CONFIG = {
    listeningTypes: ['listen_gap_fill', 'listen_mcq'],
    speakingTypes: [] as string[],
    readingTypes: ['read_mcq', 'read_cloze', 'read_true_false'],
    writingTypes: ['write_rewrite', 'write_reorder', 'write_paragraph'],
    languageFocusTypes: ['lang_phonetics', 'lang_vocab_grammar'],
    includeSpeaking: false,
};

export const ENGLISH_SKILL_PRESETS = [
    {
        id: 'full_variety',
        label: 'Đa dạng tối đa các dạng bài (Đầy đủ nghe điền từ + trắc nghiệm ABC, đọc cloze, viết câu)',
        badge: 'Đa dạng cao nhất',
        icon: '🌟',
        config: {
            listeningTypes: ['listen_gap_fill', 'listen_mcq', 'listen_true_false', 'listen_matching'],
            speakingTypes: [] as string[],
            readingTypes: ['read_mcq', 'read_cloze', 'read_true_false', 'read_qa'],
            writingTypes: ['write_rewrite', 'write_reorder', 'write_paragraph', 'write_gap_fill'],
            languageFocusTypes: ['lang_phonetics', 'lang_vocab_grammar', 'lang_communication'],
            includeSpeaking: false,
        }
    },
    {
        id: 'primary_standard',
        label: 'Chuẩn Tiểu học Lớp 3, 4, 5 (Global Success: Nghe điền từ/chọn tranh, Đọc điền từ/Đúng-Sai, Sắp xếp câu)',
        badge: 'Tiểu học',
        icon: '🎒',
        config: {
            listeningTypes: ['listen_gap_fill', 'listen_mcq', 'listen_numbering'],
            speakingTypes: ['speak_qa'],
            readingTypes: ['read_cloze', 'read_true_false', 'read_matching'],
            writingTypes: ['write_reorder', 'write_gap_fill'],
            languageFocusTypes: ['lang_phonetics', 'lang_vocab_grammar'],
            includeSpeaking: false,
        }
    },
    {
        id: 'secondary_standard',
        label: 'Chuẩn THCS Lớp 6 - 9 (Nghe ABC + điền từ, Đọc cloze + đọc hiểu, Viết lại câu + đoạn văn)',
        badge: 'THCS',
        icon: '📚',
        config: {
            listeningTypes: ['listen_mcq', 'listen_gap_fill', 'listen_true_false'],
            speakingTypes: [] as string[],
            readingTypes: ['read_mcq', 'read_cloze', 'read_true_false'],
            writingTypes: ['write_rewrite', 'write_reorder', 'write_paragraph'],
            languageFocusTypes: ['lang_phonetics', 'lang_vocab_grammar', 'lang_communication'],
            includeSpeaking: false,
        }
    },
    {
        id: 'highschool_standard',
        label: 'Chuẩn THPT Lớp 10 - 12 (Trọng âm, Ngữ âm, Cloze test, Đọc hiểu sâu, Viết chuyển đổi câu)',
        badge: 'THPT',
        icon: '🎓',
        config: {
            listeningTypes: ['listen_mcq', 'listen_gap_fill'],
            speakingTypes: [] as string[],
            readingTypes: ['read_mcq', 'read_cloze', 'read_matching'],
            writingTypes: ['write_rewrite', 'write_paragraph', 'write_error_correction'],
            languageFocusTypes: ['lang_phonetics', 'lang_vocab_grammar', 'lang_communication'],
            includeSpeaking: false,
        }
    },
    {
        id: 'with_speaking',
        label: 'Đề 4 kỹ năng có Phần thi Nói (Listening, Speaking, Reading, Writing)',
        badge: 'Có thi Nói',
        icon: '🎙️',
        config: {
            listeningTypes: ['listen_gap_fill', 'listen_mcq'],
            speakingTypes: ['speak_qa', 'speak_topic_picture', 'speak_roleplay'],
            readingTypes: ['read_mcq', 'read_cloze'],
            writingTypes: ['write_rewrite', 'write_paragraph'],
            languageFocusTypes: ['lang_phonetics', 'lang_vocab_grammar'],
            includeSpeaking: true,
        }
    }
];


