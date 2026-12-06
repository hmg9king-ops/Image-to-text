# FrameText

FrameText is a browser-based OCR tool for extracting editable text from images.

## Features

- OCR for Persian, English, Arabic, German, French, Spanish, Russian, Simplified Chinese and Japanese, including selected bilingual combinations.
- Add multiple images, drag and drop files, or paste images from the clipboard.
- Edit extracted text, copy it, or download it as a UTF-8 text file.
- Client-side processing: image files are processed in the browser and are not uploaded to a FrameText application server.
- Per-image and total upload limits, duplicate detection, clear error messages, and preview URL cleanup.
- Responsive layout for desktop and mobile browsers.

## Run locally

Open \`index.html\` in a modern browser while connected to the internet. Tesseract.js and language data are loaded from public CDNs when needed.

## Deploy

The GitHub Actions workflow in \`.github/workflows/deploy.yml\` deploys the static site to GitHub Pages when changes are pushed to \`main\`.

Set **Settings → Pages → Build and deployment → Source** to **GitHub Actions** if it is not already configured.

Live site: https://hmg9king-ops.github.io/Image-to-text/

## Privacy and limitations

- Image files are processed locally in the browser; they are not sent to a FrameText application backend.
- The OCR JavaScript library and language data are downloaded from third-party CDNs. Those providers may receive ordinary network metadata such as IP address and requested resource URLs.
- OCR accuracy depends on image quality, layout, font, and language. The confidence value is an engine estimate, not a guarantee of correctness.
- An internet connection is required to load the OCR engine and language data unless the browser has cached them.
- This is a static application and does not require an account, backend, or API key.
