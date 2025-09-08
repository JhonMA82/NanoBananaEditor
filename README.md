# Nano Banana AI Image Editor 🍌

<!-- Captura principal -->
<p align="center">
  <img src="docs/images/screenshot-main.jpg" alt="Vista principal del editor" width="900" />
</p>

<!-- Nota de alojamiento -->
<sub>
<strong>¿Dónde alojar la imagen?</strong> Recomendado: guárdala dentro del repositorio en <code>docs/images/</code> y referencia con ruta relativa (como arriba). Alternativas: colocarla en <code>public/</code> o subirla a un Issue/Release de GitHub para obtener una URL pública. Evita CDNs externos por riesgo de enlaces rotos.
</sub>

Un editor ligero de generación y edición de imágenes con IA, construido con React + TypeScript y potenciado por Google Gemini. Incluye generación texto→imagen, edición con máscaras, imágenes de referencia, historial y una interfaz moderna y responsiva.

## ✨ Características

- 🖼️ Generación Texto→Imagen con Gemini 2.5 Flash Image
- ✏️ Edición de imágenes con instrucciones
- 🎭 Herramienta de máscaras para aplicar cambios en zonas específicas
- 🧩 Hasta 2 imágenes de referencia para estilo y composición
- 🗂️ Historial y variantes con previsualización
- 🖱️ Canvas interactivo (zoom, pan, dibujo)
- ⌨️ Atajos de teclado para productividad
- 💾 Caché offline (IndexedDB) para activos
- 🌍 Multilenguaje (Español por defecto, Inglés disponible)
- 📱 Diseño responsivo

## 🧰 Stack Tecnológico

- ⚛️ React 18 + TypeScript
- 🎛️ Radix UI, Tailwind CSS, Lucide Icons
- 🖌️ Konva.js (react-konva) para canvas
- 🗃️ Zustand para estado global
- 🔁 TanStack Query para llamadas a API
- 🤖 Google Generative AI SDK (Gemini 2.5 Flash Image)
- 🗄️ IndexedDB (idb-keyval) para caché local
- ⚡ Vite para desarrollo/build
- 🌍 react-i18next para i18n

## 🗂️ Estructura del Proyecto

```
src/
├── components/             # Componentes de React
│   ├── ui/                 # UI reutilizable (Button, Input, etc.)
│   ├── PromptComposer.tsx  # Entrada de prompt y selección de herramientas
│   ├── ImageCanvas.tsx     # Canvas interactivo con Konva
│   ├── HistoryPanel.tsx    # Historial y variantes
│   ├── Header.tsx          # Encabezado con selector de idioma y modal de info
│   ├── InfoModal.tsx       # Modal "Acerca de" con enlaces y licencia
│   ├── PromptHints.tsx     # Consejos para escribir buenos prompts
│   └── ImagePreviewModal.tsx # Modal de vista previa
├── services/               # Integraciones externas
│   ├── geminiService.ts    # Cliente de la API de Gemini
│   ├── cacheService.ts     # Capa de caché con IndexedDB
│   └── imageProcessing.ts  # Utilidades de procesamiento de imagen
├── store/                  # Estado global (Zustand)
│   └── useAppStore.ts      # Estado de app (incluye idioma actual)
├── hooks/                  # Hooks personalizados
│   ├── useImageGeneration.ts
│   └── useKeyboardShortcuts.ts
├── utils/                  # Utilidades
│   ├── cn.ts
│   └── imageUtils.ts
├── locales/                # Traducciones
│   ├── en.json             # Inglés
│   └── es.json             # Español
├── i18n.ts                 # Configuración de i18next
├── main.tsx                # Punto de entrada con I18nextProvider
└── App.tsx                 # Componente principal
```

## ⚙️ Instalación

1. Clona el repositorio
2. Instala dependencias: `npm install`
3. Configura tu API key de Google en `.env`:
   ```
   VITE_GEMINI_API_KEY=tu_api_key_aqui
   ```
4. Inicia el servidor de desarrollo: `npm run dev`

## 🚀 Uso

1) Generar imagen
   - Selecciona el modo "Generar"
   - Escribe un prompt descriptivo
   - Opcionalmente sube hasta 2 imágenes de referencia
   - Haz clic en "Generar" o usa Cmd/Ctrl + Enter

2) Editar imagen
   - Sube una imagen
   - Selecciona el modo "Editar"
   - Escribe instrucciones de edición
   - Dibuja máscara(s) si necesitas delimitar zonas
   - Haz clic en "Aplicar Edición"

3) Idioma
   - Español es el idioma por defecto
   - Cambia el idioma desde el botón de idioma en el encabezado (icono 🌐)

## ⌨️ Atajos de Teclado

- Cmd/Ctrl + Enter: Generar / Aplicar Edición
- Shift + R: Re-lanzar generación
- E: Alternar modo Edición
- H: Mostrar/Ocultar Historial
- P: Mostrar/Ocultar Panel de Prompt

## 🌍 Internacionalización

- Implementado con react-i18next.
- Idioma por defecto: Español (es).
- Selector de idioma disponible en el encabezado.

## 🔎 Pruebas rápidas de i18n

1. `npm run dev`
2. Abre la app en el navegador
3. Verifica que la interfaz esté en Español por defecto
4. Cambia a Inglés desde el selector y valida los textos

## 🛠️ Solución de Problemas

- API Key: Asegúrate de definir VITE_GEMINI_API_KEY en `.env`
- TypeScript: Ejecuta `npm run lint` y/o `npm run type-check`
- Build: Limpia caché arrancando `npm run dev -- --force`
- i18n: Revisa la consola del navegador por errores de i18next

## 🤝 Contribuir

1. Haz un fork del repositorio
2. Crea una rama de feature
3. Realiza cambios y agrega pruebas si aplica
4. Abre un Pull Request

## 📄 Licencia (AGPL-3.0)

Este proyecto está licenciado bajo GNU Affero General Public License v3.0 (AGPL-3.0).

Qué implica:
- ✅ Uso libre para proyectos personales y comerciales
- ✅ Modificar y distribuir con la atribución correspondiente
- ⚠️ Compartir modificaciones: cualquier cambio debe publicarse bajo la misma licencia
- ⚠️ Uso en red: si ofreces el software como servicio (SaaS), debes proporcionar el código fuente completo de tu versión desplegada

Consulta el texto completo en el archivo LICENSE.

Además:
- Se incluye un archivo NOTICE.md con atribución y registro de cambios.
- La interfaz muestra un enlace visible a “Código fuente” en el footer.

## 🙏 Créditos y Atribución

- Modificaciones: © 2025 AgentIA — https://agentia.lat
- Proyecto original: © 2025 Mark Fulton — Reinventing.AI Solutions


## 🔗 Enlaces útiles

- Sitio de AgentIA: https://agentia.lat
- Documentación de i18next: https://www.i18next.com/
- Radix UI: https://www.radix-ui.com/
- Konva: https://konvajs.org/
- Vite: https://vitejs.dev/

