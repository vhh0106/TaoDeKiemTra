import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import type { ExamFormData, LessonPlanFormData } from './types.ts';
import {
  getExamPromptAndInstruction,
  createLessonPlanPrompt,
  buildLessonPlanSystemInstruction,
  createSlidePresentationPrompt,
} from './services/promptBuilder.ts';
import {
  buildTeacherToolPrompt,
  buildInlineEditPrompt,
  type TeacherToolType,
} from './services/teacherToolsPromptBuilder.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '25mb' }));

const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({
  apiKey: apiKey || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const CANDIDATE_MODELS: Array<{ name: string; useThinkingLevel: boolean }> = [
  { name: 'gemini-4-hydrogen', useThinkingLevel: true },
  { name: 'gemini-2.5-flash', useThinkingLevel: false },
];

/* ---------------------- Global Stats Counter ---------------------- */
const ABACUS_NAMESPACE = 'vhh0106_taodekiemtra';
const ABACUS_BASE = 'https://abacus.jasoncameron.dev';
// Mốc nối tiếp từ lịch sử trước đó (77 + 56 = 133, 69 + 282 = 351) để không bị sụt số
const VISITS_OFFSET = 56;
const INTERACTIONS_OFFSET = 282;
const STATS_CACHE_FILE = path.join(os.tmpdir(), 'eduai_global_stats_cache.json');

interface StatsState {
  visits: number;
  interactions: number;
}

function loadLocalStatsFallback(): StatsState {
  try {
    if (fs.existsSync(STATS_CACHE_FILE)) {
      const raw = JSON.parse(fs.readFileSync(STATS_CACHE_FILE, 'utf-8'));
      if (typeof raw?.visits === 'number' && typeof raw?.interactions === 'number') {
        return { visits: raw.visits, interactions: raw.interactions };
      }
    }
  } catch {}
  return { visits: 133, interactions: 351 };
}

let statsState: StatsState = loadLocalStatsFallback();

function saveLocalStatsFallback(next: StatsState) {
  statsState = next;
  try {
    fs.writeFileSync(STATS_CACHE_FILE, JSON.stringify(next), 'utf-8');
  } catch {}
}

async function fetchAbacusValue(action: 'get' | 'hit', key: 'visits' | 'interactions'): Promise<number | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(`${ABACUS_BASE}/${action}/${ABACUS_NAMESPACE}/${key}`, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { value?: unknown };
    return typeof data?.value === 'number' ? data.value : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function syncStats(options?: { hitVisit?: boolean; hitInteraction?: boolean }): Promise<StatsState> {
  const visitAction = options?.hitVisit ? 'hit' : 'get';
  const interactionAction = options?.hitInteraction ? 'hit' : 'get';

  const [rawVisits, rawInteractions] = await Promise.all([
    fetchAbacusValue(visitAction, 'visits'),
    fetchAbacusValue(interactionAction, 'interactions'),
  ]);

  const nextVisits =
    rawVisits !== null
      ? rawVisits + VISITS_OFFSET
      : options?.hitVisit
      ? statsState.visits + 1
      : statsState.visits;

  const nextInteractions =
    rawInteractions !== null
      ? rawInteractions + INTERACTIONS_OFFSET
      : options?.hitInteraction
      ? statsState.interactions + 1
      : statsState.interactions;

  const updated = { visits: nextVisits, interactions: nextInteractions };
  saveLocalStatsFallback(updated);
  return updated;
}

app.get('/api/stats', async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const stats = await syncStats();
  return res.json(stats);
});

app.post('/api/stats/visit', async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const stats = await syncStats({ hitVisit: true });
  return res.json(stats);
});

app.post('/api/stats/interaction', async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const stats = await syncStats({ hitInteraction: true });
  return res.json(stats);
});

/* ---------------------- Gemini Streaming Helper ---------------------- */
function formatGeminiErrorMessage(error: any, contextLabel: string): string {
  const rawMsg = String(error?.message || error || '');

  let parsedMessage = rawMsg;
  try {
    if (rawMsg.includes('{') && rawMsg.includes('}')) {
      const jsonStart = rawMsg.indexOf('{');
      const jsonEnd = rawMsg.lastIndexOf('}');
      const parsed = JSON.parse(rawMsg.slice(jsonStart, jsonEnd + 1));
      if (parsed?.error?.message) {
        parsedMessage = parsed.error.message;
      }
    }
  } catch {}

  const lower = (rawMsg + ' ' + parsedMessage).toLowerCase();

  if (lower.includes('permission_denied') || lower.includes('api_key_invalid') || lower.includes('api key not valid')) {
    return 'Khóa Gemini API chưa hợp lệ hoặc thiếu quyền truy cập. Vui lòng kiểm tra trong mục Settings > Secrets.';
  }

  if (lower.includes('safety') || lower.includes('block')) {
    return `Yêu cầu ${contextLabel} đã bị bộ lọc an toàn AI từ chối. Vui lòng kiểm tra lại nội dung đầu vào.`;
  }

  if (lower.includes('503') || lower.includes('unavailable') || lower.includes('high demand')) {
    return 'Mô hình AI hiện đang chịu tải cao (503 High Demand). Vui lòng nhấn nút "Thử lại ngay" sau vài giây!';
  }

  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return 'Đã vượt quá giới hạn tần suất yêu cầu AI (429 Rate Limit). Vui lòng đợi 20-30 giây rồi thử lại.';
  }

  return `Đã xảy ra lỗi khi ${contextLabel}: ${parsedMessage}`;
}

