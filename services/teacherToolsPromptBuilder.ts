/**
 * Bộ xây dựng Prompt chuẩn Bộ GD&ĐT cho các công cụ giáo viên mở rộng của EduAI:
 * - Phiếu học tập phân hóa 3 mức độ (Worksheet A4)
 * - Rubric & Bảng kiểm đánh giá (TT 27 / TT 22)
 * - Bài học STEM & Hoạt động trải nghiệm (CV 3089 / CV 909)
 * - Bộ câu hỏi Trò chơi tương tác trên lớp (JSON)
 * - Nhận xét học bạ / Sổ liên lạc hàng loạt (TT 27 / TT 22 - JSON)
 * - Phân tích phổ điểm & Kế hoạch phụ đạo - bồi dưỡng
 * - Kế hoạch dạy học môn học (Phụ lục 1 & 3 - CV 5512 / KHGD Tiểu học)
 * - Sáng kiến kinh nghiệm (SKKN) & Báo cáo biện pháp
 * - Kịch bản Sinh hoạt lớp / HĐTN / Họp phụ huynh
 * - Cải tiến Giáo án / Đề cũ từ Word/PDF (chèn đúng mã NLS TT 02/CV 3456, ATM CV 6206, AI QĐ 2422, GDQP-AN TT 08/2024)
 * - Chỉnh sửa từng phần nhanh (Inline AI Edit)
 */

export type TeacherToolType =
  | 'worksheet'
  | 'rubric'
  | 'stem'
  | 'quiz_game'
  | 'report_comments'
  | 'grade_analysis'
  | 'curriculum_plan'
  | 'skkn'
  | 'class_script'
  | 'upgrade_doc';

export interface TeacherToolRequest {
  toolType: TeacherToolType;
  payload: Record<string, any>;
}

export interface BuiltToolPrompt {
  prompt: string;
  systemInstruction: string;
  responseMimeType?: string;
}

const MATH_RULE = `
QUY TẮC CÔNG THỨC TOÁN HỌC:
- Mọi công thức toán học, phân số, lũy thừa, căn thức phải viết bằng LaTeX chuẩn đặt trong cặp dấu $...$ (inline) hoặc $$...$$ (khối). Ví dụ: $\\frac{3}{4}$, $x^2 + 2x + 1 = 0$, $\\sqrt{16} = 4$. Không dùng cú pháp rác.`;

