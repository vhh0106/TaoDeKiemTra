import type { LessonPlanFormData } from '../types';
import { postAiStream } from './apiStreamClient';

export const generateLessonPlan = async (data: LessonPlanFormData): Promise<string> => {
  return postAiStream(
    '/api/generate-lesson-plan',
    { data },
    'Đã xảy ra lỗi không xác định khi soạn kế hoạch bài dạy.'
  );
};
