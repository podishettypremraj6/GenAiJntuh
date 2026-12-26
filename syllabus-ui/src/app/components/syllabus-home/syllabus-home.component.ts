import { Component, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { LoginComponent, UserSession } from '../../components/login.component';
import { SemesterSyllabus, SyllabusService, SyllabusThread } from '../../services/syllabus.service';
import { SubjectSyllabus } from '../../models/syllabus.models';

const SESSION_KEY = 'syllabus_user_session';
const THREADS_KEY = 'syllabus_threads';

@Component({
  selector: 'app-syllabus-home',
  standalone: true,
  imports: [FormsModule, LoginComponent],
  templateUrl: '../../app.html',
  styles: [`
    :host { display: block; width: 100%; max-width: 100%; overflow-x: hidden; }
    .app-layout { display: grid; grid-template-columns: 270px minmax(0, 1fr); min-height: 100dvh; max-width: 100vw; overflow-x: hidden; background: var(--bg-canvas); color: var(--text-primary); }
    .app-layout.sidebar-collapsed { grid-template-columns: 64px minmax(0, 1fr); }
    .sidebar { background: var(--bg-sage); border-right: 1px solid var(--border-stone); display: flex; flex-direction: column; padding: 12px; gap: 12px; min-width: 0; }
    .sidebar-top { display: flex; gap: 8px; align-items: center; }
    .icon-btn, .new-btn, .ghost-btn { background: var(--bg-surface); color: var(--text-primary); border: 1px solid var(--border-stone); border-radius: 9px; padding: 8px 11px; cursor: pointer; }
    .icon-btn:hover, .new-btn:hover, .ghost-btn:hover { background: var(--bg-hover); }
    .new-btn { flex: 1; min-width: 0; text-align: left; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .section-label { font-size: 11px; text-transform: uppercase; letter-spacing: .06em; color: var(--text-secondary); padding: 0 6px; }
    .thread-list { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; min-height: 0; }
    .thread-item { width: 100%; text-align: left; background: transparent; color: var(--text-primary); border: 1px solid transparent; border-radius: 9px; padding: 9px 10px; cursor: pointer; display: grid; gap: 2px; }
    .thread-item.active, .thread-item:hover { background: var(--bg-surface); border-color: var(--border-stone); }
    .thread-item small { color: var(--text-secondary); font-size: 11px; }
    .sidebar-footer { border-top: 1px solid var(--border-stone); padding-top: 10px; display: grid; gap: 8px; }
    .user-meta { display: grid; min-width: 0; }
    .user-meta strong, .user-meta small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .user-meta small { color: var(--text-secondary); }
    .main-pane { display: flex; flex-direction: column; min-width: 0; min-height: 100dvh; }
    .composer-bar { display: flex; gap: 10px; padding: 14px 18px; border-bottom: 1px solid var(--border-stone); background: var(--bg-surface); flex-wrap: wrap; align-items: center; }
    .composer-bar input, .composer-bar select { background: var(--bg-canvas); color: var(--text-primary); border: 1px solid var(--border-stone); border-radius: 9px; padding: 9px 12px; min-width: 0; flex: 1 1 120px; }
    .primary-btn { background: var(--accent-forest); color: #f8fbf9; border: 0; border-radius: 9px; padding: 9px 16px; font-weight: 600; cursor: pointer; white-space: nowrap; }
    .primary-btn:hover { background: var(--accent-forest-hover); }
    .content-area { flex: 1; padding: 20px 18px 32px; display: grid; gap: 16px; align-content: start; max-width: 1040px; width: 100%; min-width: 0; margin: 0 auto; }
    .meta-pill { font-size: 13px; color: var(--accent-forest); background: var(--accent-moss-soft); border: 1px solid #bfd2c4; padding: 6px 12px; border-radius: 999px; justify-self: start; max-width: 100%; }
    .cards-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 12px; }
    .subject-card-btn { text-align: left; background: var(--bg-surface); color: var(--text-primary); border: 1px solid var(--border-stone); border-radius: 12px; padding: 14px; cursor: pointer; display: grid; gap: 6px; min-width: 0; }
    .subject-card-btn:hover, .subject-card-btn.selected { border-color: var(--accent-forest); background: var(--bg-sage); }
    .subject-title { font-weight: 600; font-size: 14px; overflow-wrap: anywhere; }
    .subject-meta { color: var(--text-secondary); font-size: 12px; }
    .subject-card { background: var(--bg-surface); border: 1px solid var(--border-stone); border-radius: 14px; padding: 18px; display: grid; gap: 12px; min-width: 0; }
    .subject-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
    .subject-head h2 { margin: 0; font-size: 18px; overflow-wrap: anywhere; }
    .card-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .badge { background: var(--bg-sage); color: var(--accent-forest); border: 1px solid var(--border-stone); padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; }
    .units-grid { display: grid; gap: 10px; }
    .unit-box { background: var(--bg-canvas); border: 1px solid var(--border-stone); border-radius: 10px; padding: 12px; min-width: 0; }
    .unit-title { font-weight: 600; margin-bottom: 6px; display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
    .unit-box p, .prereq { margin: 0; color: var(--text-secondary); font-size: 14px; line-height: 1.55; overflow-wrap: anywhere; }
    .error-banner { background: #fdf1f0; border: 1px solid #e3b2ad; color: #8c2d26; padding: 12px 14px; border-radius: 10px; }
    .empty-state { text-align: center; padding: 56px 16px; color: var(--text-secondary); }
    @media (max-width: 768px) {
      .app-layout, .app-layout.sidebar-collapsed { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); }
      .sidebar { border-right: 0; border-bottom: 1px solid var(--border-stone); padding: 10px 12px; gap: 8px; }
      .thread-list { flex-direction: row; overflow-x: auto; overflow-y: hidden; padding-bottom: 4px; }
      .thread-item { width: auto; flex: 0 0 auto; white-space: nowrap; }
      .sidebar-footer { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .composer-bar, .content-area { padding: 12px; }
    }
  `]
})
export class SyllabusHomeComponent implements OnInit {
  private readonly syllabusService = inject(SyllabusService);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);

  user = signal<UserSession | null>(null);
  collapsed = signal(false);
  loading = signal(false);
  error = signal<string | null>(null);
  syllabus = signal<SemesterSyllabus | null>(null);
  selectedSubject = signal<SubjectSyllabus | null>(null);
  threads = signal<SyllabusThread[]>([]);
  activeThreadId = signal<string | null>(null);

  regulation = 'R22';
  branch = 'CSE';
  semester = '1-1';

  ngOnInit() {
    const savedSession = this.readStorage(SESSION_KEY);
    if (savedSession) this.applySession(JSON.parse(savedSession) as UserSession);

    const savedThreads = this.readStorage(THREADS_KEY);
    if (savedThreads) this.threads.set(JSON.parse(savedThreads) as SyllabusThread[]);
  }

  onLogin(session: UserSession) {
    this.writeStorage(SESSION_KEY, JSON.stringify(session));
    this.applySession(session);
    this.fetchSyllabus();
  }

  logout() {
    this.removeStorage(SESSION_KEY);
    this.user.set(null);
    this.syllabus.set(null);
    this.selectedSubject.set(null);
  }

  resetComposer() {
    this.syllabus.set(null);
    this.selectedSubject.set(null);
    this.error.set(null);
    this.activeThreadId.set(null);
  }

  openThread(thread: SyllabusThread) {
    this.regulation = thread.regulation;
    this.branch = thread.branch;
    this.semester = thread.semester;
    this.activeThreadId.set(thread.id);
    this.selectedSubject.set(null);
    this.fetchSyllabus();
  }

  openSubjectChat(subject: SubjectSyllabus, unitCode?: string) {
    this.selectedSubject.set(subject);
    const commands = unitCode ? ['/chat', subject.code, 'unit', unitCode] : ['/chat', subject.code];
    void this.router.navigate(commands, {
      queryParams: {
        regulation: this.regulation.trim().toUpperCase(),
        branch: this.branch.trim().toUpperCase(),
        semester: this.semester.trim(),
        title: subject.title
      }
    });
  }

  fetchSyllabus() {
    const reg = this.regulation.trim().toUpperCase();
    const br = this.branch.trim().toUpperCase();
    const sem = this.semester.trim();

    this.loading.set(true);
    this.error.set(null);
    this.selectedSubject.set(null);

    this.syllabusService.getSyllabus(reg, br, sem).subscribe({
      next: (data) => {
        this.syllabus.set(data as SemesterSyllabus);
        this.loading.set(false);
        this.upsertThread(reg, br, sem);
      },
      error: (err) => {
        this.loading.set(false);
        this.syllabus.set(null);
        this.error.set(err?.error?.message ?? `Could not load syllabus for ${reg}/${br}/${sem}.`);
      }
    });
  }

  private applySession(session: UserSession) {
    this.user.set(session);
    this.regulation = session.defaultRegulation;
    this.branch = session.defaultBranch;
    this.semester = session.defaultSemester;
  }

  private upsertThread(regulation: string, branch: string, semester: string) {
    const id = `${regulation}-${branch}-${semester}`;
    const title = `${regulation} · ${branch} · ${semester}`;
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const filtered = this.threads().filter((t) => t.id !== id);
    const updated: SyllabusThread[] = [{ id, title, regulation, branch, semester, updatedAt: now }, ...filtered].slice(0, 25);
    this.threads.set(updated);
    this.activeThreadId.set(id);
    this.writeStorage(THREADS_KEY, JSON.stringify(updated));
  }

  private readStorage(key: string): string | null {
    if (!isPlatformBrowser(this.platformId)) return null;
    try { return localStorage.getItem(key); } catch { return null; }
  }

  private writeStorage(key: string, value: string): void {
    if (!isPlatformBrowser(this.platformId)) return;
    try { localStorage.setItem(key, value); } catch {}
  }

  private removeStorage(key: string): void {
    if (!isPlatformBrowser(this.platformId)) return;
    try { localStorage.removeItem(key); } catch {}
  }
}