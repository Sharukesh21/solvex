/**
 * Client-Side Adaptive Contrast & Handwriting Pre-Filter
 * =======================================================
 * Enhances low-light pencil handwriting and cleans notebook page shadows
 * before sending images to Google Gemini OCR.
 */

export async function prefilterHandwrittenImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(event.target?.result as string);
          return;
        }

        // Downscale to max dimension 1600px for speed & clarity
        let width = img.width;
        let height = img.height;
        const maxDim = 1600;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(img, 0, 0, width, height);

        // Get pixel data
        const imgData = ctx.getImageData(0, 0, width, height);
        const d = imgData.data;

        // Apply contrast stretch and gamma curve to boost faint pencil graph marks
        const contrast = 1.25; // 25% boost
        const factor = (259 * (contrast * 255 + 255)) / (255 * (259 - contrast * 255));

        for (let i = 0; i < d.length; i += 4) {
          // Grayscale luminosity: 0.299R + 0.587G + 0.114B
          const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          
          // Boost contrast
          const enhanced = Math.min(255, Math.max(0, factor * (gray - 128) + 128));

          // Soft high-pass to whiten paper backgrounds while keeping dark graphite
          const finalVal = enhanced > 200 ? 255 : enhanced < 80 ? Math.max(0, enhanced * 0.8) : enhanced;

          d[i] = finalVal;
          d[i + 1] = finalVal;
          d[i + 2] = finalVal;
        }

        ctx.putImageData(imgData, 0, 0);
        resolve(canvas.toDataURL('image/jpeg', 0.88));
      };
      img.onerror = () => resolve(event.target?.result as string);
      img.src = event.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
