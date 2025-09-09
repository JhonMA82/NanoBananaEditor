import { ChevronDown, ChevronRight, Edit3, HelpCircle, MousePointer, RotateCcw, Upload, Wand2 } from 'lucide-react'
import React, { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useImageEditing, useImageGeneration } from '../hooks/useImageGeneration'
import { geminiService } from '../services/geminiService'
import { useAppStore } from '../store/useAppStore'
import { cn } from '../utils/cn'
import { blobToBase64, optimizeDataUrlForReference } from '../utils/imageUtils'
import { PromptHints } from './PromptHints'
import { Button } from './ui/Button'
import { Textarea } from './ui/Textarea'

export const PromptComposer: React.FC = () => {
  const { t } = useTranslation()
  const {
    currentPrompt,
    setCurrentPrompt,
    selectedTool,
    setSelectedTool,
    temperature,
    setTemperature,
    seed,
    setSeed,
    isGenerating,
    setIsGenerating,
    setRequestState,
    uploadedImages,
    addUploadedImage,
    removeUploadedImage,
    clearUploadedImages,
    editReferenceImages,
    addEditReferenceImage,
    removeEditReferenceImage,
    clearEditReferenceImages,
    canvasImage,
    setCanvasImage,
    showPromptPanel,
    setShowPromptPanel,
    clearBrushStrokes,
  } = useAppStore()

  const { generate } = useImageGeneration()
  const { edit } = useImageEditing()
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [showClearConfirm, setShowClearConfirm] = useState(false)
  const [showHintsModal, setShowHintsModal] = useState(false)
  const [retainSeed, setRetainSeed] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleGenerate = () => {
    if (isGenerating || !currentPrompt.trim()) return

    if (selectedTool === 'generate') {
      const referenceImages = uploadedImages.filter(img => img.includes('base64,')).map(img => img.split('base64,')[1])

      generate({
        prompt: currentPrompt,
        referenceImages: referenceImages.length > 0 ? referenceImages : undefined,
        temperature,
        seed: seed || undefined,
      })
    } else if (selectedTool === 'edit' || selectedTool === 'mask') {
      edit(currentPrompt)
    }
  }

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file && file.type.startsWith('image/')) {
      try {
        const base64 = await blobToBase64(file)
        const originalDataUrl = `data:${file.type};base64,${base64}`
        const maxDim = Number(import.meta.env.VITE_MAX_REF_IMAGE_DIM) || 1024
        const maxBytes = Number(import.meta.env.VITE_MAX_REF_IMAGE_BYTES) || 1500000
        // Downscale+compress only for reference images to reduce payload; keep originals for canvas/base edits
        const optimizedRefDataUrl = await optimizeDataUrlForReference(originalDataUrl, maxDim, maxBytes)

        if (selectedTool === 'generate') {
          // Add to reference images (max 2)
          if (uploadedImages.length < 2) {
            addUploadedImage(optimizedRefDataUrl)
          }
        } else if (selectedTool === 'edit') {
          // For edit mode, add to separate edit reference images (max 2)
          if (editReferenceImages.length < 2) {
            addEditReferenceImage(optimizedRefDataUrl)
          }
          // Set as canvas image if none exists (use original to preserve quality)
          if (!canvasImage) {
            setCanvasImage(originalDataUrl)
          }
        } else if (selectedTool === 'mask') {
          // For mask mode, set as canvas image immediately (use original)
          clearUploadedImages()
          addUploadedImage(originalDataUrl)
          setCanvasImage(originalDataUrl)
        }
      } catch (error) {
        console.error('Failed to upload image:', error)
      }
    }
  }

  // Paste image from clipboard support
  useEffect(() => {
    const onPaste = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items
      if (!items) return
      for (let i = 0; i < items.length; i++) {
        const it = items[i]
        if (it.type?.startsWith('image/')) {
          const file = it.getAsFile && it.getAsFile()
          if (file) {
            try {
              const base64 = await blobToBase64(file)
              const originalDataUrl = `data:${file.type};base64,${base64}`
              if (selectedTool === 'generate') {
                const maxDim = Number(import.meta.env.VITE_MAX_REF_IMAGE_DIM) || 1024
                const maxBytes = Number(import.meta.env.VITE_MAX_REF_IMAGE_BYTES) || 1500000
                const optimizedRefDataUrl = await optimizeDataUrlForReference(originalDataUrl, maxDim, maxBytes)
                addUploadedImage(optimizedRefDataUrl)
              } else {
                setCanvasImage(originalDataUrl)
              }
            } catch {}
            break
          }
        }
      }
    }
    window.addEventListener('paste', onPaste as any)
    return () => window.removeEventListener('paste', onPaste as any)
  }, [selectedTool, addUploadedImage, setCanvasImage])

  const handleClearSession = () => {
    setCurrentPrompt('')
    clearUploadedImages()
    clearEditReferenceImages()
    clearBrushStrokes()
    setCanvasImage(null)
    setSeed(null)
    setTemperature(0.7)
    setShowClearConfirm(false)
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.shiftKey && e.key.toLowerCase() === 'r') {
        e.preventDefault()
        if (!isGenerating && currentPrompt.trim()) {
          if (selectedTool === 'generate') {
            const referenceImages = uploadedImages
              .filter(img => img.includes('base64,'))
              .map(img => img.split('base64,')[1])
            const newSeed = retainSeed && seed !== null ? seed : Math.floor(Math.random() * 1_000_000_000)
            setSeed(newSeed)
            generate({
              prompt: currentPrompt,
              referenceImages: referenceImages.length > 0 ? referenceImages : undefined,
              temperature,
              seed: newSeed,
            })
          } else if (selectedTool === 'edit' || selectedTool === 'mask') {
            edit(currentPrompt)
          }
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    isGenerating,
    currentPrompt,
    selectedTool,
    retainSeed,
    seed,
    uploadedImages,
    temperature,
    generate,
    edit,
    setSeed,
  ])

  const tools = [
    { id: 'generate', icon: Wand2, label: t('composer.generate'), description: 'Create from text' },
    { id: 'edit', icon: Edit3, label: t('composer.edit'), description: 'Modify existing' },
    { id: 'mask', icon: MousePointer, label: t('composer.mask'), description: 'Paint mask' },
  ] as const

  if (!showPromptPanel) {
    return (
      <div className="w-8 bg-gray-950 border-r border-gray-800 flex flex-col items-center justify-center">
        <button
          onClick={() => setShowPromptPanel(true)}
          className="w-6 h-16 bg-gray-800 hover:bg-gray-700 rounded-r-lg border border-l-0 border-gray-700 flex items-center justify-center transition-colors group"
          title={t('composer.showPanel')}
        >
          <div className="flex flex-col space-y-1">
            <div className="w-1 h-1 bg-gray-500 group-hover:bg-gray-400 rounded-full"></div>
            <div className="w-1 h-1 bg-gray-500 group-hover:bg-gray-400 rounded-full"></div>
            <div className="w-1 h-1 bg-gray-500 group-hover:bg-gray-400 rounded-full"></div>
          </div>
        </button>
      </div>
    )
  }

  return (
    <>
      <div className="w-80 lg:w-72 xl:w-80 h-full bg-gray-950 border-r border-gray-800 p-6 flex flex-col space-y-6 overflow-y-auto">
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-gray-300">{t('composer.mode')}</h3>
            <div className="flex items-center space-x-1">
              <Button variant="ghost" size="icon" onClick={() => setShowHintsModal(true)} className="h-6 w-6">
                <HelpCircle className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowPromptPanel(false)}
                className="h-6 w-6"
                title={t('composer.hidePanel')}
              >
                ×
              </Button>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {tools.map(tool => (
              <button
                key={tool.id}
                onClick={() => setSelectedTool(tool.id)}
                className={cn(
                  'flex flex-col items-center p-3 rounded-lg border transition-all duration-200',
                  selectedTool === tool.id
                    ? 'bg-yellow-400/10 border-yellow-400/50 text-yellow-400'
                    : 'bg-gray-900 border-gray-700 text-gray-400 hover:bg-gray-800 hover:text-gray-300',
                )}
              >
                <tool.icon className="h-5 w-5 mb-1" />
                <span className="text-xs font-medium">{tool.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* File Upload */}
        <div>
          <div>
            <label className="text-sm font-medium text-gray-300 mb-1 block">
              {selectedTool === 'generate'
                ? t('composer.referenceImages')
                : selectedTool === 'edit'
                ? t('composer.styleReferences')
                : t('composer.uploadImage')}
            </label>
            {selectedTool === 'mask' && <p className="text-xs text-gray-400 mb-3">{t('composer.editWithMasks')}</p>}
            {selectedTool === 'generate' && <p className="text-xs text-gray-500 mb-3">{t('composer.optionalUpTo2')}</p>}
            {selectedTool === 'edit' && (
              <p className="text-xs text-gray-500 mb-3">
                {canvasImage ? t('composer.optionalStyleRefs') : t('composer.uploadToEdit')}
              </p>
            )}
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
            <Button
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              className="w-full"
              disabled={
                (selectedTool === 'generate' && uploadedImages.length >= 2) ||
                (selectedTool === 'edit' && editReferenceImages.length >= 2)
              }
            >
              <Upload className="h-4 w-4 mr-2" />
              {t('composer.upload')}
            </Button>

            {/* Show uploaded images preview */}
            {((selectedTool === 'generate' && uploadedImages.length > 0) ||
              (selectedTool === 'edit' && editReferenceImages.length > 0)) && (
              <div className="mt-3 space-y-2">
                {(selectedTool === 'generate' ? uploadedImages : editReferenceImages).map((image, index) => (
                  <div key={index} className="relative">
                    <img
                      src={image}
                      alt={`Reference ${index + 1}`}
                      className="w-full h-20 object-cover rounded-lg border border-gray-700"
                    />
                    <button
                      onClick={() =>
                        selectedTool === 'generate' ? removeUploadedImage(index) : removeEditReferenceImage(index)
                      }
                      className="absolute top-1 right-1 bg-gray-900/80 text-gray-400 hover:text-gray-200 rounded-full p-1 transition-colors"
                    >
                      ×
                    </button>
                    <div className="absolute bottom-1 left-1 bg-gray-900/80 text-xs px-2 py-1 rounded text-gray-300">
                      Ref {index + 1}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Prompt Input */}
        <div>
          <label className="text-sm font-medium text-gray-300 mb-3 block">
            {selectedTool === 'generate' ? t('composer.describeCreate') : t('composer.describeChanges')}
          </label>
          <Textarea
            value={currentPrompt}
            onChange={e => setCurrentPrompt(e.target.value)}
            placeholder={selectedTool === 'generate' ? t('prompt.placeholderGenerate') : t('prompt.placeholderEdit')}
            className="min-h-[120px] resize-none"
          />

          {/* Prompt Quality Indicator */}
          <button
            onClick={() => setShowHintsModal(true)}
            className="mt-2 flex items-center text-xs hover:text-gray-400 transition-colors group"
          >
            {currentPrompt.length < 20 ? (
              <HelpCircle className="h-3 w-3 mr-2 text-red-500 group-hover:text-red-400" />
            ) : (
              <div
                className={cn(
                  'h-2 w-2 rounded-full mr-2',
                  currentPrompt.length < 50 ? 'bg-yellow-500' : 'bg-green-500',
                )}
              />
            )}
            <span className="text-gray-500 group-hover:text-gray-400">
              {currentPrompt.length < 20
                ? t('prompt.qualityLow')
                : currentPrompt.length < 50
                ? t('prompt.qualityMedium')
                : t('prompt.qualityHigh')}
            </span>
          </button>
        </div>

        {/* Generate / Edit Button */}
        <Button
          onClick={handleGenerate}
          disabled={isGenerating || !currentPrompt.trim()}
          className="w-full h-14 text-base font-medium"
        >
          {isGenerating ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-900 mr-2" />
              {t('composer.generating')}
            </>
          ) : (
            <>
              <Wand2 className="h-4 w-4 mr-2" />
              {selectedTool === 'generate' ? t('composer.generate') : t('composer.applyEdit')}
            </>
          )}
        </Button>

        {/* Re-roll */}
        <Button
          variant="outline"
          onClick={() => {
            if (isGenerating || !currentPrompt.trim()) return
            if (selectedTool === 'generate') {
              const referenceImages = uploadedImages
                .filter(img => img.includes('base64,'))
                .map(img => img.split('base64,')[1])
              const newSeed = retainSeed && seed !== null ? seed : Math.floor(Math.random() * 1_000_000_000)
              setSeed(newSeed)
              generate({
                prompt: currentPrompt,
                referenceImages: referenceImages.length > 0 ? referenceImages : undefined,
                temperature,
                seed: newSeed,
              })
            } else if (selectedTool === 'edit' || selectedTool === 'mask') {
              edit(currentPrompt)
            }
          }}
          disabled={isGenerating || !currentPrompt.trim()}
          className="w-full h-10 mt-2"
        >
          {t('composer.reroll')}
        </Button>

        {isGenerating && (
          <Button
            variant="outline"
            onClick={() => {
              geminiService.cancelAll()
              setRequestState('cancelled')
              setIsGenerating(false)
            }}
            className="w-full h-10 mt-2"
          >
            {t('common.cancel') || 'Cancelar'}
          </Button>
        )}

        {/* Advanced Controls */}
        <div>
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center text-sm text-gray-400 hover:text-gray-300 transition-colors duration-200"
          >
            {showAdvanced ? <ChevronDown className="h-4 w-4 mr-1" /> : <ChevronRight className="h-4 w-4 mr-1" />}
            {showAdvanced ? t('composer.hide') : t('composer.show')} {t('composer.advancedControls')}
          </button>

          <button
            onClick={() => setShowClearConfirm(!showClearConfirm)}
            className="flex items-center text-sm text-gray-400 hover:text-red-400 transition-colors duration-200 mt-2"
          >
            <RotateCcw className="h-4 w-4 mr-2" />
            {t('composer.clearSession')}
          </button>

          {showClearConfirm && (
            <div className="mt-3 p-3 bg-gray-800 rounded-lg border border-gray-700">
              <p className="text-xs text-gray-300 mb-3">{t('composer.clearConfirm')}</p>
              <div className="flex space-x-2">
                <Button variant="destructive" size="sm" onClick={handleClearSession} className="flex-1">
                  {t('composer.yesClear')}
                </Button>
                <Button variant="outline" size="sm" onClick={() => setShowClearConfirm(false)} className="flex-1">
                  {t('composer.cancel')}
                </Button>
              </div>
            </div>
          )}

          {showAdvanced && (
            <div className="mt-4 space-y-4">
              {/* Temperature */}
              <div>
                <label className="text-xs text-gray-400 mb-2 block">
                  {t('composer.creativity')} ({temperature})
                </label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={temperature}
                  onChange={e => setTemperature(parseFloat(e.target.value))}
                  className="w-full h-2 bg-gray-800 rounded-lg appearance-none cursor-pointer slider"
                />
              </div>

              {/* Seed */}
              <div>
                <label className="text-xs text-gray-400 mb-2 block">{t('composer.seedOptional')}</label>
                <input
                  type="number"
                  value={seed || ''}
                  onChange={e => setSeed(e.target.value ? parseInt(e.target.value) : null)}
                  placeholder={t('composer.random')}
                  className="w-full h-8 px-2 bg-gray-900 border border-gray-700 rounded text-xs text-gray-100"
                />
                <label className="mt-2 flex items-center space-x-2 text-xs text-gray-400">
                  <input type="checkbox" checked={retainSeed} onChange={e => setRetainSeed(e.target.checked)} />
                  <span>{t('composer.retainSeed')}</span>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Keyboard Shortcuts */}
        <div className="pt-4 border-t border-gray-800">
          <h4 className="text-xs font-medium text-gray-400 mb-2">{t('composer.shortcuts.title')}</h4>
          <div className="space-y-1 text-xs text-gray-500">
            <div className="flex justify-between">
              <span>{t('composer.shortcuts.generate')}</span>
              <span>⌘ + Enter</span>
            </div>
            <div className="flex justify-between">
              <span>{t('composer.shortcuts.reroll')}</span>
              <span>⇧ + R</span>
            </div>
            <div className="flex justify-between">
              <span>{t('composer.shortcuts.editMode')}</span>
              <span>E</span>
            </div>
            <div className="flex justify-between">
              <span>{t('composer.shortcuts.history')}</span>
              <span>H</span>
            </div>
            <div className="flex justify-between">
              <span>{t('composer.shortcuts.togglePanel')}</span>
              <span>P</span>
            </div>
          </div>
        </div>
      </div>
      {/* Prompt Hints Modal */}
      <PromptHints open={showHintsModal} onOpenChange={setShowHintsModal} />
    </>
  )
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.shiftKey && e.key.toLowerCase() === 'r') {
        e.preventDefault()
        if (!isGenerating && currentPrompt.trim()) {
          if (selectedTool === 'generate') {
            const referenceImages = uploadedImages
              .filter(img => img.includes('base64,'))
              .map(img => img.split('base64,')[1])
            const newSeed = retainSeed && seed !== null ? seed : Math.floor(Math.random() * 1_000_000_000)
            setSeed(newSeed)
            generate({
              prompt: currentPrompt,
              referenceImages: referenceImages.length > 0 ? referenceImages : undefined,
              temperature,
              seed: newSeed,
            })
          } else if (selectedTool === 'edit' || selectedTool === 'mask') {
            edit(currentPrompt)
          }
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    isGenerating,
    currentPrompt,
    selectedTool,
    retainSeed,
    seed,
    uploadedImages,
    temperature,
    generate,
    edit,
    setSeed,
  ])
}
