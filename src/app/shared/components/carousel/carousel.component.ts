import { Component, Input, OnDestroy, OnInit } from '@angular/core';

@Component({
  selector: 'app-carousel',
  templateUrl: './carousel.component.html',
  styleUrls: ['./carousel.component.scss']
})
export class CarouselComponent implements OnInit, OnDestroy {
  @Input() images: string[] = [];
  @Input() intervalMs = 3000;

  currentIndex = 0;
  isFading = true;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private fadeTimeoutId: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    this.startAutoPlay();
  }

  ngOnDestroy(): void {
    this.stopAutoPlay();
  }

  goTo(index: number): void {
    if (!this.images.length) {
      return;
    }

    this.currentIndex = index;
    this.triggerFade();
    this.restartAutoPlay();
  }

  private startAutoPlay(): void {
    if (this.images.length <= 1) {
      return;
    }

    this.intervalId = setInterval(() => {
      this.currentIndex = (this.currentIndex + 1) % this.images.length;
      this.triggerFade();
    }, this.intervalMs);
  }

  private stopAutoPlay(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    if (this.fadeTimeoutId) {
      clearTimeout(this.fadeTimeoutId);
      this.fadeTimeoutId = null;
    }
  }

  private restartAutoPlay(): void {
    this.stopAutoPlay();
    this.startAutoPlay();
  }

  private triggerFade(): void {
    this.isFading = false;
    this.fadeTimeoutId = setTimeout(() => {
      this.isFading = true;
      this.fadeTimeoutId = null;
    }, 20);
  }
}
