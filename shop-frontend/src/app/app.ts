import { Component, OnDestroy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Toaster } from './toast';

/**
 * Remote catalogue imagery occasionally fails under bursty loads.
 * Retry a failed image once with a cache-busting flag, then hide it
 * gracefully so the card's own background keeps the layout intact.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Toaster],
  template: `
    <a class="skip-link" href="#main">Skip to content</a>
    <router-outlet />
    <app-toaster />
  `
})
export class App implements OnDestroy {
  private readonly onResourceEvent = (event: Event) => {
    const target = event.target;
    if (!(target instanceof HTMLImageElement)) return;

    if (event.type === 'load') {
      target.classList.remove('img-failed');
      delete target.dataset['naRetry'];
      delete target.dataset['naRetryTimer'];
      return;
    }

    if (target.dataset['naRetry'] === '1') {
      target.classList.add('img-failed');
      return;
    }
    const src = target.getAttribute('src');
    if (!src || src.startsWith('data:')) {
      target.classList.add('img-failed');
      return;
    }
    target.dataset['naRetry'] = '1';
    const timer = window.setTimeout(() => {
      try {
        const url = new URL(src, window.location.href);
        url.searchParams.set('_retry', '1');
        target.src = url.toString();
      } catch {
        target.classList.add('img-failed');
      }
    }, 650);
    target.dataset['naRetryTimer'] = String(timer);
  };

  constructor() {
    window.addEventListener('error', this.onResourceEvent, true);
    window.addEventListener('load', this.onResourceEvent, true);
  }

  ngOnDestroy() {
    window.removeEventListener('error', this.onResourceEvent, true);
    window.removeEventListener('load', this.onResourceEvent, true);
  }
}
