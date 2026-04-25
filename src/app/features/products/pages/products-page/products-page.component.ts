import { Component, OnInit } from '@angular/core';
import { ProductCard } from '../../models/product.model';
import { ProductService } from '../../services/product.service';

@Component({
  selector: 'app-products-page',
  templateUrl: './products-page.component.html',
  styleUrls: ['./products-page.component.scss']
})
export class ProductsPageComponent implements OnInit {
  perfumes: ProductCard[] = [];
  isLoading = true;
  errorMessage = '';
  selectedBrand = 'Todas';

  constructor(private readonly productService: ProductService) {}

  ngOnInit(): void {
    this.productService.getProducts().subscribe({
      next: (products) => {
        this.perfumes = products;
        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'No fue posible cargar los productos desde el backend.';
        this.isLoading = false;
      }
    });
  }

  get brands(): string[] {
    const brands = this.perfumes.map((perfume) => perfume.brand).filter(Boolean);
    return ['Todas', ...Array.from(new Set(brands)).sort((a, b) => a.localeCompare(b))];
  }

  get filteredPerfumes(): ProductCard[] {
    if (this.selectedBrand === 'Todas') {
      return this.perfumes;
    }

    return this.perfumes.filter((perfume) => perfume.brand === this.selectedBrand);
  }

  selectBrand(brand: string): void {
    this.selectedBrand = brand;
  }
}
