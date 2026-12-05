import type { ExamFormData } from '../types';
import { postAiStream } from './apiStreamClient';

export const generateExam = async (data: ExamFormData): Promise<string> => {
  return postAiStream(
    '/api/generate-exam',
    { data },
    'Đã xảy ra lỗi không xác định khi tạo đề thi.'
  );
};
