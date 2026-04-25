import { ProductCard } from '../../features/products/models/product.model';

export interface CartItem {
  product: ProductCard;
  quantity: number;
}
