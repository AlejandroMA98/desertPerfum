import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';

import { ProductCard } from '../../../features/products/models/product.model';
import { ProductService } from '../../../features/products/services/product.service';

@Component({
  selector: 'app-search-bar',
  templateUrl: './search-bar.component.html',
  styleUrls: ['./search-bar.component.scss']
})
export class SearchBarComponent implements OnInit {
  searchTerm = '';
  products: ProductCard[] = [];
  suggestions: ProductCard[] = [];
  isOpen = false;

  constructor(
    private readonly productService: ProductService,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    this.productService.getProducts().subscribe({
      next: (products) => {
        this.products = products;
      }
    });
  }

  onInput(term: string): void {
    this.searchTerm = term;
    const normalizedTerm = term.trim().toLowerCase();

    if (!normalizedTerm) {
      this.suggestions = [];
      this.isOpen = false;
      return;
    }

    this.suggestions = this.products
      .filter((product) => {
        const haystack = `${product.name} ${product.brand}`.toLowerCase();
        return haystack.includes(normalizedTerm);
      })
      .slice(0, 6);

    this.isOpen = true;
  }

  onSearch(): void {
    if (!this.suggestions.length) {
      return;
    }

    this.selectProduct(this.suggestions[0]);
  }

  selectProduct(product: ProductCard): void {
    this.searchTerm = product.name;
    this.isOpen = false;
    this.router.navigate(['/productos', product.id]);
  }

  closeSuggestions(): void {
    setTimeout(() => {
      this.isOpen = false;
    }, 120);
  }
}