async function streamGeminiNdjson(
  req: express.Request,
  res: express.Response,
  options: {
    contents: string | { parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> };
    systemInstruction: string;
    responseMimeType?: string;
    thinkingLevel?: ThinkingLevel;
    contextLabel: string;
  }
): Promise<void> {
  req.setTimeout(0);
  res.setTimeout(0);

  res.status(200);
  res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('X-Accel-Buffering', 'no');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const writeLine = (payload: Record<string, unknown>) => {
    if (!res.writableEnded && !res.destroyed) {
      res.write(`${JSON.stringify(payload)}\n`);
    }
  };

  // Gửi tín hiệu giữ kết nối ngay lập tức và định kỳ mỗi 4 giây để proxy không bao giờ ngắt kết nối chờ
  writeLine({ type: 'ping' });
  const heartbeat = setInterval(() => {
    writeLine({ type: 'ping' });
  }, 4000);

  let clientClosed = false;
  res.on('close', () => {
    if (!res.writableEnded) {
      clientClosed = true;
      clearInterval(heartbeat);
    }
  });

  try {
    let lastError: any = null;

    for (const modelSpec of CANDIDATE_MODELS) {
      let shouldFallbackModel = false;
      for (let attempt = 1; attempt <= 2; attempt++) {
        let emittedChars = 0;
        try {
          console.log(`[Gemini] Streaming ${modelSpec.name} (${options.contextLabel}, attempt ${attempt}/2)...`);
          const config: {
            systemInstruction: string;
            responseMimeType?: string;
            thinkingConfig?: { thinkingLevel: ThinkingLevel };
          } = {
            systemInstruction: options.systemInstruction,
          };
          if (modelSpec.useThinkingLevel) {
            config.thinkingConfig = {
              thinkingLevel: options.thinkingLevel ?? ThinkingLevel.LOW,
            };
          }
          if (options.responseMimeType) {
            config.responseMimeType = options.responseMimeType;
          }

          const stream = await ai.models.generateContentStream({
            model: modelSpec.name,
            contents: options.contents,
            config,
          });

          for await (const chunk of stream) {
            if (clientClosed) return;
            const piece = chunk.text || '';
            if (piece) {
              emittedChars += piece.length;
              writeLine({ type: 'chunk', text: piece });
            }
          }

          if (emittedChars > 0) {
            console.log(`[Gemini] Completed ${modelSpec.name} (${options.contextLabel}, ${emittedChars} chars)`);
            writeLine({ type: 'done' });
            return;
          }

          throw new Error('Mô hình AI trả về kết quả rỗng.');
        } catch (err: any) {
          lastError = err;
          const errMsg = String(err?.message || err || '');
          const lowerErr = errMsg.toLowerCase();
          console.warn(`[Gemini] Stream ${modelSpec.name} attempt ${attempt} failed: ${errMsg}`);

          const isModelUnavailable =
            lowerErr.includes('404') ||
            lowerErr.includes('not found') ||
            lowerErr.includes('not supported') ||
            lowerErr.includes('unknown model') ||
            lowerErr.includes('thinkinglevel');

          if (isModelUnavailable && emittedChars === 0) {
            shouldFallbackModel = true;
            break;
          }

          const isTransient =
            errMsg.includes('503') ||
            errMsg.includes('UNAVAILABLE') ||
            errMsg.includes('high demand') ||
            errMsg.includes('temporarily') ||
            errMsg.includes('429') ||
            errMsg.includes('RESOURCE_EXHAUSTED') ||
            errMsg.includes('Overloaded');

          if (isTransient && emittedChars === 0 && attempt < 2 && !clientClosed) {
            await new Promise((resolve) => setTimeout(resolve, 1500));
            continue;
          }

          break;
        }
      }
      if (!shouldFallbackModel) break;
    }

    const friendlyMsg = formatGeminiErrorMessage(lastError, options.contextLabel);
    writeLine({ type: 'error', error: friendlyMsg });
  } finally {
    clearInterval(heartbeat);
    if (!res.writableEnded) {
      res.end();
    }
  }
}

app.post('/api/generate-exam', async (req, res) => {
  const { data } = req.body as { data: ExamFormData };
  if (!data) {
    return res.status(400).json({ error: 'Dữ liệu đề kiểm tra không hợp lệ.' });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({
      error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra Settings > Secrets.',
    });
  }

  try {
    const { prompt, systemInstruction } = getExamPromptAndInstruction(data);
    await streamGeminiNdjson(req, res, {
      contents: prompt,
      systemInstruction,
      thinkingLevel: ThinkingLevel.LOW,
      contextLabel: 'tạo đề',
    });
  } catch (error: any) {
    console.error('Error in /api/generate-exam:', error);
    if (!res.headersSent) {
      return res.status(500).json({ error: formatGeminiErrorMessage(error, 'tạo đề') });
    }
  }
});

