export function base64ToBlob(base64: string, mimeType: string = 'image/png'): Blob {
  const byteCharacters = atob(base64)
  const byteNumbers = new Array(byteCharacters.length)

  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i)
  }

  const byteArray = new Uint8Array(byteNumbers)
  return new Blob([byteArray], { type: mimeType })
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      const base64 = result.split(',')[1] // Remove data:image/png;base64, prefix
      resolve(base64)
    }
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

export function createImageFromBase64(base64: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = `data:image/png;base64,${base64}`
  })
}

export function resizeImageToFit(
  image: HTMLImageElement,
  maxWidth: number,
  maxHeight: number,
): { width: number; height: number } {
  const ratio = Math.min(maxWidth / image.width, maxHeight / image.height)
  return {
    width: image.width * ratio,
    height: image.height * ratio,
  }
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
}

export function downloadImage(base64: string, filename: string): void {
  const blob = base64ToBlob(base64)
  const url = URL.createObjectURL(blob)

  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)

  URL.revokeObjectURL(url)
}

/**
 * Downscale an image Data URL to PNG with max dimension constraint.
 * If the image is already within bounds, returns the original data URL.
 */
export async function downscaleDataUrlToPng(dataUrl: string, maxDim = 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const maxSide = Math.max(img.width, img.height)
      const scale = Math.min(1, maxDim / maxSide)
      if (scale >= 1) {
        resolve(dataUrl)
        return
      }
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      const ctx = canvas.getContext('2d')!
      ctx.imageSmoothingEnabled = true
      ;(ctx as any).imageSmoothingQuality = 'high'
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      const out = canvas.toDataURL('image/png')
      resolve(out)
    }
    img.onerror = reject
    img.src = dataUrl
  })
}

/**
 * Generic downscale and (optional) format conversion using canvas.
 * Always returns a Data URL in targetMime (webp/jpeg/png). Quality applies to webp/jpeg.
 */
export async function downscaleDataUrl(
  dataUrl: string,
  maxDim = 1024,
  targetMime: 'image/webp' | 'image/jpeg' | 'image/png' = 'image/webp',
  quality = 0.85,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const maxSide = Math.max(img.width, img.height)
      const scale = Math.min(1, maxDim / maxSide)
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      const ctx = canvas.getContext('2d')!
      ctx.imageSmoothingEnabled = true
      ;(ctx as any).imageSmoothingQuality = 'high'
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      const out = targetMime === 'image/png' ? canvas.toDataURL('image/png') : canvas.toDataURL(targetMime, quality)
      resolve(out)
    }
    img.onerror = reject
    img.src = dataUrl
  })
}

/** Estimate bytes of base64 content inside a Data URL (approx: length * 0.75) */
export function estimateDataUrlBase64SizeBytes(dataUrl: string): number {
  const base64 = dataUrl.split(',')[1] || ''
  return Math.floor(base64.length * 0.75)
}

/**
 * Optimize a Data URL for sending as reference: downscale to maxDim and compress to WEBP within maxBytes if possible.
 */
export async function optimizeDataUrlForReference(
  dataUrl: string,
  maxDim = 1024,
  maxBytes = 1_500_000,
): Promise<string> {
  // Try multiple qualities to fit in maxBytes
  const qualities = [0.85, 0.75, 0.65, 0.55]
  let best = dataUrl
  for (const q of qualities) {
    const candidate = await downscaleDataUrl(dataUrl, maxDim, 'image/webp', q)
    const size = estimateDataUrlBase64SizeBytes(candidate)
    best = candidate
    if (size <= maxBytes) {
      return candidate
    }
  }
  return best
}
