import { Component, HostListener } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss']
})
export class NavbarComponent {
  isCompact = false;
  readonly itemCount$: Observable<number>;

  links = [
    { label: 'Inicio', path: '/' },
    { label: 'Productos', path: '/productos' },
    { label: 'Colecciones', path: '/colecciones' },
    { label: 'Contacto', path: '/contacto' }
  ];

  constructor(private readonly cartService: CartService) {
    this.itemCount$ = this.cartService.items$.pipe(
      map((items) => items.reduce((total, item) => total + item.quantity, 0))
    );
  }

  openCart(): void {
    this.cartService.open();
  }

  @HostListener('window:scroll')
  onWindowScroll(): void {
    this.isCompact = window.scrollY > 72;
  }
}
