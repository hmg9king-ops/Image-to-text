# FrameText

A polished browser-based image-to-text (OCR) web app.

## Features
- OCR for Persian, English, Arabic, German, French, Spanish, Russian, Chinese and Japanese (plus selected bilingual combinations).
- Upload multiple images, drag and drop, or paste an image from the clipboard.
- Editable extraction results, copy to clipboard, and download as UTF-8 text.
- Runs in the browser with Tesseract.js; uploaded image files are not sent to an application server.

## Run locally
Open `index.html` in a modern browser while connected to the internet. Tesseract.js and language data are loaded from their public CDN on demand.

## Deploy
A GitHub Actions workflow in `.github/workflows/deploy.yml` deploys the repository to GitHub Pages whenever changes are pushed to `main`.

In the repository settings, ensure **Pages → Build and deployment → Source** is set to **GitHub Actions** if it is not configured automatically. The live site URL is:
https://hmg9king-ops.github.io/Image-to-text/

## Notes
- OCR accuracy depends on image quality, layout and selected language.
- The OCR engine and trained language data are downloaded from a CDN. An internet connection is required for initial loading.
- This is a static client-side app; no user account, backend or API key is required.
