export type UnitNumber = 1 | 2 | 3 | 4 | 5;
export type Step = 'learn' | 'code' | 'result';

export type PeriodLink = {
  id: string; unit: number; order: number; title: string; short: string; minutes: number;
  bugHunt: boolean; topics: string[]; mode: string;
};
export type SourceFile = { name: string; readOnly?: boolean; starter: string; solution: string };
export type Period = {
  id: string; unit: number; order: number; title: string; short: string; minutes: number;
  syllabusTopics: string[]; outcomes: string[]; mode: 'real' | 'helper' | 'simulated';
  bugHunt?: boolean; legacyNote?: string; helperNote?: string; brief: string;
  lesson: { paragraphs: string[]; example: string; exampleOutput: string; diagram?: string };
  predict: { code: string; options: { text: string; correct?: boolean; why: string }[]; prints: string };
  files: SourceFile[]; mainClass: string; output: 'console' | 'window' | 'page'; page?: string; stdin?: string;
  checks: { id: string; label: string; failHelp: string }[];
  hints: [string, string, string];
  exam: { definition: string; question: string; answer: string };
  pcLabSheet?: string; checkRunner: string;
};
export type Question = { marks: 2 | 5 | 10; question: string; answer: string; checklist: string[]; period?: string };
export type QuizItem = { question: string; code?: string; options: string[]; answer: number; why: string };
export type Exam = { unit: number; notes: { title: string; points: string[] }[]; questions: Question[]; quiz: QuizItem[] };
export type Comparison = { id: string; unit: number; title: string; columns: string[]; rows: string[][] };
