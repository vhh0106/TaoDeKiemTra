import type { ExamFormData, LessonPlanFormData } from '../types.ts';
import {
  isEnglishSubject,
  ENGLISH_EXAM_FORMATS,
  ENGLISH_SKILL_CATEGORIES,
  DIGITAL_COMPETENCE_DOMAINS,
  DIGITAL_LEVEL_CODE_BY_GRADE,
  DIGITAL_LEVEL_BY_GRADE,
  ATM_GROUPS_CV6206,
  AI_QDD2422_CODES_BY_GRADE,
  AI_EDUCATION_STRANDS_QDD2422,
} from '../constants.ts';

/* ==========================================================================
   HÀM HỖ TRỢ CHUẨN HÓA BỘ MÃ TÍCH HỢP CHÍNH THỨC THEO BỘ GD&ĐT:
   - Năng lực số: Thông tư 02/2025/TT-BGDĐT & Công văn 3456/BGDĐT-GDPT
   - Giáo dục An toàn mạng toàn diện: Công văn 6206/BGDĐT-GDPT (ATM1–ATM8)
   - Giáo dục Trí tuệ nhân tạo: QĐ 2422/QĐ-BGDĐT (18/8/2026) & CV 5588/BGDĐT-GDPT (19/8/2026)
   - Lồng ghép GDQP&AN: Thông tư 08/2024/TT-BGDĐT (15/5/2024)
   ========================================================================== */

const buildNlsAndAtmContext = (data: LessonPlanFormData) => {
  const isNlsEnabled = Boolean(
    (data.integrateNls ?? (data.integrateDigitalCompetence && data.digitalDomains && data.digitalDomains.length > 0)) &&
    data.digitalDomains &&
    data.digitalDomains.length > 0
  );

  const selectedDomains = isNlsEnabled ? (data.digitalDomains || []) : [];
  const domainCount = selectedDomains.length;
  const levelCode = DIGITAL_LEVEL_CODE_BY_GRADE[data.grade] || (data.schoolLevel === 'Tiểu học' ? 'CB2' : data.schoolLevel === 'THCS' ? 'TC1' : 'NC1');
  const levelLabel = DIGITAL_LEVEL_BY_GRADE[data.grade] || levelCode;
  const isPrimary = data.schoolLevel === 'Tiểu học';
  const isInformatics = (data.subject || '').toLowerCase().includes('tin học');

  const selectedDomainObjs = selectedDomains
    .map((name) => DIGITAL_COMPETENCE_DOMAINS.find((d) => d.name === name))
    .filter((d): d is NonNullable<typeof d> => Boolean(d));

  const getValidIndicatorsForDomain = (domain: typeof DIGITAL_COMPETENCE_DOMAINS[number]): string[] => {
    const codes: string[] = [];
    for (const comp of domain.components) {
      if (levelCode === 'CB1') {
        const suffixes = comp.cb1Suffixes || [];
        suffixes.forEach((s) => codes.push(`${comp.code}.${levelCode}${s}`));
      } else if (levelCode === 'CB2') {
        const suffixes = comp.cb2Suffixes || [];
        suffixes.forEach((s) => codes.push(`${comp.code}.${levelCode}${s}`));
      } else {
        codes.push(`${comp.code}.${levelCode}a`, `${comp.code}.${levelCode}b`);
      }
    }
    return codes;
  };

  const validNlsCatalogText = selectedDomainObjs
    .map((domain) => {
      const validCodes = getValidIndicatorsForDomain(domain);
      const compNotes = domain.components
        .filter((c) => levelCode === 'CB1' && c.note)
        .map((c) => `Lưu ý ${c.code}: ${c.note}`)
        .join(' ');
      return `  + ${domain.name} (NL thành phần ${domain.componentRange}): Mã chỉ báo hợp lệ cho ${data.grade} (${levelCode}): [${validCodes.join(', ')}].${compNotes ? ` (${compNotes})` : ''}`;
    })
    .join('\n');

  const selectedAtmCodes = isNlsEnabled && data.integrateAtm === true ? (data.atmGroups || []) : [];
  const selectedAtmObjs = selectedAtmCodes
    .map((code) => ATM_GROUPS_CV6206.find((a) => a.code === code || a.id === code))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  const isAtmEnabled = Boolean(isNlsEnabled && data.integrateAtm === true && selectedAtmObjs.length > 0);

  const atmDetailsText = selectedAtmObjs
    .map((atm) => {
      const focus =
        levelCode === 'CB1'
          ? atm.cb1Focus
          : levelCode === 'CB2'
          ? atm.cb2Focus
          : atm.secondaryFocus;
      const prefixTag = isInformatics ? `[${atm.informaticsLevel}]${atm.code}` : atm.code;
      return `  + ${prefixTag} (${atm.title}) — Neo vào NL TT 02/2025: ${atm.nlsAnchors.join(', ')}. Trọng tâm ${data.grade} (${levelCode}): ${focus}. Khẩu hiệu/quy tắc chuẩn: "${atm.slogans.join('" / "')}".`;
    })
    .join('\n');

  // Tạo mã ví dụ ĐỘNG 100% hợp lệ từ đúng miền NLS và nhóm ATM người dùng đã chọn
  const firstDomain = selectedDomainObjs[0];
  const firstDomainCodes = firstDomain ? getValidIndicatorsForDomain(firstDomain) : [];
  const exampleNlsCode = firstDomainCodes[0] || `1.1.${levelCode}a`;

  const secondDomain = selectedDomainObjs[1];
  const secondDomainCodes = secondDomain ? getValidIndicatorsForDomain(secondDomain) : [];
  const secondExampleNlsCode = secondDomainCodes[0] || '';

  let exampleCombinedCode = exampleNlsCode;
  if (isAtmEnabled && selectedAtmObjs[0]) {
    const firstAtm = selectedAtmObjs[0];
    // Ưu tiên chọn mã neo khớp với miền đã chọn nếu có
    const matchedAnchor = firstAtm.nlsAnchors.find((anc) =>
      firstDomainCodes.some((c) => c.startsWith(`${anc}.`))
    );
    const anchorIndicator = matchedAnchor
      ? firstDomainCodes.find((c) => c.startsWith(`${matchedAnchor}.`)) || exampleNlsCode
      : `${firstAtm.nlsAnchors[0]}.${levelCode}a`;
    const safeAnchorIndicator =
      levelCode === 'CB1' && anchorIndicator.startsWith('6.1.')
        ? '6.2.CB1a'
        : anchorIndicator;

    exampleCombinedCode = isInformatics
      ? `[${firstAtm.informaticsLevel}]${firstAtm.code} – ${safeAnchorIndicator}`
      : `${safeAnchorIndicator} – ${firstAtm.code}`;
  }

  let secondExampleCombinedCode = secondExampleNlsCode;
  if (isAtmEnabled && selectedAtmObjs[1]) {
    const secondAtm = selectedAtmObjs[1];
    const pool = secondDomainCodes.length > 0 ? secondDomainCodes : firstDomainCodes;
    const matchedAnchor = secondAtm.nlsAnchors.find((anc) =>
      pool.some((c) => c.startsWith(`${anc}.`))
    );
    const rawInd = matchedAnchor
      ? pool.find((c) => c.startsWith(`${matchedAnchor}.`)) || `${secondAtm.nlsAnchors[0]}.${levelCode}a`
      : `${secondAtm.nlsAnchors[0]}.${levelCode}a`;
    const safeInd = levelCode === 'CB1' && rawInd.startsWith('6.1.') ? '6.2.CB1a' : rawInd;
    secondExampleCombinedCode = isInformatics
      ? `[${secondAtm.informaticsLevel}]${secondAtm.code} – ${safeInd}`
      : `${safeInd} – ${secondAtm.code}`;
  }

  const singleDomainPrefix =
    domainCount === 1 && firstDomain ? `${firstDomain.domainNumber}.` : '';

  return {
    isNlsEnabled,
    isAtmEnabled,
    isPrimary,
    isInformatics,
    levelCode,
    levelLabel,
    selectedDomains,
    selectedDomainObjs,
    domainCount,
    selectedAtmObjs,
    validNlsCatalogText,
    atmDetailsText,
    exampleNlsCode,
    exampleCombinedCode,
    secondExampleCombinedCode,
    singleDomainPrefix,
  };
};

const buildAi2422Context = (data: LessonPlanFormData) => {
  const isAiEnabled = Boolean(
    data.integrateAi2422 === true &&
    data.aiStrands &&
    data.aiStrands.length > 0
  );

  const selectedStrandNames = isAiEnabled ? (data.aiStrands || []) : [];
  const selectedStrandObjs = selectedStrandNames
    .map((name) => AI_EDUCATION_STRANDS_QDD2422.find((s) => s.name === name))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  const gradeTable = AI_QDD2422_CODES_BY_GRADE[data.grade] || AI_QDD2422_CODES_BY_GRADE['Lớp 4'];

  const validAiCatalogLines = selectedStrandObjs.map((strand) => {
    const entry = gradeTable[strand.codePrefix];
    const coreList = entry?.core || [];
    const extList = entry?.extended || [];
    return `  + ${strand.name}: Mã cốt lõi ${data.grade} hợp lệ = [${coreList.join(', ')}]${extList.length > 0 ? ` | Mã mở rộng (tùy chọn, không bắt buộc) = [${extList.join(', ')}]` : ''}.`;
  });

  const firstStrand = selectedStrandObjs[0];
  const firstEntry = firstStrand ? gradeTable[firstStrand.codePrefix] : undefined;
  const exampleAiCode = firstEntry?.core?.[0] || firstEntry?.extended?.[0] || '4.A1.1';

  const hasSelectedAiTools = Boolean(isAiEnabled && data.suggestedAiTools && data.suggestedAiTools.length > 0);
  const suggestedToolsText = hasSelectedAiTools ? (data.suggestedAiTools || []).join(', ') : '';

  return {
    isAiEnabled,
    selectedStrandNames,
    selectedStrandObjs,
    aiStrandsText: selectedStrandNames.join('; '),
    validAiCatalogText: validAiCatalogLines.join('\n'),
    exampleAiCode,
    hasSelectedAiTools,
    suggestedToolsText,
  };
};

export const buildLessonPlanSystemInstruction = (data: LessonPlanFormData): string => {
  const nlsCtx = buildNlsAndAtmContext(data);
  const aiCtx = buildAi2422Context(data);
  const isQpanEnabled = Boolean(data.integrateQpan08 === true && data.qpanThemes && data.qpanThemes.length > 0);

  if (isEnglishSubject(data.subject)) {
    const regs: string[] = [
      'Vietnam General Education Program 2018 (GDPT 2018)',
      "the textbook 'Tiếng Anh - Global Success' (Bộ sách Kết nối tri thức với cuộc sống)",
    ];
    if (nlsCtx.isNlsEnabled) regs.push('Circular 02/2025/TT-BGDĐT & Dispatch 3456/BGDĐT-GDPT (Digital Competence)');
    if (nlsCtx.isAtmEnabled) regs.push('Dispatch 6206/BGDĐT-GDPT (Comprehensive Online Safety ATM1–ATM8)');
    if (aiCtx.isAiEnabled) regs.push('Decision 2422/QĐ-BGDĐT & Dispatch 5588/BGDĐT-GDPT (AI Education Framework)');
    if (isQpanEnabled) regs.push('Circular 08/2024/TT-BGDĐT (National Defense & Security Education)');
    return `You are an expert English Language Teaching (ELT) educational specialist AI creating high-quality English lesson plans strictly adhering to ${regs.join(', ')}. Output the lesson plan 100% in English following the authentic lesson plan template and strictly include ONLY the integrations enabled in the prompt.`;
  }

  const baseReg =
    data.schoolLevel === 'Tiểu học'
      ? 'Official Dispatch 2345/BGDĐT-GDTH and Circular 27/2020/TT-BGDĐT'
      : 'Official Dispatch 5512/BGDĐT-GDTrH';
  const extras: string[] = [];
  if (nlsCtx.isNlsEnabled) extras.push('Digital Competence Framework (Circular 02/2025/TT-BGDĐT & Dispatch 3456/BGDĐT-GDPT)');
  if (nlsCtx.isAtmEnabled) extras.push('Comprehensive Online Safety Education ATM1–ATM8 (Dispatch 6206/BGDĐT-GDPT)');
  if (aiCtx.isAiEnabled) extras.push('AI Education Framework (Decision 2422/QĐ-BGDĐT & Dispatch 5588/BGDĐT-GDPT)');
  if (isQpanEnabled) extras.push('National Defense & Security Education (Circular 08/2024/TT-BGDĐT)');

  const regSummary = extras.length > 0 ? `${baseReg}, integrating ONLY: ${extras.join('; ')}` : `${baseReg} (pure subject lesson plan without extra integrations)`;

  return `You are an expert Vietnamese pedagogical specialist AI creating comprehensive lesson plans strictly adhering to ${regSummary}. Never include any disabled integration, unselected domain/strand/ATM group, or fabricated regulatory codes.`;
};

/* ==========================================================================
   PROMPT DÀNH CHO: SOẠN KẾ HOẠCH BÀI DẠY (GIÁO ÁN) MÔN TIẾNG ANH (ENGLISH)
   Format chuẩn xác 100% theo mẫu văn bản trong file người dùng cung cấp:
   - Sách Tiếng Anh Global Success (Bộ sách Kết nối tri thức với cuộc sống của NXBGDVN)
   - Bám sát Chương trình Giáo dục phổ thông 2018 (GDPT 2018)
   - Toàn bộ bằng Tiếng Anh (English):
     Header (School, Lesson plan - English [Grade], Teacher, School year, Week, Period, Preparing date, Teaching date)
     A. OBJECTIVES: (1. Knowledge: communicative contexts, Vocabulary, Structures; 2. Competences; 3. Attitudes/ Qualities)
     B. TEACHING AIDS: (website hoclieu.vn, laptop, textbook, lesson plan, TV, students' book, notebooks...)
     C. PROCEDURES: Bảng 2 cột chuẩn Markdown: Teacher’s activities | Students’ activities
        1. Warm-up (and review) (Song/Game, *Aims, *Procedure)
        2. Presentation (Activity 1 Vocabulary, Activity 2 Look, listen and repeat, Activity 3 Listen, point and say / Structures)
        3. Practice (Drill pictures, pair work, choral/individual practice)
        4. Production (Activity 4 Let's talk / Survey / Role-play)
        5. Fun corner and wrap-up (Games: Pass the teddy bears / Spin the wheel / Lucky windows / Roll the dice / Whisper, homework)
     D. ADJUSTMENTS (if necessary)
     Ký duyệt cuối trang: BGH duyệt & Người soạn bài
   ========================================================================== */