export function buildTeacherToolPrompt(req: TeacherToolRequest): BuiltToolPrompt {
  const p = req.payload || {};

  switch (req.toolType) {
    case 'worksheet': {
      const subject = p.subject || 'Toán';
      const grade = p.grade || 'Lớp 5';
      const lessonName = p.lessonName || 'Bài học';
      const worksheetType = p.worksheetType || 'Cá nhân & Nhóm';
      const sourceContext = p.lessonPlanContent
        ? `\nNỘI DUNG KẾ HOẠCH BÀI DẠY GỐC ĐỂ BÁM SÁT:\n${String(p.lessonPlanContent).slice(0, 8000)}`
        : '';
      const extra = p.extraRequirements ? `\nYêu cầu bổ sung của GV: ${p.extraRequirements}` : '';

      return {
        systemInstruction: `Bạn là chuyên gia sư phạm Việt Nam chuyên thiết kế Phiếu học tập (Worksheet) chuẩn CT GDPT 2018, trình bày khoa học, rõ ràng, sẵn sàng in trên khổ giấy A4 cho học sinh làm trực tiếp.${MATH_RULE}`,
        prompt: `Hãy thiết kế **PHIẾU HỌC TẬP PHÂN HÓA 3 MỨC ĐỘ** cho:
- Môn học: ${subject} | Khối lớp: ${grade}
- Tên bài học / Chủ đề: ${lessonName}
- Hình thức: ${worksheetType}${extra}${sourceContext}

YÊU CẦU CẤU TRÚC CHUẨN IN A4:
1. **Phần hành chính đầu phiếu:** Trường / Lớp / Họ và tên HS / Nhóm / Ngày... tháng... năm...
2. **Mục tiêu phiếu học tập** (2–3 gạch đầu dòng ngắn gọn, thân thiện với học sinh).
3. **MỨC ĐỘ 1 – CƠ BẢN (Nhận biết – Thông hiểu):** 2–3 bài tập nền tảng (điền khuyết, nối cột, trắc nghiệm nhanh hoặc tính toán cơ bản), có sẵn dòng chấm \`........................................................................\` hoặc bảng kẻ ô trống để HS viết trực tiếp.
4. **MỨC ĐỘ 2 – KHÁ (Vận dụng cơ bản):** 2 bài tập giải quyết vấn đề, phân tích tình huống hoặc thảo luận nhóm, kèm khung trống để trình bày bài làm.
5. **MỨC ĐỘ 3 – VẬN DỤNG & MỞ RỘNG (Thử thách sáng tạo):** 1–2 câu hỏi gắn thực tế đời sống hoặc tư duy phản biện, kèm khung trả lời.
6. **Góc tự đánh giá của học sinh** (Bảng tick nhỏ: Em tự tin làm tốt / Em cần xem lại / Điều em thích nhất).
7. **PHẦN DÀNH CHO GIÁO VIÊN – ĐÁP ÁN & GỢI Ý CHẤM NHANH** (tách riêng rõ ràng ở cuối để GV dễ cắt bỏ khi in).

Trình bày bằng Markdown sạch đẹp, có bảng biểu rõ ràng, không viết lời mở đầu thừa.`,
      };
    }

    case 'rubric': {
      const subject = p.subject || 'Toán';
      const grade = p.grade || 'Lớp 5';
      const activityName = p.activityName || 'Thuyết trình nhóm';
      const rubricMode = p.rubricMode || 'Rubric đánh giá sản phẩm / thuyết trình';
      const scaleType = p.scaleType || '4 mức độ (Xuất sắc – Tốt – Đạt – Cần cố gắng)';
      const criteriaHint = p.criteriaHint ? `\nTiêu chí GV mong muốn: ${p.criteriaHint}` : '';

      return {
        systemInstruction: `Bạn là chuyên gia kiểm tra đánh giá giáo dục theo Thông tư 27/2020/TT-BGDĐT (Tiểu học) và Thông tư 22/2021/TT-BGDĐT (THCS/THPT). Luôn xây dựng Rubric và Bảng kiểm định lượng rõ ràng, hành vi quan sát được, dễ áp dụng ngay trên lớp.${MATH_RULE}`,
        prompt: `Hãy thiết kế bộ công cụ đánh giá chuẩn sư phạm:
- Loại công cụ: ${rubricMode}
- Môn học / Hoạt động: ${subject} – ${grade}
- Tên nhiệm vụ / Sản phẩm đánh giá: ${activityName}
- Thang đánh giá: ${scaleType}${criteriaHint}

YÊU CẦU CẤU TRÚC ĐẦU RA:
1. **Thông tin nhiệm vụ đánh giá** (Mục tiêu, đối tượng đánh giá, thời lượng).
2. **BẢNG RUBRIC ĐÁNH GIÁ CHI TIẾT** (dạng bảng Markdown rõ cột: STT | Tiêu chí đánh giá | Trọng số/Điểm tối đa | Các mức độ mô tả cụ thể hành vi đo được từ cao xuống thấp). Đảm bảo tổng điểm = 10 điểm (hoặc 100%).
3. **BẢNG KIỂM (CHECKLIST) ĐÁNH GIÁ NHANH** (Cột: STT | Minh chứng / Hành vi cần đạt | Đạt (Có) | Chưa đạt (Không) | Ghi chú) để GV tích nhanh trên lớp.
4. **PHIẾU ĐÁNH GIÁ ĐỒNG ĐẲNG / TỰ ĐÁNH GIÁ DÀNH CHO HỌC SINH** (ngắn gọn, ngôn ngữ phù hợp lứa tuổi ${grade}).
5. **Hướng dẫn quy đổi điểm & Gợi ý phản hồi khích lệ học sinh** theo tinh thần TT 27 / TT 22.`,
      };
    }

    case 'stem': {
      const schoolLevel = p.schoolLevel || 'Tiểu học';
      const grade = p.grade || 'Lớp 5';
      const mainSubject = p.mainSubject || 'Khoa học';
      const topic = p.topic || 'Chế tạo mô hình lọc nước mini';
      const periods = p.periods || 2;
      const budgetNote = p.budgetNote || 'Vật liệu tái chế, giá rẻ, dễ tìm tại địa phương';
      const circular =
        schoolLevel === 'Tiểu học'
          ? 'Công văn 909/BGDĐT-GDTH (hướng dẫn tổ chức hoạt động giáo dục STEM cấp Tiểu học)'
          : 'Công văn 3089/BGDĐT-GDTrH (hướng dẫn triển khai giáo dục STEM trong giáo dục trung học)';

      return {
        systemInstruction: `Bạn là chuyên gia thiết kế Giáo dục STEM theo ${circular} và CT GDPT 2018. Bài dạy phải thực tế, an toàn, tận dụng vật liệu dễ kiếm và bám sát tiến trình 5E / Quy trình thiết kế kỹ thuật 5 bước.${MATH_RULE}`,
        prompt: `Hãy thiết kế **KẾ HOẠCH BÀI HỌC STEM** đầy đủ, khả thi trên lớp:
- Cấp học: ${schoolLevel} | Khối lớp: ${grade}
- Môn học chủ đạo: ${mainSubject}
- Chủ đề / Tên bài học STEM: ${topic}
- Thời lượng: ${periods} tiết
- Yêu cầu vật liệu: ${budgetNote}

YÊU CẦU CẤU TRÚC CHUẨN ${circular}:
1. **TÊN CHỦ ĐỀ STEM & BỐI CẢNH THỰC TIỄN** (tình huống gợi mở hấp dẫn học sinh).
2. **TÍCH HỢP LIÊN MÔN S – T – E – M** (bảng rõ 4 thành tố: Khoa học – Công nghệ – Kỹ thuật – Toán học).
3. **YÊU CẦU CẦN ĐẠT** (Kiến thức nền, Năng lực đặc thù, Năng lực chung, Phẩm chất).
4. **DANH MỤC VẬT LIỆU & DỤNG CỤ (Dễ tìm – Tiết kiệm)** (Bảng: STT | Vật liệu/Dụng cụ | Số lượng/nhóm | Lưu ý an toàn).
5. **TIẾN TRÌNH TỔ CHỨC DẠY HỌC (5 HOẠT ĐỘNG THEO QUY TRÌNH 5E / THIẾT KẾ KỸ THUẬT):**
   - Hoạt động 1: Xác định vấn đề (Engage)
   - Hoạt động 2: Nghiên cứu kiến thức nền và đề xuất giải pháp (Explore & Explain)
   - Hoạt động 3: Lựa chọn giải pháp, vẽ bản thiết kế (Design)
   - Hoạt động 4: Chế tạo mẫu, thử nghiệm và đánh giá (Elaborate / Create & Test)
   - Hoạt động 5: Chia sẻ, thảo luận và điều chỉnh sản phẩm (Evaluate)
   (Mỗi hoạt động nêu rõ Mục tiêu, Nội dung, Sản phẩm, Tổ chức thực hiện).
6. **PHIẾU ĐÁNH GIÁ SẢN PHẨM STEM (RUBRIC)** dạng bảng tiêu chí định lượng cụ thể.`,
      };
    }

    case 'quiz_game': {
      const subject = p.subject || 'Toán';
      const grade = p.grade || 'Lớp 5';
      const topic = p.topic || 'Ôn tập kiến thức bài học';
      const count = Math.min(Math.max(Number(p.count) || 10, 4), 20);
      const sourceText = p.sourceText ? `\nNGUỒN NỘI DUNG BÁM SÁT:\n${String(p.sourceText).slice(0, 7000)}` : '';

      return {
        systemInstruction: `Bạn là chuyên gia thiết kế trò chơi học tập tương tác cho giáo viên Việt Nam. Bạn CHỈ trả về JSON hợp lệ tuyệt đối (không markdown fence thừa ngoài JSON). Các câu hỏi phải chính xác kiến thức, ngắn gọn dễ đọc trên máy chiếu lớp học.`,
        responseMimeType: 'application/json',
        prompt: `Hãy tạo bộ ${count} câu hỏi cho Trò chơi tương tác trên lớp:
- Môn: ${subject} | Khối: ${grade} | Chủ đề: ${topic}${sourceText}

Trả về JSON theo đúng lược đồ sau:
{
  "title": "Tên trò chơi hấp dẫn",
  "subject": "${subject}",
  "grade": "${grade}",
  "questions": [
    {
      "id": "q1",
      "question": "Nội dung câu hỏi ngắn gọn, rõ ràng (không quá 180 ký tự)",
      "options": ["Phương án A", "Phương án B", "Phương án C", "Phương án D"],
      "correctIndex": 0,
      "isTrueFalseStatement": "Phát biểu Đúng hoặc Sai ngắn gọn liên quan đến câu hỏi này (dùng cho chế độ Đúng/Sai tốc độ)",
      "isTrueAnswer": true,
      "explanation": "Giải thích ngắn gọn 1 câu để GV chốt kiến thức trên lớp",
      "points": 100
    }
  ]
}
Đảm bảo đúng ${count} phần tử trong mảng "questions", correctIndex từ 0 đến 3 phân bổ đều, "isTrueAnswer" cân bằng giữa true và false, và kiến thức chính xác 100%.`,
      };
    }

    case 'report_comments': {
      const schoolLevel = p.schoolLevel || 'Tiểu học';
      const grade = p.grade || 'Lớp 5';
      const subject = p.subject || 'Toán';
      const period = p.period || 'Cuối học kì I';
      const style = p.style || 'Ấm áp, khích lệ, chuẩn Thông tư 27 / Thông tư 22, không rập khuôn';
      const students = Array.isArray(p.students) ? p.students.slice(0, 60) : [];

      return {
        systemInstruction: `Bạn là giáo viên giàu kinh nghiệm viết nhận xét học bạ và sổ liên lạc điện tử (VNEDU / SMAS) chuẩn Thông tư 27/2020/TT-BGDĐT (Tiểu học) và Thông tư 22/2021/TT-BGDĐT (THCS/THPT).
QUY TẮC VÀNG:
- Mỗi học sinh PHẢI có câu chữ riêng biệt, tự nhiên, tránh lặp lại mẫu câu giống hệt nhau giữa các em.
- Không dùng từ ngữ chê bai nặng nề hay gây tổn thương; luôn ghi nhận ưu điểm trước rồi mới góp ý nhẹ nhàng hướng rèn luyện cụ thể.
- Độ dài mỗi lời nhận xét: 1–2 câu ngắn gọn (khoảng 18–40 từ) để vừa khít ô nhận xét VNEDU/SMAS.
- CHỈ trả về JSON hợp lệ.`,
        responseMimeType: 'application/json',
        prompt: `Hãy viết lời nhận xét học bạ / sổ liên lạc cho danh sách ${students.length} học sinh sau:
- Cấp học: ${schoolLevel} | Khối: ${grade} | Môn/Nội dung: ${subject} | Kỳ đánh giá: ${period}
- Phong cách: ${style}

DANH SÁCH HỌC SINH:
${JSON.stringify(students, null, 2)}

Trả về JSON theo đúng định dạng:
{
  "comments": [
    {
      "id": "giữ nguyên id học sinh từ đầu vào",
      "name": "giữ nguyên họ tên học sinh",
      "level": "giữ nguyên mức độ (Tốt / Hoàn thành / Chưa hoàn thành hoặc Giỏi / Khá / Đạt / Chưa đạt)",
      "comment": "Lời nhận xét súc tích, cá nhân hóa, không trùng lặp"
    }
  ]
}`,
      };
    }

    case 'grade_analysis': {
      const schoolLevel = p.schoolLevel || 'THCS';
      const grade = p.grade || 'Lớp 7';
      const subject = p.subject || 'Toán';
      const examTitle = p.examTitle || 'Kiểm tra giữa học kì I';
      const stats = p.stats || {};
      const weakStudents = Array.isArray(p.weakStudents) ? p.weakStudents.slice(0, 20) : [];
      const strongStudents = Array.isArray(p.strongStudents) ? p.strongStudents.slice(0, 20) : [];

      return {
        systemInstruction: `Bạn là tổ trưởng chuyên môn giàu kinh nghiệm phân tích dữ liệu kiểm tra đánh giá và xây dựng kế hoạch phụ đạo học sinh yếu – bồi dưỡng học sinh khá giỏi theo CT GDPT 2018.${MATH_RULE}`,
        prompt: `Hãy phân tích phổ điểm và lập **KẾ HOẠCH PHỤ ĐẠO – BỒI DƯỠNG HỌC SINH** dựa trên số liệu thực tế sau:
- Cấp học: ${schoolLevel} | Khối: ${grade} | Môn: ${subject}
- Kỳ kiểm tra: ${examTitle}
- Số liệu thống kê thực tế:
  + Tổng sĩ số: ${stats.total || 0} học sinh
  + Điểm trung bình: ${stats.avg ?? 0} | Trung vị: ${stats.median ?? 0} | Cao nhất: ${stats.max ?? 0} | Thấp nhất: ${stats.min ?? 0} | Độ lệch chuẩn: ${stats.stdDev ?? 0}
  + Phân loại: Giỏi (≥ 8.0): ${stats.excellent || 0} (${stats.excellentPct || 0}%) | Khá (6.5–<8.0): ${stats.good || 0} (${stats.goodPct || 0}%) | Đạt (5.0–<6.5): ${stats.average || 0} (${stats.averagePct || 0}%) | Chưa đạt (< 5.0): ${stats.weak || 0} (${stats.weakPct || 0}%)
- Nhóm cần phụ đạo (< 5.0): ${weakStudents.length > 0 ? weakStudents.map((s: any) => `${s.name} (${s.score})`).join(', ') : 'Không có'}
- Nhóm nổi trội bồi dưỡng (≥ 8.5): ${strongStudents.length > 0 ? strongStudents.map((s: any) => `${s.name} (${s.score})`).join(', ') : 'Chưa có'}

YÊU CẦU BÁO CÁO PHÂN TÍCH:
1. **Nhận xét tổng quan phổ điểm** (hình dạng phổ điểm, độ phân hóa, điểm mạnh & tồn tại).
2. **Dự đoán nguyên nhân lỗ hổng kiến thức** ở nhóm Chưa đạt và nhóm Trung bình.
3. **KẾ HOẠCH PHỤ ĐẠO NHÓM HỌC SINH CHƯA ĐẠT (3–4 tuần)** dạng bảng Markdown (Tuần | Nội dung trọng tâm ôn lại | Biện pháp của GV | Sản phẩm / Minh chứng đánh giá tiến bộ).
4. **KẾ HOẠCH NÂNG TẦM NHÓM ĐẠT & BỒI DƯỠNG NHÓM KHÁ – GIỎI** (bài tập phân hóa, giao nhiệm vụ đôi bạn cùng tiến, mở rộng vận dụng cao).
5. **Giải pháp phối hợp với phụ huynh & điều chỉnh phương pháp dạy học** cho giai đoạn tiếp theo.`,
      };
    }

    case 'curriculum_plan': {
      const schoolLevel = p.schoolLevel || 'THCS';
      const grade = p.grade || 'Lớp 6';
      const subject = p.subject || 'Toán';
      const textbook = p.textbook || 'Kết nối tri thức với cuộc sống';
      const semester = p.semester || 'Học kì I (18 tuần)';
      const planFormat =
        schoolLevel === 'Tiểu học'
          ? 'Kế hoạch giáo dục môn học cấp Tiểu học (theo CV 2345/BGDĐT-GDTH)'
          : p.appendixType === 'pl1'
          ? 'Phụ lục 1 – Kế hoạch dạy học của Tổ chuyên môn (theo CV 5512/BGDĐT-GDTrH)'
          : 'Phụ lục 3 – Kế hoạch giáo dục của Giáo viên (theo CV 5512/BGDĐT-GDTrH)';
      const integrations: string[] = Array.isArray(p.integrations) ? p.integrations : [];
      const lessonList = p.lessonList ? `\nDANH SÁCH BÀI HỌC / PPCT GIÁO VIÊN CUNG CẤP:\n${String(p.lessonList).slice(0, 7000)}` : '';
      const integrationInstruction =
        integrations.length > 0
          ? `CHỈ tích hợp đúng các nội dung sau vào cột Địa chỉ tích hợp: ${integrations.join(', ')}. (NLS dùng mã chuẩn TT 02/2025 & CV 3456 đúng bậc học của ${grade}; ATM dùng mã ATM1–ATM8 theo CV 6206; AI dùng mã QĐ 2422 đúng lớp ${grade}; GDQP-AN dùng chủ đề TT 08/2024). Các nội dung KHÔNG có trong danh sách tuyệt đối KHÔNG nhắc tới.`
          : 'Không chèn mã tích hợp NLS/ATM/AI/GDQP-AN vì giáo viên không chọn.';

      return {
        systemInstruction: `Bạn là tổ trưởng chuyên môn am hiểu CT GDPT 2018, CV 5512/BGDĐT-GDTrH, CV 2345/BGDĐT-GDTH, TT 02/2025, CV 3456, CV 6206, QĐ 2422 và TT 08/2024. Trình bày bảng kế hoạch dạy học chuẩn hành chính, rõ ràng, sẵn sàng xuất Word và Excel.${MATH_RULE}`,
        prompt: `Hãy lập **${planFormat}**:
- Môn học: ${subject} | Khối lớp: ${grade} | Bộ sách: ${textbook}
- Thời gian: ${semester}
- Quy định tích hợp: ${integrationInstruction}${lessonList}

YÊU CẦU CẤU TRÚC CHUẨN:
1. **Phần tiêu ngữ & Thông tin chung** (Trường, Tổ chuyên môn, Năm học, Môn học, Khối lớp, Căn cứ pháp lý).
2. **BẢNG KẾ HOẠCH DẠY HỌC THEO TUẦN** (Bảng Markdown chuẩn gồm các cột:
   \`| Tuần | Tiết PPCT | Bài học / Chủ đề | Số tiết | Yêu cầu cần đạt trọng tâm | Thiết bị dạy học & Học liệu | Địa chỉ tích hợp (nếu có) |\`).
   Nếu giáo viên chưa nhập đủ danh sách bài, hãy xây dựng bám sát đúng phân phối chương trình bộ sách ${textbook} môn ${subject} ${grade} trong ${semester}.
3. **Kế hoạch kiểm tra đánh giá định kì** (Giữa kì, Cuối kì: Tuần, thời gian, hình thức, phạm vi kiến thức).
4. **Phần ký duyệt cuối văn bản** (Giáo viên lập kế hoạch – Tổ trưởng chuyên môn – Hiệu trưởng).`,
      };
    }

    case 'skkn': {
      const schoolLevel = p.schoolLevel || 'Tiểu học';
      const grade = p.grade || 'Lớp 5';
      const subject = p.subject || 'Toán';
      const focusArea = p.focusArea || 'Ứng dụng AI và Năng lực số nâng cao hiệu quả dạy học';
      const topicTitle = p.topicTitle || '';
      const mode = p.mode || 'full_outline'; // 'suggest_topics' | 'full_outline' | 'survey_and_data'

      if (mode === 'suggest_topics') {
        return {
          systemInstruction: `Bạn là thành viên Hội đồng khoa học chấm Sáng kiến kinh nghiệm (SKKN) cấp Sở/Phòng GD&ĐT. Các đề tài gợi ý phải mới mẻ, thực tiễn, đúng xu hướng chuyển đổi số (TT 02/2025, CV 3456, CV 6206 ATM, QĐ 2422 AI), tránh lối mòn cũ kỹ.`,
          prompt: `Hãy gợi ý **10 TÊN ĐỀ TÀI SÁNG KIẾN KINH NGHIỆM / BÁO CÁO BIỆN PHÁP** xuất sắc, mới mẻ, dễ triển khai thực tế:
- Cấp học: ${schoolLevel} | Khối/Lớp: ${grade} | Môn/Lĩnh vực: ${subject}
- Hướng trọng tâm: ${focusArea}

Với mỗi đề tài, trình bày rõ:
1. **Tên đề tài chuẩn khoa học** (ngắn gọn, rõ biện pháp – đối tượng – mục tiêu).
2. **Tính mới nổi bật** (1–2 câu).
3. **3–4 biện pháp cốt lõi gợi ý** (để giáo viên hình dung ngay hướng viết).`,
        };
      }

      if (mode === 'survey_and_data') {
        return {
          systemInstruction: `Bạn là chuyên gia nghiên cứu khoa học sư phạm ứng dụng. Thiết kế phiếu khảo sát khách quan và bảng số liệu minh họa hợp lý, logic toán học chính xác (tổng tỉ lệ = 100%).${MATH_RULE}`,
          prompt: `Hãy thiết kế bộ **PHIẾU KHẢO SÁT TRƯỚC – SAU TÁC ĐỘNG & BẢNG SỐ LIỆU MINH HỌA** cho đề tài SKKN:
- Tên đề tài: ${topicTitle || `Một số biện pháp ${focusArea} môn ${subject} ${grade}`}
- Cấp học: ${schoolLevel} | Khối: ${grade} | Môn: ${subject}

YÊU CẦU ĐẦU RA:
1. **Phiếu khảo sát dành cho Học sinh** (6–8 câu hỏi trắc nghiệm thang Likert / chọn đáp án về hứng thú, kỹ năng, mức độ tự tin).
2. **Phiếu khảo sát dành cho Giáo viên / Phụ huynh** (5 câu hỏi đánh giá tính khả thi và hiệu quả).
3. **Bảng số liệu khảo sát TRƯỚC và SAU tác động (Minh họa mẫu có ghi chú để GV thay số liệu thực tế của lớp)** gồm:
   - Bảng 1: Khảo sát hứng thú & thái độ học tập (SL và % trước – sau, mức tăng giảm).
   - Bảng 2: Khảo sát kết quả học tập / kiểm tra đánh giá (Hoàn thành tốt / Hoàn thành / Chưa hoàn thành hoặc Giỏi / Khá / Đạt / Chưa đạt).
4. **Mẫu đoạn phân tích số liệu & rút ra kết luận khoa học** từ 2 bảng trên.`,
        };
      }

      return {
        systemInstruction: `Bạn là chuyên gia hướng dẫn viết Sáng kiến kinh nghiệm (SKKN) và Báo cáo biện pháp nâng cao chất lượng giáo dục đạt giải cao cấp Tỉnh/Thành phố. Cấu trúc chặt chẽ, văn phong khoa học sư phạm, giàu tính thực tiễn và bám sát các thông tư mới nhất của Bộ GD&ĐT.${MATH_RULE}`,
        prompt: `Hãy lập **ĐỀ CƯƠNG CHI TIẾT & NỘI DUNG MẪU SÁNG KIẾN KINH NGHIỆM / BÁO CÁO BIỆN PHÁP**:
- Tên đề tài: ${topicTitle || `Một số biện pháp ${focusArea} trong dạy học môn ${subject} ${grade}`}
- Cấp học: ${schoolLevel} | Khối: ${grade} | Môn: ${subject}
- Hướng trọng tâm: ${focusArea}

CẤU TRÚC CHUẨN SỞ/PHÒNG GD&ĐT:
- **PHẦN I. ĐẶT VẤN ĐỀ:** 1. Lý do chọn đề tài (gắn CT GDPT 2018 và các văn bản mới liên quan); 2. Mục đích, đối tượng, phạm vi nghiên cứu; 3. Điểm mới của sáng kiến.
- **PHẦN II. GIẢI QUYẾT VẤN ĐỀ:**
  1. Cơ sở lý luận và cơ sở thực tiễn (thuận lợi, khó khăn, bảng khảo sát thực trạng trước tác động).
  2. **Các biện pháp thực hiện** (Trình bày chi tiết **4 biện pháp cốt lõi**, mỗi biện pháp gồm: Mục tiêu biện pháp -> Cách thức tổ chức từng bước -> Ví dụ minh họa cụ thể gắn bài học môn ${subject} ${grade} -> Lưu ý sư phạm).
  3. **Hiệu quả của sáng kiến** (Bảng so sánh đối chứng trước – sau tác động minh họa, khả năng nhân rộng).
- **PHẦN III. KẾT LUẬN VÀ KIẾN NGHỊ** (Bài học kinh nghiệm, kiến nghị với Tổ chuyên môn, Nhà trường, Phòng/Sở GD).`,
      };
    }

    case 'class_script': {
      const schoolLevel = p.schoolLevel || 'Tiểu học';
      const grade = p.grade || 'Lớp 5';
      const scriptCategory = p.scriptCategory || 'Sinh hoạt lớp theo chủ điểm tháng';
      const topic = p.topic || 'An toàn mạng & Ứng xử văn minh trên không gian số';
      const duration = p.duration || '35 phút';
      const classNotes = p.classNotes ? `\nĐặc điểm / tình hình lớp GV cung cấp: ${p.classNotes}` : '';

      return {
        systemInstruction: `Bạn là giáo viên chủ nhiệm giỏi cấp Thành phố, am hiểu tâm lý lứa tuổi học sinh và nghệ thuật giao tiếp sư phạm với phụ huynh. Kịch bản phải sinh động, lời dẫn tự nhiên, có tình huống tương tác và rõ thời lượng từng phần.`,
        prompt: `Hãy soạn **KỊCH BẢN CHI TIẾT** cho hoạt động:
- Loại hoạt động: ${scriptCategory}
- Cấp học: ${schoolLevel} | Khối lớp: ${grade}
- Chủ đề trọng tâm: ${topic}
- Thời lượng dự kiến: ${duration}${classNotes}

YÊU CẦU CẤU TRÚC RÕ RÀNG, DÙNG ĐƯỢC NGAY:
1. **Mục tiêu hoạt động & Công tác chuẩn bị** (không gian, đạo cụ, slide, phiếu).
2. **TIẾN TRÌNH KỊCH BẢN CHI TIẾT** (chia rõ từng phần kèm thời lượng và **lời dẫn mẫu của GVCN / HS dẫn chương trình**):
   - Nếu là **Sinh hoạt lớp / HĐTN**: Phần 1. Sơ kết thi đua tuần (tích cực, tuyên dương) -> Phần 2. Khởi động / Trò chơi kết nối -> Phần 3. Hoạt động chủ điểm "${topic}" (kèm 2 tình huống thực tế cho HS đóng vai/thảo luận) -> Phần 4. Thông điệp cam kết & Kế hoạch tuần tới.
   - Nếu là **Họp phụ huynh**: Phần 1. Đón tiếp & Phá băng ấm áp -> Phần 2. Báo cáo tình hình lớp (ưu điểm nổi bật, lưu ý chung – tuyệt đối không nêu tên phê bình cá nhân trước đám đông) -> Phần 3. Kế hoạch phối hợp gia đình – nhà trường & Chủ đề "${topic}" -> Phần 4. Lắng nghe ý kiến phụ huynh & Chốt thống nhất.
3. **GỢI Ý CẤU TRÚC SLIDE TRÌNH CHIẾU (6–8 SLIDE)** (liệt kê tiêu đề & 3 ý ngắn cho từng slide để GV dễ trình chiếu hoặc bấm nút xuất PowerPoint).`,
      };
    }

    case 'upgrade_doc': {
      const docKind = p.docKind || 'Kế hoạch bài dạy (Giáo án)';
      const schoolLevel = p.schoolLevel || 'Tiểu học';
      const grade = p.grade || 'Lớp 4';
      const subject = p.subject || 'Toán';
      const targets: string[] = Array.isArray(p.upgradeTargets) ? p.upgradeTargets : [];
      const originalText = p.originalText ? String(p.originalText).slice(0, 28000) : '';
      const customNote = p.customNote ? `\nYêu cầu bổ sung của GV: ${p.customNote}` : '';

      const nlsLevel =
        ['Lớp 1', 'Lớp 2', 'Lớp 3'].includes(grade)
          ? 'CB1'
          : ['Lớp 4', 'Lớp 5'].includes(grade)
          ? 'CB2'
          : ['Lớp 6', 'Lớp 7'].includes(grade)
          ? 'TC1'
          : ['Lớp 8', 'Lớp 9'].includes(grade)
          ? 'TC2'
          : 'NC1';

      const gradeNum = grade.replace(/\D/g, '') || '4';

      const targetRules: string[] = [];
      if (targets.includes('nls')) {
        targetRules.push(
          `- **Tích hợp Năng lực số (TT 02/2025/TT-BGDĐT & CV 3456/BGDĐT-GDPT):** Chỉ dùng mã chỉ báo chuẩn bậc ${nlsLevel} dạng \`[NL.${nlsLevel}a/b/c]\` (lưu ý bậc CB1 không có mã 6.1). Ghi súc tích theo đúng mẫu: \`- **[Mã NLS] - Biện pháp của GV:** ...\` gắn vào đúng hoạt động phù hợp.`
        );
      }
      if (targets.includes('atm')) {
        const isInf = subject.toLowerCase().includes('tin học');
        targetRules.push(
          `- **Tích hợp Giáo dục An toàn mạng toàn diện (CV 6206/BGDĐT-GDPT & Luật 91/2025/QH15):** Dùng nhóm mã ATM1–ATM8 phù hợp bài học theo đúng ký hiệu ${
            isInf ? '`[[B]ATMx – Mã NLS]` hoặc `[[KK]ATM7 – Mã NLS]`' : '`[Mã NLS – ATMx]`'
          }. Không yêu cầu HS nhỏ tuổi tự lập tài khoản cá nhân; đảm bảo an toàn tâm lý sư phạm.`
        );
      }
      if (targets.includes('ai')) {
        targetRules.push(
          `- **Tích hợp Giáo dục Trí tuệ nhân tạo (QĐ 2422/QĐ-BGDĐT & CV 5588/BGDĐT-GDPT):** Dùng mã chuẩn của ${grade} dạng \`[Mã ${gradeNum}.A1.1]\` / \`[Mã ${gradeNum}.B1.1]\` / \`[Mã ${gradeNum}.C1.1]\` / \`[Mã ${gradeNum}.D1.1]\` kèm \`- **[Mã AI] - Biện pháp của GV:** ...\`. Không tự bịa tên phần mềm AI nếu giáo viên không yêu cầu.`
        );
      }
      if (targets.includes('qpan')) {
        targetRules.push(
          `- **Lồng ghép GDQP&AN (TT 08/2024/TT-BGDĐT):** Chèn tự nhiên 1–2 địa chỉ phù hợp gắn nhãn \`[Lồng ghép GDQP&AN – ...]\` kèm biện pháp của GV.`
        );
      }
      if (targets.includes('polish')) {
        targetRules.push(
          `- **Rà soát & Chuẩn hóa khung sư phạm:** Chuẩn hóa lại mục tiêu (Kiến thức/Năng lực/Phẩm chất), làm rõ 4 hoạt động (Khởi động – Khám phá – Luyện tập – Vận dụng), sửa lỗi chính tả, định dạng công thức toán LaTeX chuẩn.`
        );
      }

      return {
        systemInstruction: `Bạn là chuyên gia thẩm định và cải tiến giáo án / đề kiểm tra theo CT GDPT 2018 và các văn bản mới nhất của Bộ GD&ĐT.
NGUYÊN TẮC BẮT BUỘC:
1. **GIỮ NGUYÊN khung bài dạy, tên bài, mạch nội dung và ý đồ sư phạm gốc** của giáo viên trong tài liệu tải lên; chỉ chèn bổ sung và nâng cấp đúng những hạng mục giáo viên đã chọn.
2. **TUYỆT ĐỐI KHÔNG chèn** các loại tích hợp (NLS, ATM, AI, GDQP-AN) mà giáo viên KHÔNG chọn.
3. Mọi điểm chèn tích hợp phải ghi **súc tích 1 dòng**: \`- **[Mã tích hợp] - Biện pháp của GV:** ...\` ngay tại Mục tiêu và đúng Hoạt động dạy học tương ứng.${MATH_RULE}`,
        prompt: `Hãy đọc kỹ tài liệu gốc (${docKind} – ${schoolLevel}, ${grade}, môn ${subject}) và tiến hành **CẢI TIẾN – BỔ SUNG** theo đúng các hạng mục sau:
${targetRules.length > 0 ? targetRules.join('\n') : '- Rà soát chuẩn hóa sư phạm và diễn đạt rõ ràng hơn.'}${customNote}

YÊU CẦU ĐẦU RA:
1. **BẢNG TÓM TẮT CÁC ĐIỂM ĐÃ CẢI TIẾN / BỔ SUNG** (ngắn gọn 3–5 dòng để GV thấy rõ đã nâng cấp chỗ nào).
2. **TOÀN VĂN TÀI LIỆU SAU KHI CẢI TIẾN** (đầy đủ, trình bày sạch đẹp sẵn sàng xuất Word dùng ngay).

${originalText ? `NỘI DUNG TÀI LIỆU GỐC CỦA GIÁO VIÊN:\n${originalText}` : '(Nội dung tài liệu gốc được đính kèm dưới dạng tệp PDF ngay cùng yêu cầu này — hãy đọc kỹ toàn bộ nội dung trong tệp PDF đó.)'}`,
      };
    }

    default:
      throw new Error('Loại công cụ không được hỗ trợ.');
  }
}

