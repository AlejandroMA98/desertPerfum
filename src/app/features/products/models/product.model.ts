export interface ProductApiResponse {
  id: number;
  nombre: string;
  marca: string;
  stock: number | null;
  intensidad: number | null;
  precio_obsoleto: number | null;
  precio: number | null;
  tipo_coleccion: string | null;
  logo: string | null;
  fecha_creacion: string;
  fecha_update: string;
}

export interface ProductCard {
  id: number;
  name: string;
  brand: string;
  description: string;
  price: string;
  priceValue: number | null;
  intensity: number;
  image: string;
  collection: string | null;
  stock: number | null;
}
