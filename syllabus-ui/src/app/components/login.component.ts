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
    :host {
      display: block;
      font-family: inherit;
    }

    *, *::before, *::after {
      box-sizing: border-box;
    }

    .auth-shell {
      min-height: 100dvh;
      width: 100%;
      display: grid;
      place-items: center;
      padding: 20px 16px;
      overflow-x: hidden;
      font-family: inherit;
      color: #0f172a;
      background:
        radial-gradient(circle at 20% 10%, rgba(59, 130, 246, 0.08), transparent 45%),
        radial-gradient(circle at 80% 90%, rgba(16, 185, 129, 0.06), transparent 45%),
        #f8fafc;
    }

    .auth-card {
      width: 100%;
      max-width: 440px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 20px;
      padding: 32px 28px;
      display: grid;
      gap: 16px;
      box-shadow: 0 10px 30px rgba(15, 23, 42, 0.06);
    }

    h1 {
      margin: 0;
      font-size: 24px;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: #0f172a;
    }

    .muted {
      color: #64748b;
      font-size: 14px;
      line-height: 1.5;
      margin: -6px 0 4px;
    }

    label {
      display: grid;
      gap: 6px;
      font-size: 13px;
      font-weight: 500;
      color: #334155;
      min-width: 0;
    }

    input, select, button {
      font-family: inherit;
    }

    input, select {
      width: 100%;
      min-width: 0;
      background: #f8fafc;
      color: #0f172a;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      padding: 11px 12px;
      font-size: 16px; /* prevents iOS zoom */
      outline: none;
      transition: border-color 0.15s ease, box-shadow 0.15s ease, background 0.15s ease;
    }

    input::placeholder {
      color: #94a3b8;
    }

    input:focus, select:focus {
      background: #ffffff;
      border-color: #2563eb;
      box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
    }

    .grid-3 {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
    }

    .primary-btn {
      width: 100%;
      margin-top: 6px;
      background: #000000;
      color: #ffffff;
      border: 0;
      border-radius: 999px;
      padding: 12px 16px;
      font-size: 15px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s ease, transform 0.1s ease;
    }

    .primary-btn:hover {
      background: #1f1f1f;
    }

    .primary-btn:active {
      transform: scale(0.99);
    }

    @media (max-width: 480px) {
      .auth-card {
        padding: 24px 18px;
        border-radius: 16px;
      }

      .grid-3 {
        grid-template-columns: 1fr;
      }
    }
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