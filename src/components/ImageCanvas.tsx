import type { KonvaEventObject } from 'konva/lib/Node'
import type { Stage as KonvaStage } from 'konva/lib/Stage'
import { Download, Eraser, Eye, EyeOff, RotateCcw, RotateCw, ZoomIn, ZoomOut } from 'lucide-react'
import React, { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Image as KonvaImage, Layer, Line, Circle, Stage } from 'react-konva'
import { useAppStore } from '../store/useAppStore'
import { cn } from '../utils/cn'
import { Button } from './ui/Button'

export const ImageCanvas: React.FC = () => {
  const { t } = useTranslation()
  const {
    canvasImage,
    setCanvasImage,
    canvasZoom,
    setCanvasZoom,
    canvasPan,
    setCanvasPan,
    brushStrokes,
    addBrushStroke,
    clearBrushStrokes,
    showMasks,
    setShowMasks,
    selectedTool,
    isGenerating,
    brushSize,
    setBrushSize,
    maskOpacity,
    setMaskOpacity,
    undoBrushStroke,
    redoBrushStroke,
    // for redo availability
  } = useAppStore()

  const stageRef = useRef<KonvaStage>(null)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [stageSize, setStageSize] = useState({ width: 800, height: 600 })
  const [isDrawing, setIsDrawing] = useState(false)
  const [currentStroke, setCurrentStroke] = useState<number[]>([])
  const [brushPreview, setBrushPreview] = useState<{ x: number; y: number } | null>(null)

  // Load image and auto-fit when canvasImage changes
  useEffect(() => {
    if (canvasImage) {
      const img = new window.Image()
      img.onload = () => {
        setImage(img)

        // Only auto-fit if this is a new image (no existing zoom/pan state)
        if (canvasZoom === 1 && canvasPan.x === 0 && canvasPan.y === 0) {
          // Auto-fit image to canvas
          const isMobile = window.innerWidth < 768
          const padding = isMobile ? 0.9 : 0.8 // Use more of the screen on mobile

          const scaleX = (stageSize.width * padding) / img.width
          const scaleY = (stageSize.height * padding) / img.height

          const maxZoom = isMobile ? 0.3 : 0.8
          const optimalZoom = Math.min(scaleX, scaleY, maxZoom)

          setCanvasZoom(optimalZoom)

          // Center the image
          setCanvasPan({ x: 0, y: 0 })
        }
      }
      img.src = canvasImage
    } else {
      setImage(null)
    }
  }, [canvasImage, stageSize, setCanvasZoom, setCanvasPan, canvasZoom, canvasPan])

  // Handle stage resize
  useEffect(() => {
    const updateSize = () => {
      const container = document.getElementById('canvas-container')
      if (container) {
        setStageSize({
          width: container.offsetWidth,
          height: container.offsetHeight,
        })
      }
    }

    updateSize()
    window.addEventListener('resize', updateSize)
    return () => window.removeEventListener('resize', updateSize)
  }, [])

  const handleWheel = (e: any) => {
    e.evt.preventDefault()
    const stage = e.target.getStage()
    if (!stage) return
    const pointer = stage.getPointerPosition()
    if (!pointer) return

    const oldScale = canvasZoom
    const scaleBy = 1.05
    const direction = e.evt.deltaY > 0 ? -1 : 1
    const newScale = Math.max(0.1, Math.min(3, direction > 0 ? oldScale * scaleBy : oldScale / scaleBy))

    const stageX = canvasPan.x * oldScale
    const stageY = canvasPan.y * oldScale
    const mousePointToX = (pointer.x - stageX) / oldScale
    const mousePointToY = (pointer.y - stageY) / oldScale

    const newStageX = pointer.x - mousePointToX * newScale
    const newStageY = pointer.y - mousePointToY * newScale

    setCanvasZoom(newScale)
    setCanvasPan({
      x: newStageX / newScale,
      y: newStageY / newScale,
    })
  }

  const handleMouseDown = (e: KonvaEventObject<MouseEvent>) => {
    if (selectedTool !== 'mask' || !image) return

    setIsDrawing(true)
    const stage = e.target.getStage()
    if (!stage) return

    // Use Konva's getRelativePointerPosition for accurate coordinates
    const relativePos = stage.getRelativePointerPosition()
    if (!relativePos) return

    // Calculate image bounds on the stage
    const imageX = (stageSize.width / canvasZoom - image.width) / 2
    const imageY = (stageSize.height / canvasZoom - image.height) / 2

    // Convert to image-relative coordinates
    const relativeX = relativePos.x - imageX
    const relativeY = relativePos.y - imageY

    // Check if click is within image bounds
    if (relativeX >= 0 && relativeX <= image.width && relativeY >= 0 && relativeY <= image.height) {
      setCurrentStroke([relativeX, relativeY])
    }
  }

  const handleMouseMove = (e: KonvaEventObject<MouseEvent>) => {
    const stage = e.target.getStage()
    if (!stage || !image) return

    // Use Konva's getRelativePointerPosition for accurate coordinates
    const relativePos = stage.getRelativePointerPosition()
    if (!relativePos) return

    // Calculate image bounds on the stage
    const imageX = (stageSize.width / canvasZoom - image.width) / 2
    const imageY = (stageSize.height / canvasZoom - image.height) / 2

    // Convert to image-relative coordinates
    const relativeX = relativePos.x - imageX
    const relativeY = relativePos.y - imageY

    // Update brush preview when in mask tool
    if (selectedTool === 'mask') {
      if (relativeX >= 0 && relativeX <= image.width && relativeY >= 0 && relativeY <= image.height) {
        setBrushPreview({ x: relativeX, y: relativeY })
      } else {
        setBrushPreview(null)
      }
    }

    // Drawing path
    if (!isDrawing || selectedTool !== 'mask') return

    // Check if within image bounds
    if (relativeX >= 0 && relativeX <= image.width && relativeY >= 0 && relativeY <= image.height) {
      setCurrentStroke([...currentStroke, relativeX, relativeY])
    }
  }

  const handleMouseUp = () => {
    if (!isDrawing || currentStroke.length < 4) {
      setIsDrawing(false)
      setCurrentStroke([])
      return
    }

    setIsDrawing(false)
    addBrushStroke({
      id: `stroke-${Date.now()}`,
      points: currentStroke,
      brushSize,
      color: '#A855F7',
    })
    setCurrentStroke([])
  }

  const handleZoom = (delta: number) => {
    const newZoom = Math.max(0.1, Math.min(3, canvasZoom + delta))
    setCanvasZoom(newZoom)
  }

  const handleReset = () => {
    if (image) {
      const isMobile = window.innerWidth < 768
      const padding = isMobile ? 0.9 : 0.8
      const scaleX = (stageSize.width * padding) / image.width
      const scaleY = (stageSize.height * padding) / image.height
      const maxZoom = isMobile ? 0.3 : 0.8
      const optimalZoom = Math.min(scaleX, scaleY, maxZoom)

      setCanvasZoom(optimalZoom)
      setCanvasPan({ x: 0, y: 0 })
    }
  }

  const handleDownload = () => {
    if (canvasImage) {
      if (canvasImage.startsWith('data:')) {
        const link = document.createElement('a')
        link.href = canvasImage
        link.download = `nano-banana-${Date.now()}.png`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
      }
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="p-3 border-b border-gray-800 bg-gray-950">
        <div className="flex items-center justify-between">
          {/* Left side - Zoom controls */}
          <div className="flex items-center space-x-2">
            <Button variant="outline" size="sm" onClick={() => handleZoom(-0.1)}>
              <ZoomOut className="h-4 w-4" />
            </Button>
            <span className="text-sm text-gray-400 min-w-[60px] text-center">{Math.round(canvasZoom * 100)}%</span>
            <Button variant="outline" size="sm" onClick={() => handleZoom(0.1)}>
              <ZoomIn className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={handleReset}>
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>

          {/* Right side - Tools and actions */}
          <div className="flex items-center space-x-2">
            {selectedTool === 'mask' && (
              <>
                <div className="flex items-center space-x-2 mr-2">
                  <span className="text-xs text-gray-400">Brush:</span>
                  <input
                    type="range"
                    min="5"
                    max="50"
                    value={brushSize}
                    onChange={e => setBrushSize(parseInt(e.target.value))}
                    className="w-16 h-2 bg-gray-800 rounded-lg appearance-none cursor-pointer slider"
                  />
                  <span className="text-xs text-gray-400 w-6">{brushSize}</span>
                </div>
                <Button variant="outline" size="sm" onClick={undoBrushStroke} disabled={brushStrokes.length === 0}>
                  <RotateCcw className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={redoBrushStroke}>
                  <RotateCw className="h-4 w-4" />
                </Button>
                <div className="hidden sm:flex items-center space-x-2 mx-2">
                  <span className="text-xs text-gray-400">{t('canvas.maskOpacity')}</span>
                  <input
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.1"
                    value={maskOpacity}
                    onChange={e => setMaskOpacity(parseFloat(e.target.value))}
                    className="w-20 h-2 bg-gray-800 rounded-lg appearance-none cursor-pointer slider"
                  />
                </div>
                <Button variant="outline" size="sm" onClick={clearBrushStrokes} disabled={brushStrokes.length === 0}>
                  <Eraser className="h-4 w-4" />
                </Button>
              </>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowMasks(!showMasks)}
              className={cn(showMasks && 'bg-yellow-400/10 border-yellow-400/50')}
            >
              {showMasks ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              <span className="hidden sm:inline ml-2">{t('canvas.masks')}</span>
            </Button>

            {canvasImage && (
              <Button variant="secondary" size="sm" onClick={handleDownload}>
                <Download className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">{t('canvas.download')}</span>
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Canvas Area */}
      <div
        id="canvas-container"
        className="flex-1 relative overflow-hidden bg-gray-800"
        onDragOver={e => e.preventDefault()}
        onDrop={e => {
          e.preventDefault()
          const file = e.dataTransfer?.files?.[0]
          if (file && file.type.startsWith('image/')) {
            const reader = new FileReader()
            reader.onload = () => setCanvasImage(reader.result as string)
            reader.readAsDataURL(file)
          }
        }}
      >
        {!image && !isGenerating && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <div className="text-6xl mb-4">🍌</div>
              <h2 className="text-xl font-medium text-gray-300 mb-2">{t('canvas.welcome')}</h2>
              <p className="text-gray-500 max-w-md">
                {selectedTool === 'generate' ? t('canvas.generateStart') : t('canvas.editStart')}
              </p>
            </div>
          </div>
        )}

        {isGenerating && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-900/50">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-400 mb-4" />
              <p className="text-gray-300">{t('canvas.creatingImage')}</p>
            </div>
          </div>
        )}

        <Stage
          ref={stageRef}
          width={stageSize.width}
          height={stageSize.height}
          scaleX={canvasZoom}
          scaleY={canvasZoom}
          x={canvasPan.x * canvasZoom}
          y={canvasPan.y * canvasZoom}
          draggable={selectedTool !== 'mask'}
          onDragEnd={e => {
            setCanvasPan({
              x: e.target.x() / canvasZoom,
              y: e.target.y() / canvasZoom,
            })
          }}
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={() => {
            setIsDrawing(false)
            setCurrentStroke([])
            setBrushPreview(null)
          }}
          style={{
            cursor: selectedTool === 'mask' ? 'crosshair' : 'default',
          }}
        >
          <Layer>
            {image && (
              <KonvaImage
                image={image}
                x={(stageSize.width / canvasZoom - image.width) / 2}
                y={(stageSize.height / canvasZoom - image.height) / 2}
              />
            )}

            {/* Brush Strokes */}
            {showMasks &&
              brushStrokes.map(stroke => (
                <Line
                  key={stroke.id}
                  points={stroke.points}
                  stroke="#A855F7"
                  strokeWidth={stroke.brushSize}
                  tension={0.5}
                  lineCap="round"
                  lineJoin="round"
                  globalCompositeOperation="source-over"
                  opacity={maskOpacity}
                  x={(stageSize.width / canvasZoom - (image?.width || 0)) / 2}
                  y={(stageSize.height / canvasZoom - (image?.height || 0)) / 2}
                />
              ))}

            {/* Current stroke being drawn */}
            {isDrawing && currentStroke.length > 2 && (
              <Line
                points={currentStroke}
                stroke="#A855F7"
                strokeWidth={brushSize}
                tension={0.5}
                lineCap="round"
                lineJoin="round"
                globalCompositeOperation="source-over"
                opacity={maskOpacity}
                x={(stageSize.width / canvasZoom - (image?.width || 0)) / 2}
                y={(stageSize.height / canvasZoom - (image?.height || 0)) / 2}
              />
            )}
            {/* Brush preview ring */}
            {selectedTool === 'mask' && brushPreview && image && (
              <Circle
                x={(stageSize.width / canvasZoom - (image?.width || 0)) / 2 + (brushPreview?.x || 0)}
                y={(stageSize.height / canvasZoom - (image?.height || 0)) / 2 + (brushPreview?.y || 0)}
                radius={brushSize / 2}
                stroke="#A855F7"
                dash={[4, 4]}
                opacity={0.9}
              />
            )}
          </Layer>
        </Stage>
      </div>

      {/* Status Bar */}
      <div className="p-3 border-t border-gray-800 bg-gray-950">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center space-x-4">
            {brushStrokes.length > 0 && (
              <span className="text-yellow-400">
                {brushStrokes.length} {t('canvas.brushStroke', { count: brushStrokes.length })}
              </span>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-xs text-gray-500">
              <span className="mx-1">•</span>
              {t('footer.agentiaCopyright')}
              <a
                href="https://agentia.lat"
                target="_blank"
                rel="noopener noreferrer"
                className="text-yellow-400 hover:text-yellow-300 transition-colors ml-1"
              >
                {t('footer.agentiaLink')}
              </a>
              <span className="mx-1">•</span>
              <a
                href="https://github.com/JhonMA82/NanoBananaEditor"
                target="_blank"
                rel="noopener noreferrer"
                className="text-yellow-400 hover:text-yellow-300 transition-colors ml-1"
              >
                {t('footer.source')}
              </a>
            </span>
            <span className="text-gray-600 hidden md:inline">•</span>
            <span className="text-yellow-400 hidden md:inline">⚡</span>
            <span className="hidden md:inline">{t('footer.poweredBy')}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
