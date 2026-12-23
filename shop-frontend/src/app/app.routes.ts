import { Routes } from '@angular/router';
import { Login } from './login';
import { Products } from './products';
import { Cart } from './cart';
import { Orders } from './orders';
import { authGuard } from './auth.guard';

export const routes: Routes = [
  { path: '', component: Products },
  { path: 'login', component: Login },
  { path: 'cart', component: Cart, canActivate: [authGuard] },
  { path: 'orders', component: Orders, canActivate: [authGuard] }
];