/**
 * Dịch vụ gọi API máy chủ chuyển hóa Kế hoạch bài dạy thành Slide giảng dạy cho học sinh.
 */

import type { LessonPlanFormData } from '../types';
import { postAiStream } from './apiStreamClient';

export interface SlideItem {
  type: 'cover' | 'goals' | 'warmup' | 'knowledge' | 'practice' | 'quiz' | 'application' | 'homework';
  tag?: string;
  title: string;
  subtitle?: string;
  meta?: string;
  bullets?: string[];
  highlightBox?: string;
  question?: string;
  options?: string[];
  correctAnswer?: string;
  explanation?: string;
  speakerNotes?: string;
}

export interface SlidePresentationData {
  lessonTitle: string;
  subject: string;
  grade: string;
  slides: SlideItem[];
}

function cleanAndParseJson(rawText: string): SlidePresentationData {
  let cleaned = rawText.trim();

  const codeBlockMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (codeBlockMatch && codeBlockMatch[1]) {
    cleaned = codeBlockMatch[1].trim();
  }

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.substring(firstBrace, lastBrace + 1);
  }

  cleaned = cleaned.replace(/,\s*([\]}])/g, '$1');

  try {
    const parsed = JSON.parse(cleaned);
    if (!parsed.slides || !Array.isArray(parsed.slides)) {
      throw new Error('Dữ liệu slide trả về không đúng danh sách');
    }
    return parsed as SlidePresentationData;
  } catch (err) {
    console.error('Failed to parse AI slides JSON:', err, 'Raw text:', rawText);
    throw new Error('Mô hình AI chưa trả về cấu trúc slide đúng định dạng. Vui lòng bấm "Thử lại"!');
  }
}

export async function generateStudentTeachingSlides(
  data: LessonPlanFormData,
  lessonPlanContent: string
): Promise<SlidePresentationData> {
  const rawText = await postAiStream(
    '/api/generate-slides',
    { data, lessonPlanContent },
    'Không thể tạo slide bài giảng.'
  );
  return cleanAndParseJson(rawText);
}
