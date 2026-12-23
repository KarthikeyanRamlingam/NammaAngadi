import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { tap } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  loggedIn = signal(!!localStorage.getItem('token'));

  register(email: string, password: string) {
    return this.http.post('/api/auth/register', { email, password });
  }

  login(email: string, password: string) {
    return this.http.post<{ token: string; role: string }>('/api/auth/login', { email, password })
      .pipe(tap(res => {
        localStorage.setItem('token', res.token);
        this.loggedIn.set(true);
      }));
  }

  logout() {
    localStorage.removeItem('token');
    this.loggedIn.set(false);
  }
}