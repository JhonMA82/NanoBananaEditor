import { GoogleGenAI } from '@google/genai'
import { CacheService } from './cacheService'

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY as string | undefined
const IS_DEBUG = import.meta.env.DEV || import.meta.env.VITE_DEBUG === '1'
const MODEL = import.meta.env.VITE_GEMINI_MODEL || 'gemini-2.5-flash-image-preview'
const TIMEOUT_MS = Number(import.meta.env.VITE_GEMINI_TIMEOUT_MS) || 30000
const MAX_RETRIES = Number(import.meta.env.VITE_GEMINI_MAX_RETRIES) || 2
const SAFETY_SETTINGS = (() => {
  try {
    const raw = import.meta.env.VITE_GEMINI_SAFETY_JSON as string | undefined
    return raw ? JSON.parse(raw) : undefined
  } catch {
    return undefined
  }
})()

const genAI = API_KEY ? new GoogleGenAI({ apiKey: API_KEY }) : null
const debug = (...args: any[]) => {
  if (IS_DEBUG) {
    // eslint-disable-next-line no-console
    console.debug(...args)
  }
}

export interface GenerationRequest {
  prompt: string
  referenceImages?: string[] // base64 array
  temperature?: number
  seed?: number
}

export interface EditRequest {
  instruction: string
  originalImage: string // base64
  referenceImages?: string[] // base64 array
  maskImage?: string // base64
  temperature?: number
  seed?: number
}

export interface SegmentationRequest {
  image: string // base64
  query: string // "the object at pixel (x,y)" or "the red car"
}

interface SegmentationResponse {
  masks: Array<{
    label: string
    box_2d: [number, number, number, number]
    mask: string
  }>
}

export class SafetyBlockedError extends Error {
  public reason?: string
  constructor(message = 'Safety block', reason?: string) {
    super(message)
    this.name = 'SafetyBlockedError'
    this.reason = reason
  }
}

export class GeminiService {
  private activeToken = 0

  cancelAll() {
    // Invalida todas las respuestas en vuelo
    this.activeToken++
    debug('[GeminiService.cancelAll] Cancel token incremented', { activeToken: this.activeToken })
  }

  private computeBackoff(attempt: number): number {
    const base = 500 * Math.pow(2, attempt)
    const jitter = Math.floor(Math.random() * 200)
    return base + jitter
  }

  private shouldRetry(err: any): boolean {
    const message = String(err?.message || err)
    // Reintentar por timeout, 429 y 5xx, errores de red
    return /timeout|aborted|429|5\d\d|network|fetch/i.test(message)
  }

  private async withTimeoutAndCancellation<T>(promise: Promise<T>, timeoutMs: number, localToken: number): Promise<T> {
    const timeoutPromise = new Promise<T>((_, reject) => {
      const id = setTimeout(() => {
        clearTimeout(id)
        reject(new Error('timeout'))
      }, timeoutMs)
    })
    const result = await Promise.race([promise, timeoutPromise])
    // Si se canceló durante la espera, abortar flujo
    if (localToken !== this.activeToken) {
      throw new Error('aborted')
    }
    return result as T
  }

  private async requestWithRetry<T>(fn: () => Promise<T>): Promise<T> {
    let attempt = 0
    let lastError: any
    // Captura el token de cancelación al inicio del intento
    while (attempt <= MAX_RETRIES) {
      const tokenAtStart = this.activeToken
      try {
        const result = await this.withTimeoutAndCancellation(fn(), TIMEOUT_MS, tokenAtStart)
        return result
      } catch (err: any) {
        lastError = err
        if (tokenAtStart !== this.activeToken) {
          debug('[GeminiService.requestWithRetry] Aborted in-flight request')
          throw new Error('cancelled')
        }
        if (!this.shouldRetry(err) || attempt === MAX_RETRIES) {
          throw err
        }
        const delay = this.computeBackoff(attempt)
        debug('[GeminiService.requestWithRetry] Retry backoff', { attempt, delay })
        await new Promise(res => setTimeout(res, delay))
        attempt++
      }
    }
    throw lastError
  }

