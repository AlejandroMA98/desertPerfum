import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule } from '@angular/common/http';
import { NgModule } from '@angular/core';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { NavbarComponent } from './core/layout/navbar/navbar.component';
import { FooterComponent } from './core/layout/footer/footer.component';
import { SearchBarComponent } from './shared/components/search-bar/search-bar.component';
import { CarouselComponent } from './shared/components/carousel/carousel.component';
import { ContactInfoComponent } from './shared/components/contact-info/contact-info.component';
import { CartDrawerComponent } from './shared/components/cart-drawer/cart-drawer.component';
import { PerfumeListComponent } from './features/products/components/perfume-list/perfume-list.component';
import { HomePageComponent } from './features/home/pages/home-page/home-page.component';
import { ProductsPageComponent } from './features/products/pages/products-page/products-page.component';
import { ProductDetailPageComponent } from './features/products/pages/product-detail-page/product-detail-page.component';
import { CollectionsPageComponent } from './features/collections/pages/collections-page/collections-page.component';
import { ContactPageComponent } from './features/contact/pages/contact-page/contact-page.component';

@NgModule({
  declarations: [
    AppComponent,
    NavbarComponent,
    SearchBarComponent,
    CarouselComponent,
    CartDrawerComponent,
    PerfumeListComponent,
    HomePageComponent,
    ProductsPageComponent,
    ProductDetailPageComponent,
    CollectionsPageComponent,
    ContactPageComponent,
    ContactInfoComponent,
    FooterComponent
  ],
  imports: [
    BrowserModule,
    HttpClientModule,
    AppRoutingModule
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }
