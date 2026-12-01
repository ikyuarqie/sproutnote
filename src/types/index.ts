export type ToneOption = 'warm' | 'professional' | 'milestone';
export type LengthOption = 'short' | 'medium' | 'detailed';

export interface ClassRecord {
  id: string;
  teacherId: string;
  className: string;
  ageGroup?: string;
  teachersLabel?: string;
  createdAt: number;
  updatedAt: number;
}

export interface StudentRecord {
  id: string;
  teacherId: string;
  studentName: string;
  className: string;
  classId?: string;
  parentName: string;
  ageGroup?: string;
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

export interface SummaryRecord {
  id: string;
  teacherId: string;
  studentId: string;
  studentNameSnapshot: string;
  classNameSnapshot: string;
  parentNameSnapshot: string;
  weekLabel: string;
  weekStart: string;
  weekEnd: string;
  observations: string;
  subject: string;
  headerText: string;
  bodyText: string;
  footerText: string;
  fullMessage: string;
  highlights: string[];
  tone: ToneOption;
  length: LengthOption;
  createdAt: number;
  updatedAt: number;
}

export interface MessageConfig {
  teacherId: string;
  subjectTemplate: string;
  headerTemplate: string;
  footerTemplate: string;
  includeSubjectInCopy: boolean;
  defaultTone: ToneOption;
  defaultLength: LengthOption;
  language: string;
  customGuidelines?: string;
  updatedAt: number;
}

export interface GenerateSummaryRequest {
  studentName: string;
  parentName: string;
  className: string;
  ageGroup?: string;
  notes?: string;
  weekLabel: string;
  observations: string;
  tone: ToneOption;
  length: LengthOption;
  language: string;
  customGuidelines?: string;
  previousSummaries?: Array<{
    weekLabel: string;
    bodyText: string;
    highlights: string[];
  }>;
}

export interface GenerateSummaryResponse {
  subject: string;
  body: string;
  highlights: string[];
}

export const DEFAULT_CONFIG: Omit<MessageConfig, 'teacherId' | 'updatedAt'> = {
  subjectTemplate: 'Weekly Development Update for $kid_name ($week)',
  headerTemplate: 'Dear $parent_name,',
  footerTemplate: 'Warm regards,\nFrom $class_name Teachers.',
  includeSubjectInCopy: true,
  defaultTone: 'warm',
  defaultLength: 'medium',
  language: 'English',
  customGuidelines: '',
};

export type AppView =
  | 'draft'
  | 'classes'
  | 'students'
  | 'history'
  | 'config';
