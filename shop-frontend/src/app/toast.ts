import { Component, Injectable, inject, signal } from '@angular/core';

interface Toast {
  text: string;
  action?: { label: string; run: () => void };
}

@Injectable({ providedIn: 'root' })
export class Toasts {
  current = signal<Toast | null>(null);
  private timer = 0;

  show(text: string, action?: { label: string; run: () => void }) {
    this.current.set({ text, action });
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.current.set(null), action ? 5200 : 3000);
  }

  dismiss() {
    clearTimeout(this.timer);
    this.current.set(null);
  }
}

@Component({
  selector: 'app-toaster',
  template: `
    @if (toasts.current(); as toast) {
      <div class="toast" role="status" aria-live="polite">
        <span>{{ toast.text }}</span>
        @if (toast.action) {
          <button type="button" class="toast-action" (click)="run(toast.action.run)">{{ toast.action.label }}</button>
        }
        <button type="button" class="toast-close" aria-label="Dismiss notification" (click)="toasts.dismiss()">×</button>
      </div>
    }
  `
})
export class Toaster {
  toasts = inject(Toasts);

  run(fn: () => void) {
    fn();
    this.toasts.dismiss();
  }
}
