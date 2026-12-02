import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnDestroy,
  Output,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import {
  ProfileImageError,
  renderSquareProfileImage,
  validateProfileImageFile,
} from '../../utils/profile-image';

@Component({
  selector: 'app-image-cropper-dialog',
  standalone: true,
  imports: [CommonModule, TranslateModule],
  templateUrl: './image-cropper-dialog.component.html',
  styleUrls: ['./image-cropper-dialog.component.css'],
})
export class ImageCropperDialogComponent implements OnDestroy {
  @Output() cropped = new EventEmitter<string>();
  @Output() cancelled = new EventEmitter<void>();
  @Output() failed = new EventEmitter<ProfileImageError>();

  @ViewChild('viewport') viewportRef?: ElementRef<HTMLDivElement>;

  readonly maxZoom = 4;
  visible = false;
  ready = false;
  imageUrl: string | null = null;
  zoom = 1;
  x = 0;
  y = 0;

  private img: HTMLImageElement | null = null;
  private viewportSize = 0;
  private baseScale = 1;
  private drag: { id: number; startX: number; startY: number; originX: number; originY: number } | null = null;

  @Input() set file(file: File | null | undefined) {
    if (!file) return;
    this.open(file);
  }

  get scale(): number {
    return this.baseScale * this.zoom;
  }

  get imageWidth(): number {
    return (this.img?.naturalWidth ?? 0) * this.scale;
  }

  get imageHeight(): number {
    return (this.img?.naturalHeight ?? 0) * this.scale;
  }

  open(file: File) {
    const error = validateProfileImageFile(file);
    if (error) {
      this.failed.emit(error);
      return;
    }
    this.reset();
    this.visible = true;
    const fail = () => {
      this.close();
      this.failed.emit('Unreadable');
    };
    const reader = new FileReader();
    reader.onerror = fail;
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onload = () => {
        this.img = img;
        this.imageUrl = dataUrl;
        setTimeout(() => this.layout());
      };
      img.onerror = fail;
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }

  private layout() {
    const el = this.viewportRef?.nativeElement;
    if (!el || !this.img) return;
    this.viewportSize = el.clientWidth;
    const w = this.img.naturalWidth;
    const h = this.img.naturalHeight;
    this.baseScale = this.viewportSize / Math.min(w, h);
    this.zoom = 1;
    this.x = (this.viewportSize - w * this.baseScale) / 2;
    this.y = (this.viewportSize - h * this.baseScale) / 2;
    this.ready = true;
  }

  @HostListener('window:resize')
  onResize() {
    if (!this.visible || !this.img || !this.viewportRef) return;
    const newSize = this.viewportRef.nativeElement.clientWidth;
    if (!newSize || newSize === this.viewportSize) return;
    const ratio = newSize / this.viewportSize;
    this.viewportSize = newSize;
    this.baseScale *= ratio;
    this.x *= ratio;
    this.y *= ratio;
    this.clamp();
  }

  private clamp() {
    const minX = this.viewportSize - this.imageWidth;
    const minY = this.viewportSize - this.imageHeight;
    this.x = Math.min(0, Math.max(minX, this.x));
    this.y = Math.min(0, Math.max(minY, this.y));
  }

  setZoom(value: number) {
    const next = Math.min(this.maxZoom, Math.max(1, value));
    const half = this.viewportSize / 2;
    const cx = (half - this.x) / this.scale;
    const cy = (half - this.y) / this.scale;
    this.zoom = next;
    this.x = half - cx * this.scale;
    this.y = half - cy * this.scale;
    this.clamp();
  }

  onZoomInput(event: Event) {
    this.setZoom(Number((event.target as HTMLInputElement).value));
  }

  onWheel(event: WheelEvent) {
    if (!this.ready) return;
    event.preventDefault();
    this.setZoom(this.zoom * (event.deltaY < 0 ? 1.1 : 1 / 1.1));
  }

  onPointerDown(event: PointerEvent) {
    if (!this.ready) return;
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    this.drag = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: this.x,
      originY: this.y,
    };
  }

  onPointerMove(event: PointerEvent) {
    if (!this.drag || this.drag.id !== event.pointerId) return;
    this.x = this.drag.originX + (event.clientX - this.drag.startX);
    this.y = this.drag.originY + (event.clientY - this.drag.startY);
    this.clamp();
  }

  onPointerUp(event: PointerEvent) {
    if (this.drag?.id === event.pointerId) this.drag = null;
  }

  apply() {
    if (!this.img || !this.ready) return;
    try {
      const dataUrl = renderSquareProfileImage(
        this.img,
        -this.x / this.scale,
        -this.y / this.scale,
        this.viewportSize / this.scale
      );
      this.close();
      this.cropped.emit(dataUrl);
    } catch (e) {
      this.close();
      this.failed.emit(typeof e === 'string' ? (e as ProfileImageError) : 'Unreadable');
    }
  }

  cancel() {
    this.close();
    this.cancelled.emit();
  }

  private close() {
    this.visible = false;
    this.reset();
  }

  private reset() {
    this.imageUrl = null;
    this.img = null;
    this.ready = false;
    this.drag = null;
    this.zoom = 1;
    this.x = 0;
    this.y = 0;
  }

  ngOnDestroy() {
    this.reset();
  }
}
