
import { VideoFrame, ExtractionOptions } from '../types';

export const extractFrames = async (
  file: File,
  options: ExtractionOptions,
  onProgress: (progress: number) => void
): Promise<VideoFrame[]> => {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    const videoUrl = URL.createObjectURL(file);
    video.src = videoUrl;
    video.preload = 'auto';
    video.muted = true;
    video.playsInline = true;

    video.onloadedmetadata = async () => {
      const { videoWidth, videoHeight, duration } = video;
      const canvas = document.createElement('canvas');
      canvas.width = videoWidth;
      canvas.height = videoHeight;
      const ctx = canvas.getContext('2d', { alpha: false });

      if (!ctx) {
        reject(new Error('Failed to get canvas context'));
        return;
      }

      const frames: VideoFrame[] = [];
      let step = 1; // Default to every second if mode is interval
      let totalToExtract = 0;

      if (options.mode === 'all') {
        // Warning: extracting EVERY frame (e.g. 60fps) can be massive.
        // For the sake of this demo, we'll limit "all" to roughly 10fps to avoid browser crashes 
        // while still providing a very high-density sequence.
        step = 0.1; 
        totalToExtract = Math.floor(duration / step);
      } else if (options.mode === 'interval') {
        step = 1 / (options.fps || 1);
        totalToExtract = Math.floor(duration / step);
      } else if (options.mode === 'custom') {
        totalToExtract = options.customCount || 10;
        step = duration / totalToExtract;
      }

      let currentTime = 0;
      let count = 0;

      const capture = async () => {
        if (currentTime >= duration || count >= totalToExtract) {
          URL.revokeObjectURL(videoUrl);
          resolve(frames);
          return;
        }

        video.currentTime = currentTime;
        
        // Wait for seeked event to ensure frame is ready
        await new Promise<void>((resolveSeek) => {
          const onSeeked = () => {
            video.removeEventListener('seeked', onSeeked);
            resolveSeek();
          };
          video.addEventListener('seeked', onSeeked);
        });

        // Draw at 100% original quality
        ctx.drawImage(video, 0, 0, videoWidth, videoHeight);
        
        // PNG is lossless but heavy, JPEG at 1.0 is high quality and slightly smaller
        // Using PNG to ensure "100% original HD" as requested
        const dataUrl = canvas.toDataURL('image/png');
        
        frames.push({
          id: `frame-${count}-${Date.now()}`,
          timestamp: currentTime,
          dataUrl,
          width: videoWidth,
          height: videoHeight
        });

        count++;
        currentTime += step;
        onProgress(Math.min(100, (count / totalToExtract) * 100));
        
        // Use requestAnimationFrame to keep the UI responsive
        requestAnimationFrame(capture);
      };

      capture();
    };

    video.onerror = (e) => {
      reject(new Error('Video loading failed'));
    };
  });
};
