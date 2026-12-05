import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';

export type CloudDocType =
  | 'lessonPlan'
  | 'exam'
  | 'worksheet'
  | 'rubric'
  | 'stem'
  | 'curriculum'
  | 'skkn'
  | 'classScript'
  | 'upgradedDoc';

export interface CloudLibraryItem {
  id: string;
  ownerId: string;
  docType: CloudDocType;
  title: string;
  subject: string;
  grade: string;
  chapter?: string;
  tags?: string[];
  content: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CloudBankQuestion {
  id: string;
  ownerId: string;
  subject: string;
  grade: string;
  chapter?: string;
  cognitiveLevel: 'Biết' | 'Hiểu' | 'Vận dụng' | 'Vận dụng cao';
  questionType: 'TNKQ' | 'Đúng/Sai' | 'Trả lời ngắn' | 'Tự luận';
  questionText: string;
  options?: string[];
  answer: string;
  tags?: string[];
  createdAt?: string;
  updatedAt?: string;
}

const VALID_DOC_TYPES: CloudDocType[] = [
  'lessonPlan',
  'exam',
  'worksheet',
  'rubric',
  'stem',
  'curriculum',
  'skkn',
  'classScript',
  'upgradedDoc',
];

const VALID_COGNITIVE = ['Biết', 'Hiểu', 'Vận dụng', 'Vận dụng cao'] as const;
const VALID_QTYPE = ['TNKQ', 'Đúng/Sai', 'Trả lời ngắn', 'Tự luận'] as const;

function sanitizeId(raw?: string): string {
  const base = (raw || `item_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`)
    .replace(/[^a-zA-Z0-9_\-]/g, '_')
    .slice(0, 100);
  return base.length > 0 ? base : `item_${Date.now()}`;
}

function clampStr(val: string | undefined, maxLen: number, fallback = ''): string {
  const clean = (val ?? fallback).trim();
  return clean.length > maxLen ? clean.slice(0, maxLen) : clean;
}

function clampTags(tags?: string[]): string[] {
  if (!Array.isArray(tags)) return [];
  return tags
    .map((t) => String(t || '').trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 10);
}

function formatTs(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString();
  }
  if (typeof ts === 'string') return ts;
  return new Date().toISOString();
}

export async function signInTeacherWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  await ensureTeacherProfile(result.user);
  return result.user;
}

export async function signOutTeacher(): Promise<void> {
  await signOut(auth);
}