export const createEnglishLessonPlanPrompt = (data: LessonPlanFormData): string => {
  const schoolName = data.schoolName || 'Truong Quang Trong Primary School';
  const teacherName = data.teacherName || 'Vo Thi Lac';
  
  // Extract grade number: "Lớp 5" -> "5", "Lớp 3" -> "3", "Grade 5" -> "5"
  const gradeMatch = (data.grade || '').match(/\d+/);
  const gradeNumber = gradeMatch ? gradeMatch[0] : '5';
  
  // Week text: "Tuần 2" -> "Week 2", "Week 2" -> "Week 2"
  const weekNumMatch = (data.week || '').match(/\d+/);
  const weekText = weekNumMatch ? `Week ${weekNumMatch[0]}` : (data.week || 'Week 2');

  // Period text: "tiết 5" or "5" -> "Period 5"
  const periodNumMatch = (data.periodNumber || '').match(/\d+/);
  const periodText = periodNumMatch ? `Period ${periodNumMatch[0]}` : (data.periodNumber || 'Period 5');

  const prepDate = data.prepDate || 'September 7th, 2026';
  const teachDate = data.teachDate || 'September 14th-15th, 2026';

  const unitTitle = data.themeName ? data.themeName : (data.lessonName.toLowerCase().includes('unit') ? '' : `Unit 1: All about me!`);
  const lessonTitle = data.lessonName || 'Lesson 1 (1, 2, 3)';

  const nlsCtx = buildNlsAndAtmContext(data);
  const aiCtx = buildAi2422Context(data);

  const isNlsEnabled = nlsCtx.isNlsEnabled;
  const isAtmEnabled = nlsCtx.isAtmEnabled;
  const isAiEnabled = aiCtx.isAiEnabled;
  const isQpanEnabled = Boolean(
    data.integrateQpan08 === true &&
    data.qpanThemes &&
    data.qpanThemes.length > 0
  );

  const hasSelectedAiTools = aiCtx.hasSelectedAiTools;
  const suggestedToolsText = aiCtx.suggestedToolsText;

  const qpanThemesText = data.qpanThemes && data.qpanThemes.length > 0
    ? data.qpanThemes.join('; ')
    : 'Love for hometown, pride in sea and islands, friendly school environment and public discipline';

  const selectedDomains = nlsCtx.selectedDomains;
  const domainCount = nlsCtx.domainCount;

  const integrationSectionLabel = (() => {
    if (isNlsEnabled && isAtmEnabled && isAiEnabled) {
      return 'Digital Competence (TT 02/2025 & CV 3456), Online Safety (CV 6206 – ATM) & AI Literacy (QĐ 2422 & CV 5588)';
    }
    if (isNlsEnabled && isAtmEnabled) {
      return 'Digital Competence & Comprehensive Online Safety (Circular 02/2025, CV 3456 & CV 6206 – ATM)';
    }
    if (isNlsEnabled && isAiEnabled) {
      return 'Digital Competence (Circular 02/2025 & CV 3456) & AI Literacy (Decision 2422 & CV 5588)';
    }
    if (isNlsEnabled) {
      return 'Digital Competence (Circular 02/2025/TT-BGDĐT & CV 3456/BGDĐT-GDPT)';
    }
    if (isAiEnabled) {
      return 'AI Literacy (Decision 2422/QĐ-BGDĐT & CV 5588/BGDĐT-GDPT)';
    }
    return '';
  })();

  return `
You are an expert English Language Teaching (ELT) educational specialist in Vietnam, with profound expertise in:
1. The national English textbook **"Tiếng Anh - Global Success" (Bộ sách Kết nối tri thức với cuộc sống của Nhà xuất bản Giáo dục Việt Nam)**.
2. Vietnam's **General Education Program 2018 (Chương trình GDPT 2018)** for English.${isNlsEnabled ? `
3. **Circular No. 02/2025/TT-BGDĐT** & **Dispatch No. 3456/BGDĐT-GDPT** on Digital Competence Framework (Grade ${gradeNumber} level: **${nlsCtx.levelCode}**).` : ''}${isAtmEnabled ? `
4. **Dispatch No. 6206/BGDĐT-GDPT** on Comprehensive Online Safety Education (ATM1–ATM8 anchored to Circular 02/2025 indicators) & **Law on Personal Data Protection No. 91/2025/QH15**.` : ''}${isAiEnabled ? `
5. **Decision No. 2422/QĐ-BGDĐT (18/8/2026)** & **Dispatch No. 5588/BGDĐT-GDPT (19/8/2026)** on Artificial Intelligence (AI) Education Framework.` : ''}${isQpanEnabled ? `
6. **Circular No. 08/2024/TT-BGDĐT** on integrating National Defense and Security Education into school subjects.` : ''}

**CRITICAL INSTRUCTION - STRICT INTEGRATION SELECTION RULES (CHỌN GÌ RA ĐÓ - CHỌN 1 CHỈ XUẤT HIỆN ĐÚNG 1):**
${isNlsEnabled ? `- DIGITAL COMPETENCE (Circular 02/2025 & CV 3456): [ENABLED - Grade ${gradeNumber} Level: ${nlsCtx.levelCode}]
  * Selected domain(s): ${selectedDomains.join('; ')} (${domainCount} domain(s)).
  * EXACT VALID CV 3456 CODES FOR SELECTED DOMAIN(S) ONLY:
${nlsCtx.validNlsCatalogText}
  ${domainCount === 1 ? `* ⚠️ STRICT REQUIREMENT: User selected ONLY ONE domain: "${selectedDomains[0]}". Output MUST contain ONLY this single domain with matching official codes starting with "${nlsCtx.singleDomainPrefix}" at level ${nlsCtx.levelCode} (e.g. ${nlsCtx.exampleNlsCode}). STRICTLY DO NOT output a 2nd domain or any other domains!` : `* Output MUST contain ONLY the selected ${domainCount} domain(s) using ONLY valid ${nlsCtx.levelCode} codes above. Do NOT add unselected domains.`}` : `- DIGITAL COMPETENCE (Circular 02/2025 & CV 3456): [DISABLED] -> YOU MUST NOT include any NLS codes, Circular 02/2025, CV 3456, or digital competence sections.`}
${isAtmEnabled ? `- COMPREHENSIVE ONLINE SAFETY (CV 6206 – ATM1–ATM8, attached to NLS): [ENABLED]
  * Selected ATM group(s) ONLY:
${nlsCtx.atmDetailsText}
  * Notation format: \`[CV3456_Code – ATMx]\` (e.g. \`[${nlsCtx.exampleCombinedCode}]\`).
  * Safety & data protection rules (Law 91/2025/QH15): Use fictional character names only; NEVER collect or display real pupil personal data (home address, phone number, passwords); primary pupils do NOT create personal accounts.` : `- COMPREHENSIVE ONLINE SAFETY (CV 6206 – ATM1–ATM8): [DISABLED] -> YOU MUST NOT mention ATM, ATM1–ATM8, or Dispatch 6206/BGDĐT-GDPT anywhere in this lesson plan.`}
${isAiEnabled ? `- ARTIFICIAL INTELLIGENCE (Decision 2422/QĐ-BGDĐT & CV 5588): [ENABLED]
  * Selected strand(s): ${aiCtx.aiStrandsText}.
  * EXACT VALID DECISION 2422 CODES FOR GRADE ${gradeNumber} (ONLY USE CODES FROM THIS LIST, NEVER INVENT FAKE CODES):
${aiCtx.validAiCatalogText}
  * Pedagogical rule (CV 5588): Reinforce core content naturally without adding subject learning outcomes or separate scores/tests; humans remain decision-makers; no student personal accounts.
  ${hasSelectedAiTools ? `* Selected AI tools: ${suggestedToolsText}. Include these tools in Teaching aids.` : `* ⚠️ AI TOOLS NOTICE: User DID NOT select any pedagogical AI tools. STRICTLY DO NOT mention any specific AI tools (such as Canva, AutoDraw, Teachable Machine, QuickDraw, ChatGPT, Gemini...) anywhere in this lesson plan!`}` : `- ARTIFICIAL INTELLIGENCE (Decision 2422 & CV 5588): [DISABLED] -> YOU MUST NOT include any AI codes, Decision 2422, CV 5588, or AI tools/activities anywhere.`}
${isQpanEnabled ? `- NATIONAL DEFENSE & SECURITY (Circular 08/2024): [ENABLED] -> Integrate peaceful patriotism and discipline naturally (${qpanThemesText}).` : `- NATIONAL DEFENSE & SECURITY (Circular 08/2024): [DISABLED] -> YOU MUST NOT include any national defense, military, border/island sovereignty, or Circular 08/2024 tasks or notes anywhere in this lesson plan.`}

${isNlsEnabled && !isAiEnabled ? `⚠️ STRICT MUTUAL EXCLUSIVITY: Digital competence is ON, but AI is OFF. STRICTLY DO NOT mention AI Literacy, Decision 2422, or CV 5588 anywhere!` : ''}
${!isNlsEnabled && isAiEnabled ? `⚠️ STRICT MUTUAL EXCLUSIVITY: AI is ON, but Digital competence is OFF. STRICTLY DO NOT mention Digital Competence, Circular 02/2025, CV 3456, or ATM anywhere!` : ''}
${!isNlsEnabled && !isAiEnabled ? `⚠️ STRICT EXCLUSION: Both Digital competence and AI are OFF. STRICTLY DO NOT include any digital competence, ATM, or AI literacy lines in Section 2!` : ''}

**CONCISE INTEGRATION FORMAT RULE (DO NOT BE VERBOSE):**
- In Section 2 (Competences), list each official code concisely on ONE bullet line:
  \`* **[Official Code] - Teacher's measure:** [1–2 concise sentences describing what the teacher does in "${lessonTitle}"].\`
- Do NOT write verbose nested sub-bullets like "Students' Learning Activity" or "Integration Address" inside Section A.

TASK: Prepare a complete, highly detailed, pedagogical **LESSON PLAN - ENGLISH (KẾ HOẠCH BÀI DẠY MÔN TIẾNG ANH)** written entirely in English, following the EXACT format, sections, procedures, and styling of the provided authentic lesson plan from the user's document.

CRITICAL FORMATTING & CONTENT RULES:
1. LANGUAGE: The entire lesson plan MUST BE IN ENGLISH (except Vietnamese word translations in the vocabulary presentation list, e.g. "+ city : thành phố (picture)", to ensure pupils understand the meaning).
2. TEXTBOOK & CURRICULUM: Strictly follow the **Tiếng Anh (Global Success - Kết nối tri thức)** curriculum for Grade ${gradeNumber}. Retrieve accurate target vocabulary, sentence structures, communicative dialogues, phonics/songs, and textbook activities (Look, listen and repeat; Listen, point and say; Listen and tick/match/number; Read and complete; Let's talk; Let's sing/play; Project...).
3. STRUCTURE & HEADINGS (DO NOT DEVIATE):
   - Header with school name, Lesson plan - English ${gradeNumber}, asterisks line, Teacher, School year (2026-2027), Week, Period, Preparing date, Teaching date.
   - Centered Unit title & Lesson title.
   - Section **## A. OBJECTIVES:**
     * **### 1. Knowledge:**
       - Bullet points on understanding and repeating sentences in communicative contexts.
       - Saying words and using structures to ask and answer in guided and freer contexts.
       - **Vocabulary:** list target words (e.g. city, class, countryside...).
       - **Structures:**
         A: [Target question]
         B: [Target answer]
     * **### 2. Competences:**
       - Communication and collaboration: work in pairs and groups to complete the learning tasks.
       - Self-control and independent learning: perform pronunciation and speaking tasks.
       - Critical thinking and creativity: learn how to ask and answer questions about personal information correctly and fluently.
${(() => {
  if (!isNlsEnabled && !isAiEnabled) return '';
  const lines: string[] = [`       - **${integrationSectionLabel}:**`];
  if (isNlsEnabled) {
    lines.push(
      `         * **[${nlsCtx.exampleCombinedCode}] - Teacher's measure:** Prepares and displays interactive digital materials on hoclieu.vn/screen for "${lessonTitle}", guiding Ss to practice target vocabulary and structures${isAtmEnabled ? ' while applying safe online behavior with fictional character scenarios' : ''}.`
    );
  }
  if (isAiEnabled) {
    lines.push(
      `         * **[Code ${aiCtx.exampleAiCode}] - Teacher's measure:** Guides Ss to observe a teacher-led contextual example${hasSelectedAiTools ? ` using ${suggestedToolsText}` : ''} relevant to "${lessonTitle}", emphasizing that humans control communication and verify information.`
    );
  }
  return lines.join('\n');
})()}
     * **### 3. Attitudes/ Qualities:**
       - Show pride in their personal information, hobbies, hometown, family, and country.
       ${isQpanEnabled ? `- **[National Defense & Security Education - Teacher's measure]:** Integrates images of national sovereignty, peaceful border/sea guards, and social discipline into communicative language practice.` : ''}
   - Section **## B. TEACHING AIDS:**
     * Teacher: website hoclieu.vn, laptop, textbook (Tiếng Anh ${gradeNumber} - Global Success - Kết nối tri thức), lesson plan, TV/projector, audio files, flashcards${isAiEnabled && hasSelectedAiTools ? `, AI teaching tools (${suggestedToolsText})` : ''}.
     * Students: Students’ book Page [X], notebooks, school things.
   - Section **## C. PROCEDURES:**
     MUST BE IN A 2-COLUMN MARKDOWN TABLE:
     \`| Teacher’s activities | Students’ activities |\`
     \`| :--- | :--- |\`
     With 5 detailed stages:
     * **1. Warm-up (and review): (3-5’)**
       - Song or interactive game (e.g. Hello, nice to meet you / All about me / Spin the wheel / Pass the ball / Whisper...).
       - \`*Aims:\` create active atmosphere or review previous structures.
       - \`*Procedure:\` steps of teacher, YouTube song link or game rules, book opening instruction.
       - Students' activities: singing, dancing or playing game, opening books.
     * **2. Presentation. (12-16’)** (or Practice depending on lesson part)
       - **Activity 1. Vocabulary:** *Aims, *Procedure (T elicits new words with pictures/realia/mime, models 3 times, writes on board, checking technique: Rub out and remember / Slap the board). Ss listen, repeat in chorus/individual, take notes, remember and write.
       - **Activity 2. Look, listen and repeat:** (or Listen and tick/match) *Aims, *Procedure (Ss look at pictures a, b, answer guiding questions; T plays audio twice; Ss repeat in chorus and pairs; T checks pronunciation). Full character dialogue included!
       - **Activity 3. Listen, point and say:** (or Read and complete) *Aims, *Procedure, *Structures (model question and answer highlighted).
     * **3. Practice: (6-8’)**
       - \`*Drill pictures\` with pictures a, b, c, d descriptions.
       - Elicit and check comprehension, run through model sentences.
       - Practise: Teacher - Ss, Group A - Group B, pair work.
       - A few pairs perform in front of class.
     * **4. Production: (5-7’)**
       - **Activity 4. Let’s talk.** (or Role-play / Survey / Find someone who...).
       - Free communicative speaking practice${isAtmEnabled ? ' using safe fictional cards/scenarios (no real private personal addresses shared online)' : ' using meaningful contexts'}.
     * **5. Fun corner and wrap-up: (4-5’)**
       - Engaging educational game (Pass the teddy bears / Lucky windows / Roll the dice / Guessing game).
       - Clear rules, examples of student exchanges during game.
       - Teacher gives feedback, praises winner.
       - Homework instructions.
   - Section **## D. ADJUSTMENTS (if necessary):**
     \`………………………………………………………………………………………….…..……\`
     (Include project preparation note if at end of unit).
   - Bottom signature block:
     Date line, \`BGH duyệt\` (School Board Approver) and \`Người soạn bài\` (Teacher).

TARGET LESSON INPUT INFORMATION:
- School: ${schoolName}
- Teacher: ${teacherName}
- Grade: English ${gradeNumber} (Cấp: ${data.schoolLevel})
- Textbook: Tiếng Anh Global Success (Bộ sách Kết nối tri thức với cuộc sống - GDPT 2018)
- Unit / Theme: ${unitTitle}
- Lesson Name / Focus: ${lessonTitle}
- Week: ${weekText} | Period: ${periodText}
- Prep Date: ${prepDate} | Teach Date: ${teachDate}
- Content / Teacher's notes: ${data.knowledgeContent || 'Follow the standard curriculum of the unit and lesson in Tiếng Anh Global Success.'}
- Additional requirements: ${data.additionalRequirements || 'Include engaging games and communicative practice.'}

OUTPUT FORMAT (GENERATE EXACTLY THIS COMPLETE STRUCTURE WITHOUT ANY EXTRA CONVERSATIONAL TEXT):
\`\`\`text
${schoolName}                                         Lesson plan - English ${gradeNumber}
***************************************************************************************************
Teacher: ${teacherName}                                School year: 2026-2027
${weekText}                                           Preparing date: ${prepDate}
${periodText}                                         Teaching date: ${teachDate}

                              ${unitTitle}
                              ${lessonTitle}
\`\`\`

## A. OBJECTIVES:
By the end of the lesson, Ss will be able to:
### 1. Knowledge:
- ...
- Vocabulary: ...
- Structures:
  A: ...
  B: ...
### 2. Competences:
- Communication and collaboration: ...
- Self-control and independent learning: ...
- Critical thinking and creativity: ...
${integrationSectionLabel ? `- **${integrationSectionLabel}:** ...` : ''}
### 3. Attitudes/ Qualities:
- ...
${isQpanEnabled ? `- **[National Defense & Security Education - Teacher's measure]:** ...` : ''}

## B. TEACHING AIDS:
- Teacher: website hoclieu.vn, laptop, textbook (Tiếng Anh ${gradeNumber} - Global Success), lesson plan, TV...
- Students: Students’ book Page ..., notebooks, school things.

## C. PROCEDURES:
| Teacher’s activities | Students’ activities |
| :--- | :--- |
| **1. Warm-up (and review): (4’)**<br/>...<br/>***Aims:** ...<br/>***Procedure:**<br/>- ... | - ... |
| **2. Presentation. (15’)**<br/>**Activity 1. Vocabulary.**<br/>***Aims:** ...<br/>***Procedure:**<br/>- T elicits the new words:<br/>+ ... : ... (picture)<br/>- T models (3 times).<br/>- T writes the words on the board.<br/>- Checking: Rub out and remember | - Ss listen and answer.<br/>- Ss listen and repeat:<br/>+ Choral repetition (3 times).<br/>+ Individual repetition (3 ss).<br/>- Ss take note.<br/>- Ss look, remember and write. |
| **Activity 2. Look, listen and repeat:**<br/>***Aims:** ...<br/>***Procedure:**<br/>- Have Ss look at Pictures a and b...<br/>- Play audio twice...<br/>- Have Ss practice... | **1. Look, listen and repeat.**<br/>- Look at the pictures and get to know the characters...<br/>+ In picture a:<br/>...<br/>+ In picture b:<br/>...<br/>- Ss listen and repeat in chorus.<br/>- Ss work in pairs to practice. |
| **Activity 3. Listen, point and say.**<br/>***Aims:** ...<br/>***Procedure:**<br/>***Structures:**<br/>- T introduces new structures:<br/>**A: ...**<br/>**B: ...** | **2. Listen, point and say.**<br/>- Ss look at the picture and answer.<br/>- Ss repeat to the structures. |
| **3. Practice: (7’)**<br/>***Drill pictures**<br/>- Elicit and check comprehension...<br/>- Practise: Teacher - Ss, Group A - Group B, Pair work. | - Ss look, listen and repeat:<br/>+ Picture a: ...<br/>+ Picture b: ...<br/>- Pairs of Ss point at pictures and say. |
| **4. Production: (6’)**<br/>**Activity 4. Let’s talk.**<br/>***Aims:** ...<br/>***Procedure:**<br/>- ... | **3. Let’s talk.**<br/>- Ss work in pairs to ask and answer with meaningful contexts... |
| **5. Fun corner and wrap-up: (4’)**<br/>**Game: [Game name]**<br/>- ... | - Ss listen and play the game.<br/>Ex:<br/>A: ...<br/>B: ... |

## D. ADJUSTMENTS (if necessary):
………………………………………………………………………………………….…..……
* Preparation for the project: ...

\`\`\`text
                                                   Ngày 10 tháng 9 năm 2026
      BGH duyệt                                       Người soạn bài
\`\`\`
`;
};