app.post('/api/generate-lesson-plan', async (req, res) => {
  const { data } = req.body as { data: LessonPlanFormData };
  if (!data || !data.lessonName) {
    return res.status(400).json({ error: 'Dữ liệu kế hoạch bài dạy không hợp lệ. Vui lòng nhập tên bài học.' });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({
      error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra Settings > Secrets.',
    });
  }

  try {
    const prompt = createLessonPlanPrompt(data);
    const systemInstruction = buildLessonPlanSystemInstruction(data);
    await streamGeminiNdjson(req, res, {
      contents: prompt,
      systemInstruction,
      thinkingLevel: ThinkingLevel.LOW,
      contextLabel: 'soạn giáo án',
    });
  } catch (error: any) {
    console.error('Error in /api/generate-lesson-plan:', error);
    if (!res.headersSent) {
      return res.status(500).json({ error: formatGeminiErrorMessage(error, 'soạn giáo án') });
    }
  }
});

app.post('/api/generate-slides', async (req, res) => {
  const { data, lessonPlanContent } = req.body as {
    data: LessonPlanFormData;
    lessonPlanContent: string;
  };
  if (!data || !lessonPlanContent) {
    return res.status(400).json({ error: 'Dữ liệu không hợp lệ. Cần có kế hoạch bài dạy để tạo slide.' });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({
      error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra Settings > Secrets.',
    });
  }

  try {
    const { prompt, systemInstruction } = createSlidePresentationPrompt(data, lessonPlanContent);
    await streamGeminiNdjson(req, res, {
      contents: prompt,
      systemInstruction,
      responseMimeType: 'application/json',
      thinkingLevel: ThinkingLevel.LOW,
      contextLabel: 'tạo slide bài giảng',
    });
  } catch (error: any) {
    console.error('Error in /api/generate-slides:', error);
    if (!res.headersSent) {
      return res.status(500).json({ error: formatGeminiErrorMessage(error, 'tạo slide bài giảng') });
    }
  }
});

app.post('/api/teacher-tool', async (req, res) => {
  const { toolType, payload, pdfBase64, pdfMimeType } = req.body as {
    toolType: TeacherToolType;
    payload: Record<string, any>;
    pdfBase64?: string;
    pdfMimeType?: string;
  };

  if (!toolType) {
    return res.status(400).json({ error: 'Thiếu loại công cụ giáo viên.' });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({
      error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra Settings > Secrets.',
    });
  }

  try {
    const built = buildTeacherToolPrompt({ toolType, payload: payload || {} });
    const contents = pdfBase64
      ? {
          parts: [
            {
              inlineData: {
                mimeType: pdfMimeType || 'application/pdf',
                data: pdfBase64,
              },
            },
            { text: built.prompt },
          ],
        }
      : built.prompt;

    await streamGeminiNdjson(req, res, {
      contents,
      systemInstruction: built.systemInstruction,
      responseMimeType: built.responseMimeType,
      thinkingLevel: ThinkingLevel.LOW,
      contextLabel: `công cụ ${toolType}`,
    });
  } catch (error: any) {
    console.error(`Error in /api/teacher-tool (${toolType}):`, error);
    if (!res.headersSent) {
      return res.status(500).json({ error: formatGeminiErrorMessage(error, 'xử lý công cụ AI') });
    }
  }
});

app.post('/api/ai-inline-edit', async (req, res) => {
  const { selectedText, actionLabel, customInstruction, docContext } = req.body as {
    selectedText: string;
    actionLabel: string;
    customInstruction?: string;
    docContext?: string;
  };

  if (!selectedText || !selectedText.trim()) {
    return res.status(400).json({ error: 'Vui lòng chọn đoạn nội dung cần chỉnh sửa.' });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({
      error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra Settings > Secrets.',
    });
  }

  try {
    const built = buildInlineEditPrompt({
      selectedText,
      actionLabel: actionLabel || 'Cải thiện diễn đạt',
      customInstruction,
      docContext,
    });
    await streamGeminiNdjson(req, res, {
      contents: built.prompt,
      systemInstruction: built.systemInstruction,
      thinkingLevel: ThinkingLevel.LOW,
      contextLabel: 'chỉnh sửa đoạn nội dung',
    });
  } catch (error: any) {
    console.error('Error in /api/ai-inline-edit:', error);
    if (!res.headersSent) {
      return res.status(500).json({ error: formatGeminiErrorMessage(error, 'chỉnh sửa đoạn nội dung') });
    }
  }
});

// Chặn tuyệt đối việc các route /api rơi vào fallback index.html của SPA
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Endpoint API không tồn tại.' });
});

// Middleware bắt lỗi toàn cục cho máy chủ Express, luôn trả về JSON
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[Server Error Handler]:', err);
  if (!res.headersSent) {
    res.status(500).json({ error: err?.message || 'Đã xảy ra sự cố nội bộ trên máy chủ.' });
  }
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.use((_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
  server.requestTimeout = 0;
  server.headersTimeout = 0;
  server.keepAliveTimeout = 65000;
}

startServer();
