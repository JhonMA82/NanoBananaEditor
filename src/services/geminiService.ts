import { GoogleGenAI } from '@google/genai'

// Note: In production, this should be handled via a backend proxy
const API_KEY = import.meta.env.VITE_GEMINI_API_KEY || 'demo-key'
const genAI = new GoogleGenAI({ apiKey: API_KEY })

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

export class GeminiService {
  async generateImage(request: GenerationRequest): Promise<string[]> {
    try {
      // Build a single user message with multiple parts (prompt + references)
      const parts: any[] = [{ text: request.prompt }]

      // Add reference images if provided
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

      // Debug: request summary
      console.debug('[GeminiService.generateImage] Request summary', {
        promptLen: request.prompt?.length,
        refsCount: request.referenceImages?.length || 0,
        temperature: request.temperature,
        seed: request.seed,
      })

      // The API expects an array of Content objects with role + parts
      const contents: any = [
        {
          role: 'user',
          parts,
        },
      ]

      const response = await genAI.models.generateContent({
        model: 'gemini-2.5-flash-image-preview',
        contents,
        // Pass config when provided (cast as any to avoid SDK typing drift)
        generationConfig: {
          temperature: request.temperature,
          seed: request.seed,
        } as any,
      } as any)

      // Debug: response shape
      const anyResp: any = response as any
      const partsOut = anyResp?.candidates?.[0]?.content?.parts ?? []
      console.debug('[GeminiService.generateImage] Response parts', {
        hasCandidates: !!anyResp?.candidates?.length,
        partsCount: partsOut.length,
        partKinds: partsOut.map((p: any) => ({
          hasInlineData: !!p?.inlineData,
          mimeType: p?.inlineData?.mimeType,
          dataLen: p?.inlineData?.data?.length || 0,
          hasFileData: !!p?.fileData,
          hasMedia: !!p?.media,
          hasText: typeof p?.text === 'string' ? p.text.length : 0,
        })),
      })

      const images: string[] = []

      if (partsOut.length) {
        for (const part of partsOut) {
          if (part.inlineData?.data) {
            images.push(part.inlineData.data)
          }
        }
      }

      console.debug('[GeminiService.generateImage] Extracted images', {
        count: images.length,
        firstLen: images[0]?.length || 0,
      })

      return images
    } catch (error) {
      console.error('Error generating image:', error)
      throw new Error('Failed to generate image. Please try again.')
    }
  }

  async editImage(request: EditRequest): Promise<string[]> {
    try {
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

      // Add reference images if provided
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

      // Debug: request summary
      console.debug('[GeminiService.editImage] Request summary', {
        instrLen: request.instruction?.length,
        hasMask: !!request.maskImage,
        refsCount: request.referenceImages?.length || 0,
        temperature: request.temperature,
        seed: request.seed,
        baseImageLen: request.originalImage?.length,
      })

      // The API expects Content objects
      const contents: any = [
        {
          role: 'user',
          parts,
        },
      ]

      const response = await genAI.models.generateContent({
        model: 'gemini-2.5-flash-image-preview',
        contents,
        generationConfig: {
          temperature: request.temperature,
          seed: request.seed,
        } as any,
      } as any)

      // Debug: response parts
      const anyResp: any = response as any
      const partsOut = anyResp?.candidates?.[0]?.content?.parts ?? []
      console.debug('[GeminiService.editImage] Response parts', {
        hasCandidates: !!anyResp?.candidates?.length,
        partsCount: partsOut.length,
        partKinds: partsOut.map((p: any) => ({
          hasInlineData: !!p?.inlineData,
          mimeType: p?.inlineData?.mimeType,
          dataLen: p?.inlineData?.data?.length || 0,
          hasFileData: !!p?.fileData,
          hasMedia: !!p?.media,
          hasText: typeof p?.text === 'string' ? p.text.length : 0,
        })),
      })

      const images: string[] = []

      if (partsOut.length) {
        for (const part of partsOut) {
          if (part.inlineData?.data) {
            images.push(part.inlineData.data)
          }
        }
      }

      console.debug('[GeminiService.editImage] Extracted images', {
        count: images.length,
        firstLen: images[0]?.length || 0,
      })

      return images
    } catch (error) {
      console.error('Error editing image:', error)
      throw new Error('Failed to edit image. Please try again.')
    }
  }

  async segmentImage(request: SegmentationRequest): Promise<SegmentationResponse> {
    try {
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

      const response = await genAI.models.generateContent({
        model: 'gemini-2.5-flash-image-preview',
        contents,
      } as any)

      const candidate: any = (response as any)?.candidates?.[0]
      if (candidate?.content?.parts?.[0]?.text) {
        return JSON.parse(candidate.content.parts[0].text)
      }
      throw new Error('No response text')
    } catch (error) {
      console.error('Error segmenting image:', error)
      throw new Error('Failed to segment image. Please try again.')
    }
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