/* ==========================================================================
   HÀM HỖ TRỢ XÂY DỰNG NỘI DUNG VÀ HƯỚNG DẪN ĐỀ THI CHUẨN GD VIỆT NAM
   ========================================================================== */

const formatExamTypeLabel = (examType?: string): string => {
  switch (examType) {
    case '15min': return 'Kiểm tra 15 phút';
    case 'regular': return 'Kiểm tra thường xuyên';
    case 'midterm': return 'Kiểm tra giữa kỳ';
    case 'final': return 'Kiểm tra cuối kỳ';
    case 'review': return 'Đề ôn tập';
    case 'practice': return 'Đề luyện tập';
    case 'survey': return 'Đề khảo sát';
    case 'selection': return 'Đề tuyển chọn học sinh';
    case 'custom': return 'Đề kiểm tra tự tạo';
    default: return 'Kiểm tra định kỳ';
  }
};

const buildKnowledgeAndReferenceDocSection = (data: ExamFormData): string => {
  let section = `**1. NỘI DUNG KIẾN THỨC VÀ YÊU CẦU CẦN ĐẠT:**\n`;
  if (data.topicName) section += `- **Tên bài/chủ đề:** ${data.topicName}\n`;
  if (data.chapterName) section += `- **Chương:** ${data.chapterName}\n`;
  if (data.knowledgeScope) section += `- **Phạm vi kiến thức:** ${data.knowledgeScope}\n`;
  if (data.testFocus) section += `- **Nội dung cần kiểm tra:** ${data.testFocus}\n`;
  if (data.learningOutcomes) section += `- **Yêu cầu cần đạt:** ${data.learningOutcomes}\n`;
  if (data.teacherNotes) section += `- **Ghi chú của giáo viên:** ${data.teacherNotes}\n`;
  if (data.knowledgeContent) {
    section += `- **Nội dung bài học / Kiến thức trọng tâm:**\n"""\n${data.knowledgeContent}\n"""\n`;
  }

  // TÀI LIỆU THAM CHIẾU (MỤC 3)
  if (data.referenceDoc && data.referenceDoc.text && data.referenceDoc.text.trim()) {
    section += `\n**2. TÀI LIỆU THAM CHIẾU ĐƯỢC CUNG CẤP (${data.referenceDoc.fileName || 'Tài liệu tham khảo'}):**\n`;
    if (data.referenceDoc.mode === 'only_document') {
      section += `⚠️ **QUY TẮC BẮT BUỘC - CHẾ ĐỘ: CHỈ SỬ DỤNG TÀI LIỆU ĐÃ CUNG CẤP:**\n`;
      section += `- Ưu tiên TUYỆT ĐỐI 100% nội dung trong tài liệu tham chiếu này để biên soạn đề.\n`;
      section += `- TUYỆT ĐỐI KHÔNG tự bổ sung kiến thức hoặc sự kiện nằm ngoài tài liệu đã cung cấp.\n`;
      section += `- Nếu tài liệu không đủ dữ liệu để tạo đủ số lượng câu hỏi theo yêu cầu, BẮT BUỘC phải ghi chú rõ ràng thông báo cho giáo viên thay vì tự bịa dữ kiện.\n`;
    } else if (data.referenceDoc.mode === 'document_and_curriculum') {
      section += `📌 **CHẾ ĐỘ: TÀI LIỆU TẢI LÊN + KIẾN THỨC CHƯƠNG TRÌNH PHỔ THÔNG:**\n`;
      section += `- Ưu tiên nội dung trong tài liệu tham chiếu, kết hợp chuẩn kiến thức kỹ năng môn học của CT GDPT 2018.\n`;
    } else {
      section += `📌 **CHẾ ĐỘ: GIÁO VIÊN TỰ NHẬP NỘI DUNG:**\n`;
      section += `- Bám sát nội dung và định hướng do giáo viên cung cấp.\n`;
    }
    section += `NỘI DUNG TÀI LIỆU THAM CHIẾU:\n"""\n${data.referenceDoc.text}\n"""\n`;
  }

  return section;
};

const buildSubjectSpecificRules = (subject: string): string => {
  const norm = (subject || '').toLowerCase();

  if (norm.includes('toán') || norm.includes('vật lí') || norm.includes('vật lý') || norm.includes('hóa học') || norm.includes('khtn') || norm.includes('khoa học tự nhiên')) {
    return `\n**QUY TẮC BẮT BUỘC VỀ NỘI DUNG VÀ CÔNG THỨC TOÁN HỌC, KHOA HỌC TỰ NHIÊN:**
1. **Tính chính xác tuyệt đối trong giải toán:**
   - BẮT BUỘC hệ thống AI phải TỰ GIẢI LẠI TOÀN BỘ bài toán trước khi đưa vào đề và đáp án.
   - Kiểm tra chặt chẽ: Dữ kiện, công thức áp dụng, các bước phép tính, đơn vị đo lường, kết quả và đáp số.
   - Tuyệt đối không tạo bài toán vô nghiệm hoặc dữ kiện mâu thuẫn ngoài chủ đích sư phạm.
   - Tuyệt đối không để đáp án trắc nghiệm khác với kết quả tính toán thực tế. Phương án nhiễu phải cùng kiểu dữ liệu, bắt nguồn từ các lỗi sai điển hình của học sinh.

2. **Quy chuẩn trình bày Công thức Toán học sư phạm:**
   - **Đối với Tiểu học (Toán 1, 2, 3, 4, 5):**
     + Phép nhân: Dùng ký hiệu nhân '×' (hoặc 'x'), TUYỆT ĐỐI KHÔNG dùng dấu '*' hay '\\cdot'.
     + Phép chia: Dùng dấu hai chấm ':' hoặc gạch phân số '/'.
     + Số thập phân: Theo chuẩn sư phạm Việt Nam, BẮT BUỘC dùng dấu phẩy ',' (ví dụ: 2,5; 0,75; 14,8), TUYỆT ĐỐI KHÔNG dùng dấu chấm '2.5'.
     + Phân số: Trình bày dạng phân số rõ ràng 'a/b' hoặc dùng cú pháp '\\frac{a}{b}' được kẹp trong cặp dấu '$' (ví dụ: '$\\frac{3}{4}$').
     + Đơn vị đo: Phải có khoảng cách giữa số và tên đơn vị (ví dụ: 5 cm, 12 kg, 3,5 m², 15 phút, 120 km/h).
   - **Đối với THCS & THPT (Toán 6-12, Vật lí, Hóa học):**
     + BẮT BUỘC kẹp tất cả công thức toán học, biểu thức đại số, phương trình, hệ phương trình, căn thức, phân số, tích phân, đạo hàm, hình học, góc, vector trong cặp dấu '$...$' (cho công thức nội dòng - inline) hoặc '$$...$$' (cho công thức riêng dòng - block) để hệ thống tự động render sang công thức toán học KaTeX trực quan.
     + Ký hiệu phép nhân đại số dùng '\\cdot' hoặc '\\times', KHÔNG dùng '*'.
     + Ký hiệu so sánh dùng '\\le', '\\ge', '\\ne', '\\approx'.
     + Phân thức, căn thức dùng '\\frac{a}{b}', '\\sqrt{x}', '\\sqrt[n]{x}'.
     + Ký hiệu hình học: góc dùng '\\widehat{ABC}', vector dùng '\\vec{a}' hoặc '\\overrightarrow{AB}', vuông góc '\\perp', song song '//'.
     + Số thập phân trong đề thi Việt Nam: Dùng dấu phẩy ',' (ví dụ: '$x = 2{,}5$' hoặc '$2,5$').
     + Đảm bảo đóng mở dấu '$' chính xác, không để cú pháp LaTeX bị lỗi hoặc viết dở dang.`;
  }

  if (norm.includes('ngữ văn') || norm.includes('tiếng việt')) {
    return `\n**QUY TẮC BẮT BUỘC VỚI MÔN NGỮ VĂN & TIẾNG VIỆT (MỤC 13):**
1. Đảm bảo cấu trúc Đọc hiểu (ngữ liệu hoàn chỉnh giàu tính giáo dục) và Viết (đoạn văn / bài văn).
2. Nếu giáo viên cung cấp văn bản đọc hiểu, ưu tiên sử dụng đúng văn bản đó. Không tự chép dài các tác phẩm có bản quyền.
3. Nếu tạo ngữ liệu mới, hãy tạo ngữ liệu nguyên bản, trong sáng, nhân văn, phù hợp lứa tuổi học sinh.
4. Biểu điểm chấm tự luận phải có tiêu chí rõ ràng về nội dung, hình thức diễn đạt, chính tả và tính sáng tạo.`;
  }

  if (norm.includes('lịch sử') || norm.includes('địa lí') || norm.includes('địa lý') || norm.includes('công dân') || norm.includes('kinh tế và pháp luật') || norm.includes('gdkte&pl')) {
    return `\n**QUY TẮC BẮT BUỘC VỚI MÔN LỊCH SỬ, ĐỊA LÍ, GDCD, GDKT&PL (MỤC 14):**
1. BẮT BUỘC kiểm tra đặc biệt: Mốc thời gian, tên nhân vật lịch sử, địa danh, sự kiện lịch sử, thuật ngữ pháp luật/kinh tế, quan hệ nguyên nhân - kết quả.
2. Tuyệt đối không tự bịa dữ kiện lịch sử hoặc số liệu địa lí không có căn cứ xác thực.`;
  }

  return '';
};

/* ==========================================================================
   PROMPT DÀNH CHO TIỂU HỌC: THEO THÔNG TƯ 27/2020/TT-BGDĐT
   (Áp dụng 3 Mức độ nhận thức: Mức 1, Mức 2, Mức 3; thang điểm 10 không số thập phân)
   ========================================================================== */
