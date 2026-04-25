import { Component } from '@angular/core';

@Component({
  selector: 'app-contact-info',
  templateUrl: './contact-info.component.html',
  styleUrls: ['./contact-info.component.scss']
})
export class ContactInfoComponent {
  profile = {
    name: 'Tu Nombre',
    role: 'Founder de Desert Perfum',
    bio: 'Apasionado por la perfumeria niche y por crear experiencias aromaticas unicas para cada cliente.',
    photo: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=600&q=80'
  };

  socialLinks = [
    { label: 'Instagram', url: 'https://instagram.com' },
    { label: 'Facebook', url: 'https://facebook.com' },
    { label: 'TikTok', url: 'https://tiktok.com' },
    { label: 'WhatsApp', url: 'https://wa.me/5210000000000' }
  ];
}
