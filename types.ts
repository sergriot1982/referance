
export type RetouchMode = 'general' | 'makeup' | 'hair' | 'teeth' | 'background' | 'pose' | 'color_palette';

export interface ImageAdjustments {
  brightness: number;
  contrast: number;
  saturation: number;
}

export interface ImageState {
  url: string | null;
  base64: string | null;
  mimeType: string | null;
  adjustments: ImageAdjustments;
}

export interface ProcessingState {
  isLoading: boolean;
  error: string | null;
  resultUrl: string | null;
}
