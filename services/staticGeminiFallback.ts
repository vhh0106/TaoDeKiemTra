/**
 * Bộ dự phòng gọi trực tiếp Gemini SDK khi ứng dụng chạy trên máy chủ tĩnh
 * (như GitHub Pages *.github.io — nơi không chạy Express backend /api/* nên POST /api/* trả về mã 405).
 * Khi chạy trên AI Studio / Cloud Run / máy chủ Node.js, hệ thống luôn ưu tiên proxy /api/* phía máy chủ.
 */

import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type { ExamFormData, LessonPlanFormData } from '../types';
import {
  getExamPromptAndInstruction,
  createLessonPlanPrompt,
  buildLessonPlanSystemInstruction,
  createSlidePresentationPrompt,
} from './promptBuilder';
import {
  buildTeacherToolPrompt,
  buildInlineEditPrompt,
  type TeacherToolType,
} from './teacherToolsPromptBuilder';
import { BACKUP_OBFUSCATED_KEY } from './encodedKey';

const XOR_SALT = 'EduAI_2025_BGD_CV7991_TT02';

function decodeBackupKey(encoded: string): string {
  try {
    if (!encoded || !encoded.trim()) return '';
    const jsonStr = atob(encoded.trim());
    const codes = JSON.parse(jsonStr);
    if (!Array.isArray(codes) || codes.length === 0) return '';
    let result = '';
    for (let i = 0; i < codes.length; i++) {
      result += String.fromCharCode(Number(codes[i]) ^ XOR_SALT.charCodeAt(i % XOR_SALT.length));
    }
    return result.trim();
  } catch {
    return '';
  }
}

function resolveStaticApiKeys(): string[] {
  const keys: string[] = [];
  const pushUnique = (k: string) => {
    const trimmed = k.trim();
    if (trimmed && !keys.includes(trimmed)) {
      keys.push(trimmed);
    }
  };

  const envObfuscated = String(import.meta.env.VITE_GEMINI_OBFUSCATED_KEY || '').trim();
  if (envObfuscated) {
    pushUnique(decodeBackupKey(envObfuscated));
  }
  const envRaw = String(import.meta.env.VITE_GEMINI_API_KEY || '').trim();
  if (envRaw) {
    pushUnique(envRaw);
  }
  pushUnique(decodeBackupKey(BACKUP_OBFUSCATED_KEY));
  return keys;
}

function formatStaticGeminiError(error: unknown, contextLabel: string): string {
  const rawMsg = String((error as any)?.message || error || '');
  const lower = rawMsg.toLowerCase();

  if (
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('permission_denied') ||
    lower.includes('leaked') ||
    lower.includes('403')
  ) {
    return 'Khóa Gemini API trên GitHub Pages chưa hợp lệ hoặc đã bị thu hồi. Thầy/cô hãy cập nhật Secret VITE_GEMINI_API_KEY trong GitHub Actions (hoặc chạy `npm run encode-key` để cập nhật khóa dự phòng) rồi deploy lại.';
  }

  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return 'Khóa Gemini API hiện đã chạm giới hạn lượt gọi (429). Vui lòng đợi 30 giây rồi nhấn "Thử lại ngay".';
  }

  if (lower.includes('503') || lower.includes('unavailable') || lower.includes('high demand')) {
    return 'Mô hình AI đang chịu tải cao (503). Vui lòng nhấn "Thử lại ngay" sau vài giây!';
  }

  return `Không thể ${contextLabel} trên máy chủ tĩnh: ${rawMsg || 'Lỗi không xác định'}`;
}

interface BuiltStaticRequest {
  contents: string | { parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> };
  systemInstruction: string;
  responseMimeType?: string;
  contextLabel: string;
}

