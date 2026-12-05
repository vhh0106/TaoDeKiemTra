/**
 * Dịch vụ thống kê Lượt truy cập & Lượt tạo thành công theo thời gian thực qua máy chủ nội bộ (/api/stats).
 */

export interface GlobalStats {
  visits: number;
  interactions: number;
}

export const STATS_UPDATED_EVENT = 'eduai:stats-updated';

const VISITS_KEY = 'eduai_global_visits';
const INTERACTIONS_KEY = 'eduai_global_interactions';
const SESSION_KEY = 'eduai_session_visit_counted';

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

/**
 * Lấy số liệu thống kê mới nhất từ máy chủ mà không tăng bộ đếm.
 */
export async function fetchGlobalStats(): Promise<GlobalStats> {
  const fallback: GlobalStats = {
    visits: getLocalNum(VISITS_KEY, 133),
    interactions: getLocalNum(INTERACTIONS_KEY, 351),
  };

  try {
    const res = await fetch('/api/stats', {
      method: 'GET',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data = await res.json();
      if (typeof data?.visits === 'number' && typeof data?.interactions === 'number') {
        return saveAndNotify({ visits: data.visits, interactions: data.interactions });
      }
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

  try {
    const res = await fetch(hasTrackedSession ? '/api/stats' : '/api/stats/visit', {
      method: hasTrackedSession ? 'GET' : 'POST',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });

    if (res.ok) {
      const data = await res.json();
      if (typeof data?.visits === 'number' && typeof data?.interactions === 'number') {
        if (!hasTrackedSession && typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem(SESSION_KEY, '1');
        }
        return saveAndNotify({ visits: data.visits, interactions: data.interactions });
      }
    }
  } catch (err) {
    console.warn('[Analytics] Lỗi đồng bộ lượt truy cập:', err);
  }

  return fallback;
}

/**
 * Ghi nhận một lượt tạo thành công (tạo đề kiểm tra, soạn giáo án, tạo slide giảng dạy).
 */
export async function trackInteraction(): Promise<number> {
  const cachedVisits = getLocalNum(VISITS_KEY, 133);
  const cachedInteractions = getLocalNum(INTERACTIONS_KEY, 351);

  try {
    const res = await fetch('/api/stats/interaction', {
      method: 'POST',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });

    if (res.ok) {
      const data = await res.json();
      if (typeof data?.visits === 'number' && typeof data?.interactions === 'number') {
        saveAndNotify({ visits: data.visits, interactions: data.interactions });
        return data.interactions;
      }
    }
  } catch (err) {
    console.warn('[Analytics] Lỗi ghi nhận lượt tạo thành công:', err);
  }

  const optimistic = cachedInteractions + 1;
  saveAndNotify({ visits: cachedVisits, interactions: optimistic });
  return optimistic;
}
