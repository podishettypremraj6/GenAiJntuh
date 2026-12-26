import { Component, output } from '@angular/core';
import { FormsModule } from '@angular/forms';

export interface UserSession {
  name: string;
  email: string;
  defaultRegulation: string;
  defaultBranch: string;
  defaultSemester: string;
}

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="auth-shell">
      <form class="auth-card" (ngSubmit)="submit()">
        <h1>JNTUH Syllabus Studio</h1>
        <p class="muted">Sign in to access your regulation workspace and saved semesters.</p>

        <label>
          Full Name
          <input [(ngModel)]="name" name="name" required placeholder="e.g. Raj Kumar" />
        </label>

        <label>
          College / Email
          <input [(ngModel)]="email" name="email" type="email" required placeholder="raj@college.edu.in" />
        </label>

        <div class="grid-3">
          <label>
            Regulation
            <select [(ngModel)]="regulation" name="regulation">
              <option value="R22">R22</option>
              <option value="R18">R18</option>
              <option value="R16">R16</option>
            </select>
          </label>
          <label>
            Branch
            <input [(ngModel)]="branch" name="branch" required placeholder="CSE" />
          </label>
          <label>
            Semester
            <select [(ngModel)]="semester" name="semester">
              <option value="1-1">1-1</option>
              <option value="1-2">1-2</option>
              <option value="2-1">2-1</option>
              <option value="2-2">2-2</option>
              <option value="3-1">3-1</option>
              <option value="3-2">3-2</option>
              <option value="4-1">4-1</option>
              <option value="4-2">4-2</option>
            </select>
          </label>
        </div>

        <button type="submit" class="primary-btn">Continue to Workspace</button>
      </form>
    </div>
  `,
  styles: [`
    .auth-shell { min-height: 100vh; display: grid; place-items: center; background: #0f1115; color: #e6e8ec; padding: 16px; }
    .auth-card { width: 100%; max-width: 420px; background: #171a21; border: 1px solid #2a2f3a; border-radius: 14px; padding: 28px; display: grid; gap: 14px; }
    label { display: grid; gap: 6px; font-size: 13px; color: #b8c0cc; }
    input, select { background: #0f1115; color: #fff; border: 1px solid #2f3542; border-radius: 8px; padding: 10px 12px; }
    .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
    .primary-btn { margin-top: 6px; background: #2563eb; color: #fff; border: 0; border-radius: 8px; padding: 11px; font-weight: 600; cursor: pointer; }
    .muted { color: #9aa3b2; font-size: 14px; margin: 0; }
    h1 { margin: 0; font-size: 22px; }
  `]
})
export class LoginComponent {
  name = '';
  email = '';
  regulation = 'R22';
  branch = 'CSE';
  semester = '1-1';

  loggedIn = output<UserSession>();

  submit() {
    if (!this.name.trim() || !this.email.trim()) return;
    this.loggedIn.emit({
      name: this.name.trim(),
      email: this.email.trim(),
      defaultRegulation: this.regulation.toUpperCase(),
      defaultBranch: this.branch.trim().toUpperCase(),
      defaultSemester: this.semester
    });
  }
}