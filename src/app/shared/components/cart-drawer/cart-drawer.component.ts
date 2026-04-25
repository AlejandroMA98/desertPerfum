import { Component } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { CartService } from '../../../core/services/cart.service';
import { CartItem } from '../../models/cart-item.model';

@Component({
  selector: 'app-cart-drawer',
  templateUrl: './cart-drawer.component.html',
  styleUrls: ['./cart-drawer.component.scss']
})
export class CartDrawerComponent {
  readonly items$: Observable<CartItem[]> = this.cartService.items$;
  readonly isOpen$: Observable<boolean> = this.cartService.isOpen$;
  readonly total$: Observable<string> = this.items$.pipe(
    map((items) => {
      const total = items.reduce(
        (sum, item) => sum + (item.product.priceValue || 0) * item.quantity,
        0
      );

      return new Intl.NumberFormat('es-MX', {
        style: 'currency',
        currency: 'MXN',
        maximumFractionDigits: 2
      }).format(total);
    })
  );

  constructor(private readonly cartService: CartService) {}

  close(): void {
    this.cartService.close();
  }

  remove(productId: number): void {
    this.cartService.removeProduct(productId);
  }

  decrease(item: CartItem): void {
    this.cartService.updateQuantity(item.product.id, item.quantity - 1);
  }

  increase(item: CartItem): void {
    this.cartService.updateQuantity(item.product.id, item.quantity + 1);
  }

  clear(): void {
    this.cartService.clear();
  }
}
