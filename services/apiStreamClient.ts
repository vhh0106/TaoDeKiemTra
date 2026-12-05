/**
 * Trình gọi API AI hỗ trợ đọc luồng NDJSON (có giữ kết nối keep-alive) và tự động thử lại khi gặp lỗi đường truyền tạm thời.
 */

interface NdjsonEvent {
  type?: 'ping' | 'chunk' | 'done' | 'error';
  text?: string;
  error?: string;
}

async function readNdjsonStream(response: Response): Promise<string> {
  if (!response.body) {
    const raw = await response.text();
    return parseNdjsonText(raw);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let fullText = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      let parsed: NdjsonEvent;
      try {
        parsed = JSON.parse(line);
      } catch {
        continue;
      }

      if (parsed.type === 'chunk' && typeof parsed.text === 'string') {
        fullText += parsed.text;
      } else if (parsed.type === 'error') {
        throw new Error(parsed.error || 'Đã xảy ra lỗi khi xử lý yêu cầu AI.');
      }
    }
  }

  const tail = (buffer + decoder.decode()).trim();
  if (tail) {
    try {
      const parsed = JSON.parse(tail) as NdjsonEvent;
      if (parsed.type === 'chunk' && typeof parsed.text === 'string') {
        fullText += parsed.text;
      } else if (parsed.type === 'error') {
        throw new Error(parsed.error || 'Đã xảy ra lỗi khi xử lý yêu cầu AI.');
      }
    } catch (err) {
      if (err instanceof Error && !err.message.includes('JSON')) {
        throw err;
      }
    }
  }

  return fullText;
}

function parseNdjsonText(raw: string): string {
  let fullText = '';
  for (const rawLine of raw.split('\n')) {
    const line = rawLine.trim();
    if (!line) continue;
    try {
      const parsed = JSON.parse(line) as NdjsonEvent;
      if (parsed.type === 'chunk' && typeof parsed.text === 'string') {
        fullText += parsed.text;
      } else if (parsed.type === 'error') {
        throw new Error(parsed.error || 'Đã xảy ra lỗi khi xử lý yêu cầu AI.');
      }
    } catch (err) {
      if (err instanceof Error && !err.message.includes('JSON')) {
        throw err;
      }
    }
  }
  return fullText;
}

function getConfiguredApiBase(): string {
  const base = String(import.meta.env.VITE_API_BASE_URL || '').trim();
  return base.replace(/\/+$/, '');
}

export function isStaticHostingEnvironment(): boolean {
  if (getConfiguredApiBase()) return false;
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return (
    host.endsWith('.github.io') ||
    host === 'github.io' ||
    host.endsWith('.web.app') ||
    host.endsWith('.firebaseapp.com')
  );
}

export async function postAiStream(
  endpoint: string,
  body: Record<string, unknown>,
  fallbackErrorMsg: string
): Promise<string> {
  // Trên GitHub Pages (*.github.io) không có Express backend -> gọi thẳng nhánh dự phòng tĩnh để tránh lỗi HTTP 405
  if (isStaticHostingEnvironment()) {
    const { runStaticGeminiFallback } = await import('./staticGeminiFallback');
    return runStaticGeminiFallback(endpoint, body);
  }

  const apiBase = getConfiguredApiBase();
  const targetUrl = apiBase ? `${apiBase}${endpoint}` : endpoint;
  const maxAttempts = 2;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await fetch(targetUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/x-ndjson, application/json',
        },
        credentials: apiBase ? 'omit' : 'same-origin',
        cache: 'no-store',
        body: JSON.stringify(body),
      });

      const contentType = (response.headers.get('content-type') || '').toLowerCase();

      // 0. Nếu gặp HTTP 405 (Method Not Allowed) hoặc 404 không phải JSON từ Express (tên miền tùy chỉnh trỏ về GitHub Pages / static host)
      if (response.status === 405 || (response.status === 404 && !contentType.includes('application/json'))) {
        const { runStaticGeminiFallback } = await import('./staticGeminiFallback');
        return runStaticGeminiFallback(endpoint, body);
      }

      // 1. Luồng NDJSON chuẩn từ máy chủ
      if (response.ok && contentType.includes('application/x-ndjson')) {
        const text = await readNdjsonStream(response);
        if (text.trim().length > 0) {
          return text;
        }
        throw new Error('RETRYABLE_EMPTY_RESPONSE');
      }

      // 2. Phản hồi JSON thông thường hoặc lỗi JSON
      const responseText = await response.text();
      const trimmed = responseText.trim();

      // 2a. Trên Firebase Hosting / máy chủ SPA tĩnh có rewrite (** -> /index.html), POST /api/* trả về HTML của index.html
      if (
        contentType.includes('text/html') &&
        (trimmed.toLowerCase().startsWith('<!doctype html') || trimmed.includes('<div id="root">'))
      ) {
        const { runStaticGeminiFallback } = await import('./staticGeminiFallback');
        return runStaticGeminiFallback(endpoint, body);
      }

      const looksLikeJson =
        contentType.includes('application/json') ||
        (trimmed.startsWith('{') && trimmed.endsWith('}'));

      if (looksLikeJson && trimmed) {
        try {
          const json = JSON.parse(trimmed);
          if (response.ok && typeof json?.text === 'string' && json.text.trim().length > 0) {
            return json.text;
          }
          if (typeof json?.error === 'string' && json.error.trim().length > 0) {
            throw new Error(json.error);
          }
        } catch (parseErr: any) {
          if (
            parseErr instanceof Error &&
            !parseErr.message.includes('JSON') &&
            !parseErr.message.includes('Unexpected token')
          ) {
            throw parseErr;
          }
        }
      }

      // 3. Trường hợp proxy trả về NDJSON nhưng đổi header thành text/plain
      if (response.ok && trimmed.includes('"type":"chunk"')) {
        const text = parseNdjsonText(trimmed);
        if (text.trim().length > 0) {
          return text;
        }
      }

      // 4. Phản hồi rỗng hoặc HTML tạm thời (như proxy 200/502/503/504) -> cho phép thử lại tự động 1 lần
      const isProxyGlitch =
        response.status === 200 ||
        response.status === 502 ||
        response.status === 503 ||
        response.status === 504 ||
        contentType.includes('text/html') ||
        trimmed.length === 0;

      if (isProxyGlitch && attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        continue;
      }

      if (response.status === 200 || contentType.includes('text/html') || trimmed.length === 0) {
        throw new Error(
          'Kết nối đến máy chủ AI tạm thời bị gián đoạn khi xử lý nội dung dài. Vui lòng nhấn "Thử lại ngay"!'
        );
      }

      throw new Error(
        `Máy chủ AI tạm thời không thể xử lý yêu cầu (mã ${response.status}). Vui lòng nhấn "Thử lại ngay" sau vài giây!`
      );
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (
        (msg === 'RETRYABLE_EMPTY_RESPONSE' || msg.includes('Failed to fetch') || msg.includes('network')) &&
        attempt < maxAttempts
      ) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        continue;
      }

      if (msg === 'RETRYABLE_EMPTY_RESPONSE') {
        lastError = new Error(
          'Mô hình AI chưa kịp trả về đầy đủ nội dung do đường truyền gián đoạn. Vui lòng nhấn "Thử lại ngay"!'
        );
      } else {
        lastError = err instanceof Error ? err : new Error(fallbackErrorMsg);
      }
      break;
    }
  }

  throw lastError || new Error(fallbackErrorMsg);
}