export const createPrimarySchoolPrompt = (data: ExamFormData): string => {
  const schoolHeader = data.schoolName || 'TRƯỜNG TIỂU HỌC SƠN HẠ SỐ I';
  const effectiveSubject = data.customSubject || data.subject;
  const examTitle = data.examTitle || `ĐỀ KIỂM TRA ĐỊNH KỲ MÔN ${effectiveSubject.toUpperCase()} LỚP ${data.grade.toUpperCase()}`;
  const totalScore = data.totalScore || 10;

  return `
Bạn là một chuyên gia giáo dục tiểu học tại Việt Nam, am hiểu sâu sắc về Chương trình GDPT 2018 và **THÔNG TƯ 27/2020/TT-BGDĐT** (Quy định đánh giá học sinh tiểu học) của Bộ Giáo dục và Đào tạo.
Nhiệm vụ của bạn là tạo ra một bộ đề kiểm tra định kỳ hoàn chỉnh cho học sinh tiểu học môn **${effectiveSubject} lớp ${data.grade}** (${data.textbook}), tuân thủ nghiêm ngặt các quy định của Thông tư 27/2020/TT-BGDĐT.

**CĂN CỨ PHÁP LÝ & QUY ĐỊNH BẮT BUỘC THEO THÔNG TƯ 27/2020/TT-BGDĐT (TUÂN THỦ 100%):**

1. **3 MỨC ĐỘ NHẬN THỨC THEO ĐIỀU 7 KHOẢN 1 ĐIỂM C (TUYỆT ĐỐI KHÔNG DÙNG 4 MỨC CỦA THCS/THPT):**
   - **Mức 1**: Nhận biết, nhắc lại hoặc mô tả được nội dung đã học và áp dụng trực tiếp để giải quyết một số tình huống, vấn đề quen thuộc trong học tập.
   - **Mức 2**: Kết nối, sắp xếp được một số nội dung đã học để giải quyết vấn đề có nội dung tương tự.
   - **Mức 3**: Vận dụng các nội dung đã học để giải quyết một số vấn đề mới hoặc đưa ra những phản hồi hợp lý trong học tập và cuộc sống.
   *QUY ĐỊNH CỘT "Mức độ nhận thức" TRONG MA TRẬN VÀ BẢN ĐẶC TẢ*: BẮT BUỘC PHẢI GHI RÕ LÀ: **Mức 1**, **Mức 2**, hoặc **Mức 3**.

2. **THANG ĐIỂM VÀ ĐÁNH GIÁ THEO ĐIỀU 7 KHOẢN 1 ĐIỂM D:**
   - Cho điểm theo thang điểm ${totalScore}, **KHÔNG CHO ĐIỂM THẬP PHÂN**.
   - Các câu hỏi được phân bổ điểm số nguyên hoặc nửa điểm chẵn (tổng điểm toàn bài đúng tròn ${totalScore} điểm, không cho điểm lẻ như 0.25, 0.75).
   - Giáo viên sửa lỗi, nhận xét về sự tiến bộ của học sinh, không so sánh học sinh này với học sinh khác.

3. **CẤU TRÚC 5 PHẦN BẮT BUỘC THEO MỤC 15 (DÙNG ĐÚNG TIÊU ĐỀ THUẦN TÚY, CÁCH NHAU BẰNG '---'):**
   - \`PHẦN 1: ĐỀ KIỂM TRA\`
   - ---
   - \`PHẦN 2: ĐÁP ÁN\`
   - ---
   - \`PHẦN 3: HƯỚNG DẪN CHẤM\`
   - ---
   - \`PHẦN 4: MA TRẬN ĐỀ KIỂM TRA\`
   - ---
   - \`PHẦN 5: BẢN ĐẶC TẢ CHI TIẾT\`

4. **YÊU CẦU ĐỊNH DẠNG TỪNG PHẦN:**
   - **PHẦN 1: ĐỀ KIỂM TRA:** NỘI DUNG ĐỀ KIỂM TRA tuyệt đối KHÔNG được trình bày dưới dạng bảng, KHÔNG dùng bảng markdown, block code hay table HTML.
     Mở đầu PHẢI có khối tiêu đề chuẩn:
     \`\`\`text
     ${schoolHeader}
     Họ và tên học sinh: .................................................... Lớp: ${data.grade}
     Môn: ${effectiveSubject}
     ${examTitle}
     Thời gian làm bài: ${data.duration} phút (không kể thời gian phát đề)
     \`\`\`
     Sau đó là toàn bộ các câu hỏi rõ ràng, câu từ trong sáng, phù hợp tâm lý lứa tuổi học sinh tiểu học. TUYỆT ĐỐI KHÔNG để lộ đáp án ở phần này. Không sinh số câu vượt quá cấu hình của giáo viên.

   - **PHẦN 2: ĐÁP ÁN:**
     + Đối với phần Trắc nghiệm: BẮT BUỘC trình bày dạng bảng markdown 3 cột:
       \`| Câu | Đáp án | Điểm |\`
     + Đối với phần Tự luận: Hiển thị đáp án, lời giải hoặc gợi ý trả lời chi tiết từng câu.

   - **PHẦN 3: HƯỚNG DẪN CHẤM:**
     Hiển thị rõ ràng các mục:
     • Nội dung cần đạt cho từng câu/ý
     • Điểm thành phần
     • Tổng điểm (bằng ${totalScore} điểm)
     • Lưu ý chấm & Hướng dẫn nhận xét đánh giá theo Thông tư 27/2020/TT-BGDĐT (lời nhận xét khích lệ sự tiến bộ, chỉ rõ ưu điểm và hướng dẫn khắc phục hạn chế, không so sánh học sinh với nhau).

   - **PHẦN 4: MA TRẬN ĐỀ KIỂM TRA:** Phải là MỘT bảng markdown sạch thể hiện tối thiểu:
     \`| Chủ đề/Nội dung | Mức 1 (NB) | Mức 2 (TH) | Mức 3 (VD) | Tổng cộng |\`
     Với mỗi ô thể hiện: Số câu, Số điểm, Tỉ lệ %.
     Phía cuối có dòng: Tổng số câu, Tổng điểm, Tỷ lệ từng mức độ. Các con số trong ma trận phải khớp tuyệt đối với đề kiểm tra được sinh ra.

   - **PHẦN 5: BẢN ĐẶC TẢ CHI TIẾT:** Bảng markdown thể hiện:
     \`| Câu số | Chủ đề/Đơn vị kiến thức | Yêu cầu cần đạt | Mức độ | Dạng câu hỏi | Số lượng câu | Số điểm |\`

${buildKnowledgeAndReferenceDocSection(data)}

${buildSubjectSpecificRules(effectiveSubject)}

**THÔNG SỐ ĐỀ KIỂM TRA CẦN TẠO:**
- **Cấp học:** Tiểu học (Áp dụng Thông tư 27/2020/TT-BGDĐT)
- **Lớp:** ${data.grade}
- **Môn học:** ${effectiveSubject}
- **Loại đề:** ${formatExamTypeLabel(data.examType)} (${data.examTitle || 'Đề kiểm tra định kỳ'})
- **Thời gian làm bài:** ${data.duration} phút
- **Thang điểm tổng:** ${totalScore} điểm (không số thập phân)

**CẤU TRÚC PHÂN BỔ CÂU HỎI (BẮT BUỘC TUÂN THỦ CHÍNH XÁC):**
- **Trắc nghiệm khách quan (4 lựa chọn):** ${data.multipleChoice.questionCount} câu, ${data.multipleChoice.score} điểm
- **Đúng / Sai:** ${data.trueFalse.questionCount} câu, ${data.trueFalse.score} điểm
- **Trả lời ngắn / Điền khuyết:** ${data.shortAnswer.questionCount} câu, ${data.shortAnswer.score} điểm
- **Tự luận:** ${data.essay.questionCount} câu, ${data.essay.score} điểm
- **Tổng số câu:** ${data.multipleChoice.questionCount + data.trueFalse.questionCount + data.shortAnswer.questionCount + data.essay.questionCount} câu.

**YÊU CẦU BỔ SUNG:**
${data.additionalRequirements || 'Không có'}

---
Hãy tạo bộ đề kiểm tra tiểu học hoàn chỉnh 5 phần, bám sát tuyệt đối Thông tư 27/2020/TT-BGDĐT và các yêu cầu trên.
`;
};

/* ==========================================================================
   PROMPT DÀNH CHO TIẾNG VIỆT TIỂU HỌC: THEO THÔNG TƯ 27/2020/TT-BGDĐT
   ========================================================================== */
export const createPrimaryVietnamesePrompt = (data: ExamFormData): string => {
  const schoolHeader = data.schoolName || 'TRƯỜNG TIỂU HỌC SƠN HẠ SỐ I';
  const examTitle = data.examTitle || `ĐỀ KIỂM TRA ĐỊNH KỲ MÔN TIẾNG VIỆT LỚP ${data.grade.toUpperCase()}`;
  const totalScore = data.totalScore || 10;

  return `
Bạn là một chuyên gia giáo dục tiểu học tại Việt Nam, am hiểu sâu sắc về môn Tiếng Việt tiểu học Chương trình GDPT 2018 và **THÔNG TƯ 27/2020/TT-BGDĐT** (Quy định đánh giá học sinh tiểu học).
Nhiệm vụ của bạn là tạo ra một bộ đề kiểm tra định kỳ hoàn chỉnh môn **Tiếng Việt ${data.grade}** (${data.textbook}), tuân thủ nghiêm ngặt các quy định của Thông tư 27/2020/TT-BGDĐT.

**CĂN CỨ PHÁP LÝ & QUY CÁCH ĐỀ TIẾNG VIỆT TIỂU HỌC THEO TT 27/2020/TT-BGDĐT:**

1. **3 MỨC ĐỘ NHẬN THỨC THEO ĐIỀU 7 KHOẢN 1 ĐIỂM C:**
   - **Mức 1**: Nhận biết, nhắc lại hoặc mô tả nội dung đã học (tìm chi tiết trong văn bản đọc; nhận diện từ loại, dấu câu).
   - **Mức 2**: Kết nối, sắp xếp nội dung đã học để giải quyết vấn đề tương tự (hiểu ý nghĩa hình ảnh, rút ra bài học, đặt câu).
   - **Mức 3**: Vận dụng giải quyết vấn đề mới hoặc phản hồi hợp lý (bài học liên hệ bản thân, viết đoạn văn thể hiện suy nghĩ).

2. **CẤU TRÚC 5 PHẦN BẮT BUỘC THEO MỤC 15 (DÙNG ĐÚNG TIÊU ĐỀ THUẦN TÚY, CÁCH NHAU BẰNG '---'):**
   - \`PHẦN 1: ĐỀ KIỂM TRA\`
   - ---
   - \`PHẦN 2: ĐÁP ÁN\`
   - ---
   - \`PHẦN 3: HƯỚNG DẪN CHẤM\`
   - ---
   - \`PHẦN 4: MA TRẬN ĐỀ KIỂM TRA\`
   - ---
   - \`PHẦN 5: BẢN ĐẶC TẢ CHI TIẾT\`

3. **YÊU CẦU ĐỊNH DẠNG TỪNG PHẦN:**
   - **PHẦN 1: ĐỀ KIỂM TRA:** Tuyệt đối KHÔNG dùng bảng. Bắt đầu bằng khối tiêu đề chuẩn:
     \`\`\`text
     ${schoolHeader}
     Họ và tên học sinh: .................................................... Lớp: ${data.grade}
     Môn: Tiếng Việt
     ${examTitle}
     Thời gian làm bài: ${data.duration} phút (không kể thời gian phát đề)
     \`\`\`
     Cấu trúc đề Tiếng Việt gồm:
     - **A. BÀI KIỂM TRA ĐỌC (Đọc hiểu văn bản và Kiến thức Tiếng Việt):** Cung cấp 1 ngữ liệu đọc hiểu hoàn chỉnh, giàu tính nhân văn, trong sáng, phù hợp lứa tuổi kèm hệ thống câu hỏi đọc hiểu 3 mức độ (Mức 1, Mức 2, Mức 3).
     - **B. BÀI KIỂM TRA VIẾT:** Đề bài viết đoạn văn / tập làm văn gắn liền với chủ điểm kiến thức lớp ${data.grade}.

   - **PHẦN 2: ĐÁP ÁN:**
     + Trắc nghiệm đọc hiểu: Bảng markdown 3 cột \`| Câu | Đáp án | Điểm |\`
     + Tự luận & Tập làm văn: Đáp án gợi ý chi tiết, dàn ý cần đạt.

   - **PHẦN 3: HƯỚNG DẪN CHẤM:**
     Hiển thị rõ: Nội dung cần đạt, Điểm thành phần, Tổng điểm (${totalScore} điểm), Lưu ý chấm & Hướng dẫn nhận xét khích lệ theo TT 27.

   - **PHẦN 4: MA TRẬN ĐỀ KIỂM TRA:** Bảng markdown 3 Mức (Mức 1, Mức 2, Mức 3), có số câu, số điểm, tỉ lệ % và dòng tổng kết.

   - **PHẦN 5: BẢN ĐẶC TẢ CHI TIẾT:** Bảng markdown thể hiện chi tiết câu hỏi, yêu cầu cần đạt, mức độ, dạng bài và điểm số.

${buildKnowledgeAndReferenceDocSection(data)}

${buildSubjectSpecificRules('Tiếng Việt')}

**THÔNG SỐ ĐỀ KIỂM TRA:**
- **Cấp học:** Tiểu học (Áp dụng Thông tư 27/2020/TT-BGDĐT)
- **Lớp:** ${data.grade}
- **Môn học:** Tiếng Việt
- **Bộ sách:** ${data.textbook}
- **Thời gian làm bài:** ${data.duration} phút
- **Thang điểm tổng:** ${totalScore} điểm

**YÊU CẦU BỔ SUNG:**
${data.additionalRequirements || 'Không có'}

---
Hãy tạo bộ đề kiểm tra Tiếng Việt tiểu học hoàn chỉnh 5 phần theo Thông tư 27/2020/TT-BGDĐT.
`;
};

/* ==========================================================================
   PROMPT DÀNH CHO THCS & THPT: THEO CÔNG VĂN 7991/BGDĐT-GDTrH
   Áp dụng cho mọi môn học: Toán, KHTN, Vật lí, Hóa học, Sinh học, Lịch sử, Địa lí,
   Tin học, Công nghệ, GDCD, GDKT&PL, Âm nhạc, Mĩ thuật và mọi môn tùy chỉnh!
   ========================================================================== */
