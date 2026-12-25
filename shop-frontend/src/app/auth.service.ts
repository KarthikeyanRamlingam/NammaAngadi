import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { tap } from 'rxjs';

function emailFromToken(token: string | null): string | null {
  if (!token) return null;
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64).split('').map(ch => '%' + ('00' + ch.charCodeAt(0).toString(16)).slice(-2)).join('')
    );
    const claims = JSON.parse(json) as { sub?: unknown };
    return typeof claims.sub === 'string' ? claims.sub : null;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private token = signal<string | null>(localStorage.getItem('token'));
  loggedIn = computed(() => !!this.token());
  isAdmin = signal(localStorage.getItem('role') === 'ADMIN');
  email = computed(() => emailFromToken(this.token()));

  register(email: string, password: string) {
    return this.http.post('/api/auth/register', { email, password });
  }

  login(email: string, password: string) {
    return this.http.post<{ token: string; role: string }>('/api/auth/login', { email, password })
      .pipe(tap(res => {
        localStorage.setItem('role', res.role);
        this.isAdmin.set(res.role === 'ADMIN');
        localStorage.setItem('token', res.token);
        this.token.set(res.token);
      }));
  }

  logout() {
    localStorage.removeItem('role');
    this.isAdmin.set(false);
    localStorage.removeItem('token');
    this.token.set(null);
  }
}