export async function ensureTeacherProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const existingSnap = await getDoc(ref);
    const displayName = clampStr(user.displayName || user.email?.split('@')[0], 120, 'Giáo viên');
    const email = clampStr(user.email || '', 200, 'teacher@eduai.local');
    const photoURL = clampStr(user.photoURL || '', 500);

    if (!existingSnap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        email,
        ...(photoURL ? { photoURL } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        ref,
        {
          displayName,
          email,
          ...(photoURL ? { photoURL } : {}),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCloudLibraryItem(
  user: User,
  input: {
    id?: string;
    docType: CloudDocType;
    title: string;
    subject: string;
    grade: string;
    chapter?: string;
    tags?: string[];
    content: string;
  }
): Promise<CloudLibraryItem> {
  await ensureTeacherProfile(user);
  const itemId = sanitizeId(input.id);
  const path = `users/${user.uid}/libraryItems/${itemId}`;
  const docRef = doc(db, 'users', user.uid, 'libraryItems', itemId);

  const safeDocType: CloudDocType = VALID_DOC_TYPES.includes(input.docType) ? input.docType : 'lessonPlan';
  const safeTitle = clampStr(input.title, 200, 'Tài liệu giáo viên');
  const safeSubject = clampStr(input.subject, 80, 'Chung');
  const safeGrade = clampStr(input.grade, 40, 'Phổ thông');
  const safeChapter = clampStr(input.chapter, 150);
  const safeTags = clampTags(input.tags);
  const safeContent = clampStr(input.content, 120000, 'Nội dung trống');

  const mutableFields = {
    docType: safeDocType,
    title: safeTitle,
    subject: safeSubject,
    grade: safeGrade,
    ...(safeChapter ? { chapter: safeChapter } : {}),
    ...(safeTags.length > 0 ? { tags: safeTags } : {}),
    content: safeContent,
    updatedAt: serverTimestamp(),
  };

  try {
    const existingSnap = input.id ? await getDoc(docRef) : null;
    if (existingSnap?.exists()) {
      await updateDoc(docRef, mutableFields);
    } else {
      await setDoc(docRef, {
        ownerId: user.uid,
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    }
    return {
      id: itemId,
      ownerId: user.uid,
      docType: safeDocType,
      title: safeTitle,
      subject: safeSubject,
      grade: safeGrade,
      chapter: safeChapter,
      tags: safeTags,
      content: safeContent,
      createdAt: existingSnap?.exists() ? formatTs(existingSnap.data()?.createdAt) : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, input.id ? OperationType.WRITE : OperationType.CREATE, path);
  }
}

export async function listCloudLibraryItems(user: User): Promise<CloudLibraryItem[]> {
  const colPath = `users/${user.uid}/libraryItems`;
  try {
    const q = query(
      collection(db, 'users', user.uid, 'libraryItems'),
      where('ownerId', '==', user.uid),
      orderBy('updatedAt', 'desc'),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId || user.uid),
        docType: (VALID_DOC_TYPES.includes(data.docType) ? data.docType : 'lessonPlan') as CloudDocType,
        title: String(data.title || 'Không tiêu đề'),
        subject: String(data.subject || ''),
        grade: String(data.grade || ''),
        chapter: data.chapter ? String(data.chapter) : undefined,
        tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
        content: String(data.content || ''),
        createdAt: formatTs(data.createdAt),
        updatedAt: formatTs(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function deleteCloudLibraryItem(user: User, itemId: string): Promise<void> {
  const safeId = sanitizeId(itemId);
  const path = `users/${user.uid}/libraryItems/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'libraryItems', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCloudQuestion(
  user: User,
  input: {
    id?: string;
    subject: string;
    grade: string;
    chapter?: string;
    cognitiveLevel?: string;
    questionType?: string;
    questionText: string;
    options?: string[];
    answer: string;
    tags?: string[];
  }
): Promise<CloudBankQuestion> {
  await ensureTeacherProfile(user);
  const qId = sanitizeId(input.id);
  const path = `users/${user.uid}/questions/${qId}`;
  const docRef = doc(db, 'users', user.uid, 'questions', qId);

  const safeCog = (VALID_COGNITIVE as readonly string[]).includes(input.cognitiveLevel || '')
    ? (input.cognitiveLevel as CloudBankQuestion['cognitiveLevel'])
    : 'Biết';
  const safeQType = (VALID_QTYPE as readonly string[]).includes(input.questionType || '')
    ? (input.questionType as CloudBankQuestion['questionType'])
    : 'TNKQ';
  const safeOptions = Array.isArray(input.options)
    ? input.options.map((o) => String(o || '').trim().slice(0, 500)).filter(Boolean).slice(0, 6)
    : [];
  const safeTags = clampTags(input.tags);
  const safeChapter = clampStr(input.chapter, 150);

  const mutableFields = {
    subject: clampStr(input.subject, 80, 'Chung'),
    grade: clampStr(input.grade, 40, 'Phổ thông'),
    ...(safeChapter ? { chapter: safeChapter } : {}),
    cognitiveLevel: safeCog,
    questionType: safeQType,
    questionText: clampStr(input.questionText, 4000, 'Câu hỏi'),
    ...(safeOptions.length > 0 ? { options: safeOptions } : {}),
    answer: clampStr(input.answer, 4000),
    ...(safeTags.length > 0 ? { tags: safeTags } : {}),
    updatedAt: serverTimestamp(),
  };

  try {
    const existingSnap = input.id ? await getDoc(docRef) : null;
    if (existingSnap?.exists()) {
      await updateDoc(docRef, mutableFields);
    } else {
      await setDoc(docRef, {
        ownerId: user.uid,
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    }
    return {
      id: qId,
      ownerId: user.uid,
      subject: mutableFields.subject,
      grade: mutableFields.grade,
      chapter: safeChapter,
      cognitiveLevel: safeCog,
      questionType: safeQType,
      questionText: mutableFields.questionText,
      options: safeOptions,
      answer: mutableFields.answer,
      tags: safeTags,
      createdAt: existingSnap?.exists() ? formatTs(existingSnap.data()?.createdAt) : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, input.id ? OperationType.WRITE : OperationType.CREATE, path);
  }
}

export async function listCloudQuestions(user: User): Promise<CloudBankQuestion[]> {
  const colPath = `users/${user.uid}/questions`;
  try {
    const q = query(
      collection(db, 'users', user.uid, 'questions'),
      where('ownerId', '==', user.uid),
      orderBy('updatedAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId || user.uid),
        subject: String(data.subject || ''),
        grade: String(data.grade || ''),
        chapter: data.chapter ? String(data.chapter) : undefined,
        cognitiveLevel: (data.cognitiveLevel || 'Biết') as CloudBankQuestion['cognitiveLevel'],
        questionType: (data.questionType || 'TNKQ') as CloudBankQuestion['questionType'],
        questionText: String(data.questionText || ''),
        options: Array.isArray(data.options) ? data.options.map(String) : [],
        answer: String(data.answer || ''),
        tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
        createdAt: formatTs(data.createdAt),
        updatedAt: formatTs(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function deleteCloudQuestion(user: User, qId: string): Promise<void> {
  const safeId = sanitizeId(qId);
  const path = `users/${user.uid}/questions/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'questions', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
