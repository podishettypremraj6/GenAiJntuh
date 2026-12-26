import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, tap } from 'rxjs';
import { API_BASE_URL, buildApiUrl } from '../core/api-url'; // adjust path if your service is deeper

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

export interface SyllabusThread {
  id: string;
  title: string;
  regulation: string;
  branch: string;
  semester: string;
  updatedAt: string;
}

@Injectable({ providedIn: 'root' })
export class SyllabusService {
  private http = inject(HttpClient);
  private apiBaseUrl = inject(API_BASE_URL);
  private cache = new Map<string, SemesterSyllabus>();

  getSyllabus(regulation: string, branch: string, semester: string): Observable<SemesterSyllabus> {
    const reg = regulation.trim().toUpperCase();
    const br = branch.trim().toUpperCase();
    const sem = semester.trim();
    const key = `${reg}:${br}:${sem}`;

    const cached = this.cache.get(key);
    if (cached) {
      return of(cached);
    }

    const url = buildApiUrl(`/api/syllabus/${reg}/${br}/${sem}`, this.apiBaseUrl);

    return this.http
      .get<SemesterSyllabus>(url)
      .pipe(tap((data) => this.cache.set(key, data)));
  }
}