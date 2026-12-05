/**
 * Dịch vụ thống kê Lượt truy cập & Lượt tạo thành công theo thời gian thực.
 * - Trên máy chủ Node/Express (AI Studio / Cloud Run): đồng bộ qua /api/stats*.
 * - Trên máy chủ tĩnh (GitHub Pages *.github.io): tự động đồng bộ trực tiếp qua Abacus counter API.
 */

import { isStaticHostingEnvironment } from './apiStreamClient';

export interface GlobalStats {
  visits: number;
  interactions: number;
}

export const STATS_UPDATED_EVENT = 'eduai:stats-updated';

const VISITS_KEY = 'eduai_global_visits';
const INTERACTIONS_KEY = 'eduai_global_interactions';
const SESSION_KEY = 'eduai_session_visit_counted';

const ABACUS_NAMESPACE = 'vhh0106_taodekiemtra';
const ABACUS_BASE = 'https://abacus.jasoncameron.dev';
const VISITS_OFFSET = 56;
const INTERACTIONS_OFFSET = 282;

const getLocalNum = (key: string, fallback: number): number => {
  try {
    const val = localStorage.getItem(key);
    const parsed = val ? parseInt(val, 10) : NaN;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
  } catch {
    return fallback;
  }
};

const saveAndNotify = (stats: GlobalStats): GlobalStats => {
  try {
    localStorage.setItem(VISITS_KEY, String(stats.visits));
    localStorage.setItem(INTERACTIONS_KEY, String(stats.interactions));
  } catch {}

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<GlobalStats>(STATS_UPDATED_EVENT, { detail: stats }));
  }
  return stats;
};

async function fetchDirectAbacus(
  action: 'get' | 'hit',
  key: 'visits' | 'interactions'
): Promise<number | null> {
  try {
    const res = await fetch(`${ABACUS_BASE}/${action}/${ABACUS_NAMESPACE}/${key}`, {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    return typeof data?.value === 'number' ? data.value : null;
  } catch {
    return null;
  }
}

async function syncStaticAbacus(options?: {
  hitVisit?: boolean;
  hitInteraction?: boolean;
}): Promise<GlobalStats | null> {
  const [rawV, rawI] = await Promise.all([
    fetchDirectAbacus(options?.hitVisit ? 'hit' : 'get', 'visits'),
    fetchDirectAbacus(options?.hitInteraction ? 'hit' : 'get', 'interactions'),
  ]);
  if (rawV === null && rawI === null) return null;

  const fallbackVisits = getLocalNum(VISITS_KEY, 133);
  const fallbackInteractions = getLocalNum(INTERACTIONS_KEY, 351);

  return saveAndNotify({
    visits: rawV !== null ? rawV + VISITS_OFFSET : options?.hitVisit ? fallbackVisits + 1 : fallbackVisits,
    interactions:
      rawI !== null
        ? rawI + INTERACTIONS_OFFSET
        : options?.hitInteraction
        ? fallbackInteractions + 1
        : fallbackInteractions,
  });
}

/**
 * Lấy số liệu thống kê mới nhất mà không tăng bộ đếm.
 */
export async function fetchGlobalStats(): Promise<GlobalStats> {
  const fallback: GlobalStats = {
    visits: getLocalNum(VISITS_KEY, 133),
    interactions: getLocalNum(INTERACTIONS_KEY, 351),
  };

  if (isStaticHostingEnvironment()) {
    return (await syncStaticAbacus()) || fallback;
  }

  try {
    const res = await fetch('/api/stats', {
      method: 'GET',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (res.ok && ct.includes('application/json')) {
      const data = await res.json();
      if (typeof data?.visits === 'number' && typeof data?.interactions === 'number') {
        return saveAndNotify({ visits: data.visits, interactions: data.interactions });
      }
    } else if (res.status === 404 || res.status === 405 || ct.includes('text/html')) {
      return (await syncStaticAbacus()) || fallback;
    }
  } catch (err) {
    console.warn('[Analytics] Không thể tải thống kê mới nhất:', err);
  }

  return fallback;
}

/**
 * Ghi nhận lượt truy cập (mỗi phiên duyệt web tăng 1 lần, tải lại trong phiên chỉ đồng bộ số mới nhất).
 */
export async function trackPageView(): Promise<GlobalStats> {
  const fallback: GlobalStats = {
    visits: getLocalNum(VISITS_KEY, 133),
    interactions: getLocalNum(INTERACTIONS_KEY, 351),
  };

  const hasTrackedSession =
    typeof sessionStorage !== 'undefined' && sessionStorage.getItem(SESSION_KEY) === '1';

  if (isStaticHostingEnvironment()) {
    const synced = await syncStaticAbacus({ hitVisit: !hasTrackedSession });
    if (synced && !hasTrackedSession && typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(SESSION_KEY, '1');
    }
    return synced || fallback;
  }

  try {
    const res = await fetch(hasTrackedSession ? '/api/stats' : '/api/stats/visit', {
      method: hasTrackedSession ? 'GET' : 'POST',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });

    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (res.ok && ct.includes('application/json')) {
      const data = await res.json();
      if (typeof data?.visits === 'number' && typeof data?.interactions === 'number') {
        if (!hasTrackedSession && typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem(SESSION_KEY, '1');
        }
        return saveAndNotify({ visits: data.visits, interactions: data.interactions });
      }
    } else if (res.status === 404 || res.status === 405 || ct.includes('text/html')) {
      const synced = await syncStaticAbacus({ hitVisit: !hasTrackedSession });
      if (synced && !hasTrackedSession && typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(SESSION_KEY, '1');
      }
      return synced || fallback;
    }
  } catch (err) {
    console.warn('[Analytics] Lỗi đồng bộ lượt truy cập:', err);
  }

  return fallback;
}

/**
 * Ghi nhận một lượt tạo thành công (tạo đề kiểm tra, soạn giáo án, công cụ AI).
 */
export async function trackInteraction(): Promise<number> {
  const cachedVisits = getLocalNum(VISITS_KEY, 133);
  const cachedInteractions = getLocalNum(INTERACTIONS_KEY, 351);

  if (isStaticHostingEnvironment()) {
    const synced = await syncStaticAbacus({ hitInteraction: true });
    if (synced) return synced.interactions;
    const optimistic = cachedInteractions + 1;
    saveAndNotify({ visits: cachedVisits, interactions: optimistic });
    return optimistic;
  }

  try {
    const res = await fetch('/api/stats/interaction', {
      method: 'POST',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });

    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (res.ok && ct.includes('application/json')) {
      const data = await res.json();
      if (typeof data?.visits === 'number' && typeof data?.interactions === 'number') {
        saveAndNotify({ visits: data.visits, interactions: data.interactions });
        return data.interactions;
      }
    } else if (res.status === 404 || res.status === 405 || ct.includes('text/html')) {
      const synced = await syncStaticAbacus({ hitInteraction: true });
      if (synced) return synced.interactions;
    }
  } catch (err) {
    console.warn('[Analytics] Lỗi ghi nhận lượt tạo thành công:', err);
  }

  const optimistic = cachedInteractions + 1;
  saveAndNotify({ visits: cachedVisits, interactions: optimistic });
  return optimistic;
}
