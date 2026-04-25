import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map, shareReplay } from 'rxjs/operators';

import { ProductApiResponse, ProductCard } from '../models/product.model';

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private readonly apiUrl = 'http://127.0.0.1:8000/api/productos';
  private readonly fallbackImage =
    'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=900&q=80';
  private readonly products$: Observable<ProductCard[]>;

  constructor(private readonly http: HttpClient) {
    this.products$ = this.http
      .get<ProductApiResponse[]>(this.apiUrl)
      .pipe(
        map((products) => products.map((product) => this.toProductCard(product))),
        shareReplay(1)
      );
  }

  getProducts(): Observable<ProductCard[]> {
    return this.products$;
  }

  getProductById(productId: number): Observable<ProductCard | undefined> {
    return this.products$.pipe(
      map((products) => products.find((product) => product.id === productId))
    );
  }

  private toProductCard(product: ProductApiResponse): ProductCard {
    return {
      id: product.id,
      name: product.nombre,
      brand: product.marca,
      description: this.buildDescription(product),
      price: this.formatPrice(product.precio),
      priceValue: product.precio,
      intensity: this.normalizeIntensity(product.intensidad),
      image: product.logo || this.fallbackImage,
      collection: product.tipo_coleccion,
      stock: product.stock
    };
  }

  private buildDescription(product: ProductApiResponse): string {
    const fragments = [product.marca, product.tipo_coleccion].filter(Boolean);

    if (!fragments.length) {
      return 'Disponible en nuestro catalogo.';
    }

    return fragments.join(' - ');
  }

  private formatPrice(price: number | null): string {
    if (price === null) {
      return 'Precio por confirmar';
    }

    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      maximumFractionDigits: 2
    }).format(price);
  }

  private normalizeIntensity(intensity: number | null): number {
    if (intensity === null || intensity < 1) {
      return 1;
    }

    return Math.min(Math.ceil(intensity / 3), 4);
  }
}
