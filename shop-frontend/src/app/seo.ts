import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

@Injectable({ providedIn: 'root' })
export class Seo {
  private title = inject(Title);
  private meta = inject(Meta);

  set(title: string, description: string, image?: string | null) {
    const full = title === 'NAMMAANGADI' ? title : `${title} · NAMMAANGADI`;
    this.title.setTitle(full);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:title', content: full });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:type', content: image ? 'product' : 'website' });
    if (image) this.meta.updateTag({ property: 'og:image', content: image });
  }
}
