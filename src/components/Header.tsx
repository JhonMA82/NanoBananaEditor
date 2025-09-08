import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from './ui/Button'
import { HelpCircle, Languages } from 'lucide-react'
import { InfoModal } from './InfoModal'

export const Header: React.FC = () => {
  const { t, i18n } = useTranslation()
  const [showInfoModal, setShowInfoModal] = useState(false)
  const [showLanguageMenu, setShowLanguageMenu] = useState(false)

  const changeLanguage = (lng: string) => {
      i18n.changeLanguage(lng)
      setShowLanguageMenu(false)
    }

  return (
    <>
      <header className="h-16 bg-gray-950 border-b border-gray-800 flex items-center justify-between px-6">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className="text-2xl">🍌</div>
            <h1 className="text-xl font-semibold text-gray-100 hidden md:block">{t('header.title')}</h1>
            <h1 className="text-xl font-semibold text-gray-100 md:hidden">{t('header.mobileTitle')}</h1>
          </div>
          <div className="text-xs text-gray-500 bg-gray-800 px-2 py-1 rounded">{t('header.version')}</div>
        </div>

        <div className="flex items-center space-x-2">
          <div className="relative">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowLanguageMenu(!showLanguageMenu)}
              className="h-9 w-9"
            >
              <Languages className="h-5 w-5" />
            </Button>
            {showLanguageMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-gray-900 border border-gray-700 rounded-md shadow-lg z-50">
                <div className="py-1">
                  <Button
                    variant="ghost"
                    className="w-full justify-start px-4 py-2 text-sm text-left"
                    onClick={() => changeLanguage('en')}
                  >
                    English
                  </Button>
                  <Button
                    variant="ghost"
                    className="w-full justify-start px-4 py-2 text-sm text-left"
                    onClick={() => changeLanguage('es')}
                  >
                    Español
                  </Button>
                </div>
              </div>
            )}
          </div>
          <Button variant="ghost" size="icon" onClick={() => setShowInfoModal(true)}>
            <HelpCircle className="h-5 w-5" />
          </Button>
        </div>
      </header>
      
      <InfoModal open={showInfoModal} onOpenChange={setShowInfoModal} />
    </>
  )
}
