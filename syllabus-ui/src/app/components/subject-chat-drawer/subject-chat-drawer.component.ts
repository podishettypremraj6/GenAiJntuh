import { Component, EventEmitter, Input, OnChanges, Output, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChatTurn, SubjectSyllabus } from '../../models/syllabus.models';
import { SyllabusAiService } from '../../services/syllabus-ai.service';
import { RichMessageComponent } from '../rich-message/rich-message.component';

@Component({
  selector: 'app-subject-chat-drawer',
  standalone: true,
  imports: [FormsModule, RichMessageComponent],
  templateUrl: './subject-chat-drawer.component.html',
  styleUrl: './subject-chat-drawer.component.css'
})
export class SubjectChatDrawerComponent implements OnChanges {
  private readonly ai = inject(SyllabusAiService);

  @Input({ required: true }) subject!: SubjectSyllabus;
  @Input({ required: true }) regulation!: string;
  @Input({ required: true }) branch!: string;
  @Input({ required: true }) semester!: string;
  @Output() closed = new EventEmitter<void>();

  selectedUnit = 'ALL';
  promptText = '';
  loading = signal(false);
  messages = signal<ChatTurn[]>([]);

  private currentKey = '';

  ngOnChanges(): void {
    this.currentKey = this.ai.threadKey(
      this.regulation,
      this.branch,
      this.semester,
      this.subject.code
    );
    this.selectedUnit = 'ALL';
    this.messages.set([...this.ai.getHistory(this.currentKey)]);
  }

  send(customPrompt?: string): void {
    const text = (customPrompt ?? this.promptText).trim();
    if (!text || this.loading()) return;

    if (!customPrompt) this.promptText = '';
    this.loading.set(true);

    this.ai
      .sendMessage(this.currentKey, {
        regulation: this.regulation,
        branch: this.branch,
        semester: this.semester,
        subjectCode: this.subject.code,
        unitCode: this.selectedUnit,
        message: text
      })
      .subscribe({
        next: () => {
          this.messages.set([...this.ai.getHistory(this.currentKey)]);
          this.loading.set(false);
        },
        error: () => {
          this.messages.set([
            ...this.ai.getHistory(this.currentKey),
            { role: 'assistant', content: 'Could not reach AI tutor. Check API / Gemini key.' }
          ]);
          this.loading.set(false);
        }
      });
  }

  clearChat(): void {
    this.ai.clearThread(this.currentKey);
    this.messages.set([]);
  }
}