(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const MAX_FILES = 12;
  const MAX_FILE_BYTES = 15 * 1024 * 1024;
  const MAX_TOTAL_BYTES = 60 * 1024 * 1024;
  const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/bmp', 'image/tiff']);

  const state = { files: [], busy: false, text: '', previewUrls: new Set() };
  const ui = {
    browse: $('browse'), files: $('files'), drop: $('drop'), filelist: $('filelist'),
    language: $('language'), run: $('run'), status: $('status'),
    statusLabel: $('statuslabel'), percent: $('percent'), bar: $('bar'),
    error: $('error'), output: $('output'), placeholder: $('placeholder'),
    resultarea: $('resultarea'), copy: $('copy'), download: $('download'), toast: $('toast')
  };

  function formatSize(bytes) {
    return bytes < 1024 * 1024
      ? Math.max(1, Math.round(bytes / 1024)) + ' KB'
      : (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function showError(message) {
    ui.error.textContent = message;
    ui.error.style.display = 'block';
  }

  function clearError() {
    ui.error.textContent = '';
    ui.error.style.display = 'none';
  }

  function setProgress(value, label) {
    const percentage = Math.max(0, Math.min(100, Math.round(value)));
    ui.bar.style.width = percentage + '%';
    ui.percent.textContent = percentage + '%';
    if (label) ui.statusLabel.textContent = label;
  }

  function releasePreviewUrls() {
    for (const url of state.previewUrls) URL.revokeObjectURL(url);
    state.previewUrls.clear();
  }

  function clearResult() {
    state.text = '';
    ui.output.value = '';
    ui.placeholder.style.display = 'flex';
    ui.resultarea.style.display = 'none';
    ui.copy.disabled = true;
    ui.download.disabled = true;
    ui.status.style.display = 'none';
    setProgress(0, 'Ready for extraction');
  }

  function setBusy(busy) {
    state.busy = busy;
    ui.browse.disabled = busy;
    ui.files.disabled = busy;
    ui.language.disabled = busy;
    ui.run.disabled = busy || state.files.length === 0;
    ui.run.textContent = busy ? 'Working…' : 'Extract text ↗';
    ui.filelist.querySelectorAll('button').forEach((button) => {
      button.disabled = busy;
    });
  }

  function renderFiles() {
    releasePreviewUrls();
    ui.filelist.replaceChildren();

    state.files.forEach((file, index) => {
      const row = document.createElement('div');
      row.className = 'fileitem';

      const previewUrl = URL.createObjectURL(file);
      state.previewUrls.add(previewUrl);

      const image = document.createElement('img');
      image.className = 'thumb';
      image.alt = '';
      image.loading = 'lazy';
      image.src = previewUrl;

      const metadata = document.createElement('div');
      metadata.className = 'filemeta';

      const name = document.createElement('div');
      name.className = 'filename';
      name.textContent = file.name;

      const size = document.createElement('div');
      size.className = 'filesize';
      size.textContent = formatSize(file.size);
      metadata.append(name, size);

      const remove = document.createElement('button');
      remove.className = 'remove';
      remove.type = 'button';
      remove.textContent = '×';
      remove.setAttribute('aria-label', 'Remove ' + file.name);
      remove.disabled = state.busy;
      remove.addEventListener('click', () => {
        if (state.busy) return;
        state.files.splice(index, 1);
        clearResult();
        renderFiles();
      });

      row.append(image, metadata, remove);
      ui.filelist.append(row);
    });

    ui.run.disabled = state.busy || state.files.length === 0;
  }

  function addFiles(fileList) {
    if (state.busy) return;
    clearError();

    const incoming = Array.from(fileList || []);
    const messages = [];

    for (const file of incoming) {
      if (!ALLOWED_TYPES.has(file.type)) {
        messages.push((file.name || 'A selected file') + ': unsupported image format.');
        continue;
      }
      if (file.size === 0) {
        messages.push(file.name + ': the file is empty.');
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        messages.push(file.name + ': larger than the 15 MB per-image limit.');
        continue;
      }

      const duplicate = state.files.some((existing) =>
        existing.name === file.name &&
        existing.size === file.size &&
        existing.lastModified === file.lastModified
      );
      if (duplicate) continue;

      if (state.files.length >= MAX_FILES) {
        messages.push('You can add up to ' + MAX_FILES + ' images at a time.');
        break;
      }

      const currentTotal = state.files.reduce((sum, item) => sum + item.size, 0);
      if (currentTotal + file.size > MAX_TOTAL_BYTES) {
        messages.push('The combined image size cannot exceed 60 MB.');
        break;
      }

      state.files.push(file);
    }

    if (state.files.length) clearResult();
    renderFiles();
    if (messages.length) showError(messages.join(' '));
  }

  ui.browse.addEventListener('click', () => ui.files.click());
  ui.files.addEventListener('change', (event) => {
    addFiles(event.target.files);
    event.target.value = '';
  });

  ['dragenter', 'dragover'].forEach((eventName) => {
    ui.drop.addEventListener(eventName, (event) => {
      event.preventDefault();
      if (!state.busy) ui.drop.classList.add('over');
    });
  });

  ['dragleave', 'drop'].forEach((eventName) => {
    ui.drop.addEventListener(eventName, (event) => {
      event.preventDefault();
      ui.drop.classList.remove('over');
    });
  });

  ui.drop.addEventListener('drop', (event) => {
    if (!state.busy) addFiles(event.dataTransfer && event.dataTransfer.files);
  });

  document.addEventListener('paste', (event) => {
    if (state.busy) return;
    const items = Array.from((event.clipboardData && event.clipboardData.items) || []);
    const images = items
      .filter((item) => item.kind === 'file' && ALLOWED_TYPES.has(item.type))
      .map((item, index) => {
        const file = item.getAsFile();
        if (!file) return null;
        return new File([file], 'pasted-image-' + Date.now() + '-' + index, {
          type: file.type,
          lastModified: Date.now()
        });
      })
      .filter(Boolean);

    if (images.length) addFiles(images);
  });

  ui.language.addEventListener('change', clearResult);

  async function extractText() {
    if (state.busy || state.files.length === 0) return;

    if (!window.Tesseract || typeof window.Tesseract.createWorker !== 'function') {
      showError('The OCR engine did not load. Check your internet connection, then refresh the page.');
      return;
    }

    clearError();
    clearResult();
    ui.status.style.display = 'block';
    setBusy(true);

    const filesToProcess = state.files.slice();
    const language = ui.language.value;
    const results = [];
    const confidences = [];
    let worker = null;
    let currentIndex = 0;

    try {
      setProgress(2, 'Starting OCR engine…');

      worker = await Tesseract.createWorker(
        language,
        Tesseract.OEM.LSTM_ONLY,
        {
          logger(message) {
            if (message.status === 'loading tesseract core') {
              setProgress(5, 'Loading OCR engine…');
            } else if (message.status === 'loading language traineddata') {
              setProgress(12, 'Downloading language data…');
            } else if (message.status === 'initializing api') {
              setProgress(18, 'Preparing recognition…');
            } else if (message.status === 'recognizing text') {
              const fraction = Math.max(0, Math.min(1, message.progress || 0));
              const progress = 20 + ((currentIndex + fraction) / filesToProcess.length) * 75;
              setProgress(progress, 'Reading image ' + (currentIndex + 1) + ' of ' + filesToProcess.length + '…');
            }
          }
        }
      );

      for (currentIndex = 0; currentIndex < filesToProcess.length; currentIndex += 1) {
        setProgress(
          20 + (currentIndex / filesToProcess.length) * 75,
          'Reading image ' + (currentIndex + 1) + ' of ' + filesToProcess.length + '…'
        );

        const result = await worker.recognize(filesToProcess[currentIndex]);
        const recognizedText = (result.data && result.data.text || '').trim();
        const confidence = Number(result.data && result.data.confidence);

        if (Number.isFinite(confidence)) confidences.push(confidence);

        const section = filesToProcess.length > 1
          ? '--- ' + filesToProcess[currentIndex].name + ' ---\n'
          : '';

        results.push(section + (recognizedText || '[No readable text detected]'));
      }

      state.text = results.join('\n\n');
      ui.output.value = state.text;
      ui.placeholder.style.display = 'none';
      ui.resultarea.style.display = 'block';
      ui.copy.disabled = state.text.length === 0;
      ui.download.disabled = state.text.length === 0;

      const averageConfidence = confidences.length
        ? Math.round(confidences.reduce((sum, value) => sum + value, 0) / confidences.length)
        : null;

      setProgress(
        100,
        averageConfidence === null
          ? 'Extraction complete'
          : 'Complete · average OCR confidence ' + averageConfidence + '%'
      );
    } catch (error) {
      console.error('FrameText OCR error:', error);
      showError(
        'Text extraction failed. Check your connection and selected language, then try again. ' +
        (error && error.message ? 'Details: ' + error.message : '')
      );
    } finally {
      if (worker) {
        try {
          await worker.terminate();
        } catch (terminationError) {
          console.warn('Could not terminate OCR worker cleanly:', terminationError);
        }
      }
      setBusy(false);
    }
  }

  ui.run.addEventListener('click', extractText);

  ui.output.addEventListener('input', () => {
    state.text = ui.output.value;
    const hasText = state.text.trim().length > 0;
    ui.copy.disabled = !hasText;
    ui.download.disabled = !hasText;
  });

  function showToast(message) {
    ui.toast.textContent = message;
    ui.toast.classList.add('show');
    window.setTimeout(() => ui.toast.classList.remove('show'), 1900);
  }

  async function copyText() {
    const text = ui.output.value;
    if (!text) return;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        ui.output.focus();
        ui.output.select();
        const copied = document.execCommand('copy');
        if (!copied) throw new Error('Clipboard access is unavailable in this browser.');
        ui.output.setSelectionRange(0, 0);
      }
      showToast('Copied to clipboard');
    } catch (error) {
      console.error('Clipboard error:', error);
      showError('Could not copy automatically. Select the text and copy it manually.');
    }
  }

  function downloadText() {
    const text = ui.output.value;
    if (!text) return;

    const blob = new Blob(['\uFEFF', text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'frametext-extracted.txt';
    document.body.append(link);
    link.click();
    link.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  ui.copy.addEventListener('click', copyText);
  ui.download.addEventListener('click', downloadText);
  window.addEventListener('beforeunload', releasePreviewUrls);

  renderFiles();
  clearResult();
})();