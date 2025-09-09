import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import { BrushStroke, Edit, Generation, Project } from '../types'

interface AppState {
  // Current project
  currentProject: Project | null

  // Canvas state
  canvasImage: string | null
  canvasZoom: number
  canvasPan: { x: number; y: number }

  // Upload state
  uploadedImages: string[]
  editReferenceImages: string[]

  // Brush strokes for painting masks
  brushStrokes: BrushStroke[]
  brushRedoStack: BrushStroke[]
  brushSize: number
  showMasks: boolean
  maskOpacity: number

  // Generation state
  isGenerating: boolean
  requestState: 'idle' | 'preparing' | 'generating' | 'postprocessing' | 'cancelled' | 'failed'
  currentPrompt: string
  temperature: number
  seed: number | null

  // History and variants
  selectedGenerationId: string | null
  selectedEditId: string | null
  showHistory: boolean

  // Panel visibility
  showPromptPanel: boolean

  // Language state
  currentLanguage: 'en' | 'es'

  // UI state
  selectedTool: 'generate' | 'edit' | 'mask'

  // Actions
  setCurrentProject: (project: Project | null) => void
  setCanvasImage: (url: string | null) => void
  setCanvasZoom: (zoom: number) => void
  setCanvasPan: (pan: { x: number; y: number }) => void

  addUploadedImage: (url: string) => void
  removeUploadedImage: (index: number) => void
  clearUploadedImages: () => void

  addEditReferenceImage: (url: string) => void
  removeEditReferenceImage: (index: number) => void
  clearEditReferenceImages: () => void

  addBrushStroke: (stroke: BrushStroke) => void
  clearBrushStrokes: () => void
  setBrushSize: (size: number) => void
  setShowMasks: (show: boolean) => void
  setMaskOpacity: (opacity: number) => void
  undoBrushStroke: () => void
  redoBrushStroke: () => void

  setIsGenerating: (generating: boolean) => void
  setRequestState: (state: AppState['requestState']) => void
  setCurrentPrompt: (prompt: string) => void
  setTemperature: (temp: number) => void
  setSeed: (seed: number | null) => void

  addGeneration: (generation: Generation) => void
  addEdit: (edit: Edit) => void
  selectGeneration: (id: string | null) => void
  selectEdit: (id: string | null) => void
  setShowHistory: (show: boolean) => void

  setShowPromptPanel: (show: boolean) => void

  setCurrentLanguage: (lang: 'en' | 'es') => void

  setSelectedTool: (tool: 'generate' | 'edit' | 'mask') => void
}

export const useAppStore = create<AppState>()(
  devtools(
    set => ({
      // Initial state
      currentProject: null,
      canvasImage: null,
      canvasZoom: 1,
      canvasPan: { x: 0, y: 0 },

      uploadedImages: [],
      editReferenceImages: [],

      brushStrokes: [],
      brushRedoStack: [],
      brushSize: 20,
      showMasks: true,
      maskOpacity: 0.6,

      isGenerating: false,
      requestState: 'idle',
      currentPrompt: '',
      temperature: Number(import.meta.env.VITE_GEMINI_TEMPERATURE_DEFAULT) || 0.7,
      seed: null,

      selectedGenerationId: null,
      selectedEditId: null,
      showHistory: true,

      showPromptPanel: true,

      currentLanguage: 'es',

      selectedTool: 'generate',

      // Actions
      setCurrentProject: project => set({ currentProject: project }),
      setCanvasImage: url => set({ canvasImage: url }),
      setCanvasZoom: zoom => set({ canvasZoom: zoom }),
      setCanvasPan: pan => set({ canvasPan: pan }),

      addUploadedImage: url =>
        set(state => ({
          uploadedImages: [...state.uploadedImages, url],
        })),
      removeUploadedImage: index =>
        set(state => ({
          uploadedImages: state.uploadedImages.filter((_, i) => i !== index),
        })),
      clearUploadedImages: () => set({ uploadedImages: [] }),

      addEditReferenceImage: url =>
        set(state => ({
          editReferenceImages: [...state.editReferenceImages, url],
        })),
      removeEditReferenceImage: index =>
        set(state => ({
          editReferenceImages: state.editReferenceImages.filter((_, i) => i !== index),
        })),
      clearEditReferenceImages: () => set({ editReferenceImages: [] }),

      addBrushStroke: stroke =>
        set(state => ({
          brushStrokes: [...state.brushStrokes, stroke],
          brushRedoStack: [],
        })),
      clearBrushStrokes: () => set({ brushStrokes: [], brushRedoStack: [] }),
      setBrushSize: size => set({ brushSize: size }),
      setShowMasks: show => set({ showMasks: show }),
      setMaskOpacity: opacity => set({ maskOpacity: opacity }),
      undoBrushStroke: () =>
        set(state => {
          if (state.brushStrokes.length === 0) return {}
          const last = state.brushStrokes[state.brushStrokes.length - 1]
          return {
            brushStrokes: state.brushStrokes.slice(0, -1),
            brushRedoStack: [last, ...state.brushRedoStack],
          }
        }),
      redoBrushStroke: () =>
        set(state => {
          if (state.brushRedoStack.length === 0) return {}
          const [first, ...rest] = state.brushRedoStack
          return {
            brushStrokes: [...state.brushStrokes, first],
            brushRedoStack: rest,
          }
        }),

      setIsGenerating: generating => set({ isGenerating: generating }),
      setRequestState: state => set({ requestState: state }),
      setCurrentPrompt: prompt => set({ currentPrompt: prompt }),
      setTemperature: temp => set({ temperature: temp }),
      setSeed: seed => set({ seed: seed }),

      addGeneration: generation =>
        set(state => ({
          currentProject: state.currentProject
            ? {
                ...state.currentProject,
                generations: [...state.currentProject.generations, generation],
                updatedAt: Date.now(),
              }
            : null,
        })),

      addEdit: edit =>
        set(state => ({
          currentProject: state.currentProject
            ? {
                ...state.currentProject,
                edits: [...state.currentProject.edits, edit],
                updatedAt: Date.now(),
              }
            : null,
        })),

      selectGeneration: id => set({ selectedGenerationId: id }),
      selectEdit: id => set({ selectedEditId: id }),
      setShowHistory: show => set({ showHistory: show }),

      setShowPromptPanel: show => set({ showPromptPanel: show }),

      setCurrentLanguage: lang => set({ currentLanguage: lang }),

      setSelectedTool: tool => set({ selectedTool: tool }),
    }),
    { name: 'nano-banana-store' },
  ),
)

console.log('useAppStore: Store created and initialized')
