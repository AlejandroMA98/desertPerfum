import { Component } from '@angular/core';

interface CollectionItem {
  title: string;
  description: string;
  image: string;
}

@Component({
  selector: 'app-collections-page',
  templateUrl: './collections-page.component.html',
  styleUrls: ['./collections-page.component.scss']
})
export class CollectionsPageComponent {
  collections: CollectionItem[] = [
    {
      title: 'Coleccion Oud',
      description: 'Fragancias profundas con oud, cuero y maderas intensas.',
      image: 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=900&q=80'
    },
    {
      title: 'Coleccion Citrica',
      description: 'Notas frescas para uso diario con salida brillante.',
      image: 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=900&q=80'
    },
    {
      title: 'Coleccion Nocturna',
      description: 'Aromas elegantes y seductores para noche.',
      image: 'https://images.unsplash.com/photo-1615634260167-c8cdede054de?auto=format&fit=crop&w=900&q=80'
    },
    {
      title: 'Coleccion Minimal',
      description: 'Perfumes limpios, versatiles y sofisticados.',
      image: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=900&q=80'
    },
    {
      title: 'Coleccion Premium',
      description: 'Ediciones especiales y alta concentracion.',
      image: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=900&q=80'
    },
    {
      title: 'Coleccion Signature',
      description: 'Nuestra seleccion distintiva para ocasiones clave.',
      image: 'https://images.unsplash.com/photo-1610461888750-10bfc601b874?auto=format&fit=crop&w=900&q=80'
    }
  ];
}
