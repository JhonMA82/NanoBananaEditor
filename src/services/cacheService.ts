import { del, get, keys, set } from 'idb-keyval'
import { Asset, Generation, Project } from '../types'

const CACHE_PREFIX = 'nano-banana'
const CACHE_VERSION = '1.0'

export class CacheService {
  private static getKey(type: string, id: string): string {
    return `${CACHE_PREFIX}-${CACHE_VERSION}-${type}-${id}`
  }

  // Simple stable hash for cache keys (djb2 variant)
  private static hash(input: string): string {
    let hash = 5381
    for (let i = 0; i < input.length; i++) {
      // hash * 33 + char
      hash = (hash << 5) + hash + input.charCodeAt(i)
      hash |= 0 // 32-bit
    }
    return Math.abs(hash).toString(36)
  }

  // Project caching
  static async saveProject(project: Project): Promise<void> {
    await set(this.getKey('project', project.id), project)
  }

  static async getProject(id: string): Promise<Project | null> {
    return (await get(this.getKey('project', id))) || null
  }

  static async getAllProjects(): Promise<Project[]> {
    const allKeys = await keys()
    const projectKeys = allKeys.filter(
      key => typeof key === 'string' && key.includes(`${CACHE_PREFIX}-${CACHE_VERSION}-project-`),
    )

    const projects = await Promise.all(projectKeys.map(key => get(key as string)))

    return projects.filter(Boolean) as Project[]
  }

  // Asset caching (for offline access)
  static async cacheAsset(asset: Asset, data: Blob): Promise<void> {
    await set(this.getKey('asset', asset.id), {
      asset,
      data,
      cachedAt: Date.now(),
    })
  }

  static async getCachedAsset(assetId: string): Promise<{ asset: Asset; data: Blob } | null> {
    const cached = await get(this.getKey('asset', assetId))
    return cached || null
  }

  // Generation metadata caching
  static async cacheGeneration(generation: Generation): Promise<void> {
    await set(this.getKey('generation', generation.id), generation)
  }

  static async getGeneration(id: string): Promise<Generation | null> {
    return (await get(this.getKey('generation', id))) || null
  }

  // Deterministic result cache for model outputs (images)
  // Uses a stable hash of a composite key (prompt|seed|temp|refs|mask|model|mode)
  static async setGenerationResult(cacheKey: string, images: string[]): Promise<void> {
    const key = this.getKey('result', this.hash(cacheKey))
    await set(key, {
      images,
      cachedAt: Date.now(),
    })
  }

  static async getGenerationResult(cacheKey: string): Promise<{ images: string[] } | null> {
    const key = this.getKey('result', this.hash(cacheKey))
    const value = await get(key)
    return (value as { images: string[] } | null) || null
  }

  // Clear old cache entries
  static async clearOldCache(maxAge: number = 7 * 24 * 60 * 60 * 1000): Promise<void> {
    const allKeys = await keys()
    const now = Date.now()

    for (const key of allKeys) {
      if (typeof key === 'string' && key.startsWith(CACHE_PREFIX)) {
        const cached = await get(key)
        if (cached?.cachedAt && now - cached.cachedAt > maxAge) {
          await del(key)
        }
      }
    }
  }
}
