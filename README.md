# Nano Banana AI Image Editor

A lightweight React-based AI image generation and editing application powered by Google Gemini AI. Features include text-to-image generation, image editing with masks, reference image support, and a responsive UI.

## Features

- **Text-to-Image Generation**: Generate images from descriptive prompts using Google Gemini 2.5 Flash Image model
- **Image Editing**: Modify existing images with AI-guided edits
- **Masking Tool**: Draw masks on images to guide AI edits to specific areas
- **Reference Images**: Use up to 2 reference images to guide generation style and composition
- **History & Variants**: View and switch between generated variants and edit history
- **Interactive Canvas**: Zoom, pan, and draw masks on high-resolution canvas
- **Keyboard Shortcuts**: Quick access to common actions (Cmd+Enter to generate, E for edit mode, etc.)
- **Offline Caching**: Store generated images and assets in IndexedDB for faster access
- **Multi-language Support**: English and Spanish, with dynamic language switching
- **Responsive Design**: Optimized for desktop and mobile devices

## Tech Stack

- **Frontend**: React 18 with TypeScript
- **UI Components**: Radix UI primitives, Tailwind CSS, Lucide icons
- **Canvas**: Konva.js for interactive image manipulation
- **State Management**: Zustand for global state
- **Data Fetching**: TanStack Query for API calls
- **AI Integration**: Google Generative AI SDK (Gemini 2.5 Flash Image)
- **Storage**: IndexedDB for offline asset caching
- **Build Tool**: Vite for fast development and optimized builds
- **Internationalization**: react-i18next for multi-language support (English/Spanish)

## Project Structure

```
src/
├── components/          # React components
│   ├── ui/             # Reusable UI components (Button, Input, etc.)
│   ├── PromptComposer.tsx  # Prompt input and tool selection
│   ├── ImageCanvas.tsx     # Interactive canvas with Konva
│   ├── HistoryPanel.tsx    # Generation history and variants
│   ├── Header.tsx          # App header with language selector and info modal
│   ├── InfoModal.tsx       # About modal with links
│   ├── PromptHints.tsx     # Modal with prompt writing tips
│   └── ImagePreviewModal.tsx # Image preview modal
├── services/           # External service integrations
│   ├── geminiService.ts    # Gemini API client
│   ├── cacheService.ts     # IndexedDB caching layer
│   └── imageProcessing.ts  # Image manipulation utilities
├── store/              # Zustand state management
│   └── useAppStore.ts      # Global application state including language
├── hooks/              # Custom React hooks
│   ├── useImageGeneration.ts  # Generation and editing logic
│   └── useKeyboardShortcuts.ts # Keyboard navigation
├── utils/              # Utility functions
│   ├── cn.ts            # Classname utility with clsx and tailwind-merge
│   └── imageUtils.ts    # Image processing helpers
├── locales/            # Internationalization files
│   ├── en.json          # English translations
│   └── es.json          # Spanish translations
├── i18n.ts             # i18next configuration
├── types/              # TypeScript type definitions
├── main.tsx            # Entry point with I18nextProvider
└── App.tsx             # Main app component
```

## Installation

1. Clone the repository
2. Install dependencies: `npm install`
3. Set up Google API key in `.env`:
   ```
   VITE_GEMINI_API_KEY=your_api_key_here
   ```
4. Run development server: `npm run dev`

## Usage

1. **Generate Image**:
   - Select "Generate" mode
   - Enter descriptive prompt
   - Optionally upload up to 2 reference images
   - Click "Generate" or use Cmd+Enter

2. **Edit Image**:
   - Upload an image
   - Select "Edit" mode
   - Enter edit instructions
   - Draw mask on specific areas if needed
   - Click "Apply Edit"

3. **Switch Languages**:
   - Use the language selector in the header (English/Spanish)
   - Changes are persisted in localStorage

4. **Keyboard Shortcuts**:
   - Cmd/Ctrl + Enter: Generate/Apply Edit
   - Shift + R: Re-roll generation
   - E: Toggle Edit mode
   - H: Toggle History panel
   - P: Toggle Prompt panel

## Internationalization

The app supports English and Spanish. Translations are managed with react-i18next. The language is stored in Zustand state and persisted in localStorage. The selector is in the Header component.

### Adding New Languages

1. Add new JSON file in `src/locales/` (e.g., `fr.json`)
2. Update `src/i18n.ts` to include the new language in resources
3. Add option to language selector in Header.tsx

### Translation Keys

All translatable strings use keys like `header.title`, `prompt.placeholderGenerate`, etc. Maintain consistent structure across languages.

## Testing

To test the internationalization:

1. Run `npm run dev`
2. Open the app in browser
3. Verify all UI elements display in English by default
4. Switch to Spanish and verify all texts update correctly
5. Check that the language persists after page reload
6. Test on different screen sizes (responsive design)

## Troubleshooting

- **API Key Issues**: Ensure VITE_GEMINI_API_KEY is set in .env
- **TypeScript Errors**: Run `npm run type-check` to validate types
- **Build Issues**: Clear cache with `npm run dev -- --force`
- **Language Not Switching**: Check browser console for i18n errors

## Contributing

1. Fork the repository
2. Create feature branch
3. Make changes and add tests
4. Submit pull request

## License

This project is licensed under the GNU Affero General Public License v3.0 (AGPL-3.0).

What this means:
- Free to use for personal and commercial projects
- Modify and distribute with proper attribution
- Share modifications: any changes must be released under the same license (AGPL-3.0)
- Network use: if you run this as a web service, you must provide the complete corresponding source code of your deployed version

Copyright:
- © 2025 Mark Fulton (original project)
- © 2025 AgentIA (modifications) — https://agentia.lat

Source code and notices:
- The complete license text is in LICENSE
- Additional attribution and change log are in NOTICE.md
- If deployed as a network service, include a visible link in the UI (e.g., “Source code”) pointing to your public repository or to https://agentia.lat where the source is made available
