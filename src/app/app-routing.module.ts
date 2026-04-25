import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { HomePageComponent } from './features/home/pages/home-page/home-page.component';
import { ProductDetailPageComponent } from './features/products/pages/product-detail-page/product-detail-page.component';
import { ProductsPageComponent } from './features/products/pages/products-page/products-page.component';
import { CollectionsPageComponent } from './features/collections/pages/collections-page/collections-page.component';
import { ContactPageComponent } from './features/contact/pages/contact-page/contact-page.component';

const routes: Routes = [
  { path: '', component: HomePageComponent },
  { path: 'productos', component: ProductsPageComponent },
  { path: 'productos/:id', component: ProductDetailPageComponent },
  { path: 'colecciones', component: CollectionsPageComponent },
  { path: 'contacto', component: ContactPageComponent },
  { path: '**', redirectTo: '' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