  private extractBase64ImagesFromResponse(response: any): string[] {
    const candidate = response?.candidates?.[0]

    // Safety detection
    const blockReason = response?.promptFeedback?.blockReason || candidate?.finishReason
    const safetyRatings = candidate?.safetyRatings
    const blocked =
      /safety/i.test(String(blockReason || '')) ||
      (Array.isArray(safetyRatings) && safetyRatings.some((r: any) => r?.blocked === true))

    if (blocked) {
      throw new SafetyBlockedError('Generation blocked by safety', String(blockReason || 'safety'))
    }

    const partsOut = Array.isArray(candidate?.content?.parts) ? candidate.content.parts : []
    const images: string[] = []

    // Instrumentation: resumir shape de las partes para entender el esquema real
    try {
      const summaries = partsOut.map((part: any, idx: number) => ({
        idx,
        keys: Object.keys(part || {}),
        hasText: typeof part?.text === 'string',
        textSample: typeof part?.text === 'string' ? String(part.text).slice(0, 100) : null,
        hasInlineData: !!part?.inlineData || !!part?.inline_data,
        inlineKeys: part?.inlineData
          ? Object.keys(part.inlineData)
          : part?.inline_data
          ? Object.keys(part.inline_data)
          : [],
        inlineMime: part?.inlineData?.mimeType || part?.inline_data?.mimeType || part?.inline_data?.mime_type || null,
        hasFileData: !!part?.fileData || !!part?.file_data,
        fileKeys: part?.fileData ? Object.keys(part.fileData) : part?.file_data ? Object.keys(part.file_data) : [],
        hasMedia: !!part?.media || !!part?.image,
        mediaKeys: part?.media ? Object.keys(part.media) : part?.image ? Object.keys(part.image) : [],
      }))
      debug('[GeminiService.extractBase64ImagesFromResponse] part summaries', { count: summaries.length, summaries })
      debug('[GeminiService.extractBase64ImagesFromResponse] finish/safety', {
        blockReason: String(blockReason || ''),
        safetyCount: Array.isArray(safetyRatings) ? safetyRatings.length : 0,
      })
    } catch {
      // ignore logging errors
    }

    if (partsOut.length) {
      for (const part of partsOut) {
        // 1) inlineData variants (camelCase / snake_case)
        const inlineData =
          part?.inlineData?.data ||
          part?.inline_data?.data ||
          part?.inlineData?.bytes ||
          part?.inline_data?.bytes ||
          null
        if (inlineData && typeof inlineData === 'string') {
          images.push(inlineData)
          continue
        }

        // 2) media/image containers (algunos SDKs envuelven bajo media o image)
        const mediaInline =
          part?.media?.inlineData?.data ||
          part?.media?.inline_data?.data ||
          part?.image?.inlineData?.data ||
          part?.image?.inline_data?.data ||
          null
        if (mediaInline && typeof mediaInline === 'string') {
          images.push(mediaInline)
          continue
        }

        // 3) fileData con datos embebidos (raro)
        const fileData = part?.fileData?.data || part?.file_data?.data || null
        if (fileData && typeof fileData === 'string') {
          images.push(fileData)
          continue
        }

        // 4) Data URL embebido en texto
        const text: string | undefined = part?.text
        if (typeof text === 'string' && text.includes('base64,')) {
          const match = text.match(/base64,([A-Za-z0-9+/=]+)/)
          if (match?.[1]) {
            images.push(match[1])
            continue
          }
        }
      }
    }

    debug('[GeminiService.extractBase64ImagesFromResponse] parts', {
      partsCount: partsOut.length,
      images: images.length,
      firstLen: images[0]?.length || 0,
    })
    return images
  }

  private buildGenerateCacheKey(request: GenerationRequest): string {
    const refs = request.referenceImages?.map(img => img.slice(0, 64)) ?? []
    const keyObj = {
      t: 'gen',
      m: MODEL,
      p: request.prompt?.trim() || '',
      temp: request.temperature ?? null,
      seed: request.seed ?? null,
      refs,
    }
    return JSON.stringify(keyObj)
  }

  private buildEditCacheKey(request: EditRequest): string {
    const refs = request.referenceImages?.map(img => img.slice(0, 32)) ?? []
    const keyObj = {
      t: 'edit',
      m: MODEL,
      instr: request.instruction?.trim() || '',
      temp: request.temperature ?? null,
      seed: request.seed ?? null,
      base: request.originalImage?.slice(0, 64) || '',
      mask: request.maskImage ? request.maskImage.slice(0, 64) : null,
      refs,
    }
    return JSON.stringify(keyObj)
  }

  async generateImage(request: GenerationRequest): Promise<string[]> {
    if (!genAI) {
      throw new Error('Missing VITE_GEMINI_API_KEY. Configure your API key in .env')
    }

    // Build parts
    const parts: any[] = [{ text: request.prompt }]
    if (request.referenceImages && request.referenceImages.length > 0) {
      request.referenceImages.forEach(image => {
        parts.push({
          inlineData: {
            mimeType: 'image/png',
            data: image,
          },
        })
      })
    }

    debug('[GeminiService.generateImage] Request summary', {
      promptLen: request.prompt?.length,
      refsCount: request.referenceImages?.length || 0,
      temperature: request.temperature,
      seed: request.seed,
      model: MODEL,
      timeoutMs: TIMEOUT_MS,
      maxRetries: MAX_RETRIES,
    })

    const contents: any = [{ role: 'user', parts }]

    // Cache lookup
    const cacheKey = this.buildGenerateCacheKey(request)
    try {
      const cached = await CacheService.getGenerationResult(cacheKey)
      if (cached?.images?.length) {
        debug('[GeminiService.generateImage] Cache hit', { count: cached.images.length })
        return cached.images
      }
    } catch {
      // ignore cache failures
    }

    const response = await this.requestWithRetry(() =>
      genAI.models.generateContent({
        model: MODEL,
        contents,
        generationConfig: {
          temperature: request.temperature,
          seed: request.seed,
          responseMimeType: 'image/png',
        } as any,
        safetySettings: SAFETY_SETTINGS as any,
      } as any),
    )

    const images = this.extractBase64ImagesFromResponse(response as any)
    debug('[GeminiService.generateImage] Extracted images', {
      count: images.length,
      firstLen: images[0]?.length || 0,
    })

    if (images.length) {
      // Cache write-through
      try {
        await CacheService.setGenerationResult(cacheKey, images)
      } catch {
        // ignore cache failures
      }
    }

    return images
  }

