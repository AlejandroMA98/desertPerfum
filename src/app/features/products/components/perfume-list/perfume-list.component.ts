import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CartService } from '../../../../core/services/cart.service';
import { ProductCard } from '../../models/product.model';
import { ProductService } from '../../services/product.service';

@Component({
  selector: 'app-perfume-list',
  templateUrl: './perfume-list.component.html',
  styleUrls: ['./perfume-list.component.scss']
})
export class PerfumeListComponent implements OnInit {
  constructor(
    private readonly router: Router,
    private readonly productService: ProductService,
    private readonly cartService: CartService
  ) {}

  readonly itemsPerPage = 6;
  currentPage = 1;
  isLoading = true;
  errorMessage = '';

  perfumes: ProductCard[] = [];

  ngOnInit(): void {
    this.productService.getProducts().subscribe({
      next: (products) => {
        this.perfumes = products;
        this.currentPage = 1;
        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'No fue posible cargar los productos desde el backend.';
        this.isLoading = false;
      }
    });
  }

  get visiblePerfumes(): ProductCard[] {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    return this.perfumes.slice(start, start + this.itemsPerPage);
  }

  get totalPages(): number {
    return Math.max(Math.ceil(this.perfumes.length / this.itemsPerPage), 1);
  }

  get pages(): number[] {
    const maxVisiblePages = 3;
    const halfWindow = Math.floor(maxVisiblePages / 2);

    let startPage = Math.max(this.currentPage - halfWindow, 1);
    let endPage = Math.min(startPage + maxVisiblePages - 1, this.totalPages);

    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(endPage - maxVisiblePages + 1, 1);
    }

    return Array.from(
      { length: endPage - startPage + 1 },
      (_, index) => startPage + index
    );
  }

  setPage(page: number): void {
    if (page < 1 || page > this.totalPages) {
      return;
    }

    this.currentPage = page;
  }

  prevPage(): void {
    this.setPage(this.currentPage - 1);
  }

  goNextOrMore(): void {
    if (this.currentPage < this.totalPages) {
      this.nextPage();
      return;
    }

    this.router.navigate(['/productos']);
  }

  private nextPage(): void {
    this.setPage(this.currentPage + 1);
  }

  addToCart(product: ProductCard): void {
    this.cartService.addProduct(product);
  }
}