function buildRequestFromEndpoint(endpoint: string, body: Record<string, unknown>): BuiltStaticRequest {
  switch (endpoint) {
    case '/api/generate-exam': {
      const data = body.data as ExamFormData;
      const { prompt, systemInstruction } = getExamPromptAndInstruction(data);
      return { contents: prompt, systemInstruction, contextLabel: 'tạo đề kiểm tra' };
    }
    case '/api/generate-lesson-plan': {
      const data = body.data as LessonPlanFormData;
      return {
        contents: createLessonPlanPrompt(data),
        systemInstruction: buildLessonPlanSystemInstruction(data),
        contextLabel: 'soạn kế hoạch bài dạy',
      };
    }
    case '/api/generate-slides': {
      const data = body.data as LessonPlanFormData;
      const lessonPlanContent = String(body.lessonPlanContent || '');
      const { prompt, systemInstruction } = createSlidePresentationPrompt(data, lessonPlanContent);
      return {
        contents: prompt,
        systemInstruction,
        responseMimeType: 'application/json',
        contextLabel: 'tạo slide bài giảng',
      };
    }
    case '/api/teacher-tool': {
      const toolType = body.toolType as TeacherToolType;
      const payload = (body.payload as Record<string, any>) || {};
      const pdfBase64 = typeof body.pdfBase64 === 'string' ? body.pdfBase64 : '';
      const pdfMimeType = typeof body.pdfMimeType === 'string' ? body.pdfMimeType : 'application/pdf';
      const built = buildTeacherToolPrompt({ toolType, payload });
      const contents = pdfBase64
        ? {
            parts: [
              { inlineData: { mimeType: pdfMimeType, data: pdfBase64 } },
              { text: built.prompt },
            ],
          }
        : built.prompt;
      return {
        contents,
        systemInstruction: built.systemInstruction,
        responseMimeType: built.responseMimeType,
        contextLabel: `xử lý công cụ ${toolType}`,
      };
    }
    case '/api/ai-inline-edit': {
      const built = buildInlineEditPrompt({
        selectedText: String(body.selectedText || ''),
        actionLabel: String(body.actionLabel || 'Cải thiện diễn đạt'),
        customInstruction: typeof body.customInstruction === 'string' ? body.customInstruction : undefined,
        docContext: typeof body.docContext === 'string' ? body.docContext : undefined,
      });
      return {
        contents: built.prompt,
        systemInstruction: built.systemInstruction,
        contextLabel: 'chỉnh sửa đoạn nội dung',
      };
    }
    default:
      throw new Error(`Endpoint không hỗ trợ ở chế độ tĩnh: ${endpoint}`);
  }
}

export async function runStaticGeminiFallback(
  endpoint: string,
  body: Record<string, unknown>
): Promise<string> {
  const apiKeys = resolveStaticApiKeys();
  if (apiKeys.length === 0) {
    throw new Error(
      'Ứng dụng đang chạy trên máy chủ tĩnh nhưng chưa có khóa Gemini API. Vui lòng cấu hình Secret VITE_GEMINI_OBFUSCATED_KEY (hoặc VITE_GEMINI_API_KEY) trong GitHub Repository Settings > Secrets and variables > Actions.'
    );
  }

  const built = buildRequestFromEndpoint(endpoint, body);

  // Thử gemini-4-hydrogen trước; nếu API key công khai chưa được cấp quyền model này (404 / not found), tự động chuyển sang gemini-2.5-flash
  const candidateModels: Array<{ name: string; useThinkingLevel: boolean }> = [
    { name: 'gemini-4-hydrogen', useThinkingLevel: true },
    { name: 'gemini-2.5-flash', useThinkingLevel: false },
  ];

  let lastError: unknown = null;

  for (const apiKey of apiKeys) {
    const ai = new GoogleGenAI({ apiKey });
    let keyRejected = false;

    for (const modelSpec of candidateModels) {
      try {
        const config: {
          systemInstruction: string;
          responseMimeType?: string;
          thinkingConfig?: { thinkingLevel: ThinkingLevel };
        } = {
          systemInstruction: built.systemInstruction,
        };
        if (built.responseMimeType) {
          config.responseMimeType = built.responseMimeType;
        }
        if (modelSpec.useThinkingLevel) {
          config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
        }

        const stream = await ai.models.generateContentStream({
          model: modelSpec.name,
          contents: built.contents,
          config,
        });

        let fullText = '';
        for await (const chunk of stream) {
          if (chunk.text) {
            fullText += chunk.text;
          }
        }

        if (fullText.trim().length > 0) {
          return fullText;
        }

        throw new Error('Mô hình AI trả về kết quả rỗng.');
      } catch (err: unknown) {
        lastError = err;
        const errMsg = String((err as any)?.message || err || '').toLowerCase();
        const isKeyError =
          errMsg.includes('api_key_invalid') ||
          errMsg.includes('api key not valid') ||
          errMsg.includes('permission_denied') ||
          errMsg.includes('leaked') ||
          errMsg.includes('403');

        if (isKeyError) {
          keyRejected = true;
          break;
        }

        const isModelUnavailable =
          errMsg.includes('404') ||
          errMsg.includes('not found') ||
          errMsg.includes('not supported') ||
          errMsg.includes('invalid argument') ||
          errMsg.includes('unknown model') ||
          errMsg.includes('thinkinglevel');

        if (isModelUnavailable) {
          continue;
        }
        break;
      }
    }

    if (!keyRejected) {
      break;
    }
  }

  throw new Error(formatStaticGeminiError(lastError, built.contextLabel));
}
