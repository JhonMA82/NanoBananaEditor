import { useEffect } from 'react'
import { useAppStore } from '../store/useAppStore'

export const useKeyboardShortcuts = () => {
  const {
    setSelectedTool,
    setShowHistory,
    showHistory,
    setShowPromptPanel,
    showPromptPanel,
    currentPrompt,
    isGenerating,
    setShowMasks,
    showMasks,
    setBrushSize,
    brushSize,
    undoBrushStroke,
    redoBrushStroke,
  } = useAppStore()

  // keyboard shortcuts active

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Ignore if user is typing in an input
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        // Only handle Cmd/Ctrl + Enter for generation
        if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
          event.preventDefault()
          if (!isGenerating && currentPrompt.trim()) {
            console.log('Generate via keyboard shortcut')
          }
        }
        return
      }

      // Undo/Redo (ignore when typing in inputs/textarea)
      if (
        (event.metaKey || event.ctrlKey) &&
        !(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)
      ) {
        const key = event.key.toLowerCase()
        if (key === 'z') {
          event.preventDefault()
          undoBrushStroke()
          return
        }
        if (key === 'y') {
          event.preventDefault()
          redoBrushStroke()
          return
        }
      }

      switch (event.key.toLowerCase()) {
        case 'e':
          event.preventDefault()
          setSelectedTool('edit')
          break
        case 'g':
          event.preventDefault()
          setSelectedTool('generate')
          break
        case 'm':
          event.preventDefault()
          setShowMasks(!showMasks)
          break
        case 'h':
          event.preventDefault()
          setShowHistory(!showHistory)
          break
        case 'p':
          event.preventDefault()
          setShowPromptPanel(!showPromptPanel)
          break
        case '[':
          event.preventDefault()
          setBrushSize(Math.max(5, brushSize - 1))
          break
        case ']':
          event.preventDefault()
          setBrushSize(Math.min(50, brushSize + 1))
          break
        case 'r':
          if (event.shiftKey) {
            event.preventDefault()
            // Re-roll handled in PromptComposer
          }
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    setSelectedTool,
    setShowHistory,
    showHistory,
    setShowPromptPanel,
    showPromptPanel,
    currentPrompt,
    isGenerating,
    setShowMasks,
    showMasks,
    setBrushSize,
    brushSize,
    undoBrushStroke,
    redoBrushStroke,
  ])
}
