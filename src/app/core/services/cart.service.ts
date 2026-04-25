import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

import { ProductCard } from '../../features/products/models/product.model';
import { CartItem } from '../../shared/models/cart-item.model';

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private readonly itemsSubject = new BehaviorSubject<CartItem[]>([]);
  private readonly isOpenSubject = new BehaviorSubject<boolean>(false);

  readonly items$ = this.itemsSubject.asObservable();
  readonly isOpen$ = this.isOpenSubject.asObservable();

  get items(): CartItem[] {
    return this.itemsSubject.value;
  }

  get itemCount(): number {
    return this.items.reduce((total, item) => total + item.quantity, 0);
  }

  addProduct(product: ProductCard): void {
    const existingItem = this.items.find((item) => item.product.id === product.id);

    if (existingItem) {
      this.updateQuantity(product.id, existingItem.quantity + 1);
      this.open();
      return;
    }

    this.itemsSubject.next([...this.items, { product, quantity: 1 }]);
    this.open();
  }

  removeProduct(productId: number): void {
    this.itemsSubject.next(this.items.filter((item) => item.product.id !== productId));
  }

  updateQuantity(productId: number, quantity: number): void {
    if (quantity <= 0) {
      this.removeProduct(productId);
      return;
    }

    this.itemsSubject.next(
      this.items.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  }

  clear(): void {
    this.itemsSubject.next([]);
  }

  open(): void {
    this.isOpenSubject.next(true);
  }

  close(): void {
    this.isOpenSubject.next(false);
  }

  toggle(): void {
    this.isOpenSubject.next(!this.isOpenSubject.value);
  }
}
