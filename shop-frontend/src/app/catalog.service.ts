import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { CatalogQuery, Category, ProductCard, ProductDetail } from './models';

@Injectable({ providedIn: 'root' })
export class Catalog {
  private http = inject(HttpClient);
  categories = signal<Category[]>([]);
  categoriesLoaded = signal(false);

  constructor() {
    this.loadCategories();
  }

  loadCategories() {
    this.http.get<Category[]>('/api/categories').subscribe({
      next: list => {
        this.categories.set(list);
        this.categoriesLoaded.set(true);
      },
      error: () => {
        this.categories.set([]);
        this.categoriesLoaded.set(true);
      }
    });
  }

  list(query: CatalogQuery = {}) {
    let params = new HttpParams();
    const set = (key: string, value: string | boolean | undefined) => {
      if (value === undefined || value === '') return;
      params = params.set(key, String(value));
    };
    set('q', query.q);
    set('category', query.category);
    set('min', query.min);
    set('max', query.max);
    set('rating', query.rating);
    set('sort', query.sort);
    if (query.inStock) set('inStock', true);
    if (query.featured) set('featured', true);
    if (query.grouped === false) set('grouped', false);
    return this.http.get<ProductCard[]>('/api/catalog', { params });
  }

  detail(slug: string) {
    return this.http.get<ProductDetail>(`/api/catalog/${encodeURIComponent(slug)}`);
  }
}