  async editImage(request: EditRequest): Promise<string[]> {
    if (!genAI) {
      throw new Error('Missing VITE_GEMINI_API_KEY. Configure your API key in .env')
    }

    // Build a single user message with multiple parts (instruction + base image + optional mask + refs)
    const parts: any[] = [
      { text: this.buildEditPrompt(request) },
      {
        inlineData: {
          mimeType: 'image/png',
          data: request.originalImage,
        },
      },
    ]

    if (request.referenceImages && request.referenceImages.length > 0) {
      request.referenceImages.forEach(image => {
        parts.push({
          inlineData: {
            mimeType: 'image/png',
            data: image,
          },
        })
      })
    }

    if (request.maskImage) {
      parts.push({
        inlineData: {
          mimeType: 'image/png',
          data: request.maskImage,
        },
      })
    }

    debug('[GeminiService.editImage] Request summary', {
      instrLen: request.instruction?.length,
      hasMask: !!request.maskImage,
      refsCount: request.referenceImages?.length || 0,
      temperature: request.temperature,
      seed: request.seed,
      baseImageLen: request.originalImage?.length,
      model: MODEL,
      timeoutMs: TIMEOUT_MS,
      maxRetries: MAX_RETRIES,
    })

    const contents: any = [{ role: 'user', parts }]

    // Cache lookup for edits
    const cacheKey = this.buildEditCacheKey(request)
    try {
      const cached = await CacheService.getGenerationResult(cacheKey)
      if (cached?.images?.length) {
        debug('[GeminiService.editImage] Cache hit', { count: cached.images.length })
        return cached.images
      }
    } catch {
      // ignore cache failures
    }

    const response = await this.requestWithRetry(() =>
      genAI.models.generateContent({
        model: MODEL,
        contents,
        generationConfig: {
          temperature: request.temperature,
          seed: request.seed,
        } as any,
        safetySettings: SAFETY_SETTINGS as any,
      } as any),
    )

    const images = this.extractBase64ImagesFromResponse(response as any)
    debug('[GeminiService.editImage] Extracted images', {
      count: images.length,
      firstLen: images[0]?.length || 0,
    })

    if (images.length) {
      // Cache write-through
      try {
        await CacheService.setGenerationResult(cacheKey, images)
      } catch {
        // ignore cache failures
      }
    }

    return images
  }

  async segmentImage(request: SegmentationRequest): Promise<SegmentationResponse> {
    if (!genAI) {
      throw new Error('Missing VITE_GEMINI_API_KEY. Configure your API key in .env')
    }

    const parts: any[] = [
      {
        text: `Analyze this image and create a segmentation mask for: ${request.query}

Return a JSON object with this exact structure:
{
  "masks": [
    {
      "label": "description of the segmented object",
      "box_2d": [x, y, width, height],
      "mask": "base64-encoded binary mask image"
    }
  ]
}

Only segment the specific object or region requested. The mask should be a binary PNG where white pixels (255) indicate the selected region and black pixels (0) indicate the background.`,
      },
      {
        inlineData: {
          mimeType: 'image/png',
          data: request.image,
        },
      },
    ]

    const contents: any = [{ role: 'user', parts }]

    const response = await this.requestWithRetry(() =>
      genAI.models.generateContent({
        model: MODEL,
        contents,
      } as any),
    )

    const candidate: any = (response as any)?.candidates?.[0]
    if (candidate?.content?.parts?.[0]?.text) {
      try {
        return JSON.parse(candidate.content.parts[0].text)
      } catch (e) {
        // A veces el JSON viene envuelto en ``` json ```
        const raw = String(candidate.content.parts[0].text)
        const cleaned = raw.replace(/```json|```/g, '').trim()
        return JSON.parse(cleaned)
      }
    }
    throw new Error('No response text')
  }

  private buildEditPrompt(request: EditRequest): string {
    const maskInstruction = request.maskImage
      ? '\n\nIMPORTANT: Apply changes ONLY where the mask image shows white pixels (value 255). Leave all other areas completely unchanged. Respect the mask boundaries precisely and maintain seamless blending at the edges.'
      : ''

    return `Edit this image according to the following instruction: ${request.instruction}

Maintain the original image's lighting, perspective, and overall composition. Make the changes look natural and seamlessly integrated.${maskInstruction}

Preserve image quality and ensure the edit looks professional and realistic.`
  }
}

export const geminiService = new GeminiService()