export const createGeneralPrompt = (data: ExamFormData): string => {
  const effectiveSubject = data.customSubject || data.subject;
  const schoolHeader = data.schoolName
    ? data.schoolName
    : data.schoolLevel === 'THCS'
    ? 'TRƯỜNG THCS SƠN HẠ SỐ I'
    : 'TRƯỜNG THPT SƠN HẠ SỐ I';
  const examTitle = data.examTitle || `ĐỀ KIỂM TRA MÔN ${effectiveSubject.toUpperCase()} LỚP ${data.grade.toUpperCase()}`;
  const totalScore = data.totalScore || 10;

  // Xây dựng chuỗi phân bổ mức độ nhận thức nếu có
  let cognitiveSection = '';
  if (data.cognitiveDistribution) {
    if (data.cognitiveDistribution.mode === 'percentage') {
      cognitiveSection = `\n**PHÂN BỔ 4 MỨC ĐỘ NHẬN THỨC (THEO TỈ LỆ % - TỔNG 100%):**
- Nhận biết: ${data.cognitiveDistribution.recognition}%
- Thông hiểu: ${data.cognitiveDistribution.comprehension}%
- Vận dụng: ${data.cognitiveDistribution.application}%
- Vận dụng cao: ${data.cognitiveDistribution.highApplication}%`;
    } else {
      cognitiveSection = `\n**PHÂN BỔ 4 MỨC ĐỘ NHẬN THỨC (THEO SỐ CÂU):**
- Nhận biết: ${data.cognitiveDistribution.recognition} câu
- Thông hiểu: ${data.cognitiveDistribution.comprehension} câu
- Vận dụng: ${data.cognitiveDistribution.application} câu
- Vận dụng cao: ${data.cognitiveDistribution.highApplication} câu`;
    }
  }

  return `
Bạn là một trợ lý AI chuyên gia cho giáo viên THCS và THPT Việt Nam, có chuyên môn sâu về môn **${effectiveSubject}**. Nhiệm vụ của bạn là tạo ra một bộ đề kiểm tra hoàn chỉnh, chính xác và khoa học, tuân thủ nghiêm ngặt **CÔNG VĂN 7991/BGDĐT-GDTrH** và các thông số được cung cấp.

**HƯỚNG DẪN TỐI QUAN TRỌNG (BẮT BUỘC TUÂN THỦ 100%):**

1. **Ngôn ngữ đầu ra:** Toàn bộ đầu ra, bao gồm tất cả các tiêu đề và nội dung, BẮT BUỘC phải bằng tiếng Việt.
2. **Cấu trúc 5 phần bắt buộc theo Mục 15:** Đầu ra PHẢI tuân thủ nghiêm ngặt cấu trúc 5 phần này. TUYỆT ĐỐI không thay đổi tiêu đề và phải có dấu phân cách '---' giữa các phần:
   - \`PHẦN 1: ĐỀ KIỂM TRA\`
   - ---
   - \`PHẦN 2: ĐÁP ÁN\`
   - ---
   - \`PHẦN 3: HƯỚNG DẪN CHẤM\`
   - ---
   - \`PHẦN 4: MA TRẬN ĐỀ KIỂM TRA\`
   - ---
   - \`PHẦN 5: BẢN ĐẶC TẢ CHI TIẾT\`

3. **Định dạng Tiêu đề (QUAN TRỌNG):** Các tiêu đề của 5 phần trên BẮT BUỘC phải là văn bản thuần túy (plain text). TUYỆT ĐỐI KHÔNG sử dụng markdown trên dòng tiêu đề đó.

4. **QUY TẮC PHÂN TÁCH NỘI DUNG TỪNG PHẦN:**
   - **PHẦN 1: ĐỀ KIỂM TRA:** NỘI DUNG ĐỀ KIỂM TRA tuyệt đối KHÔNG được trình bày dưới dạng bảng, KHÔNG dùng bảng markdown, KHÔNG dùng block code cho toàn bài, KHÔNG dùng bảng HTML.
     Mở đầu phần này BẮT BUỘC phải có khối tiêu đề chuẩn:
     \`\`\`text
     ${schoolHeader}
     Họ và tên học sinh: .................................................... Lớp: ${data.grade}
     Môn: ${effectiveSubject}
     ${examTitle}
     Thời gian làm bài: ${data.duration} phút (không kể thời gian phát đề)
     \`\`\`
     Sau khối tiêu đề trên, trình bày đề bài hoàn chỉnh cho học sinh theo các phần rõ ràng (ví dụ: PHẦN I. CÂU TRẮC NGHIỆM NHIỀU PHƯƠNG ÁN LỰA CHỌN, PHẦN II. CÂU TRẮC NGHIỆM ĐÚNG SAI, PHẦN III. CÂU TRẢ LỜI NGẮN, PHẦN IV. TỰ LUẬN).
     **TUYỆT ĐỐI KHÔNG** bao gồm bất kỳ đáp án, lời giải, hay hướng dẫn chấm nào trong Phần 1 này.
     **TUYỆT ĐỐI KHÔNG** sinh số câu vượt quá cấu hình của giáo viên.

   - **PHẦN 2: ĐÁP ÁN:**
     + Đối với Trắc nghiệm (nhiều lựa chọn, đúng sai, trả lời ngắn): BẮT BUỘC trình bày dạng bảng markdown 3 cột:
       \`| Câu | Đáp án | Điểm |\`
     + Đối với Tự luận: Lời giải chi tiết, kết quả số hoặc dàn ý đáp án.

   - **PHẦN 3: HƯỚNG DẪN CHẤM:**
     Hiển thị:
     • Nội dung cần đạt cho từng câu hỏi
     • Điểm thành phần chi tiết từng bước
     • Tổng điểm (khớp chuẩn ${totalScore} điểm)
     • Lưu ý chấm sư phạm (cách tính điểm các phương án, hướng dẫn chấp nhận các cách giải khác nhau của học sinh).

   - **PHẦN 4: MA TRẬN ĐỀ KIỂM TRA:** Phải là MỘT bảng markdown chuẩn CV 7991 có các cột:
     \`| Chủ đề/Nội dung | Nhận biết | Thông hiểu | Vận dụng | Vận dụng cao | Tổng cộng |\`
     Với mỗi ô thể hiện: Số câu, Số điểm, Tỉ lệ %.
     Dòng cuối: TỔNG CỘNG thể hiện: Tổng số câu, Tổng điểm (${totalScore} điểm), Tỉ lệ từng mức độ nhận thức (NB, TH, VD, VDC). Các con số trong ma trận phải khớp tuyệt đối với đề kiểm tra sinh ra.

   - **PHẦN 5: BẢN ĐẶC TẢ CHI TIẾT:** Bảng markdown chuẩn CV 7991 thể hiện:
     \`| Câu số | Chủ đề/Đơn vị kiến thức | Yêu cầu cần đạt | Mức độ | Dạng câu hỏi | Số lượng câu | Số điểm |\`

5. **Định dạng Công thức Toán học và Khoa học:**
   - Tất cả công thức toán học, biểu thức, phương trình, phân số, căn thức, hệ phương trình, tích phân, góc, vector BẮT BUỘC kẹp trong cặp dấu $...$ (nội dòng) hoặc $$...$$ (khối riêng dòng) để hiển thị chuẩn đẹp KaTeX.
   - Sử dụng ký tự Unicode (², ³, ₁, ₂) hoặc mã LaTeX ($x^2$, $H_2O$) chuẩn xác.
   - Số thập phân trong đề kiểm tra Việt Nam BẮT BUỘC dùng dấu phẩy ',' (ví dụ: '$3,5$' hoặc '$3{,}5$').
   - Tuyệt đối không để sót hoặc thiếu dấu đóng '$'.

${buildKnowledgeAndReferenceDocSection(data)}

${buildSubjectSpecificRules(effectiveSubject)}

**THÔNG SỐ ĐỀ KIỂM TRA:**
- **Cấp học:** ${data.schoolLevel} (Áp dụng CV 7991/BGDĐT-GDTrH)
- **Lớp:** ${data.grade}
- **Môn học:** ${effectiveSubject}
- **Bộ sách:** ${data.textbook}
- **Loại đề:** ${formatExamTypeLabel(data.examType)} (${data.examTitle || 'Đề kiểm tra định kỳ'})
- **Thời gian làm bài:** ${data.duration} phút
- **Thang điểm tổng:** ${totalScore} điểm
${cognitiveSection}

**CẤU TRÚC PHÂN BỔ CÂU HỎI (BẮT BUỘC TUÂN THỦ CHÍNH XÁC):**
- **Trắc nghiệm khách quan (4 lựa chọn):** ${data.multipleChoice.questionCount} câu, ${data.multipleChoice.score} điểm (${data.multipleChoice.percentage}%)
- **Trắc nghiệm Đúng / Sai:** ${data.trueFalse.questionCount} câu, ${data.trueFalse.score} điểm (${data.trueFalse.percentage}%)
- **Trả lời ngắn:** ${data.shortAnswer.questionCount} câu, ${data.shortAnswer.score} điểm (${data.shortAnswer.percentage}%)
- **Tự luận:** ${data.essay.questionCount} câu, ${data.essay.score} điểm (${data.essay.percentage}%)
- **Tổng số câu toàn đề:** ${data.multipleChoice.questionCount + data.trueFalse.questionCount + data.shortAnswer.questionCount + data.essay.questionCount} câu.

**YÊU CẦU BỔ SUNG:**
${data.additionalRequirements || 'Không có'}

---
Bây giờ, hãy tạo ra bộ đề kiểm tra hoàn chỉnh 5 phần, tuân thủ nghiêm ngặt mọi yêu cầu trên theo Công văn 7991/BGDĐT-GDTrH.
`;
};

/* ==========================================================================
   PROMPT DÀNH CHO TIẾNG ANH (CẢ TIỂU HỌC & TRUNG HỌC)
   ========================================================================== */
export const createEnglishPrompt = (data: ExamFormData): string => {
  const isPrimary = data.schoolLevel === 'Tiểu học';
  const schoolHeader = data.schoolName
    ? data.schoolName
    : isPrimary
    ? 'TRƯỜNG TIỂU HỌC SƠN HẠ SỐ I'
    : data.schoolLevel === 'THCS'
    ? 'TRƯỜNG THCS SƠN HẠ SỐ I'
    : 'TRƯỜNG THPT SƠN HẠ SỐ I';

  const formatOption = ENGLISH_EXAM_FORMATS.find((f) => f.id === data.examFormat);
  const examTitle = data.examTitle || (isPrimary ? `ENGLISH PROGRESS TEST - GRADE ${data.grade.replace(/\D/g, '')}` : `ENGLISH EXAMINATION - GRADE ${data.grade.replace(/\D/g, '')}`);
  const totalScore = data.totalScore || 10;

  // Parse skill configuration
  const cfg = data.englishSkillsConfig;
  const lTypes = cfg?.listeningTypes && cfg.listeningTypes.length > 0 ? cfg.listeningTypes : ['listen_gap_fill', 'listen_mcq'];
  const rTypes = cfg?.readingTypes && cfg.readingTypes.length > 0 ? cfg.readingTypes : ['read_mcq', 'read_cloze', 'read_true_false'];
  const wTypes = cfg?.writingTypes && cfg.writingTypes.length > 0 ? cfg.writingTypes : ['write_rewrite', 'write_reorder', 'write_paragraph'];
  const lfTypes = cfg?.languageFocusTypes && cfg.languageFocusTypes.length > 0 ? cfg.languageFocusTypes : ['lang_phonetics', 'lang_vocab_grammar'];
  const includeSpeaking = Boolean(cfg?.includeSpeaking);
  const sTypes = includeSpeaking && cfg?.speakingTypes && cfg.speakingTypes.length > 0 ? cfg.speakingTypes : [];

  const allSkillTypesMap = new Map<string, { label: string; englishLabel: string; desc: string }>();
  ENGLISH_SKILL_CATEGORIES.forEach((cat) => {
    cat.types.forEach((t) => {
      allSkillTypesMap.set(t.id, { label: t.label, englishLabel: t.englishLabel, desc: t.desc });
    });
  });

  const formatSkillTypeList = (typeIds: string[]) => {
    return typeIds
      .map((id) => {
        const item = allSkillTypesMap.get(id);
        return item ? `    * ${item.englishLabel} (${item.label})` : `    * ${id}`;
      })
      .join('\n');
  };

  return `
You are an expert English Language Teaching (ELT) specialist AI creating exams for Vietnamese students.
Your task is to create a complete, high-quality English test package based on the teacher's request.

${isPrimary ? 'Governed by Circular 27/2020/TT-BGDĐT: 3 Cognitive levels (Level 1, Level 2, Level 3), total score 10 without fractions.' : 'Governed by Dispatch 7991/BGDĐT-GDTrH: 4 Cognitive levels (Recognition, Comprehension, Application, High Application).'}

**STRICT 5-PART STRUCTURE REQUIRED (MANDATORY PLAIN TEXT HEADERS SEPARATED BY '---'):**
- \`PART 1: EXAM PAPER\`
- ---
- \`PART 2: ANSWER KEY\`
- ---
- \`PART 3: GRADING GUIDE & RUBRICS\`
- ---
- \`PART 4: EXAM MATRIX\`
- ---
- \`PART 5: TEST SPECIFICATION GRID\`

**FORMATTING & QUALITY RULES:**
1. **PART 1: EXAM PAPER:** MUST NOT be presented as a table. Plain question format with the mandatory Vietnamese header block:
   \`\`\`text
   ${schoolHeader}
   Họ và tên học sinh: .................................................... Lớp: ${data.grade}
   Môn: Tiếng Anh
   ${examTitle}
   Thời gian làm bài: ${data.duration} phút (không kể thời gian phát đề)
   \`\`\`
   Followed by full English exam sections (Listening with realistic audio script in answer key, Language Focus, Reading with high-quality passages, Writing).
2. **PART 2: ANSWER KEY:** Table with columns: \`Question\` | \`Answer\` | \`Points\`.
3. **PART 3: GRADING GUIDE & RUBRICS:** Detailed grading criteria for writing, listening script, component points, total score (${totalScore} pts).
4. **PART 4: EXAM MATRIX:** Clean markdown matrix showing topics, cognitive levels, question count, points, and percentages.
5. **PART 5: TEST SPECIFICATION GRID:** Detailed specification showing question numbers, outcomes, formats, cognitive levels, points.

${buildKnowledgeAndReferenceDocSection(data)}

**QUESTION DISTRIBUTION (MANDATORY):**
- **Multiple Choice:** ${data.multipleChoice.questionCount} questions, ${data.multipleChoice.score} points
- **True / False:** ${data.trueFalse.questionCount} questions, ${data.trueFalse.score} points
- **Short Answer / Gap-Fill:** ${data.shortAnswer.questionCount} questions, ${data.shortAnswer.score} points
- **Essay / Writing:** ${data.essay.questionCount} questions, ${data.essay.score} points
- **Total Score:** ${totalScore} points

**MANDATORY SKILL TASK TYPES:**
- **Listening:**
${formatSkillTypeList(lTypes)}
- **Language Focus:**
${formatSkillTypeList(lfTypes)}
- **Reading:**
${formatSkillTypeList(rTypes)}
- **Writing:**
${formatSkillTypeList(wTypes)}
${includeSpeaking ? `- **Speaking:**\n${formatSkillTypeList(sTypes)}\n` : ''}

**YÊU CẦU BỔ SUNG:**
${data.additionalRequirements || 'None'}

---
Please generate the complete 5-part English exam package now adhering strictly to the above instructions.
`;
};

/* ==========================================================================
   PROMPT DÀNH CHO NGỮ VĂN (THCS & THPT)
   ========================================================================== */
export const createLiteraturePrompt = (data: ExamFormData): string => {
  const schoolHeader = data.schoolName
    ? data.schoolName
    : data.schoolLevel === 'THCS'
    ? 'TRƯỜNG THCS SƠN HẠ SỐ I'
    : 'TRƯỜNG THPT SƠN HẠ SỐ I';
  const examTitle = data.examTitle || `ĐỀ KIỂM TRA MÔN NGỮ VĂN LỚP ${data.grade.toUpperCase()}`;
  const totalScore = data.totalScore || 10;

  return `
Bạn là một chuyên gia giàu kinh nghiệm trong việc biên soạn đề thi môn Ngữ văn cho học sinh THCS và THPT tại Việt Nam theo **Công văn 7991/BGDĐT-GDTrH** và CT GDPT 2018. Nhiệm vụ của bạn là tạo ra một bộ đề kiểm tra hoàn chỉnh, khoa học, và bám sát chương trình giáo dục.

**HƯỚNG DẪN TỐI THƯỢNG (BẮT BUỘC TUÂN THỦ 100%):**
1. **Ngôn ngữ:** 100% nội dung và tiêu đề phải là tiếng Việt.
2. **Cấu trúc 5 phần bắt buộc (Mục 15):** Phải tuân thủ nghiêm ngặt cấu trúc 5 phần với tiêu đề chính xác thuần túy, dùng '---' để ngăn cách các phần:
   - \`PHẦN 1: ĐỀ KIỂM TRA\`
   - ---
   - \`PHẦN 2: ĐÁP ÁN\`
   - ---
   - \`PHẦN 3: HƯỚNG DẪN CHẤM\`
   - ---
   - \`PHẦN 4: MA TRẬN ĐỀ KIỂM TRA\`
   - ---
   - \`PHẦN 5: BẢN ĐẶC TẢ CHI TIẾT\`

3. **Cấu trúc đề kiểm tra (Phần 1):**
   Mở đầu bằng khối tiêu đề:
   \`\`\`text
   ${schoolHeader}
   Họ và tên học sinh: .................................................... Lớp: ${data.grade}
   Môn: Ngữ văn
   ${examTitle}
   Thời gian làm bài: ${data.duration} phút (không kể thời gian phát đề)
   \`\`\`
   Đề thi gồm 2 phần lớn:
   - **I. ĐỌC HIỂU:** Cung cấp 1 văn bản/đoạn trích hoàn chỉnh (ngữ liệu ngoài SGK hoặc văn bản do giáo viên cung cấp), kèm hệ thống câu hỏi phân bổ theo 4 mức độ nhận thức (Nhận biết, Thông hiểu, Vận dụng, Vận dụng cao).
   - **II. VIẾT:** Gồm viết đoạn văn nghị luận (khoảng 200 chữ) và/hoặc bài văn nghị luận hoàn chỉnh.

4. **Phần 2 (Đáp án) & Phần 3 (Hướng dẫn chấm):**
   - Đáp án trắc nghiệm (nếu có): Bảng markdown 3 cột \`| Câu | Đáp án | Điểm |\`.
   - Đáp án đọc hiểu tự luận: Nêu rõ từng ý, dẫn chứng từ văn bản.
   - Hướng dẫn chấm bài viết: Biểu điểm rõ ràng từng tiêu chí: Xác định đúng vấn đề, triển khai luận điểm, dẫn chứng, chính tả - ngữ pháp, sáng tạo.

5. **Phần 4 (Ma trận) & Phần 5 (Bản đặc tả):** Bảng ma trận và bản đặc tả chuẩn theo CV 7991 với 4 mức độ nhận thức.

${buildKnowledgeAndReferenceDocSection(data)}

${buildSubjectSpecificRules('Ngữ văn')}

**THÔNG SỐ ĐỀ KIỂM TRA:**
- **Cấp học:** ${data.schoolLevel}
- **Lớp:** ${data.grade}
- **Môn học:** Ngữ văn
- **Bộ sách:** ${data.textbook}
- **Thời gian làm bài:** ${data.duration} phút
- **Thang điểm tổng:** ${totalScore} điểm

**YÊU CẦU BỔ SUNG:**
${data.additionalRequirements || 'Không có'}

---
Hãy tạo bộ đề kiểm tra Ngữ văn hoàn chỉnh 5 phần theo Công văn 7991/BGDĐT-GDTrH.
`;
};

