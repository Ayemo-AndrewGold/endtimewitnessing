const MAX_EDGE = 1920;
const TARGET_BYTES = 1_000_000;
const UPLOAD_LIMIT = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

async function decodeImage(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if ("createImageBitmap" in window) {
    try { return await createImageBitmap(file, { imageOrientation: "from-image" }); }
    catch { /* Try the browser image decoder */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function encodeWebp(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob(
    (blob) => blob ? resolve(blob) : reject(new Error("Could not prepare this image.")),
    "image/webp", quality,
  ));
}

export async function prepareImage(file: File): Promise<File> {
  if (!IMAGE_TYPES.includes(file.type)) throw new Error("Choose a JPG, PNG, WebP or AVIF image.");
  if (file.size > 60 * 1024 * 1024) throw new Error("Please choose an image smaller than 60 MB.");
  let image: ImageBitmap | HTMLImageElement;
  try { image = await decodeImage(file); }
  catch { throw new Error("This image could not be opened. Try exporting it as JPG or PNG."); }
  try {
    const width = image instanceof HTMLImageElement ? image.naturalWidth : image.width;
    const height = image instanceof HTMLImageElement ? image.naturalHeight : image.height;
    if (!width || !height || width * height > 80_000_000) throw new Error("This image is too large to process. Resize it before uploading.");
    if (width <= MAX_EDGE && height <= MAX_EDGE && file.size <= TARGET_BYTES) return file;
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Image resizing is unavailable in this browser.");
    let scale = Math.min(1, MAX_EDGE / width, MAX_EDGE / height);
    let blob: Blob | undefined;
    for (let sizeAttempt = 0; sizeAttempt < 4; sizeAttempt++) {
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.84, 0.72, 0.6]) {
        blob = await encodeWebp(canvas, quality);
        if (blob.size <= TARGET_BYTES) break;
      }
      if (blob && blob.size <= TARGET_BYTES) break;
      scale *= 0.8;
    }
    if (!blob || blob.type !== "image/webp" || blob.size > UPLOAD_LIMIT) {
      throw new Error("Could not reduce this image enough. Please resize it before uploading.");
    }
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "") || "image"}.webp`, { type: "image/webp" });
  } finally {
    if ("close" in image) image.close();
  }
}
