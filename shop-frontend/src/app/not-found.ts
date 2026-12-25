import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Seo } from './seo';
import { Icon } from './icon';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, Icon],
  template: `
    <div class="container not-found">
      <span class="not-found-code">404</span>
      <span class="eyebrow">Off the rack</span>
      <h1>This page has stepped out.</h1>
      <p class="muted">The page you're looking for doesn't exist or has moved. Let's get you back to something beautiful.</p>
      <div class="not-found-actions">
        <a class="btn" routerLink="/shop">Shop the collection <app-icon name="arrow-right" [size]="16" /></a>
        <a class="btn btn-outline" routerLink="/">Back to home</a>
      </div>
    </div>
  `
})
export class NotFound {
  constructor() {
    inject(Seo).set('Page Not Found', 'The page you were looking for could not be found at NAMMAANGADI.');
  }
}