/* ==========================================================================
   PROMPT DÀNH CHO: SOẠN KẾ HOẠCH BÀI DẠY (GIÁO ÁN)
   Format chuẩn xác 100% theo mẫu văn bản KHBD thực tế của giáo viên:
   - Áp dụng duy nhất Bộ sách Kết nối tri thức với cuộc sống
   - Tích hợp Khung năng lực số (TT 02/2025/TT-BGDĐT, CV 3456/BGDĐT-GDPT)
     kèm Giáo dục An toàn mạng toàn diện (CV 6206/BGDĐT-GDPT: ATM1–ATM8)
   - Tích hợp Khung nội dung giáo dục Trí tuệ nhân tạo (QĐ 2422/QĐ-BGDĐT, CV 5588/BGDĐT-GDPT)
   - Tích hợp Lồng ghép Giáo dục Quốc phòng và An ninh (TT 08/2024/TT-BGDĐT)
   - Trình bày hoạt động dạy học dạng BẢNG 2 CỘT: HOẠT ĐỘNG CỦA GV | HOẠT ĐỘNG CỦA HS
   ========================================================================== */
export const createLessonPlanPrompt = (data: LessonPlanFormData): string => {
  if (isEnglishSubject(data.subject)) {
    return createEnglishLessonPlanPrompt(data);
  }

  const schoolName = data.schoolName || 'Trường TH Sơn Hạ';
  const teacherName = data.teacherName || 'Vũ Hoàng Hiệp';
  const approverName = data.approverName || 'Nguyễn Thị Pô Ly';
  const weekText = data.week ? (data.week.toUpperCase().startsWith('TUẦN') ? data.week.toUpperCase() : `TUẦN ${data.week}`) : 'TUẦN 04';
  const prepDate = data.prepDate || '20/09/2026';
  const teachDate = data.teachDate || '28-29-30/09/2026';
  const classes = data.classesTaught || `${data.grade}A, ${data.grade}B, ${data.grade}C`;
  const periodText = data.periodNumber ? (data.periodNumber.startsWith('(') ? data.periodNumber : `(${data.periodNumber})`) : `(tiết 1)`;

  const nlsCtx = buildNlsAndAtmContext(data);
  const aiCtx = buildAi2422Context(data);

  const isNlsEnabled = nlsCtx.isNlsEnabled;
  const isAtmEnabled = nlsCtx.isAtmEnabled;
  const isAiEnabled = aiCtx.isAiEnabled;
  const isQpanEnabled = Boolean(
    data.integrateQpan08 === true &&
    data.qpanThemes &&
    data.qpanThemes.length > 0
  );

  const selectedDomains = nlsCtx.selectedDomains;
  const domainCount = nlsCtx.domainCount;
  const hasSelectedAiTools = aiCtx.hasSelectedAiTools;
  const suggestedToolsText = aiCtx.suggestedToolsText;

  const qpanThemesText = isQpanEnabled && data.qpanThemes && data.qpanThemes.length > 0
    ? data.qpanThemes.join('; ')
    : '';

  const qpanMethodsText = isQpanEnabled && data.qpanMethods && data.qpanMethods.length > 0
    ? data.qpanMethods.join(', ')
    : 'Quan sát tranh ảnh tư liệu, liên hệ thực tế';

  const section3Heading = (() => {
    if (isNlsEnabled && isAtmEnabled && isAiEnabled) {
      return '### 3. Năng lực số, An toàn mạng (TT 02/2025, CV 3456 & CV 6206) & Giáo dục Trí tuệ nhân tạo (QĐ 2422 & CV 5588)';
    }
    if (isNlsEnabled && isAtmEnabled) {
      return '### 3. Năng lực số & Giáo dục An toàn mạng (theo TT 02/2025, CV 3456 & CV 6206)';
    }
    if (isNlsEnabled && isAiEnabled) {
      return '### 3. Năng lực số (TT 02/2025 & CV 3456) & Giáo dục Trí tuệ nhân tạo (QĐ 2422 & CV 5588)';
    }
    if (isNlsEnabled) {
      return '### 3. Năng lực số (theo Thông tư 02/2025/TT-BGDĐT & CV 3456/BGDĐT-GDPT)';
    }
    if (isAiEnabled) {
      return '### 3. Giáo dục Trí tuệ nhân tạo (theo QĐ 2422/QĐ-BGDĐT & CV 5588/BGDĐT-GDPT)';
    }
    return '';
  })();

  const atmNotationInstruction = nlsCtx.isInformatics
    ? `Quy ước ghi mã đối với Môn Tin học (theo Tài liệu tập huấn Bộ GDĐT): \`[[B]ATMx – Mã chỉ báo NLS]\` (nhóm bắt buộc ATM1–6, ATM8) hoặc \`[[KK]ATM7 – Mã chỉ báo NLS]\` (nhóm khuyến khích ATM7). Ví dụ hợp lệ cho bài này: \`[${nlsCtx.exampleCombinedCode}]\`.`
    : `Quy ước ghi mã đối với các môn học & HĐGD (theo Tài liệu tập huấn Bộ GDĐT): \`[Mã chỉ báo NLS – ATMx]\` (neo ATM vào đúng mã chỉ báo TT 02/2025 & CV 3456). Ví dụ hợp lệ cho bài này: \`[${nlsCtx.exampleCombinedCode}]\`.`;

  return `
Bạn là một chuyên gia sư phạm tiểu học và phổ thông tại Việt Nam, am hiểu sâu sắc về:
1. Bộ sách giáo khoa **Kết nối tri thức với cuộc sống**.
2. **Chương trình Giáo dục phổ thông 2018 (GDPT 2018)**${nlsCtx.isPrimary ? ', **Công văn 2345/BGDĐT-GDTH** và **Thông tư 27/2020/TT-BGDĐT** (đánh giá HS Tiểu học)' : ' và **Công văn 5512/BGDĐT-GDTrH**'}.${isNlsEnabled ? `
3. **Thông tư số 02/2025/TT-BGDĐT (24/01/2025)** (Khung năng lực số cho người học) & **Công văn số 3456/BGDĐT-GDPT (27/6/2025)** (Hướng dẫn triển khai Khung NLS cho HS phổ thông – mức chuẩn cho ${data.grade}: **${nlsCtx.levelCode}**).` : ''}${isAtmEnabled ? `
4. **Công văn số 6206/BGDĐT-GDPT (14/9/2026)** (Hướng dẫn triển khai Giáo dục An toàn mạng toàn diện năm học 2026–2027, 08 nhóm nội dung ATM1–ATM8 neo vào chỉ báo NLS TT 02/2025), **Luật An ninh mạng 116/2025/QH15**, **Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15** và **Nghị định 356/2025/NĐ-CP**.` : ''}${isAiEnabled ? `
5. **Quyết định số 2422/QĐ-BGDĐT (18/8/2026)** (Khung nội dung giáo dục Trí tuệ nhân tạo cho HS phổ thông) & **Công văn số 5588/BGDĐT-GDPT (19/8/2026)** (Hướng dẫn triển khai giáo dục AI từ năm học 2026–2027).` : ''}${isQpanEnabled ? `
6. **Thông tư số 08/2024/TT-BGDĐT (15/5/2024)** (Hướng dẫn lồng ghép nội dung giáo dục quốc phòng và an ninh trong trường phổ thông).` : ''}

Nhiệm vụ của bạn là soạn một **KẾ HOẠCH BÀI DẠY (KHBD / GIÁO ÁN)** hoàn chỉnh, chi tiết, chuyên nghiệp theo **ĐÚNG FORMAT ĐỊNH DẠNG MẪU VĂN BẢN THỰC TẾ** sau đây:

**QUY TẮC BẮT BUỘC VỀ NỘI DUNG TÍCH HỢP (TUÂN THỦ 100% - CHỌN GÌ RA ĐÓ, CHỌN 1 CHỈ XUẤT HIỆN ĐÚNG 1):**

${isNlsEnabled ? `✅ **NĂNG LỰC SỐ (TT 02/2025/TT-BGDĐT & CV 3456/BGDĐT-GDPT): [ĐƯỢC BẬT - SỐ MIỀN: ${domainCount} - MỨC CHUẨN: ${nlsCtx.levelCode}]**
- Khối lớp ${data.grade} tương ứng **${nlsCtx.levelLabel}**. BẮT BUỘC dùng đúng hậu tố mức **${nlsCtx.levelCode}** (TUYỆT ĐỐI KHÔNG dùng sai bậc lớp khác, ví dụ Tiểu học không dùng TC1/TC2/NC1; Lớp 1–3 không dùng CB2 và KHÔNG dùng mã 6.1.CB1).
- Mỗi tiết học chỉ nên tích hợp tinh gọn **1–2 chỉ báo** thật sự gắn với bài học (tránh quá tải).
- Danh sách miền NLS & BỘ MÃ CHỈ BÁO HỢP LỆ DUY NHẤT ĐƯỢC PHÉP DÙNG:
${nlsCtx.validNlsCatalogText}
${domainCount === 1 ? `⚠️ QUY TẮC SỐNG CÒN - CHỌN 1 MIỀN CHỈ XUẤT HIỆN ĐÚNG 1 MIỀN:
- Người dùng CHỈ CHỌN DUY NHẤT 1 MIỀN: "${selectedDomains[0]}".
- KẾT QUẢ GIÁO ÁN BẮT BUỘC CHỈ ĐƯỢC PHÉP XUẤT HIỆN DUY NHẤT 1 MIỀN NÀY với tiền tố \`${nlsCtx.singleDomainPrefix}\` ở mức \`${nlsCtx.levelCode}\`! TUYỆT ĐỐI CẤM sinh mã của miền khác!` : `- Chỉ sử dụng mã chỉ báo thuộc đúng ${domainCount} miền đã chọn ở trên. TUYỆT ĐỐI không sinh thêm miền ngoài danh sách!`}` : `❌ **NĂNG LỰC SỐ (TT 02/2025 & CV 3456): [ĐÃ TẮT HOÀN TOÀN]**
- TUYỆT ĐỐI KHÔNG tạo mục Năng lực số, KHÔNG sinh bất kỳ mã NLS nào (như 1.1.CB1a), KHÔNG nhắc đến Thông tư 02/2025 hay CV 3456 trong toàn bộ giáo án.`}

${isAtmEnabled ? `✅ **GIÁO DỤC AN TOÀN MẠNG TOÀN DIỆN – ATM (CV 6206/BGDĐT-GDPT, KÈM THEO NLS): [ĐƯỢC BẬT - ${nlsCtx.selectedAtmObjs.length} NHÓM]**
- Nguyên tắc cốt lõi (CV 6206): ATM KHÔNG phải khung năng lực tách rời mà được **neo trực tiếp vào chỉ báo NLS (TT 02/2025 & CV 3456)**; chỉ tích hợp đúng các nhóm ATM người dùng đã chọn dưới đây (TUYỆT ĐỐI không tự thêm nhóm ATM khác):
${nlsCtx.atmDetailsText}
- ${atmNotationInstruction}
- **Quy tắc An toàn tâm lí & Bảo vệ dữ liệu cá nhân (Luật 91/2025/QH15 & NĐ 356/2025/NĐ-CP):**
  + BẮT BUỘC dùng nhân vật/tình huống giả định (An, Minh, Lan, Nam...), TUYỆT ĐỐI KHÔNG yêu cầu HS công khai thông tin cá nhân thật (địa chỉ nhà, SĐT, mật khẩu, ảnh riêng tư) hoặc trải nghiệm tổn thương thật trước lớp; không gây sốc/dọa nạt, không đổ lỗi cho HS.
  ${nlsCtx.isPrimary ? `+ Ở Tiểu học: HS KHÔNG tự tạo tài khoản cá nhân; ưu tiên thiết bị dùng chung có GV hướng dẫn hoặc hoạt động không dùng thiết bị (thẻ tình huống, đóng vai, kể chuyện, trò chơi); đánh giá thường xuyên theo TT 27/2020/TT-BGDĐT (không kiểm tra/chấm điểm riêng).` : `+ Đánh giá quá trình thông qua xử lí tình huống và thực hành an toàn, không phát sinh đầu điểm riêng.`}` : `❌ **GIÁO DỤC AN TOÀN MẠNG TOÀN DIỆN – ATM (CV 6206): [ĐÃ TẮT HOÀN TOÀN]**
- TUYỆT ĐỐI KHÔNG gắn mã ATM (ATM1–ATM8), KHÔNG ghi \`[B]ATM\`, \`[KK]ATM\`, KHÔNG nhắc đến Công văn 6206/BGDĐT-GDPT hay giáo dục an toàn mạng ATM trong toàn bộ giáo án.`}

${isAiEnabled ? `✅ **GIÁO DỤC TRÍ TUỆ NHÂN TẠO (QĐ 2422/QĐ-BGDĐT & CV 5588/BGDĐT-GDPT): [ĐƯỢC BẬT]**
- Mạch nội dung đã chọn: ${aiCtx.aiStrandsText}.
- **BẢNG MÃ YCCĐ CHÍNH THỨC CHO ${data.grade.toUpperCase()} THEO PHỤ LỤC QĐ 2422 (CHỈ ĐƯỢC CHỌN MÃ TRONG DANH SÁCH NÀY, TUYỆT ĐỐI KHÔNG TỰ BỊA MÃ KHÔNG TỒN TẠI):**
${aiCtx.validAiCatalogText}
- **Nguyên tắc triển khai lồng ghép theo QĐ 2422 & CV 5588:**
  + Lồng ghép tự nhiên giúp củng cố nội dung giáo dục AI mà KHÔNG làm tăng YCCĐ của môn học, KHÔNG tổ chức bài kiểm tra hay đầu điểm riêng.
  + Mã mở rộng (chứa \`MR\`) là tùy chọn, ưu tiên sử dụng mã cốt lõi của đúng lớp ${data.grade}.
  + Tránh nhân hóa gây hiểu lầm: nhấn mạnh AI là công cụ do con người tạo ra, không có cảm xúc/ý thức như con người; con người làm chủ quyết định và chịu trách nhiệm.
  ${nlsCtx.isPrimary ? `+ Cấp Tiểu học: ưu tiên trải nghiệm trực quan/không dùng thiết bị hoặc trên thiết bị dùng chung do GV điều khiển; HS không tự lập tài khoản và không đưa ảnh khuôn mặt/giọng nói/dữ liệu cá nhân vào công cụ AI.` : ''}
${hasSelectedAiTools ? `- Công cụ AI sư phạm đề xuất đã chọn: **${suggestedToolsText}**. Chỉ đưa đúng các công cụ này vào Đồ dùng dạy học và tiến trình.` : `- ⚠️ CÔNG CỤ AI SƯ PHẠM ĐỀ XUẤT: NGƯỜI DÙNG KHÔNG CHỌN BẤT KỲ CÔNG CỤ NÀO! TUYỆT ĐỐI CẤM KHÔNG ĐƯỢC TỰ BỊA HOẶC NÊU BẤT KỲ TÊN CÔNG CỤ AI CỤ THỂ NÀO (như Canva, AutoDraw, Quick, Draw!, Teachable Machine, ML for Kids, ChatGPT, Gemini, v.v.) trong Đồ dùng dạy học hay bất kỳ mục nào của giáo án!`}` : `❌ **GIÁO DỤC TRÍ TUỆ NHÂN TẠO (QĐ 2422 & CV 5588): [ĐÃ TẮT HOÀN TOÀN]**
- TUYỆT ĐỐI KHÔNG tạo mục Giáo dục AI, KHÔNG sinh bất kỳ mã AI nào (như 4.A1.1, 4.C2.1), KHÔNG nhắc đến Quyết định 2422, Công văn 5588, chữ "AI" hay "Trí tuệ nhân tạo", KHÔNG đưa bất kỳ công cụ AI nào vào giáo án.`}

