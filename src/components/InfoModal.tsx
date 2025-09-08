import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import React from 'react'
import { Button } from './ui/Button'

interface InfoModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export const InfoModal: React.FC<InfoModalProps> = ({ open, onOpenChange }) => {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 z-50" />
        <Dialog.Content className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-gray-900 border border-gray-700 rounded-lg p-6 w-full max-w-4xl z-50">
          <div className="flex items-center justify-between mb-4">
            <Dialog.Title className="text-lg font-semibold text-gray-100">
              About Nano Banana AI Image Editor
            </Dialog.Title>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" className="h-6 w-6">
                <X className="h-4 w-4" />
              </Button>
            </Dialog.Close>
          </div>

          <div className="space-y-4">
            <div className="space-y-3 text-sm text-gray-300">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6"></div>

              <div className="p-4 bg-gray-800 rounded-lg border border-gray-700">
                <h4 className="text-sm font-semibold text-gray-200">Open Source & License</h4>
                <p className="text-sm text-gray-300">
                  This application is licensed under the GNU Affero General Public License v3.0 (AGPL-3.0). Source code
                  and modifications © 2025 AgentIA —
                  <a
                    href="https://agentia.lat"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-yellow-400 hover:text-yellow-300 transition-colors ml-1"
                  >
                    agentia.lat
                  </a>
                </p>
              </div>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
