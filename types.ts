
export interface VideoFrame {
  id: string;
  timestamp: number;
  dataUrl: string;
  width: number;
  height: number;
  analysis?: string;
}

export enum ProcessingStatus {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}

export interface ExtractionOptions {
  mode: 'all' | 'interval' | 'custom';
  fps?: number;
  customCount?: number;
}
