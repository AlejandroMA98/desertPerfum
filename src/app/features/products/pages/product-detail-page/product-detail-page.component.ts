import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { switchMap } from 'rxjs/operators';

import { CartService } from '../../../../core/services/cart.service';
import { ProductCard } from '../../models/product.model';
import { ProductService } from '../../services/product.service';

@Component({
  selector: 'app-product-detail-page',
  templateUrl: './product-detail-page.component.html',
  styleUrls: ['./product-detail-page.component.scss']
})
export class ProductDetailPageComponent implements OnInit {
  product?: ProductCard;
  isLoading = true;
  errorMessage = '';

  constructor(
    private readonly route: ActivatedRoute,
    private readonly productService: ProductService,
    private readonly cartService: CartService
  ) {}

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        switchMap((params) =>
          this.productService.getProductById(Number(params.get('id')))
        )
      )
      .subscribe({
        next: (product) => {
          this.product = product;
          this.errorMessage = product ? '' : 'No se encontro el producto solicitado.';
          this.isLoading = false;
        },
        error: () => {
          this.errorMessage = 'No fue posible cargar el producto.';
          this.isLoading = false;
        }
      });
  }

  addToCart(): void {
    if (!this.product) {
      return;
    }

    this.cartService.addProduct(this.product);
  }
}
