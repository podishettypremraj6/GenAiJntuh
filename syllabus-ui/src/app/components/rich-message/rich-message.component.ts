import {
  Component,
  ElementRef,
  Input,
  OnChanges,
  PLATFORM_ID,
  ViewEncapsulation,
  inject,
  signal,
  viewChild
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import katex from 'katex';
import mermaid from 'mermaid';

interface MathBlock {
  raw: string;
  expr: string;
  display: boolean;
}

@Component({
  selector: 'app-rich-message',
  standalone: true,
  encapsulation: ViewEncapsulation.None,
  template: `<div #host class="rich-body" [innerHTML]="renderedHtml()"></div>`,
  styleUrl: './rich-message.component.css'
})
export class RichMessageComponent implements OnChanges {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly host = viewChild<ElementRef<HTMLElement>>('host');

  @Input({ required: true }) content = '';
  @Input() role: 'user' | 'assistant' = 'assistant';

  readonly renderedHtml = signal<SafeHtml>('');
  private mermaidReady = false;

  async ngOnChanges(): Promise<void> {
    const text = this.content ?? '';
    if (!text) {
      this.renderedHtml.set('');
      return;
    }

    if (this.role === 'user') {
      const safeUserText = DOMPurify.sanitize(this.escapeHtml(text));
      this.renderedHtml.set(this.sanitizer.bypassSecurityTrustHtml(safeUserText));
      return;
    }

    try {
      const { protectedText, blocks } = this.extractMath(text);

      const withMermaid = protectedText.replace(
        /```mermaid\s*([\s\S]*?)```/gi,
        (_match: string, code: string) =>
          `<div class="mermaid-scroll"><pre class="mermaid">${this.escapeHtml(code.trim())}</pre></div>`
      );

      const rawHtml = await marked.parse(withMermaid, { gfm: true, breaks: false });

      const restored = rawHtml.replace(/@@MATH_(\d+)@@/g, (_m, idx: string) => {
        const item = blocks[Number(idx)];
        if (!item) return '';
        try {
          const rendered = katex.renderToString(item.expr, {
            displayMode: item.display,
            throwOnError: false,
            strict: false
          });
          return item.display
            ? `<div class="math-scroll">${rendered}</div>`
            : rendered;
        } catch {
          return this.escapeHtml(item.raw);
        }
      });

      const clean = DOMPurify.sanitize(restored, {
        ADD_TAGS: [
          'svg', 'path', 'g', 'rect', 'circle', 'line', 'polygon', 'foreignObject',
          'semantics', 'mrow', 'mi', 'mo', 'mn', 'mtext', 'mspace', 'annotation'
        ],
        ADD_ATTR: [
          'viewBox', 'd', 'fill', 'stroke', 'stroke-width', 'transform', 'class', 'xmlns'
        ]
      });

      this.renderedHtml.set(this.sanitizer.bypassSecurityTrustHtml(clean));

      if (isPlatformBrowser(this.platformId)) {
        queueMicrotask(() => void this.runMermaidSafely());
      }
    } catch (err) {
      console.error('RichMessageComponent error:', err);
      const fallback = DOMPurify.sanitize(this.escapeHtml(text));
      this.renderedHtml.set(this.sanitizer.bypassSecurityTrustHtml(fallback));
    }
  }

  private extractMath(input: string): { protectedText: string; blocks: MathBlock[] } {
    const blocks: MathBlock[] = [];

    let out = input.replace(/\$\$([\s\S]+?)\$\$/g, (raw, expr: string) => {
      const id = blocks.length;
      blocks.push({ raw, expr: expr.trim(), display: true });
      return `@@MATH_${id}@@`;
    });

    out = out.replace(/(?<!\$)\$(?!\$)([^$\n]+?)\$(?!\$)/g, (raw, expr: string) => {
      const id = blocks.length;
      blocks.push({ raw, expr: expr.trim(), display: false });
      return `@@MATH_${id}@@`;
    });

    return { protectedText: out, blocks };
  }

  private async runMermaidSafely(): Promise<void> {
    const el = this.host()?.nativeElement;
    if (!el) return;
    const nodes = el.querySelectorAll<HTMLElement>('.mermaid');
    if (!nodes.length) return;

    if (!this.mermaidReady) {
      mermaid.initialize({ startOnLoad: false, theme: 'neutral' });
      this.mermaidReady = true;
    }

    try {
      await mermaid.run({ nodes });
    } catch (err) {
      console.warn('Mermaid skipped/failed:', err);
    }
  }

  private escapeHtml(s: string): string {
    return s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}