export function buildInlineEditPrompt(params: {
  selectedText: string;
  actionLabel: string;
  customInstruction?: string;
  docContext?: string;
}): BuiltToolPrompt {
  const { selectedText, actionLabel, customInstruction, docContext } = params;
  const instruction = customInstruction?.trim()
    ? `${actionLabel}. Yêu cầu cụ thể của giáo viên: ${customInstruction.trim()}`
    : actionLabel;

  return {
    systemInstruction: `Bạn là trợ lý biên tập sư phạm chuyên nghiệp. Khi giáo viên chọn một đoạn trong giáo án hoặc đề kiểm tra để chỉnh sửa, bạn CHỈ trả về DUY NHẤT đoạn văn bản đã được chỉnh sửa/thay thế, giữ nguyên phong cách định dạng (Markdown/bảng/câu hỏi) để ghép khớp trực tiếp vào tài liệu gốc. KHÔNG viết lời chào, KHÔNG giải thích thừa trước hoặc sau đoạn kết quả.${MATH_RULE}`,
    prompt: `Bối cảnh tài liệu: ${docContext || 'Tài liệu giảng dạy phổ thông'}

YÊU CẦU CHỈNH SỬA ĐOẠN ĐƯỢC CHỌN:
${instruction}

ĐOẠN NỘI DUNG GỐC CẦN CHỈNH SỬA:
"""
${selectedText}
"""

Hãy trả về CHỈ đoạn nội dung mới đã được chỉnh sửa để thay thế trực tiếp cho đoạn trên:`,
  };
}
