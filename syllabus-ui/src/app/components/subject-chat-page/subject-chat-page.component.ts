import {
  Component,
  ElementRef,
  OnInit,
  PLATFORM_ID,
  ViewChild,
  computed,
  inject,
  signal
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { RichMessageComponent } from '../../components/rich-message/rich-message.component';
import { SyllabusService } from '../../services/syllabus.service';
import { SubjectSyllabus } from '../../models/syllabus.models';
import { API_BASE_URL, buildApiUrl } from '../../core/api-url';

export interface VideoRecommendation {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  watchUrl: string;
  duration: string;
  viewCount?: number | null;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  videos?: VideoRecommendation[];
  timestamp: string;
}

@Component({
  selector: 'app-subject-chat-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, RichMessageComponent],
  templateUrl: './subject-chat-page.component.html',
  styleUrl: './subject-chat-page.component.scss'
})
export class SubjectChatPageComponent implements OnInit {
  @ViewChild('threadEnd') private threadEnd?: ElementRef<HTMLDivElement>;
  @ViewChild('promptBox') private promptBox?: ElementRef<HTMLTextAreaElement>;

  private readonly route = inject(ActivatedRoute);
  private readonly syllabusService = inject(SyllabusService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly apiBaseUrl = inject(API_BASE_URL);

  readonly subjectCode = signal('');
  readonly unitCode = signal('');
  readonly regulation = signal('R22');
  readonly branch = signal('CSE');
  readonly semester = signal('1-1');
  readonly subjectTitle = signal('');
  readonly subject = signal<SubjectSyllabus | null>(null);

  readonly messages = signal<ChatMessage[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly playingVideoId = signal<string | null>(null);
  readonly contextOpen = signal(false);
  readonly copiedId = signal<string | null>(null);

  prompt = '';

  readonly queryBackParams = computed(() => ({
    regulation: this.regulation(),
    branch: this.branch(),
    semester: this.semester()
  }));

readonly activeUnitLabel = computed(() => {
  const code = this.unitCode();
  if (!code) return 'All Units';
  const match = this.subject()?.units?.find((u) => {
    const unitKey = String((u as { unitCode?: string; code?: string; unit?: string | number }).unitCode
      ?? (u as { code?: string }).code
      ?? (u as { unit?: string | number }).unit
      ?? '');
    return unitKey.toUpperCase() === code.toUpperCase();
  });
  return match ? `${match.title}` : `Unit ${code}`;
});

  ngOnInit(): void {
    const params = this.route.snapshot.paramMap;
    const query = this.route.snapshot.queryParamMap;

    this.subjectCode.set((params.get('subjectCode') ?? '').toUpperCase());
    this.unitCode.set((params.get('unitCode') ?? '').toUpperCase());
    this.regulation.set((query.get('regulation') ?? 'R22').toUpperCase());
    this.branch.set((query.get('branch') ?? 'CSE').toUpperCase());
    this.semester.set(query.get('semester') ?? '1-1');
    this.subjectTitle.set(query.get('title') ?? this.subjectCode());

    this.loadHistory();
    this.loadSubjectContext();
  }

  onUnitChange(nextUnit: string): void {
    this.unitCode.set(nextUnit);
    this.playingVideoId.set(null);
    this.error.set(null);
    this.loadHistory();
  }

  useQuickPrompt(text: string): void {
    this.prompt = text;
    this.send();
  }

  clearChat(): void {
    this.messages.set([]);
    this.playingVideoId.set(null);
    this.error.set(null);
    this.writeStorage(this.storageKey(), JSON.stringify([]));
  }

  copyMessage(msg: ChatMessage): void {
    if (!isPlatformBrowser(this.platformId)) return;
    navigator.clipboard?.writeText(msg.content).catch(() => {});
    this.copiedId.set(msg.id);
    setTimeout(() => {
      if (this.copiedId() === msg.id) this.copiedId.set(null);
    }, 1600);
  }

  onComposerKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.send();
    }
  }

  autoResize(): void {
    const el = this.promptBox?.nativeElement;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
  }

  send(): void {
    const text = this.prompt.trim();
    if (!text || this.loading()) return;

    this.prompt = '';
    if (this.promptBox?.nativeElement) {
      this.promptBox.nativeElement.style.height = 'auto';
    }

    this.error.set(null);
    this.loading.set(true);

    const userMsg: ChatMessage = {
      id: crypto.randomUUID?.() ?? `${Date.now()}-u`,
      role: 'user',
      content: text,
      timestamp: this.nowTime()
    };

    const updated = [...this.messages(), userMsg];
    this.messages.set(updated);
    this.writeStorage(this.storageKey(), JSON.stringify(updated));
    this.scrollToBottom();

    const payload = {
      regulation: this.regulation(),
      branch: this.branch(),
      semester: this.semester(),
      subjectCode: this.subjectCode(),
      unitCode: this.unitCode() || null,
      message: text,
      history: updated.slice(-8).map((m) => ({ role: m.role, content: m.content }))
    };

    
      const chatUrl = buildApiUrl('/api/ai/chat', this.apiBaseUrl);

      fetch(chatUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
  .then(async (res) => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json() as Promise<{ reply?: string; videos?: VideoRecommendation[] }>;
  })
  .then((data) => {
    const assistantMsg: ChatMessage = {
      id: crypto.randomUUID?.() ?? `${Date.now()}-a`,
      role: 'assistant',
      content: data.reply ?? 'No response returned.',
      videos: data.videos ?? [],
      timestamp: this.nowTime()
    };
    const nextMessages = [...this.messages(), assistantMsg];
    this.messages.set(nextMessages);
    this.writeStorage(this.storageKey(), JSON.stringify(nextMessages));
  })
  .catch((err: unknown) => {
    this.error.set(err instanceof Error ? err.message : 'Failed to reach AI service.');
  })
  .finally(() => {
    this.loading.set(false);
    this.scrollToBottom();
  });



  }

  safeEmbedUrl(videoId: string): SafeResourceUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(
      `https://www.youtube-nocookie.com/embed/${videoId}`
    );
  }

  private scrollToBottom(): void {
    requestAnimationFrame(() => {
      this.threadEnd?.nativeElement?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    });
  }

  private nowTime(): string {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  private loadSubjectContext(): void {
    this.syllabusService
      .getSyllabus(this.regulation(), this.branch(), this.semester())
      .subscribe({
        next: (data) => {
          const found = data.subjects.find(
            (s) => s.code.toUpperCase() === this.subjectCode()
          );
          if (found) {
            this.subject.set(found);
            this.subjectTitle.set(found.title);
          }
        },
        error: () => {}
      });
  }

  private storageKey(): string {
    return `syllabus_chat_${this.regulation()}_${this.branch()}_${this.semester()}_${this.subjectCode()}_${this.unitCode() || 'ALL'}`;
  }

  private loadHistory(): void {
    const raw = this.readStorage(this.storageKey());
    if (!raw) {
      this.messages.set([]);
      return;
    }
    try {
      this.messages.set(JSON.parse(raw) as ChatMessage[]);
      this.scrollToBottom();
    } catch {
      this.messages.set([]);
    }
  }

  private readStorage(key: string): string | null {
    if (!isPlatformBrowser(this.platformId)) return null;
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private writeStorage(key: string, value: string): void {
    if (!isPlatformBrowser(this.platformId)) return;
    try {
      localStorage.setItem(key, value);
    } catch {}
  }
}