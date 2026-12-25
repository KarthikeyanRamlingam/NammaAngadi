import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './auth.guard';
import { StorefrontLayout } from './storefront-layout';
import { AdminLayout } from './admin-layout';

export const routes: Routes = [
  {
    path: 'admin',
    component: AdminLayout,
    canActivate: [adminGuard],
    children: [
      {
        path: '',
        loadComponent: () => import('./admin').then(m => m.Admin),
        title: 'Studio Console · NAMMAANGADI'
      },
      {
        path: 'orders',
        loadComponent: () => import('./admin-orders').then(m => m.AdminOrders),
        title: 'Orders · NAMMAANGADI Studio'
      }
    ]
  },
  {
    path: '',
    component: StorefrontLayout,
    children: [
      {
        path: '',
        loadComponent: () => import('./home').then(m => m.Home),
        title: 'NAMMAANGADI — Contemporary Fashion & Ethnic Wear'
      },
      {
        path: 'shop',
        loadComponent: () => import('./products').then(m => m.Products),
        title: 'Shop All · NAMMAANGADI'
      },
      {
        path: 'product/:slug',
        loadComponent: () => import('./product-detail').then(m => m.ProductDetail),
        title: 'Product · NAMMAANGADI'
      },
      {
        path: 'cart',
        loadComponent: () => import('./cart').then(m => m.Cart),
        title: 'Shopping Bag · NAMMAANGADI'
      },
      {
        path: 'checkout',
        canActivate: [authGuard],
        loadComponent: () => import('./checkout').then(m => m.Checkout),
        title: 'Checkout · NAMMAANGADI'
      },
      {
        path: 'login',
        loadComponent: () => import('./login').then(m => m.Login),
        title: 'Sign In · NAMMAANGADI'
      },
      {
        path: 'wishlist',
        loadComponent: () => import('./wishlist').then(m => m.WishlistPage),
        title: 'Wishlist · NAMMAANGADI'
      },
      {
        path: 'orders',
        canActivate: [authGuard],
        loadComponent: () => import('./orders').then(m => m.Orders),
        title: 'My Orders · NAMMAANGADI'
      },
      {
        path: 'orders/:id',
        canActivate: [authGuard],
        loadComponent: () => import('./order-detail').then(m => m.OrderDetail),
        title: 'Order Details · NAMMAANGADI'
      },
      {
        path: 'account',
        canActivate: [authGuard],
        loadComponent: () => import('./account').then(m => m.Account),
        title: 'My Account · NAMMAANGADI'
      },
      {
        path: '**',
        loadComponent: () => import('./not-found').then(m => m.NotFound),
        title: 'Page Not Found · NAMMAANGADI'
      }
    ]
  }
];
