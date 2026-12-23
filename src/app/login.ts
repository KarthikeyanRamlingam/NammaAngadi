import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  template: `
    <h2>Login</h2>
    <input [(ngModel)]="email" placeholder="Email">
    <input [(ngModel)]="password" type="password" placeholder="Password (min 8)">
    <button (click)="login()">Login</button>
    <button (click)="register()">Register</button>
    <p>{{ message() }}</p>
  `
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);
  email = '';
  password = '';
  message = signal('');

  login() {
    this.auth.login(this.email, this.password).subscribe({
      next: () => this.router.navigate(['/']),
      error: () => this.message.set('Login failed. Check your email and password.')
    });
  }

  register() {
    this.auth.register(this.email, this.password).subscribe({
      next: () => this.login(),
      error: () => this.message.set('Could not register. The email may already be used.')
    });
  }
}