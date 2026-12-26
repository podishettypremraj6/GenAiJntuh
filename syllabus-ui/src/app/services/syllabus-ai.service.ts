import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { ChatTurn, SubjectChatRequest } from '../models/syllabus.models';

@Injectable({ providedIn: 'root' })
export class SyllabusAiService {
  private readonly http = inject(HttpClient);
  private readonly apiBase = 'https://localhost:7297/api/ai';
  private readonly threads = new Map<string, ChatTurn[]>();

  threadKey(reg: string, branch: string, sem: string, code: string): string {
    return `${reg}:${branch}:${sem}:${code}`.toUpperCase();
  }

  getHistory(key: string): ChatTurn[] {
    return this.threads.get(key) ?? [];
  }

  sendMessage(
    key: string,
    payload: Omit<SubjectChatRequest, 'history'>
  ): Observable<{ reply: string }> {
    const previous = this.getHistory(key);
    const optimistic: ChatTurn[] = [...previous, { role: 'user', content: payload.message }];
    this.threads.set(key, optimistic);

    return this.http
      .post<{ reply: string }>(`${this.apiBase}/chat`, { ...payload, history: previous })
      .pipe(
        tap((res) => {
          this.threads.set(key, [
            ...this.getHistory(key),
            { role: 'assistant', content: res.reply }
          ]);
        })
      );
  }

  clearThread(key: string): void {
    this.threads.delete(key);
  }
}