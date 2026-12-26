export interface UnitSyllabus {
  unit: string;
  title: string;
  hours: string;
  content: string;
}

export interface SubjectSyllabus {
  code: string;
  title: string;
  yearSem: string;
  credits: number;
  preRequisites: string;
  courseObjectives: string[];
  courseOutcomes: string[];
  units: UnitSyllabus[];
  textBooks: string[];
  referenceBooks: string[];
}

export interface SemesterSyllabus {
  regulation: string;
  branch: string;
  semester: string;
  subjects: SubjectSyllabus[];
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface SubjectChatRequest {
  regulation: string;
  branch: string;
  semester: string;
  subjectCode: string;
  unitCode?: string;
  message: string;
  history: ChatTurn[];
}