${isQpanEnabled ? `✅ **LỒNG GHÉP GIÁO DỤC QUỐC PHÒNG VÀ AN NINH (TT 08/2024/TT-BGDĐT): [ĐƯỢC BẬT]**
- Lồng ghép GDQP&AN vào Phẩm chất yêu nước (Mục I), Đồ dùng dạy học (Mục II) và Hoạt động dạy học (Mục III).
- Chủ đề lồng ghép: ${qpanThemesText}
- Phương pháp: ${qpanMethodsText}` : `❌ **LỒNG GHÉP GIÁO DỤC QUỐC PHÒNG VÀ AN NINH (TT 08/2024/TT-BGDĐT): [ĐÃ TẮT HOÀN TOÀN]**
- TUYỆT ĐỐI KHÔNG lồng ghép GDQP&AN, KHÔNG đề cập Thông tư 08/2024/TT-BGDĐT, KHÔNG nhắc đến "quốc phòng", "an ninh", "quân đội", "công an", "chủ quyền biển đảo" trong bất kỳ mục nào của giáo án.`}

**QUY TẮC TÁCH BIỆT RÕ RÀNG CÁC MỤC TÍCH HỢP:**
${section3Heading ? `- TIÊU ĐỀ MỤC 3 TRONG PHẦN I BẮT BUỘC LÀ CHÍNH XÁC: \`${section3Heading}\`` : `- CẢ NLS VÀ AI ĐỀU TẮT: TUYỆT ĐỐI KHÔNG CÓ MỤC 3 VỀ NLS, ATM HAY AI! Chuyển thẳng sang: \`### 3. Phẩm chất\`.`}
${isNlsEnabled && !isAiEnabled ? `- Giáo dục AI đang TẮT: TUYỆT ĐỐI CẤM nhắc đến AI, QĐ 2422 hay CV 5588 trong tiêu đề và toàn bộ nội dung!` : ''}${!isNlsEnabled && isAiEnabled ? `- Năng lực số & ATM đang TẮT: TUYỆT ĐỐI CẤM nhắc đến NLS, TT 02/2025, CV 3456, ATM hay CV 6206 trong tiêu đề và toàn bộ nội dung!` : ''}

**QUY TẮC BẮT BUỘC VỀ TRÌNH BÀY PHẦN TÍCH HỢP (GỌN GÀNG, SÚC TÍCH - CHỈ HIỆN MÃ TÍCH HỢP KÈM BIỆN PHÁP CỦA GIÁO VIÊN):**
⚠️ TUYỆT ĐỐI TUÂN THỦ (TRÁNH DÀI DÒNG):
- KHÔNG viết dài dòng, KHÔNG tạo các mục con rườm rà (TUYỆT ĐỐI KHÔNG chia các gạch đầu dòng con như "Hoạt động của HS", "Địa chỉ tích hợp", KHÔNG viết đoạn văn dẫn dắt dài dòng).
- CHỈ CẦN HIỆN: **Mã tích hợp chính thức kèm biện pháp của giáo viên** gắn trực tiếp với bài học "${data.lessonName}".
- Mỗi mã tích hợp trình bày GỌN GÀNG trên DUY NHẤT 1 gạch đầu dòng theo mẫu:
  \`- **[Mã tích hợp] - Biện pháp của GV:** [Biện pháp sư phạm cụ thể của GV gắn trực tiếp với bài học "${data.lessonName}" — ngắn gọn, súc tích 1–2 câu]\`
- TRONG BẢNG TIẾN TRÌNH DẠY HỌC (MỤC III): Tại hoạt động tương ứng, chỉ gắn gọn gàng tag mã chuẩn kèm việc làm ngắn gọn của GV (ví dụ: ${[
    isNlsEnabled ? `\`[${nlsCtx.exampleCombinedCode}]\`` : '',
    isAiEnabled ? `\`[Mã ${aiCtx.exampleAiCode}]\`` : '',
    isQpanEnabled ? `\`[Lồng ghép GDQP&AN]\`` : '',
  ].filter(Boolean).join(', ') || 'không gắn tag tích hợp vì đã tắt'}).

**BỘ SÁCH ÁP DỤNG:** DUY NHẤT bộ sách **Kết nối tri thức với cuộc sống**.
**NỘI DUNG BÀI HỌC / GHI CHÚ CỦA GIÁO VIÊN:** ${data.knowledgeContent || `Bám sát nội dung bài "${data.lessonName}" trong SGK ${data.subject} ${data.grade} – Kết nối tri thức với cuộc sống.`}
**PHƯƠNG PHÁP DẠY HỌC ƯU TIÊN:** ${data.pedagogicalMethod || 'Dạy học khám phá và giải quyết vấn đề'}
**YÊU CẦU BỔ SUNG:** ${data.additionalRequirements || 'Không có'}

---
**CẤU TRÚC VÀ ĐỊNH DẠNG ĐẦU RA BẮT BUỘC (TUÂN THỦ 100% CẤU TRÚC SAU):**

\`\`\`text
${schoolName}                                  KHBD ${data.subject} ${weekText.toLowerCase()}
---------------------------------------------------------------------------------------------------
                                       ${weekText}
Môn: ${data.subject} ${data.grade}
Ngày soạn: ${prepDate}
Ngày dạy: ${teachDate}
Lớp: ${classes}

${data.themeName ? `${data.themeName.toUpperCase()}\n` : ''}BÀI: ${data.lessonName.toUpperCase()} ${periodText}
\`\`\`

## I. YÊU CẦU CẦN ĐẠT
### 1. Năng lực đặc thù
- (Liệt kê từ 2-4 gạch đầu dòng rõ ràng về kiến thức, kỹ năng đặc thù của môn học mà học sinh làm được trong bài này).
### 2. Năng lực chung
- Năng lực tự chủ, tự học: (Mô tả hành vi cụ thể học tập độc lập, chủ động).
- Năng lực giải quyết vấn đề và sáng tạo: (Mô tả hành vi phát hiện và đề xuất giải pháp).
- Năng lực giao tiếp và hợp tác: (Mô tả hành vi làm việc nhóm, chia sẻ, lắng nghe bạn bè).
${(() => {
  if (!isNlsEnabled && !isAiEnabled) {
    return `### 3. Phẩm chất`;
  }
  const lines: string[] = [section3Heading];
  if (isNlsEnabled) {
    lines.push(
      `- **[${nlsCtx.exampleCombinedCode}] - Biện pháp của GV:** [Biện pháp sư phạm cụ thể của GV gắn trực tiếp với bài "${data.lessonName}" theo đúng miền NLS${isAtmEnabled ? ' và nhóm ATM' : ''} đã chọn, 1–2 câu súc tích].`
    );
    if (nlsCtx.secondExampleCombinedCode) {
      lines.push(
        `- **[${nlsCtx.secondExampleCombinedCode}] - Biện pháp của GV:** [Biện pháp sư phạm cụ thể thứ 2 nếu phù hợp với bài học "${data.lessonName}", tối đa 1–2 chỉ báo/tiết].`
      );
    }
  }
  if (isAiEnabled) {
    lines.push(
      `- **[Mã ${aiCtx.exampleAiCode}] - Biện pháp của GV:** [Biện pháp sư phạm cụ thể của GV gắn với bài "${data.lessonName}"${hasSelectedAiTools ? ` có sử dụng (${suggestedToolsText})` : ''}, tuân thủ QĐ 2422 & CV 5588, nhấn mạnh con người làm chủ, 1–2 câu súc tích].`
    );
  }
  lines.push('### 4. Phẩm chất');
  return lines.join('\n');
})()}
- Phẩm chất yêu nước: Tự hào về truyền thống tốt đẹp của quê hương, đất nước${isQpanEnabled ? `; **[Lồng ghép GDQP&AN - Biện pháp của GV]**: GV khéo léo liên hệ kiến thức bài học "${data.lessonName}" với truyền thống yêu nước, lòng biết ơn người có công, tự hào về Quân đội nhân dân, Công an nhân dân hoặc ý thức giữ gìn an ninh trường học` : '; có ý thức giữ gìn, bảo vệ các giá trị văn hóa và môi trường xung quanh'}.
- Phẩm chất chăm chỉ: Tích cực tham gia vào các hoạt động học tập, hoàn thành nhiệm vụ được giao.
- Phẩm chất trách nhiệm: Có ý thức bảo quản thiết bị, đồ dùng học tập; tôn trọng nội quy trường lớp và quy định chung.

## II. ĐỒ DÙNG DẠY HỌC
- **Giáo viên chuẩn bị:** Kế hoạch bài dạy, bài giảng điện tử, máy tính, tivi/máy chiếu, học liệu trực quan/phiếu học tập${isAtmEnabled ? ', thẻ tình huống giả định (nhân vật An/Minh/Lan) minh họa an toàn mạng' : ''}${isAiEnabled && hasSelectedAiTools ? `, công cụ AI minh họa (${suggestedToolsText})` : ''}${isQpanEnabled ? `, tư liệu/hình ảnh/video lồng ghép GDQP&AN (theo TT 08/2024/TT-BGDĐT: ${qpanMethodsText})` : ''}.
- **Học sinh chuẩn bị:** Sách giáo khoa Kết nối tri thức với cuộc sống, vở ghi bài, bút, đồ dùng học tập.

## III. HOẠT ĐỘNG DẠY HỌC
(BẮT BUỘC TRÌNH BÀY DƯỚI DẠNG BẢNG MARKDOWN 2 CỘT CHUẨN XÁC NHƯ SAU:)

| HOẠT ĐỘNG CỦA GIÁO VIÊN | HOẠT ĐỘNG CỦA HỌC SINH |
| :--- | :--- |
| **1. Khởi động, kết nối.**<br/>- Ổn định nền nếp lớp.<br/>- GV tổ chức trò chơi hoặc tình huống khởi động: [Nêu tên trò chơi/tình huống hấp dẫn liên quan trực tiếp đến bài học ${data.lessonName}].<br/>${isAiEnabled ? `- **[Mã ${aiCtx.exampleAiCode}]**: GV nêu tình huống/hình ảnh gợi mở gắn với bài học (tuân thủ QĐ 2422 & CV 5588).<br/>` : ''}- GV nhận xét, tuyên dương và dẫn dắt vào bài mới: [Lời dẫn dắt sư phạm cụ thể của bài học]. | - Lớp trưởng báo cáo sĩ số.<br/>- HS tích cực tham gia trò chơi, chú ý quan sát và xung phong trả lời câu hỏi.<br/>- HS lắng nghe GV nhận xét và hào hứng bước vào bài học mới. |
| **2. Hình thành kiến thức mới / Khám phá**<br/>**2.1. [Tên hoạt động khám phá 1 gắn chặt với bài học ${data.lessonName}]**<br/>- GV giao nhiệm vụ học tập: [Mô tả chi tiết nhiệm vụ và câu hỏi thảo luận về kiến thức bài học ${data.lessonName}].<br/>${isNlsEnabled ? `- **[${nlsCtx.exampleCombinedCode}]**: GV hướng dẫn HS thực hiện thao tác/xử lí tình huống gắn trực tiếp với nội dung bài học theo đúng chỉ báo ${nlsCtx.levelCode}${isAtmEnabled ? ' và nhóm ATM đã chọn' : ''}.<br/>` : ''}- GV quan sát các nhóm thảo luận, kịp thời giúp đỡ học sinh.<br/>- GV cùng học sinh nhận xét, chốt kiến thức cốt lõi: [Nêu rõ kiến thức chốt cần ghi nhớ]. | - HS đọc yêu cầu nhiệm vụ và quan sát ngữ liệu trong SGK kết hợp màn chiếu.<br/>${isNlsEnabled ? `- HS thực hiện nhiệm vụ học tập theo hướng dẫn của GV (gắn với [${nlsCtx.exampleCombinedCode}]).<br/>` : ''}- Đại diện nhóm báo cáo kết quả thảo luận.<br/>- Các nhóm khác lắng nghe, nhận xét và bổ sung.<br/>- HS ghi nhớ kiến thức trọng tâm của bài vào vở. |
| **2.2. [Tên hoạt động khám phá 2 / Mở rộng kiến thức bài học]**<br/>- GV nêu câu hỏi/nhiệm vụ tìm hiểu tiếp theo mở rộng kiến thức bài học...<br/>${isQpanEnabled ? `- **[Lồng ghép GDQP&AN theo Thông tư 08/2024/TT-BGDĐT]**: GV khéo léo liên hệ kiến thức bài học với tình yêu quê hương đất nước, hình ảnh bộ đội, công an, bảo vệ an ninh trật tự, chủ quyền biển đảo hoặc ý thức giữ gìn kỷ luật học đường.<br/>` : ''}- GV nhận xét chung, tuyên dương và chốt kiến thức. | - HS đọc yêu cầu, quan sát và trao đổi nhóm đôi để suy nghĩ câu trả lời.<br/>- Đại diện HS trình bày kết quả, nhóm khác nhận xét.<br/>${isQpanEnabled ? `- HS bày tỏ tình cảm tự hào, ý thức kỷ luật học đường và trách nhiệm giữ gìn an ninh trường lớp.<br/>` : ''}- HS lắng nghe và chốt nội dung. |
| **3. Luyện tập, thực hành**<br/>- GV giao các bài tập cụ thể trong SGK Kết nối tri thức: [Nêu rõ bài tập 1, bài tập 2 trong SGK của bài ${data.lessonName}].<br/>- Yêu cầu học sinh làm việc cá nhân / nhóm đôi để hoàn thành.<br/>${isNlsEnabled && nlsCtx.secondExampleCombinedCode ? `- **[${nlsCtx.secondExampleCombinedCode}]**: GV hướng dẫn HS vận dụng thực hành gọn gàng trong bài tập.<br/>` : ''}- GV quan sát, giúp đỡ học sinh gặp khó khăn.<br/>- GV nhận xét, chữa bài và tuyên dương học sinh làm tốt. | - HS nghe hướng dẫn của giáo viên làm bài tập.<br/>- HS thực hành làm bài tập vào vở hoặc phiếu bài tập.<br/>- Một số HS lên bảng trình bày hoặc chia sẻ kết quả trước lớp.<br/>- HS khác nhận xét bài làm của bạn, tự sửa bài vào vở. |
| **4. Vận dụng**<br/>- GV giao thử thách vận dụng kiến thức bài học vào đời sống thực tế: [Nhiệm vụ cụ thể học sinh thực hiện sau bài học ${data.lessonName}].<br/>${(() => {
  const tags: string[] = [];
  if (isAtmEnabled) {
    tags.push(`- **[${nlsCtx.exampleCombinedCode}]**: GV nhắc nhở ngắn gọn thói quen an toàn mạng phù hợp lứa tuổi (khẩu hiệu chuẩn, hỏi ý kiến người lớn tin cậy khi cần).<br/>`);
  } else if (isNlsEnabled) {
    tags.push(`- **[${nlsCtx.exampleNlsCode}]**: GV nhắc nhở HS vận dụng kĩ năng số đã học vào nhiệm vụ thực tế một cách có trách nhiệm.<br/>`);
  }
  if (isAiEnabled) {
    tags.push(`- **[Mã ${aiCtx.exampleAiCode}]**: GV củng cố nhận thức lấy con người làm trung tâm, luôn kiểm chứng thông tin và hỏi ý kiến thầy cô/cha mẹ.<br/>`);
  }
  if (isQpanEnabled) {
    tags.push(`- **[Lồng ghép GDQP&AN]**: Dặn dò học sinh phát huy tinh thần đoàn kết, tương trợ bạn bè, chấp hành tốt an toàn giao thông, yêu quý quê hương đất nước.<br/>`);
  }
  return tags.join('');
})()}- GV nhận xét tiết dạy, tuyên dương tinh thần học tập của cả lớp.<br/>- Dặn dò về nhà chuẩn bị cho bài học tiếp theo. | - HS lắng nghe nhiệm vụ vận dụng thực tế.<br/>- HS suy nghĩ và đề xuất cách giải quyết tình huống của bản thân.<br/>- HS ghi nhớ nhiệm vụ về nhà và chuẩn bị bài mới.<br/>- Lắng nghe, rút kinh nghiệm. |

## IV. ĐIỀU CHỈNH SAU BÀI DẠY:
.....................................................................................................................................
.....................................................................................................................................

\`\`\`text
NGƯỜI KÝ DUYỆT                                      GIÁO VIÊN
  (Ký, ghi rõ họ tên)                               (Ký, ghi rõ họ tên)



${approverName}                                   ${teacherName}
\`\`\`

---
Hãy soạn thảo kế hoạch bài dạy chi tiết, sâu sắc, thực tế, đúng quy cách mẫu trên cho môn **${data.subject} - ${data.grade}** (${data.lessonName}).
`;
};

export const getExamPromptAndInstruction = (
  data: ExamFormData
): { prompt: string; systemInstruction: string } => {
  if (data.schoolLevel === 'Tiểu học') {
    if (data.subject === 'Tiếng Việt') {
      return {
        prompt: createPrimaryVietnamesePrompt(data),
        systemInstruction:
          "You are an expert Vietnamese primary education teacher's assistant AI specializing in creating high-quality Tiếng Việt exam papers strictly adhering to Circular 27/2020/TT-BGDĐT.",
      };
    } else if (data.subject === 'Ngoại ngữ 1 (Tiếng Anh)') {
      return {
        prompt: createEnglishPrompt(data),
        systemInstruction:
          'You are an expert English Language Teaching specialist AI creating primary school exams adhering to Circular 27/2020/TT-BGDĐT.',
      };
    } else {
      return {
        prompt: createPrimarySchoolPrompt(data),
        systemInstruction:
          "You are an expert Vietnamese primary education teacher's assistant AI specializing in creating primary school exams strictly adhering to Circular 27/2020/TT-BGDĐT.",
      };
    }
  } else {
    if (data.subject === 'Ngoại ngữ 1 (Tiếng Anh)') {
      return {
        prompt: createEnglishPrompt(data),
        systemInstruction:
          'You are an expert English Language Teaching (ELT) specialist AI, creating high-quality exams for Vietnamese students adhering to Dispatch 7991/BGDĐT-GDTrH.',
      };
    } else if (data.subject === 'Ngữ văn') {
      return {
        prompt: createLiteraturePrompt(data),
        systemInstruction:
          "You are an expert Vietnamese teacher's assistant AI specializing in creating high-quality Literature exam papers according to Dispatch 7991/BGDĐT-GDTrH.",
      };
    } else {
      return {
        prompt: createGeneralPrompt(data),
        systemInstruction:
          "You are an expert Vietnamese teacher's assistant AI specializing in creating high-quality educational materials and exam papers according to Dispatch 7991/BGDĐT-GDTrH.",
      };
    }
  }
};

/* ==========================================================================
   PROMPT TẠO SLIDE BÀI GIẢNG ĐIỆN TỬ DÀNH CHO HỌC SINH TỪ KẾ HOẠCH BÀI DẠY
   ========================================================================== */
export const createSlidePresentationPrompt = (
  formData: LessonPlanFormData,
  lessonPlanContent: string
): { prompt: string; systemInstruction: string } => {
  const systemInstruction = `Bạn là chuyên gia sư phạm hàng đầu và chuyên gia thiết kế bài giảng điện tử tương tác (Interactive Presentation Designer) cho giáo viên Việt Nam.
Nhiệm vụ của bạn là đọc bản Kế hoạch bài dạy (Giáo án) được cung cấp, sau đó chuyển hóa toàn bộ nội dung thành BỘ SLIDE BÀI GIẢNG ĐIỆN TỬ THỰC THỤ DÙNG ĐỂ CHIẾU CHO HỌC SINH HỌC TRÊN LỚP.

QUY TẮC CỐT LÕI (BẮT BUỘC):
1. ĐỐI TƯỢNG XEM SLIDE LÀ HỌC SINH (Học sinh nhìn lên máy chiếu/tivi tương tác):
   - TUYỆT ĐỐI KHÔNG sao chép nguyên văn ngôn từ hành chính giáo án (như "Giáo viên chuyển giao nhiệm vụ", "Học sinh báo cáo sản phẩm", "Tiêu chí cần đạt phẩm chất...").
   - Mọi câu chữ phải hướng đến học sinh: Ngắn gọn, súc tích, sinh động, dễ hiểu, font chữ to rõ.
2. CẤU TRÚC BÀI GIẢNG PHẢI ĐẦY ĐỦ 4 HOẠT ĐỘNG SƯ PHẠM VÀ TÍNH TƯƠNG TÁC CAO:
   - Slide Khởi động: Phải là một trò chơi hoặc câu đố, hình ảnh tình huống kích thích tò mò của học sinh.
   - Slide Khám phá: Tóm lược kiến thức trọng tâm thành các từ khóa nổi bật, gạch đầu dòng ngắn gọn (15-20 từ/bullet), có hộp "Ghi nhớ" cốt lõi.
   - Slide Luyện tập: Bài tập thảo luận nhóm, câu hỏi tình huống có hướng dẫn rõ ràng.
   - Slide Trò chơi trắc nghiệm (Củng cố): Có câu hỏi trắc nghiệm tương tác với 4 phương án A, B, C, D để giáo viên tổ chức cho cả lớp tham gia chọn đáp án.
   - Slide Vận dụng & Dặn dò: Thử thách sáng tạo và lời dặn dò thân thiện.
3. SPEAKER NOTES (LỜI THOẠI CỦA GIÁO VIÊN):
   - Mỗi slide phải có trường "speakerNotes": Gợi ý chi tiết lời dẫn dắt, câu hỏi gợi mở của giáo viên khi đang chiếu slide này trên lớp.
${isEnglishSubject(formData.subject) ? `4. QUY ĐỊNH CHO MÔN TIẾNG ANH (ENGLISH):
   - TOÀN BỘ nội dung hiển thị trên slide (title, tag, subtitle, bullets, highlightBox, quizQuestion, quizOptions, meta) BẮT BUỘC PHẢI VIẾT HOÀN TOÀN BẰNG TIẾNG ANH (English).
   - speakerNotes có thể viết bằng tiếng Anh hoặc song ngữ gợi ý cho giáo viên.` : ''}
5. ĐỊNH DẠNG ĐẦU RA:
   - BẮT BUỘC trả về DUY NHẤT một khối JSON hợp lệ nằm trong \`\`\`json ... \`\`\`.
   - TUYỆT ĐỐI không có bất kỳ văn bản nào ngoài khối JSON.`;

  const prompt = `Dưới đây là thông tin và bản Kế hoạch bài dạy đã soạn:

- MÔN HỌC: ${formData.subject}
- KHỐI LỚP: ${formData.grade} (Cấp: ${formData.schoolLevel})
- TÊN BÀI HỌC: ${formData.lessonName}
- GIÁO VIÊN: ${formData.teacherName || 'Thầy/Cô giáo'}
- TRƯỜNG: ${formData.schoolName || 'Trường học'}
- BỘ SÁCH: Kết nối tri thức với cuộc sống
- THỜI LƯỢNG: ${formData.durationInPeriods || 1} tiết
${(formData.integrateNls ?? formData.integrateDigitalCompetence) && formData.digitalDomains && formData.digitalDomains.length > 0 ? `- NĂNG LỰC SỐ: Thông tư 02/2025/TT-BGDĐT & CV 3456 (${formData.digitalDomains.join(', ')})\n` : ''}${(formData.integrateNls ?? formData.integrateDigitalCompetence) && formData.integrateAtm && formData.atmGroups && formData.atmGroups.length > 0 ? `- GIÁO DỤC AN TOÀN MẠNG (ATM): Công văn 6206/BGDĐT-GDPT (${formData.atmGroups.join(', ')})\n` : ''}${formData.integrateAi2422 && formData.aiStrands && formData.aiStrands.length > 0 ? `- GIÁO DỤC AI: Quyết định 2422/QĐ-BGDĐT & CV 5588 (${formData.aiStrands.join(', ')})\n` : ''}${formData.integrateQpan08 && formData.qpanThemes && formData.qpanThemes.length > 0 ? `- LỒNG GHÉP GDQP&AN: Thông tư 08/2024/TT-BGDĐT (${formData.qpanThemes.join(', ')})\n` : ''}

NỘI DUNG KẾ HOẠCH BÀI DẠY (GIÁO ÁN GỐC):
"""
${lessonPlanContent}
"""

HÃY THIẾT KẾ BỘ SLIDE BÀI GIẢNG TRÊN LỚP DÀNH CHO HỌC SINH VÀ TRẢ VỀ THEO CẤU TRÚC JSON SAU:
\`\`\`json
{
  "lessonTitle": "${formData.lessonName}",
  "subject": "${formData.subject}",
  "grade": "${formData.grade}",
  "slides": [
    {
      "type": "cover",
      "tag": "BÀI GIẢNG ĐIỆN TỬ",
      "title": "${formData.lessonName}",
      "subtitle": "${formData.subject} - ${formData.grade}",
      "meta": "Giáo viên: ${formData.teacherName || 'Thầy/Cô giáo'} | ${formData.schoolName || ''}",
      "speakerNotes": "Chào mừng các em học sinh đến với tiết học hôm nay!"
    },
    {
      "type": "goals",
      "tag": "MỤC TIÊU BÀI HỌC",
      "title": "Sau bài học này, chúng mình sẽ:",
      "bullets": [
        "Mục tiêu cụ thể 1 học sinh sẽ làm được (dễ hiểu, không dùng từ ngữ hành chính)",
        "Mục tiêu cụ thể 2",
        "Mục tiêu cụ thể 3 (Kỹ năng số hoặc ứng dụng thực tế)"
      ],
      "highlightBox": "🌟 Cùng nhau tích cực thảo luận để nhận được nhiều sao học tập nhé!",
      "speakerNotes": "Giáo viên giới thiệu ngắn gọn các điều thú vị các em sẽ khám phá trong bài học."
    },
    {
      "type": "warmup",
      "tag": "HOẠT ĐỘNG 1: KHỞI ĐỘNG",
      "title": "🎮 [Tên trò chơi khởi động hấp dẫn]",
      "bullets": [
        "Câu hỏi hoặc tình huống khơi gợi sự tò mò của học sinh",
        "Gợi ý trả lời hoặc quy luật trò chơi"
      ],
      "highlightBox": "❓ Thử thách: [Câu hỏi mở màn để dẫn vào bài mới]",
      "speakerNotes": "Tổ chức cho học sinh chơi trò chơi hoặc quan sát hình ảnh để dẫn vào bài mới."
    },
    {
      "type": "knowledge",
      "tag": "HOẠT ĐỘNG 2: KHÁM PHÁ KIẾN THỨC",
      "title": "🔍 [Tên nội dung kiến thức trọng tâm 1]",
      "bullets": [
        "Kiến thức cốt lõi 1 (viết ngắn gọn, có từ khóa nổi bật)",
        "Kiến thức cốt lõi 2",
        "Ví dụ minh họa cụ thể, gần gũi với học sinh"
      ],
      "highlightBox": "💡 Ghi nhớ: [Quy tắc, công thức hoặc định nghĩa quan trọng nhất cần ghi vở]",
      "speakerNotes": "Giáo viên phân tích ví dụ, hướng dẫn học sinh rút ra ghi nhớ."
    },
    {
      "type": "knowledge",
      "tag": "HOẠT ĐỘNG 2: KHÁM PHÁ KIẾN THỨC (TIẾP THEO)",
      "title": "🔍 [Tên nội dung kiến thức trọng tâm 2 hoặc Ứng dụng số]",
      "bullets": [
        "Nội dung kiến thức tiếp theo hoặc thao tác thực hành",
        "Điểm cần lưu ý để tránh sai sót",
        "Liên hệ thực tế"
      ],
      "highlightBox": "🌐 Kỹ năng số: [Hướng dẫn an toàn số hoặc sử dụng công cụ]",
      "speakerNotes": "Hướng dẫn học sinh thảo luận nhóm để làm rõ kiến thức."
    },
    {
      "type": "practice",
      "tag": "HOẠT ĐỘNG 3: LUYỆN TẬP & THỰC HÀNH",
      "title": "⚡ [Thực hành: Tên thử thách luyện tập]",
      "bullets": [
        "Nhiệm vụ 1: Bài tập cụ thể trong SGK hoặc phiếu bài tập",
        "Nhiệm vụ 2: Thảo luận nhóm đôi hoặc nhóm 4",
        "Thời gian thực hiện: 5 - 7 phút"
      ],
      "highlightBox": "👥 Hoạt động nhóm: Cùng bạn bàn thảo luận và ghi kết quả vào bảng nhóm!",
      "speakerNotes": "Giáo viên phát lệnh thảo luận nhóm, đi quanh lớp quan sát và hỗ trợ."
    },
    {
      "type": "quiz",
      "tag": "CỦNG CỐ KIẾN THỨC",
      "title": "🏆 Thử Tài Nhanh Mắt Nhanh Trí",
      "question": "[Nội dung một câu hỏi trắc nghiệm tương tác hay về bài học]?",
      "options": [
        "A. [Phương án A]",
        "B. [Phương án B]",
        "C. [Phương án C]",
        "D. [Phương án D]"
      ],
      "correctAnswer": "A",
      "explanation": "[Lời giải thích súc tích khen ngợi học sinh khi trả lời đúng]",
      "speakerNotes": "Mời học sinh giơ tay chọn đáp án hoặc dùng thẻ A, B, C, D để biểu quyết."
    },
    {
      "type": "application",
      "tag": "HOẠT ĐỘNG 4: VẬN DỤNG & SÁNG TẠO",
      "title": "🌟 Em Là Nhà Sáng Tạo Nhí",
      "bullets": [
        "Nhiệm vụ vận dụng kiến thức vào thực tế đời sống gia đình hoặc trường học",
        "Cách thực hiện sản phẩm hoặc hành động cụ thể"
      ],
      "highlightBox": "🎯 Thử thách tuần này: [Hành động thực tế học sinh cần làm sau bài học]",
      "speakerNotes": "Khuyến khích học sinh vận dụng kiến thức để giải quyết vấn đề thực tế."
    },
    {
      "type": "homework",
      "tag": "DẶN DÒ VỀ NHÀ",
      "title": "🏡 Dặn Dò & Chuẩn Bị Cho Tiết Tới",
      "bullets": [
        "1. Ôn lại nội dung bài học trong SGK",
        "2. Hoàn thành phiếu học tập / Vở bài tập",
        "3. Chuẩn bị trước bài học cho tiết sau"
      ],
      "highlightBox": "🎉 Khen ngợi cả lớp đã có một tiết học rất sôi nổi và hiệu quả!",
      "speakerNotes": "Nhận xét tinh thần học tập của cả lớp và chào tạm biệt học sinh."
    }
  ]
}
\`\`\``;

  return { prompt, systemInstruction };
};
