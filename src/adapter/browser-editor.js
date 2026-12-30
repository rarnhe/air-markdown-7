// Editor behavior from lengyi-markdown-editor 2a582a0. Ported incrementally.
import {languageNames,chooseLanguage,translate} from './browser-language.ts'
import {exportDocument} from './browser-export.ts'
export function mountEditor(bind,post,help,readMarkdown){
    const editor = document.getElementById('editor');
    const preview = document.getElementById('preview');
    // The rename dialog edits the basename only.
    function normalizeMarkdownFilename(name) {
      const text = String(name || '').trim() || '未命名文档';
      return /\.(md|markdown)$/i.test(text) ? text : text + '.md';
    }
    function displayMarkdownFilename(name) {
      return String(name || '').replace(/\.(md|markdown)$/i, '');
    }
    let committedFilename = '未命名文档.md';
    const htmlOpenedAt = new Date();
    let markdownImportedAt = null;
    function formatDocumentTime(date) {
      const pad = value => String(value).padStart(2, '0');
      return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
        ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes()) + ':' + pad(date.getSeconds());
    }
    function setDocumentImportTime(isMarkdown) {
      markdownImportedAt = isMarkdown ? new Date() : null;
      syncDocumentTitle();
    }
    function syncDocumentTitle() {
      const time = markdownImportedAt || htmlOpenedAt;
      const label = t(markdownImportedAt ? 'importTime' : 'openTime', formatDocumentTime(time));
      document.title = (committedFilename || t('filenameDefault')) + '-' + label;
    }
    const wordCount = document.getElementById('word-count');
    const saveHint = document.getElementById('save-hint');
    const toast = document.getElementById('toast');

const workspaceSuffix=''
    const sessionKey = 'folder-session' + workspaceSuffix;
    const STORAGE_KEY = 'md_editor_content' + workspaceSuffix;
    const FILENAME_KEY = 'md_editor_filename' + workspaceSuffix;
    const BACKUP_DB_NAME = 'lengyi-markdown-backup' + workspaceSuffix;
    const BACKUP_STORE = 'documents';
    const BACKUP_KEY = 'current';
    const MAX_LOCAL_BACKUP_CHARS = 1500000;
    let browserBackupQueue = Promise.resolve();
    let browserBackupRevision = 0;
    let documentEditRevision = 0;
    let browserBackupWarningShown = false;
    const THEME_KEY = 'md_editor_theme';
    const HELP_SHOWN_KEY = 'md_editor_help_shown';
    const RATIO_KEY = 'md_editor_ratio';
    const EDITOR_COLLAPSED_KEY = 'md_editor_editor_collapsed';
    const LANG_KEY = 'md_editor_language';
    const OUTLINE_VISIBLE_KEY = 'md_editor_outline_visible';
    const OUTLINE_WIDTH_KEY = 'md_editor_outline_width';

    // Base64 folding BEGIN
    // The textarea is a DISPLAY only; persisted Markdown is always expanded.
    const IMAGE_DATA_RE = /data:image\/[a-z0-9.+-]+;base64,[a-z0-9+/=]+/gi;
    const IMAGE_MARKER_RE = /⟦Base64图片#\d+已折叠⟧/g;
    const MARKDOWN_IMAGE_SOURCE_RE = /(!\[[^\]]*\]\()((?:data:image\/[a-z0-9.+-]+;base64,[a-z0-9+/=]+)|(?:⟦Base64图片#\d+已折叠⟧))(\))/gi;
    const imageDataMap = new Map();
    // Keep image bytes out of preview Markdown. One Blob URL is shared by all
    // occurrences of the same data URL and released when the document drops it.
    const imageBlobUrlByData = new Map();
    // Remember the marker allocated to each image payload for this editing
    // session. Undo/redo restores full Markdown; re-folding must NOT allocate
    // a new #N for an unchanged image. Identical data URLs share an identity.
    const imageMarkerByData = new Map();
    let imageDataCollapsed = true;
    let imageMarkerNumber = 0;

    function expandImageData(text) {
      return text.replace(IMAGE_MARKER_RE, marker => imageDataMap.get(marker) || marker);
    }

    function expandedPosition(text, pos) {
      let delta = 0;
      for (const match of text.matchAll(IMAGE_MARKER_RE)) {
        const full = imageDataMap.get(match[0]);
        if (!full) continue;
        if (match.index >= pos) break;
        if (pos < match.index + match[0].length) return match.index + delta + full.length;
        delta += full.length - match[0].length;
      }
      return pos + delta;
    }

    function collapseImageData(text) {
      if (!imageDataCollapsed) return { text, position: pos => pos };
      const changes = [];
      const folded = text.replace(IMAGE_DATA_RE, (value, offset) => {
        if (value.length < 128) return value;
        let marker = imageMarkerByData.get(value);
        if (!marker) {
          marker = '⟦Base64图片#' + (++imageMarkerNumber) + '已折叠⟧';
          imageMarkerByData.set(value, marker);
        }
        imageDataMap.set(marker, value);
        changes.push({ start: offset, end: offset + value.length, size: marker.length });
        return marker;
      });
      return {
        text: folded,
        position(pos) {
          let delta = 0;
          for (const change of changes) {
            if (pos >= change.end) delta += change.size - (change.end - change.start);
            else if (pos > change.start) return change.start + delta + change.size;
            else break;
          }
          return pos + delta;
        }
      };
    }

    function getMarkdown() {
      return expandImageData(editor.value);
    }

    // Decode each embedded image only once. Preview Markdown references a
    // short-lived Blob URL; disk export and backup continue using getMarkdown().
    function createImageBlobUrl(dataUrl) {
      if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function' ||
          typeof Blob === 'undefined' || typeof atob !== 'function') return dataUrl;
      const comma = dataUrl.indexOf(',');
      if (comma < 0) return dataUrl;
      const metadata = dataUrl.slice(5, comma);
      const mime = metadata.split(';')[0] || 'application/octet-stream';
      const binary = atob(dataUrl.slice(comma + 1));
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      return URL.createObjectURL(new Blob([bytes], { type: mime }));
    }

    function getImageBlobUrl(dataUrl) {
      let url = imageBlobUrlByData.get(dataUrl);
      if (!url) {
        url = createImageBlobUrl(dataUrl);
        if (url !== dataUrl) imageBlobUrlByData.set(dataUrl, url);
      }
      return url;
    }

    function getPreviewMarkdown() {
      const activeDataUrls = new Set();
      const codeSegmentRe = new RegExp('(\`\`\`[\\s\\S]*?\`\`\`|~~~[\\s\\S]*?~~~|\`+[^\\\`\\n]*\`+)', 'g');
      const parts = editor.value.split(codeSegmentRe);
      const text = parts.map(part => {
        // Code is literal content, not an image source. Preserve its original
        // Base64 text rather than replacing it with a Blob URL.
        if (part.startsWith('~~~') || part.startsWith('\`\`\`') || part.startsWith('\`')) {
          return expandImageData(part);
        }
        const rendered = part.replace(MARKDOWN_IMAGE_SOURCE_RE, (match, prefix, source, suffix) => {
          const dataUrl = /^data:image\//i.test(source) ? source : imageDataMap.get(source);
          if (!dataUrl) return match;
          activeDataUrls.add(dataUrl);
          if (globalThis.folderEditor && source.startsWith('⟦')) {
            return prefix + 'md-image:' + source.match(/#(\d+)/)[1] + suffix;
          }
          return prefix + getImageBlobUrl(dataUrl) + suffix;
        });
        // Markers outside an image destination retain their literal Markdown
        // meaning; only actual Markdown image references use Blob URLs.
        return rendered.replace(IMAGE_MARKER_RE, marker => imageDataMap.get(marker) || marker);
      }).join('');

      for (const [dataUrl, url] of imageBlobUrlByData) {
        if (activeDataUrls.has(dataUrl)) continue;
        if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
          URL.revokeObjectURL(url);
        }
        imageBlobUrlByData.delete(dataUrl);
      }
      return text;
    }

    function setMarkdown(markdown) {
      // Only clear the live marker-to-payload view. Retain imageMarkerByData,
      // so history restore reuses its previous visible #N identifier.
      imageDataMap.clear();
      const displayed = collapseImageData(markdown).text;
      editor.value = displayed;
    }

    function collapseTextareaData(el) {
      const start = el.selectionStart, end = el.selectionEnd;
      const folded = collapseImageData(el.value);
      if (folded.text === el.value) return;
      el.value = folded.text;
      el.setSelectionRange(folded.position(start), folded.position(end));
    }

    // Detect a real embedded image data URI in the full Markdown, even when
    // its source text is currently represented by a folded Base64 marker.
    // Check the lightweight editor representation; never expand every
    // Base64 payload merely to update the status indicator.
    function hasEmbeddedBase64Image() {
      return editor.value.includes('⟦Base64图片#') ||
        /data:image\/[a-z0-9.+-]+;base64,[a-z0-9+/=]+/i.test(editor.value);
    }

    function updateBase64Status() {
      const status = document.getElementById('base64-status');
      if (!status) return;
      status.hidden = !hasEmbeddedBase64Image();
      status.textContent = t('base64FoldedStatus');
    }

    function toggleBase64() {
      if (!hasEmbeddedBase64Image()) return;
      const active = editor;
      const start = active.selectionStart, end = active.selectionEnd;
      const previous = active.value;
      const markdown = getMarkdown();
      const opening = imageDataCollapsed;
      imageDataCollapsed = !imageDataCollapsed;
      const folded = collapseImageData(markdown);
      editor.value = folded.text;
      const startPos = opening ? expandedPosition(previous, start) : folded.position(start);
      const endPos = opening ? expandedPosition(previous, end) : folded.position(end);
      active.setSelectionRange(startPos, endPos);
      updateBase64Status();
    }

    function protectBase64Marker(e) {
      if (!imageDataCollapsed || !e.inputType) return;
      const el = e.currentTarget, start = el.selectionStart, end = el.selectionEnd;
      for (const marker of imageDataMap.keys()) {
        let index = el.value.indexOf(marker);
        while (index !== -1) {
          const finish = index + marker.length;
          const touches = start < finish && end > index
            || (start === end && start > index && start < finish)
            || (start === end && e.inputType === 'deleteContentBackward' && start === finish)
            || (start === end && e.inputType === 'deleteContentForward' && start === index);
          if (touches && !(start <= index && end >= finish)) {
            e.preventDefault();
            showToast(t('base64MarkerProtected'));
            return;
          }
          index = el.value.indexOf(marker, finish);
        }
      }
    }

    function copyExpandedBase64(e) {
      const el = e.currentTarget;
      const selected = el.value.slice(el.selectionStart, el.selectionEnd);
      const expanded = expandImageData(selected);
      if (selected !== expanded && e.clipboardData) {
        e.clipboardData.setData('text/plain', expanded);
        e.preventDefault();
      }
    }
    // Base64 folding END

    let currentLang = 'zh-CN';
function t(key,...args){return translate(i18n[currentLang],key,args)}
    function setLanguage(lang) {
      if (!i18n[lang]) lang = 'zh-CN';
      currentLang = lang;
      localStorage.setItem(LANG_KEY, lang);
      applyLanguage();
      applyToolbarOverflow();
    }

    function applyLanguage() {
      document.documentElement.lang = currentLang;
      document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.dataset.i18n;
        el.textContent = t(key);
      });
      document.querySelectorAll('[data-i18n-title]').forEach(el => {
        const key = el.dataset.i18nTitle;
        el.title = t(key);
      });
      document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
        const key = el.dataset.i18nPlaceholder;
        el.placeholder = t(key);
      });
      document.querySelectorAll('[data-i18n-alt]').forEach(el => {
        const key = el.dataset.i18nAlt;
        el.alt = t(key);
      });

      const helpBody = document.getElementById('help-body');
helpBody.innerHTML=help[currentLang]
document.querySelectorAll('[data-i18n-aria]').forEach(el=>el.setAttribute('aria-label',t(el.dataset.i18nAria)))
folderEditor.refreshTitle()

      updateCollapseBtnLabels();
      updateStatusBar();
      updateCount();
      updateBase64Status();
      applyOutlineState();
      if (outlineVisible) renderOutline();
      syncDocumentTitle();
      updateThemeButton();
      document.getElementById('more-toggle').setAttribute('aria-label', t('moreMenu'));
    }

    function updateCollapseBtnLabels() {
      const editorBtn = document.getElementById('editor-collapse-btn');
      if (editorBtn) editorBtn.title = editorCollapsed ? t('expandEditor') : t('collapseEditor');
    }

    function updateStatusBar() {
      const saveHint = document.getElementById('save-hint');
      const langLabel = document.getElementById('lang-label');
      const readingShortcut = document.getElementById('reading-shortcut');
      if (langLabel) langLabel.textContent = languageNames[currentLang] || languageNames['zh-CN'];
      if (readingShortcut) readingShortcut.setAttribute('aria-label', t('readingMode'));
      if (saveHint) saveHint.textContent = '✓ ' + t('saved');
    }

    // Measure the real toolbar's rendered content. Keep the formatting group and ⋮
    // on a single row, moving rightmost controls one at a time, only when necessary.
    const toolbarActionIds = ['import-action', 'export-dropdown', 'theme-toggle', 'view-dropdown', 'help-action'];
    let toolbarLayoutBusy = false;
    function applyToolbarOverflow() {
      if (toolbarLayoutBusy) return;
      const toolbar = document.getElementById('editor-toolbar');
      if (!toolbar || !toolbar.clientWidth) return; // Hidden in Reading Mode.
      toolbarLayoutBusy = true;
      try {
        const inline = document.getElementById('toolbar-utilities');
        const menu = document.getElementById('more-menu');
        const more = document.getElementById('more-actions');
        closeMoreMenu();
        toolbar.classList.remove('format-compact', 'format-scroll');
        toolbarActionIds.forEach(id => {
          const control = document.getElementById(id);
          inline.appendChild(control);
          control.classList.remove('dropdown-item');
        });
        more.hidden = true;
        const overflows = () => toolbar.scrollWidth > toolbar.clientWidth + 1;
        // Move the least important rightmost controls first, never copy the actions.
        for (let i = toolbarActionIds.length - 1; i >= 0 && overflows(); i--) {
          const control = document.getElementById(toolbarActionIds[i]);
          menu.prepend(control);
          if (control.tagName === 'BUTTON' || control.tagName === 'LABEL') {
            control.classList.add('dropdown-item');
          }
          more.hidden = false;
        }
        if (overflows()) toolbar.classList.add('format-compact');
        if (overflows()) {
          toolbar.classList.add('format-scroll');
          more.hidden = false;
        }
      } finally {
        toolbarLayoutBusy = false;
      }
    }
    window.addEventListener('resize', applyToolbarOverflow);
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(applyToolbarOverflow).observe(document.getElementById('editor-toolbar'));
    }

    function toggleMoreMenu() {
      const menu = document.getElementById('more-menu');
      const opened = menu.classList.toggle('show');
      document.getElementById('more-toggle').setAttribute('aria-expanded', String(opened));
    }

    function closeMoreMenu() {
      document.getElementById('more-menu').classList.remove('show');
      document.getElementById('more-toggle').setAttribute('aria-expanded', 'false');
    }

    function toggleLangMenu() {
      const opened = document.getElementById('lang-menu').classList.toggle('show');
      document.getElementById('lang-trigger').setAttribute('aria-expanded', String(opened));
    }

    function closeLangMenu() {
      document.getElementById('lang-menu').classList.remove('show');
      document.getElementById('lang-trigger').setAttribute('aria-expanded', 'false');
    }
    let editorCollapsed = false;
    let editorRatio = 0.5;
    let isResizing = false;
    let resizeRect = null;

    if (typeof marked !== 'undefined') {
      marked.setOptions({
        breaks: true,
        gfm: true,
        headerIds: false,
        mangle: false
      });
    }

    const READING_MODE_KEY = 'md_editor_reading_mode';
    const READING_OUTLINE_POS_KEY = 'md_editor_reading_outline_position';
    let readingMode = false;
    let readingOutlinePosition = null;
    let readingDrag = null;
    const MAX_HISTORY = 100;
    let historyStack = [];
    let historyIndex = -1;
    let lastHistoryText = null;
    let historyTimer = null;

    function togglePane(pane) {
      if (pane !== 'editor') return;
      editorCollapsed = !editorCollapsed;
      applyPaneStates();
      localStorage.setItem(EDITOR_COLLAPSED_KEY, String(editorCollapsed));
    }

    function applyPaneStates() {
      const editorPane = document.querySelector('.editor-pane');
      const previewPane = document.querySelector('.preview-pane');
      const resizer = document.getElementById('resizer');
      editorPane.classList.toggle('collapsed', editorCollapsed);
      resizer.classList.toggle('hidden', editorCollapsed);

      const editorBtn = editorPane.querySelector('.collapse-btn');
      const chevronLeft = '<svg class="icon icon-sm"><use href="#icon-chevron-left"></use></svg>';
      const chevronRight = '<svg class="icon icon-sm"><use href="#icon-chevron-right"></use></svg>';
      editorBtn.innerHTML = editorCollapsed ? chevronRight : chevronLeft;

      updateCollapseBtnLabels();

      applySplit();
    }

    function applySplit() {
      const editorPane = document.querySelector('.editor-pane');
      const previewPane = document.querySelector('.preview-pane');
      if (editorCollapsed) {
        editorPane.style.flex = '';
        previewPane.style.flex = '1 1 0';
      } else {
        // Divide the space remaining after the outline's fixed width.
        editorPane.style.flex = `${editorRatio} ${editorRatio} 0`;
        previewPane.style.flex = `${1 - editorRatio} ${1 - editorRatio} 0`;
      }
      scheduleImageConnections();
    }

    function startResize(e) {
      isResizing = true;
      resizeRect = document.querySelector('.main').getBoundingClientRect();
      document.body.classList.add('resizing');
      const resizer = document.getElementById('resizer');
      resizer.classList.add('dragging');
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
      e.preventDefault();
    }

    function stopResize() {
      if (!isResizing) return;
      isResizing = false;
      resizeRect = null;
      document.body.classList.remove('resizing');
      const resizer = document.getElementById('resizer');
      resizer.classList.remove('dragging');
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }

    function onResizeMove(e) {
      if (!isResizing || !resizeRect) return;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const outlinePane = document.getElementById('outline-pane');
      const outlineHandle = document.getElementById('outline-resizer');
      const occupied = outlinePane.getBoundingClientRect().width +
        outlineHandle.getBoundingClientRect().width + resizer.getBoundingClientRect().width;
      let ratio = (clientX - resizeRect.left) / Math.max(1, resizeRect.width - occupied);
      ratio = Math.max(0.15, Math.min(0.85, ratio));
      editorRatio = ratio;
      localStorage.setItem(RATIO_KEY, editorRatio);
      applySplit();
    }

    const resizer = document.getElementById('resizer');
    resizer.addEventListener('mousedown', startResize);
    resizer.addEventListener('touchstart', startResize, { passive: false });
    window.addEventListener('mousemove', onResizeMove);
    window.addEventListener('touchmove', onResizeMove, { passive: false });
    window.addEventListener('mouseup', stopResize);
    window.addEventListener('touchend', stopResize);

    // 双向动作联动：用户滚轮、触控板、滚动条拖拽均产生原生 scroll 事件。
    // 只把源栏的“本次运动”映射到另一栏，不强制两栏的 scrollTop 相等。
    const observedScrollTop = new WeakMap();
    let outlineJumpToken = 0;
    let outlineJumpActive = false;

    function maxPaneScroll(pane) {
      return Math.max(0, pane.scrollHeight - pane.clientHeight);
    }

    // How far the visible bottom of the rendered preview has reached.
    function updatePreviewProgress() {
      const height = preview.scrollHeight;
      const percent = height <= 0 ? 100 : Math.max(0, Math.min(100,
        Math.round((preview.scrollTop + preview.clientHeight) / height * 100)));
      document.getElementById('preview-progress').textContent = percent + '%';
    }
    const previewBodyObserver = typeof ResizeObserver === 'undefined'
      ? null : new ResizeObserver(updatePreviewProgress);
    window.addEventListener('resize', updatePreviewProgress);

    function directionalScrollMovement(delta, sourceBefore, sourceMax, otherBefore, otherMax) {
      if (!delta) return 0;
      const down = delta > 0;
      const sourceRemaining = down ? sourceMax - sourceBefore : sourceBefore;
      const otherRemaining = down ? otherMax - otherBefore : otherBefore;
      if (sourceRemaining <= 0 || otherRemaining <= 0) return 0;
      // Preserve each pane's own start position; converge at the nearest edge.
      return delta * otherRemaining / sourceRemaining;
    }

    function trackPaneScroll(source, counterpart) {
      const current = source.scrollTop;
      const previous = observedScrollTop.get(source);
      observedScrollTop.set(source, current);
      if (previous === undefined || current === previous ||
          readingMode || editorCollapsed || outlineJumpActive) return;
      const delta = current - previous;
      const counterpartBefore = counterpart.scrollTop;
      const movement = directionalScrollMovement(delta, previous, maxPaneScroll(source),
        counterpartBefore, maxPaneScroll(counterpart));
      if (!movement) return;
      const max = maxPaneScroll(counterpart);
      counterpart.scrollTop = Math.min(max, Math.max(0, counterpartBefore + movement));
      // Programmatically mirrored scroll events are not a second user action.
      observedScrollTop.set(counterpart, counterpart.scrollTop);
    }

    function finishOutlineJump(token) {
      // Direct heading positioning must not generate scroll actions in the other pane.
      requestAnimationFrame(() => {
        if (token !== outlineJumpToken) return;
        observedScrollTop.set(editor, editor.scrollTop);
        observedScrollTop.set(preview, preview.scrollTop);
        outlineJumpActive = false;
      });
    }

    observedScrollTop.set(editor, editor.scrollTop);
    observedScrollTop.set(preview, preview.scrollTop);
    editor.addEventListener('scroll', () => trackPaneScroll(editor, preview), { passive: true });
    preview.addEventListener('scroll', () => {
      trackPaneScroll(preview, editor);
      updatePreviewProgress();
    }, { passive: true });

    // 大纲：从 Markdown 源码提取标题（跳过代码块内的内容）
    let outlineVisible = true;
    let outlineHeadings = [];
    let outlineWidth = 230;
    let isOutlineResizing = false;

    function extractHeadings(text) {
      const lines = text.split('\n');
      const headings = [];
      let inFence = false;
      let fenceChar = '';
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const fence = line.match(/^ {0,3}(`{3,}|~{3,})/);
        if (fence) {
          const ch = fence[1][0];
          if (!inFence) { inFence = true; fenceChar = ch; }
          else if (ch === fenceChar) { inFence = false; fenceChar = ''; }
          continue;
        }
        if (inFence) continue;
        const m = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
        if (m) headings.push({ level: m[1].length, text: m[2].trim(), line: i });
      }
      return headings;
    }

    function renderOutline() {
      if (!outlineVisible && !readingMode) return;
      const list = document.getElementById('outline-list');
      // Headings never need expanded image payloads.
      outlineHeadings = extractHeadings(editor.value);
      if (!outlineHeadings.length) {
        list.innerHTML = '<div class="outline-empty">' + t('outlineEmpty') + '</div>';
        return;
      }
      list.innerHTML = outlineHeadings.map((h, i) =>
        '<div class="outline-item" style="padding-left:' + (8 + (h.level - 1) * 14) + 'px" title="' + escapeHtml(h.text) + '" data-heading="' + i + '">' + escapeHtml(h.text) + '</div>'
      ).join('');
    }

    // Translate offsets from expanded Markdown to the exact live textarea markers.
    // Never regenerate Base64 placeholders: their numeric IDs can have different widths.
    function textareaPositionForMarkdown(position) {
      if (!imageDataCollapsed) return position;
      let removed = 0;
      for (const match of editor.value.matchAll(IMAGE_MARKER_RE)) {
        const full = imageDataMap.get(match[0]);
        if (!full) continue;
        const originalStart = match.index + removed;
        if (position <= originalStart) break;
        if (position < originalStart + full.length) return match.index;
        removed += full.length - match[0].length;
      }
      return position - removed;
    }

    function jumpToHeading(index) {
      const h = outlineHeadings[index];
      if (!h) return;
      document.querySelectorAll('#outline-list .outline-item').forEach((el, i) => {
        el.classList.toggle('active', i === index);
      });
      // Find the matching preview heading before starting navigation.
      const ordinal = outlineHeadings.slice(0, index + 1).filter(item => item.level === h.level).length - 1;
      const headings = preview.querySelectorAll('.markdown-body h' + h.level);
      const heading = headings[ordinal];
      if (!heading) return;

      // Both panes align to this heading independently; suppress mirrored scroll events.
      const token = ++outlineJumpToken;
      outlineJumpActive = true;
      const target = editor;
      const lines = getMarkdown().split('\n');
      let pos = 0;
      for (let i = 0; i < h.line && i < lines.length; i++) pos += lines[i].length + 1;
      if (!readingMode) target.focus({ preventScroll: true });
      const displayPos = imageDataCollapsed ? textareaPositionForMarkdown(pos) : pos;
      target.setSelectionRange(displayPos, displayPos);
      if (!readingMode) scrollTextareaToCaret(target);
      // 仅滚动预览区域，不使用 scrollIntoView（它可能滚动整个页面/其他祖先）。
      const top = Math.max(0, preview.scrollTop +
        heading.getBoundingClientRect().top - preview.getBoundingClientRect().top - preview.clientTop);
      const missing = top + preview.clientHeight - preview.scrollHeight;
      if (missing > 0) {
        // 为文末标题留出空间，使它也可以精确移至预览区顶部。
        const body = preview.querySelector('.markdown-body');
        if (body) {
          const existing = parseFloat(getComputedStyle(body).paddingBottom) || 0;
          body.style.paddingBottom = Math.ceil(existing + missing + 2) + 'px';
        }
      }
      preview.scrollTo({ top, behavior: 'instant' });
      finishOutlineJump(token);
    }

    // 与 textarea 的真实内容视口同宽，消除滚动条占宽带来的长文档换行累积误差。
    // With expanded Base64, measuring only the prefix accumulates wrapping
    // differences from every preceding image. Measure the shorter side of the
    // heading using the same native textarea layout as the live editor.
    function measureExpandedTextareaHeadingTop(ta) {
      const style = getComputedStyle(ta);
      const fromEnd = ta.selectionStart > ta.value.length / 2;
      const mirror = ta.cloneNode(false);
      mirror.removeAttribute('id');
      mirror.setAttribute('aria-hidden', 'true');
      mirror.tabIndex = -1;
      mirror.value = fromEnd
        ? ta.value.slice(ta.selectionStart)
        : ta.value.slice(0, ta.selectionStart) + 'X';
      ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'lineHeight',
       'letterSpacing', 'wordSpacing', 'tabSize', 'padding',
       'textAlign', 'textIndent', 'direction', 'whiteSpace', 'wordBreak',
       'overflowWrap'].forEach(p => { mirror.style[p] = style[p]; });
      mirror.style.position = 'absolute';
      mirror.style.top = '0';
      mirror.style.left = '-99999px';
      mirror.style.visibility = 'hidden';
      mirror.style.boxSizing = 'border-box';
      mirror.style.width = ta.clientWidth + 'px';
      mirror.style.height = '0';
      mirror.style.minHeight = '0';
      mirror.style.border = 'none';
      mirror.style.overflow = 'hidden';
      mirror.style.resize = 'none';
      // Keep it inside .editor-pane to retain the original textarea CSS.
      ta.parentElement.appendChild(mirror);
      const top = fromEnd
        ? ta.scrollHeight - mirror.scrollHeight
        : mirror.scrollHeight -
          (parseFloat(style.paddingTop) || 0) -
          (parseFloat(style.paddingBottom) || 0) -
          (parseFloat(style.lineHeight) || 0);
      mirror.remove();
      return Math.max(0, top);
    }

    function measureTextareaHeadingTop(ta) {
      if (!imageDataCollapsed) return measureExpandedTextareaHeadingTop(ta);
      const style = getComputedStyle(ta);
      const mirror = document.createElement('div');
      ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'lineHeight',
       'letterSpacing', 'wordSpacing', 'tabSize', 'padding', 'border',
       'boxSizing', 'textAlign', 'textIndent', 'direction'].forEach(p => {
        mirror.style[p] = style[p];
      });
      mirror.style.width = ta.clientWidth + 'px';
      mirror.style.position = 'absolute';
      mirror.style.top = '0';
      mirror.style.left = '-99999px';
      mirror.style.visibility = 'hidden';
      mirror.style.whiteSpace = 'pre-wrap';
      mirror.style.wordBreak = 'break-all';
      mirror.style.overflowWrap = 'break-word';
      mirror.style.height = 'auto';
      mirror.textContent = ta.value.substring(0, ta.selectionStart);
      const marker = document.createElement('span');
      marker.textContent = '\u200b';
      mirror.appendChild(marker);
      document.body.appendChild(mirror);
      const top = marker.offsetTop - (parseFloat(style.paddingTop) || 0);
      document.body.removeChild(mirror);
      return Math.max(0, top);
    }

    function scrollTextareaToCaret(ta) {
      // Remove any leftover spacer from an earlier heading before measuring.
      ta.style.paddingBottom = '';
      const top = measureTextareaHeadingTop(ta);
      // For a heading near the end, allocate enough trailing room for exact alignment.
      // Recheck against the real scrollHeight after layout, not an estimate.
      for (let attempt = 0; attempt < 3; attempt++) {
        const deficit = top - maxPaneScroll(ta);
        if (deficit <= 1) break;
        const padding = parseFloat(getComputedStyle(ta).paddingBottom) || 0;
        ta.style.paddingBottom = Math.ceil(padding + deficit + 4) + 'px';
      }
      // Instant scrolling avoids browser caret and smooth-scroll animations
      // independently displacing the editor's precisely chosen heading.
      ta.scrollTo({ top, behavior: 'instant' });
    }

    function toggleOutline() {
      outlineVisible = !outlineVisible;
      localStorage.setItem(OUTLINE_VISIBLE_KEY, outlineVisible);
      applyOutlineState();
      if (outlineVisible) renderOutline();
    }

    function applyOutlineState() {
      const pane = document.getElementById('outline-pane');
      const outlineResizer = document.getElementById('outline-resizer');
      const button = document.getElementById('outline-collapse-btn');
      const expanded = readingMode || outlineVisible;
      pane.classList.toggle('collapsed', !expanded);
      pane.style.flex = expanded ? '0 0 ' + outlineWidth + 'px' : '';
      outlineResizer.classList.toggle('hidden', !outlineVisible || readingMode);
      button.innerHTML = expanded
        ? '<svg class="icon icon-sm"><use href="#icon-chevron-right"></use></svg>'
        : '<svg class="icon icon-sm"><use href="#icon-chevron-left"></use></svg>';
      const label = t(expanded ? 'collapseOutline' : 'expandOutline');
      button.title = label;
      button.setAttribute('aria-label', label);
      button.setAttribute('aria-expanded', String(expanded));
      applySplit();
    }

    // 大纲宽度拖拽
    const outlineResizer = document.getElementById('outline-resizer');

    function startOutlineResize(e) {
      isOutlineResizing = true;
      document.body.classList.add('resizing');
      outlineResizer.classList.add('dragging');
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
      e.preventDefault();
    }

    function stopOutlineResize() {
      if (!isOutlineResizing) return;
      isOutlineResizing = false;
      document.body.classList.remove('resizing');
      outlineResizer.classList.remove('dragging');
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      localStorage.setItem(OUTLINE_WIDTH_KEY, outlineWidth);
    }

    function onOutlineResizeMove(e) {
      if (!isOutlineResizing) return;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      outlineWidth = Math.max(160, Math.min(480, window.innerWidth - clientX));
      const pane = document.getElementById('outline-pane');
      if (pane) pane.style.flex = '0 0 ' + outlineWidth + 'px';
    }

    outlineResizer.addEventListener('mousedown', startOutlineResize);
    outlineResizer.addEventListener('touchstart', startOutlineResize, { passive: false });
    window.addEventListener('mousemove', onOutlineResizeMove);
    window.addEventListener('touchmove', onOutlineResizeMove, { passive: false });
    window.addEventListener('mouseup', stopOutlineResize);
    window.addEventListener('touchend', stopOutlineResize);


    // 阅读模式的目录浮窗坐标以 .main 为基准，并始终限制在其范围内。
    function clampReadingOutlinePosition(left, top, paneWidth, paneHeight, areaWidth, areaHeight) {
      const maxLeft = Math.max(0, areaWidth - paneWidth);
      const maxTop = Math.max(0, areaHeight - paneHeight);
      return {
        left: Math.max(0, Math.min(Math.round(left), maxLeft)),
        top: Math.max(0, Math.min(Math.round(top), maxTop))
      };
    }

    function positionReadingOutline() {
      if (!readingMode) return;
      const main = document.querySelector('.main');
      const pane = document.getElementById('outline-pane');
      // Reading layout may be narrower than the saved standard outline width.
      pane.style.width = Math.max(0, Math.min(outlineWidth, main.clientWidth - 24)) + 'px';
      const left = readingOutlinePosition ? readingOutlinePosition.left
        : main.clientWidth - pane.offsetWidth - 16;
      const top = readingOutlinePosition ? readingOutlinePosition.top : 16;
      readingOutlinePosition = clampReadingOutlinePosition(
        left, top, pane.offsetWidth, pane.offsetHeight, main.clientWidth, main.clientHeight
      );
      pane.style.left = readingOutlinePosition.left + 'px';
      pane.style.top = readingOutlinePosition.top + 'px';
    }

    function applyReadingMode() {
      const app = document.querySelector('.app');
      const pane = document.getElementById('outline-pane');
      app.classList.toggle('reading-mode', readingMode);
      // Standard editor and outline collapse states are never overwritten.
      applyOutlineState();
      if (readingMode) {
        positionReadingOutline();
      } else {
        pane.style.left = '';
        pane.style.top = '';
        pane.style.width = '';
      }
    }

    function setReadingMode(enabled) {
      if (readingMode === enabled) return;
      if (!enabled) endReadingOutlineDrag();
      readingMode = enabled;
      localStorage.setItem(READING_MODE_KEY, String(enabled));
      applyReadingMode();
      if (readingMode) renderOutline();
      scheduleImageConnections();
    }

    function beginReadingOutlineDrag(event) {
      if (!readingMode || event.button !== 0 || event.target.closest('button')) return;
      const pane = document.getElementById('outline-pane');
      readingDrag = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        left: pane.offsetLeft,
        top: pane.offsetTop
      };
      const header = document.querySelector('#outline-pane .pane-header');
      if (header.setPointerCapture) header.setPointerCapture(event.pointerId);
      event.preventDefault();
    }

    function moveReadingOutlineDrag(event) {
      if (!readingDrag || event.pointerId !== readingDrag.pointerId) return;
      const pane = document.getElementById('outline-pane');
      const main = document.querySelector('.main');
      readingOutlinePosition = clampReadingOutlinePosition(
        readingDrag.left + event.clientX - readingDrag.startX,
        readingDrag.top + event.clientY - readingDrag.startY,
        pane.offsetWidth, pane.offsetHeight, main.clientWidth, main.clientHeight
      );
      pane.style.left = readingOutlinePosition.left + 'px';
      pane.style.top = readingOutlinePosition.top + 'px';
      event.preventDefault();
    }

    function endReadingOutlineDrag(event) {
      if (!readingDrag || (event && event.pointerId !== readingDrag.pointerId)) return;
      const header = document.querySelector('#outline-pane .pane-header');
      if (header.hasPointerCapture && header.hasPointerCapture(readingDrag.pointerId)) {
        header.releasePointerCapture(readingDrag.pointerId);
      }
      readingDrag = null;
      if (readingOutlinePosition) {
        localStorage.setItem(READING_OUTLINE_POS_KEY, JSON.stringify(readingOutlinePosition));
      }
    }

    document.querySelector('#outline-pane .pane-header')
      .addEventListener('pointerdown', beginReadingOutlineDrag);
    window.addEventListener('pointermove', moveReadingOutlineDrag);
    window.addEventListener('pointerup', endReadingOutlineDrag);
    window.addEventListener('pointercancel', endReadingOutlineDrag);
    window.addEventListener('resize', () => { if (readingMode) positionReadingOutline(); });
    document.addEventListener('keydown', event => {
      if (readingMode && event.key === 'Escape') setReadingMode(false);
    });

    // 初始化：恢复内容、文件名、主题
    function init() {
      const savedLang = localStorage.getItem(LANG_KEY);
currentLang=chooseLanguage(savedLang,navigator.language)

      let saved = null;
      try { saved = localStorage.getItem(STORAGE_KEY); } catch (_) {}
      if (saved !== null) {
        setMarkdown(saved);
      } else {
        setMarkdown(i18n[currentLang].welcomeDoc);
      }
      committedFilename = normalizeMarkdownFilename(localStorage.getItem(FILENAME_KEY) || t('filenameDefault'));
      const theme = localStorage.getItem(THEME_KEY) || 'light';
      document.body.setAttribute('data-theme', theme);

      if (typeof mermaid !== 'undefined') {
        mermaid.initialize({
          startOnLoad: false,
          theme: theme === 'dark' ? 'dark' : 'default'
        });
      }

      const savedRatio = localStorage.getItem(RATIO_KEY);
      if (savedRatio !== null) {
        const parsed = parseFloat(savedRatio);
        if (!isNaN(parsed)) editorRatio = parsed;
      }
      outlineVisible = localStorage.getItem(OUTLINE_VISIBLE_KEY) !== 'false';
      const savedOutlineWidth = parseInt(localStorage.getItem(OUTLINE_WIDTH_KEY), 10);
      if (!isNaN(savedOutlineWidth)) outlineWidth = Math.max(160, Math.min(480, savedOutlineWidth));
      editorCollapsed = localStorage.getItem(EDITOR_COLLAPSED_KEY) === 'true';
      readingMode = localStorage.getItem(READING_MODE_KEY) === 'true';
      try {
        const savedPosition = JSON.parse(localStorage.getItem(READING_OUTLINE_POS_KEY));
        if (savedPosition && Number.isFinite(savedPosition.left) && Number.isFinite(savedPosition.top)) {
          readingOutlinePosition = savedPosition;
        }
      } catch (_) { readingOutlinePosition = null; }
      updatePreview();
      updateCount();
      applyPaneStates();
      applyReadingMode();
      renderOutline();

      // 初始化历史记录
      historyStack = [createHistorySnapshot()];
      historyIndex = 0;
      lastHistoryText = editor.value;

      // Editor and outline each restore their saved fold state.

      applyLanguage();
      applyToolbarOverflow();
      if (!localStorage.getItem(sessionKey)) {
        if (saved === null) restoreLargeBrowserBackupIfNeeded();
      }
    }

    // Image compare links BEGIN
    // Passive visual layer: no modifications to Markdown or preview content.
    const imageLinkOverlay = document.getElementById('image-link-overlay');
    let imageLinkFrame = 0;
    let imageLinkLayout = { value: null, width: -1, rows: [] };
    let imageLinkPairs = { body: null, rows: null, pairs: [] };
    const SVG_NS = 'http://www.w3.org/2000/svg';

    function findImageSourceRows(text) {
      const rows = [];
      const lines = text.split('\n');
      let offset = 0, fence = '';
      for (const line of lines) {
        const boundary = line.trimStart().match(/^(\x60{3,}|~{3,})/);
        if (boundary) {
          if (!fence) fence = boundary[1];
          else if (boundary[1][0] === fence[0] &&
                   boundary[1].length >= fence.length) fence = '';
        } else if (!fence) {
          const re = /!\[[^\]\n]*\]\(([^)\n]+)\)/g;
          let found;
          while ((found = re.exec(line))) {
            const source = found[1].trim().match(/^(?:<([^>]+)>|([^\s]+))/);
            if (!source) continue;
            rows.push({ start:offset, end:offset+line.length,
              source:source[1] || source[2] });
          }
        }
        offset += line.length+1;
      }
      return rows;
    }

    function measureImageSourceRows() {
      if (imageLinkLayout.value === editor.value &&
          imageLinkLayout.width === editor.clientWidth) {
        return imageLinkLayout.rows;
      }
      const rawRows = findImageSourceRows(editor.value);
      if (!rawRows.length || !editor.clientWidth) {
        imageLinkLayout = {value:editor.value, width:editor.clientWidth, rows:[]};
        return [];
      }
      const css = getComputedStyle(editor);
      const mirror = document.createElement('div');
      ['fontFamily','fontSize','fontWeight','fontStyle','lineHeight',
       'letterSpacing','wordSpacing','tabSize','padding','textAlign',
       'textIndent','direction','whiteSpace','wordBreak','overflowWrap']
        .forEach(p => { mirror.style[p] = css[p]; });
      mirror.style.boxSizing = 'border-box';
      mirror.style.width = editor.clientWidth + 'px';
      mirror.style.border = '0';
      mirror.style.position = 'absolute';
      mirror.style.left = '-99999px';
      mirror.style.top = '0';
      mirror.style.visibility = 'hidden';
      mirror.style.pointerEvents = 'none';
      mirror.style.height = 'auto';
      const spans = [];
      let cursor = 0;
      for (const row of rawRows) {
        if (row.start < cursor) {
          const previous = spans[spans.length - 1];
          spans.push({ ...row, first:previous.first, last:previous.last });
          continue;
        }
        mirror.appendChild(document.createTextNode(editor.value.slice(cursor,row.start)));
        const first = document.createElement('span');
        first.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:top;';
        mirror.appendChild(first);
        mirror.appendChild(document.createTextNode(editor.value.slice(row.start,row.end)));
        const last = document.createElement('span');
        last.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:top;';
        mirror.appendChild(last);
        spans.push({ ...row, first, last });
        cursor = row.end;
      }
      mirror.appendChild(document.createTextNode(editor.value.slice(cursor)));
      editor.parentElement.appendChild(mirror);
      const baseTop = mirror.getBoundingClientRect().top;
      const lineHeight = parseFloat(css.lineHeight) || 28;
      const rows = spans.map(item => {
        const startY = item.first.getBoundingClientRect().top - baseTop;
        const endY = item.last.getBoundingClientRect().top - baseTop + lineHeight;
        return { start:item.start, end:item.end, source:item.source,
          startY, endY:Math.max(startY+lineHeight,endY) };
      });
      mirror.remove();
      imageLinkLayout = {value:editor.value,width:editor.clientWidth,rows};
      return rows;
    }

    function imageSourcesMatch(source, rendered) {
      if (source === rendered) return true;

      // Preview Markdown replaces embedded Base64 destinations with Blob URLs.
      // Match through the existing one-way cache instead of comparing (or
      // recreating) megabyte-sized data URLs on every connector refresh.
      if (source.startsWith('data:')) {
        return imageBlobUrlByData.get(source) === rendered;
      }
      if (rendered.startsWith('data:') || rendered.startsWith('blob:')) return false;

      try {
        return new URL(source, document.baseURI).href ===
          new URL(rendered, document.baseURI).href;
      } catch (_) {
        return false;
      }
    }

    function pairedImageLinks() {
      const rows = measureImageSourceRows();
      const body = preview.querySelector('.markdown-body');
      if (!body || !rows.length) return [];
      // Base64 data URLs can be megabytes. Match them once per content render
      // or textarea reflow, not repeatedly for every scroll animation frame.
      if (imageLinkPairs.body === body && imageLinkPairs.rows === rows)
        return imageLinkPairs.pairs;
      const images = Array.from(body.querySelectorAll('img'));
      const pairs = [];
      let searchFrom = 0;
      for (const item of rows) {
        const expected = expandImageData(item.source);
        for (let index = searchFrom; index < images.length; index++) {
          if (imageSourcesMatch(expected, images[index].getAttribute('src') || '')) {
            pairs.push({ item, image: images[index] });
            searchFrom = index + 1;
            break;
          }
        }
      }
      imageLinkPairs = { body, rows, pairs };
      return pairs;
    }

    function imageLinkSvgElement(name, attributes) {
      const shape = document.createElementNS(SVG_NS,name);
      for (const [key,value] of Object.entries(attributes)) {
        shape.setAttribute(key,String(value));
      }
      return shape;
    }

    function drawImageConnections() {
      if (!imageLinkOverlay) return;
      imageLinkOverlay.replaceChildren();
      if (readingMode || editorCollapsed || !imageDataCollapsed ||
          (window.matchMedia && window.matchMedia('(max-width: 768px)').matches)) return;
      const pairs = pairedImageLinks();
      if (!pairs.length) return;
      const main = document.querySelector('.main').getBoundingClientRect();
      const edit = editor.getBoundingClientRect();
      const rendered = preview.getBoundingClientRect();
      if (edit.width < 100 || rendered.width < 100 ||
          rendered.left <= edit.right) return;
      imageLinkOverlay.setAttribute('viewBox','0 0 '+main.width+' '+main.height);
      const css = getComputedStyle(editor);
      const leftPadding = parseFloat(css.paddingLeft) || 0;
      const rightPadding = parseFloat(css.paddingRight) || 0;
      const editTop = edit.top-main.top, editBottom = edit.bottom-main.top;
      const previewTop = rendered.top-main.top;
      const previewBottom = rendered.bottom-main.top;
      for (const {item,image} of pairs) {
        const imageBounds = image.getBoundingClientRect();
        const sy1 = Math.max(editTop, editTop+item.startY-editor.scrollTop);
        const sy2 = Math.min(editBottom, editTop+item.endY-editor.scrollTop);
        const iy1 = Math.max(previewTop,imageBounds.top-main.top);
        const iy2 = Math.min(previewBottom,imageBounds.bottom-main.top);
        if (sy2 <= sy1 || iy2 <= iy1) continue;
        const x1 = edit.right-main.left-3;
        const x2 = imageBounds.left-main.left-3;
        if (x2 <= x1+6) continue;
        const mid = (x1+x2)/2;
        const sourceX = edit.left-main.left+leftPadding;
        const sourceWidth = Math.max(0,edit.width-leftPadding-rightPadding);
        imageLinkOverlay.appendChild(imageLinkSvgElement('rect',{
          x:sourceX,y:sy1,width:sourceWidth,height:sy2-sy1,
          rx:4,fill:'rgba(54, 175, 102, 0.13)'
        }));
        const d = 'M '+x1+' '+sy1+
          ' C '+mid+' '+sy1+' '+mid+' '+iy1+' '+x2+' '+iy1+
          ' L '+x2+' '+iy2+
          ' C '+mid+' '+iy2+' '+mid+' '+sy2+' '+x1+' '+sy2+' Z';
        imageLinkOverlay.appendChild(imageLinkSvgElement('path',{
          d,fill:'rgba(57, 169, 97, 0.15)',
          stroke:'rgba(52, 164, 91, 0.45)','stroke-width':'1'
        }));
        const imageX = imageBounds.left-main.left;
        const imageRight = Math.min(rendered.right-main.left,imageBounds.right-main.left);
        imageLinkOverlay.appendChild(imageLinkSvgElement('rect',{
          x:imageX,y:iy1,width:Math.max(0,imageRight-imageX),
          height:iy2-iy1,rx:3,fill:'none',
          stroke:'rgba(47, 156, 86, 0.67)','stroke-width':'2'
        }));
      }
    }

    function scheduleImageConnections() {
      if (imageLinkFrame) return;
      imageLinkFrame = requestAnimationFrame(() => {
        imageLinkFrame = 0;
        drawImageConnections();
      });
    }

    const imageLinkResizeObserver = typeof ResizeObserver === 'undefined'
      ? null : new ResizeObserver(scheduleImageConnections);
    if (imageLinkResizeObserver) {
      imageLinkResizeObserver.observe(editor);
      imageLinkResizeObserver.observe(preview);
    }
    let observedImageBody = null;
    function observeImageBody() {
      if (!imageLinkResizeObserver) return;
      if (observedImageBody) imageLinkResizeObserver.unobserve(observedImageBody);
      observedImageBody = preview.querySelector('.markdown-body');
      if (observedImageBody) imageLinkResizeObserver.observe(observedImageBody);
    }
    editor.addEventListener('scroll',scheduleImageConnections,{passive:true});
    preview.addEventListener('scroll',scheduleImageConnections,{passive:true});
    preview.addEventListener('load',event => {
      if (event.target && event.target.tagName === 'IMG') scheduleImageConnections();
    },true);
    window.addEventListener('resize',scheduleImageConnections);
    // Image compare links END

    // 渲染预览
    // Parse into an inert fragment first. Preserve unchanged top-level nodes,
    // including the common prefix and suffix when lines are inserted.
    function patchPreview(html) {
      imageLinkPairs = {body:null,rows:null,pairs:[]};
      const template = document.createElement('template');
      template.innerHTML = html;
      const fragment = template.content;
      fragment.querySelectorAll('script,iframe,object,embed,base,meta,link,style,form,template').forEach(el=>el.remove());
      for (const el of fragment.querySelectorAll('*')) {
        for (const attr of [...el.attributes]) {
          if (/^on/i.test(attr.name) || /^(srcdoc|id|name|is)$/i.test(attr.name) ||
              /^(javascript|vbscript):/i.test(attr.value.replace(/[\s\u0000]+/g,''))) el.removeAttribute(attr.name);
        }
      }
      const body = preview.querySelector('.markdown-body');
      if (!body) {
        const wrapper = document.createElement('div');
        wrapper.className = 'markdown-body';
        wrapper.append(fragment);
        preview.replaceChildren(wrapper);
        return;
      }
      let start = body.firstChild, end = body.lastChild;
      while (start && start.isEqualNode(fragment.firstChild)) {
        fragment.firstChild.remove();
        start = start.nextSibling;
      }
      let before = null;
      while (start && end && end.isEqualNode(fragment.lastChild)) {
        fragment.lastChild.remove();
        before = end;
        if (start === end) break;
        end = end.previousSibling;
      }
      while (start && start !== before) {
        const next = start.nextSibling;
        start.remove();
        start = next;
      }
      body.insertBefore(fragment,before);
    }

    function updatePreview() {
      let text = getPreviewMarkdown();
      updateBase64Status();
      let placeholders = [];

      if (typeof renderMathInElement !== 'undefined') {
        const protectedMath = protectMath(text);
        text = protectedMath.text;
        placeholders = protectedMath.placeholders;
      }

      let html = '';
      if (typeof marked !== 'undefined') {
        html = marked.parse(text);
      } else {
        html = '<pre style="white-space:pre-wrap">' + escapeHtml(text) + '</pre>';
      }

      if (placeholders.length) {
        html = restoreMath(html, placeholders);
      }

      if (preview.querySelector('[data-selection-edges]')) clearPreviewColumns();
      patchPreview(html);
      globalThis.folderEditor?.observeImages();
      if (previewBodyObserver) {
        previewBodyObserver.disconnect();
        previewBodyObserver.observe(preview);
        previewBodyObserver.observe(preview.querySelector('.markdown-body'));
      }
      // The existing Marked renderer supplies language-* classes for fenced code.
      // Annotate only the preview; unlabelled blocks keep an empty top-right.
      preview.querySelectorAll('pre > code[class*="language-"]').forEach(code => {
        const languageClass = Array.from(code.classList).find(name => name.startsWith('language-'));
        if (languageClass && languageClass.length > 9) {
          code.parentElement.dataset.language = languageClass.slice(9);
        }
      });
      styleTaskLists();

      if (typeof renderMathInElement !== 'undefined') {
        renderMathInElement(preview, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false }
          ],
          throwOnError: false
        });
      }

      renderMermaidBlocks();
      renderOutline();
      updatePreviewProgress();
      observeImageBody();
      scheduleImageConnections();
    }

    function protectMath(text) {
      const placeholders = [];
      let counter = 0;

      const parts = text.split(/(```[\s\S]*?```|`[^`\n]*`)/g);
      const out = parts.map(part => {
        if (part.startsWith('```') || part.startsWith('`')) return part;

        part = part.replace(/\$\$[\s\S]*?\$\$/g, m => store(m));
        part = part.replace(/(^|[^\\])\$([^$\n]+?)\$/g, (m, p1) => p1 + store(m.slice(p1.length)));

        return part;
      }).join('');

      return { text: out, placeholders };

      function store(match) {
        const key = '<!--MATH' + counter++ + '-->';
        placeholders.push({ key, value: match });
        return key;
      }
    }

    function restoreMath(html, placeholders) {
      placeholders.forEach(({ key, value }) => {
        html = html.split(key).join(value);
      });
      return html;
    }

    function styleTaskLists() {
      preview.querySelectorAll('input[type="checkbox"]').forEach(cb => {
        const li = cb.closest('li');
        if (!li) return;
        li.classList.add('task-item');
        const ul = li.closest('ul, ol');
        if (ul && ul.tagName === 'UL') ul.classList.add('task-list');
      });
    }

    function escapeHtml(text) {
      const div = document.createElement('div');
      div.textContent = text;
      return div.innerHTML;
    }

    // Count rendered HTML plus SVG text labels rendered by Mermaid.
    function updateCount() {
      let text = preview.innerText || '';
      if (typeof marked === 'undefined') text = text.replace(/!\[[^\]]*\]\([^\n)]*\)/g, '');
      (preview.querySelectorAll ? preview.querySelectorAll('.mermaid') : []).forEach(container => {
        const sourceText = container.innerText || '';
        if (sourceText) text = text.replace(sourceText, '');
        const svg = container.querySelector('svg');
        if (svg) svg.querySelectorAll('text, foreignObject').forEach(node => {
          text += ' ' + (node.textContent || '');
        });
      });
      const count = (text.match(/[A-Za-z]+|[^A-Za-z\s]/gu) || []).length;
      wordCount.textContent = t('wordCount', count);
    }

    // Built-in IndexedDB extends browser recovery to large Base64 Markdown.
    // This cache is independent from the authorized file on disk.
    function openMarkdownBackupDatabase() {
      return new Promise((resolve, reject) => {
        if (typeof indexedDB === 'undefined') {
          reject(new Error('IndexedDB is unavailable')); return;
        }
        let req;
        try { req = indexedDB.open(BACKUP_DB_NAME, 1); }
        catch (error) { reject(error); return; }
        req.onupgradeneeded = () => {
          if (!req.result.objectStoreNames.contains(BACKUP_STORE))
            req.result.createObjectStore(BACKUP_STORE);
        };
        req.onerror = () => reject(req.error || new Error('Cannot open IndexedDB'));
        req.onsuccess = () => resolve(req.result);
      });
    }

    async function writeMarkdownBackupToIndexedDB(snapshot) {
      const db = await openMarkdownBackupDatabase();
      return new Promise((resolve, reject) => {
        let transaction;
        try {
          transaction = db.transaction(BACKUP_STORE, 'readwrite');
          transaction.objectStore(BACKUP_STORE).put(snapshot, BACKUP_KEY);
        } catch (error) { db.close(); reject(error); return; }
        transaction.oncomplete = () => { db.close(); resolve(); };
        transaction.onerror = () => {
          db.close(); reject(transaction.error || new Error('IndexedDB write failed'));
        };
        transaction.onabort = () => {
          db.close(); reject(transaction.error || new Error('IndexedDB transaction aborted'));
        };
      });
    }

    async function readMarkdownBackupFromIndexedDB() {
      const db = await openMarkdownBackupDatabase();
      return new Promise((resolve, reject) => {
        let request;
        try {
          request = db.transaction(BACKUP_STORE, 'readonly')
            .objectStore(BACKUP_STORE).get(BACKUP_KEY);
        } catch (error) { db.close(); reject(error); return; }
        request.onsuccess = () => { db.close(); resolve(request.result || null); };
        request.onerror = () => {
          db.close(); reject(request.error || new Error('Cannot read IndexedDB backup'));
        };
      });
    }

    function downloadBlob(blob, name) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    function browserBackupFailed() {
      if (browserBackupWarningShown) return;
      browserBackupWarningShown = true;
      showToast(t('toastBrowserBackupFailed'));
    }

    function persistBrowserBackup() {
      if (globalThis.folderEditor?.usesStore()) return folderEditor.backup();
      const snapshot = { markdown:getMarkdown(), filename:committedFilename };
      const revision = ++browserBackupRevision;
      if (snapshot.markdown.length <= MAX_LOCAL_BACKUP_CHARS) {
        try {
          localStorage.setItem(FILENAME_KEY, snapshot.filename);
          localStorage.setItem(STORAGE_KEY, snapshot.markdown);
          browserBackupWarningShown = false;
          showSaveHint();
          return Promise.resolve(true);
        } catch (_) {
          // QuotaExceededError, blocked storage, or a small remaining quota.
        }
      }
      // Queue large saves to preserve edit order and avoid stale async writes.
      browserBackupQueue = browserBackupQueue.catch(() => {}).then(async () => {
        await writeMarkdownBackupToIndexedDB(snapshot);
        if (revision === browserBackupRevision) {
          try {
            // Only after the new IndexedDB record is committed can the old
            // localStorage copy be cleared to avoid restoring stale content.
            localStorage.removeItem(STORAGE_KEY);
            localStorage.setItem(FILENAME_KEY, snapshot.filename);
          } catch (_) {}
          browserBackupWarningShown = false;
          showSaveHint();
        }
        return true;
      }).catch(() => {
        if (revision === browserBackupRevision) browserBackupFailed();
        return false;
      });
      return browserBackupQueue;
    }

    function restoreLargeBrowserBackupIfNeeded() {
      const revision = documentEditRevision;
      void readMarkdownBackupFromIndexedDB().then(saved => {
        if (!saved || typeof saved.markdown !== 'string' ||
            documentEditRevision !== revision ) return;
        setMarkdown(saved.markdown);
        committedFilename = normalizeMarkdownFilename(saved.filename || committedFilename);
        globalThis.folderEditor?.changed();
        globalThis.folderEditor?.refreshTitle();
        syncDocumentTitle();
        updatePreview();
        updateCount();
        historyStack = [createHistorySnapshot()];
        historyIndex = 0;
        lastHistoryText = editor.value;
      }).catch(() => {
        // Optional storage can be unavailable in file:// or private contexts.
      });
    }

    // Autosave is a browser recovery cache, not an implicit disk write.
    let saveTimer;
    function autoSave() {
      globalThis.folderEditor?.changed();
      ++documentEditRevision;
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => { void persistBrowserBackup(); }, 500);
    }

    function showSaveHint() {
      saveHint.textContent = '✓ ' + t('saved');
      saveHint.classList.add('show');
      setTimeout(() => saveHint.classList.remove('show'), 1500);
    }

    function saveToLocal() {
      ++documentEditRevision;
      void persistBrowserBackup().then(ok => {
        if (ok) showToast(t('toastSaved'));
      });
    }

let selected=false, attempted=false
async function selectFolder(){
 if(attempted)return showToast(t('downloadOnly'))
 try{await post('select'); selected=true; showToast(t('hostReady'))}
 catch(error){if(error.message!=='CANCEL')showToast(t('folderDenied'))}
}
async function saveMarkdown(){
 if(!selected||attempted)return exportFile()
 const text=getMarkdown()
 if(!text)return exportFile()
 attempted=true
 try{
 const actual=await post('create',text)
 if(text!==actual)throw Error('VERIFY')
 showToast(t('hostSaved'))
 }catch{exportFile();showToast(t('hostError'))}
}
    // 显式导出副本仍使用下载，和默认覆盖保存分开。
    function exportFile() {
      const blob = new Blob([getMarkdown()], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const name = committedFilename;
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(t('toastExported'));
    }

    // Word .doc is HTML-in-DOC. Word often ignores max-width:100% and
    // height:auto, so the *printable page text width* must be explicit.
    // A4 width 21cm, with 2.54cm left and right margins -> 15.92cm.
    // Do NOT impose a fixed max-height: preserve the original aspect ratio.
    function wordPageImageSize(originalWidth, originalHeight) {
      if (!Number.isFinite(originalWidth) || !Number.isFinite(originalHeight) ||
          originalWidth <= 0 || originalHeight <= 0) return null;
      const pageWidthCm = 21;
      const marginCm = 2.54;
      const contentWidthCm = pageWidthCm - 2 * marginCm;
      const contentHeightCm = contentWidthCm * originalHeight / originalWidth;
      return {
        widthCm: contentWidthCm.toFixed(2),
        heightCm: contentHeightCm.toFixed(4),
        widthPx: Math.round(contentWidthCm / 2.54 * 96),
        heightPx: Math.max(1, Math.round(contentHeightCm / 2.54 * 96))
      };
    }

    async function fitDocImagesToTextWidth(bodyHtml) {
      const doc = new DOMParser().parseFromString(bodyHtml, 'text/html');
      const images = Array.from(doc.body.querySelectorAll('img'));
      await Promise.all(images.map(async img => {
        const src = img.getAttribute('src') || '';
        const original = await new Promise(resolve => {
          const probe = new Image();
          let finished = false;
          const complete = value => {
            if (finished) return;
            finished = true;
            clearTimeout(timeout);
            probe.onload = probe.onerror = null;
            resolve(value);
          };
          const timeout = setTimeout(() => complete(null), 3000);
          probe.onload = () => complete({
            width: probe.naturalWidth, height: probe.naturalHeight
          });
          probe.onerror = () => complete(null);
          probe.src = src;
        });
        // For an unavailable remote image, try explicit HTML attributes.
        const width = original?.width || Number(img.getAttribute('width')) || 0;
        const height = original?.height || Number(img.getAttribute('height')) || 0;
        const size = wordPageImageSize(width, height);
        // Force an actual physical width (not a CSS percentage), aligned with
        // Word's page text edges. No portrait-height cap or width cropping.
        img.style.setProperty('width', (size?.widthCm || '15.92') + 'cm', 'important');
        img.style.setProperty('max-width', 'none', 'important');
        img.style.setProperty('max-height', 'none', 'important');
        img.style.setProperty('display', 'block');
        img.style.setProperty('margin-left', '0');
        img.style.setProperty('margin-right', '0');
        img.setAttribute('width', String(size?.widthPx || Math.round(15.92 / 2.54 * 96)));
        if (size) {
          img.style.setProperty('height', size.heightCm + 'cm', 'important');
          img.setAttribute('height', String(size.heightPx));
        } else {
          img.style.setProperty('height', 'auto', 'important');
          img.removeAttribute('height');
        }
      }));
      return doc.body.innerHTML;
    }

    // 导出 Word：优先使用最近目录中的原生保存选择器。
    async function exportWord() {
      let name = committedFilename;
      if (!name) name = '未命名文档.md';
      name = name.replace(/\.md$/i, '').replace(/\.markdown$/i, '') + '.doc';
      const md = getMarkdown();
      let bodyHtml;
      if (typeof marked !== 'undefined') {
        bodyHtml = marked.parse(md);
      } else {
        bodyHtml = '<pre style="white-space:pre-wrap">' + escapeHtml(md) + '</pre>';
      }

      bodyHtml = await fitDocImagesToTextWidth(bodyHtml);

const fullHtml=await exportDocument('word',escapeHtml(name.slice(0,-4)),bodyHtml,currentLang)
      const blob = new Blob([fullHtml], { type: 'application/msword;charset=utf-8' });
        downloadBlob(blob, name);
      showToast(t('toastWordExported'));
    }

    async function exportHTML() {
      let name = committedFilename;
      if (!name) name = '未命名文档.md';
      name = name.replace(/\.md$/i, '').replace(/\.markdown$/i, '') + '.html';
      const md = getMarkdown();
      let bodyHtml;
      if (typeof marked !== 'undefined') {
        bodyHtml = marked.parse(md);
      } else {
        bodyHtml = '<pre style="white-space:pre-wrap">' + escapeHtml(md) + '</pre>';
      }

const fullHtml=await exportDocument('html',escapeHtml(name.slice(0,-5)),bodyHtml,currentLang)
      const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
        downloadBlob(blob, name);
      showToast(t('toastHtmlExported'));
    }

    function exportPDF() {
      showToast(t('toastChoosePdf'));
      setTimeout(() => window.print(), 500);
    }

    function toggleExportMenu() {
      document.getElementById('export-menu').classList.toggle('show');
    }

    function closeExportMenu() {
      document.getElementById('export-menu').classList.remove('show');
    }

    // 导出图片
    let currentImageRatio = '9:16';
    let currentImageDataUrl = '';

    const RATIO_PRESETS = {
      '9:16':  { width: 1080, height: 1920 },
      '4:5':   { width: 1080, height: 1350 },
      '3:4':   { width: 1080, height: 1440 },
      '1:1':   { width: 1080, height: 1080 },
      '16:9':  { width: 1920, height: 1080 }
    };

    const IMAGE_PLACEHOLDER = 'data:image/svg+xml;base64,' + btoa(
      '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80">' +
      '<rect width="120" height="80" fill="#e9ecef"/>' +
      '<text x="60" y="44" text-anchor="middle" font-size="12" fill="#6c757d">Image unavailable</text>' +
      '</svg>'
    );

    function openExportImageModal() {
      globalThis.folderEditor?.materialize();
      const el = document.getElementById('export-image-modal');
      el.style.display = 'flex';
      void el.offsetWidth;
      el.classList.add('show');
      document.getElementById('image-crop-fit').checked = false;
      selectImageRatio(currentImageRatio);
    }

    function closeExportImageModal() {
      const el = document.getElementById('export-image-modal');
      el.classList.remove('show');
      setTimeout(() => { if (!el.classList.contains('show')) el.style.display = 'none'; }, 200);
    }

    function selectImageRatio(ratio) {
      currentImageRatio = ratio;
      document.querySelectorAll('.ratio-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.ratio === ratio);
      });
      renderExportImagePreview();
    }

    function prepareExportImages(root) {
      const imgs = root.querySelectorAll('img');
      return Promise.all(Array.from(imgs).map(img => new Promise(resolve => {
        if (!img.src || img.src.startsWith('data:')) {
          resolve();
          return;
        }
        const test = new Image();
        test.crossOrigin = 'anonymous';
        test.onload = () => {
          img.crossOrigin = 'anonymous';
          img.src = test.src;
          resolve();
        };
        test.onerror = () => {
          img.src = IMAGE_PLACEHOLDER;
          resolve();
        };
        const sep = img.src.includes('?') ? '&' : '?';
        test.src = img.src + sep + '_cors=' + Date.now();
      })));
    }

    async function renderExportImagePreview() {
      if (typeof domtoimage === 'undefined') {
        showToast(t('toastImageLibMissing'));
        return;
      }

      const preset = RATIO_PRESETS[currentImageRatio];
      const stage = document.getElementById('export-image-stage');
      const container = document.getElementById('export-image-content');

      container.innerHTML = '';
      const clone = document.createElement('div');
      clone.className = 'preview-content';
      clone.innerHTML = preview.innerHTML;
      clone.style.width = preset.width + 'px';
      clone.style.padding = Math.round(preset.width * 0.04) + 'px ' + Math.round(preset.width * 0.045) + 'px';
      clone.style.fontSize = Math.round(preset.width / 36) + 'px';
      clone.style.lineHeight = '1.7';
      clone.style.boxSizing = 'border-box';
      clone.style.background = 'var(--panel-bg)';
      clone.style.color = 'var(--text)';
      clone.style.overflow = 'visible';
      clone.style.maxWidth = 'none';
      clone.style.margin = '0';
      container.appendChild(clone);

      const markdownBody = clone.querySelector('.markdown-body');
      if (markdownBody) {
        markdownBody.style.maxWidth = 'none';
        markdownBody.style.width = '100%';
        markdownBody.style.margin = '0';
      }

      stage.style.width = preset.width + 'px';
      stage.style.height = 'auto';

      await prepareExportImages(clone);

      const cropFit = document.getElementById('image-crop-fit').checked;
      const targetHeight = preset.height;
      const naturalHeight = clone.scrollHeight;

      let captureHeight;
      if (naturalHeight < targetHeight) {
        clone.style.minHeight = targetHeight + 'px';
        clone.style.height = targetHeight + 'px';
        captureHeight = targetHeight;
      } else if (cropFit) {
        clone.style.height = targetHeight + 'px';
        clone.style.overflow = 'hidden';
        captureHeight = targetHeight;
      } else {
        clone.style.height = 'auto';
        clone.style.overflow = 'visible';
        captureHeight = naturalHeight;
      }

      stage.style.height = captureHeight + 'px';

      try {
        const dataUrl = await domtoimage.toPng(clone, {
          width: preset.width,
          height: captureHeight,
          bgcolor: getComputedStyle(clone).backgroundColor || '#ffffff',
          cacheBust: true,
          imagePlaceholder: IMAGE_PLACEHOLDER
        });
        currentImageDataUrl = dataUrl;
        const previewImg = document.getElementById('export-image-preview');
        previewImg.src = dataUrl;
        previewImg.style.display = 'block';
        showToast(t('toastPreviewGenerated'));
      } catch (err) {
        console.error(err);
        showToast(t('toastImageGenFailed', err.message));
      } finally {
        clone.style.height = '';
        clone.style.minHeight = '';
        clone.style.overflow = '';
      }
    }

    async function downloadExportImage() {
      if (!currentImageDataUrl) {
        showToast(t('toastGeneratePreviewFirst'));
        return;
      }
      let name = committedFilename;
      if (!name) name = '未命名文档.md';
      name = name.replace(/\.(md|markdown|txt|html|doc)$/i, '') + '.png';

      const parts = currentImageDataUrl.split(',');
      const binary = atob(parts[1] || '');
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const blob = new Blob([bytes], { type: 'image/png' });
        downloadBlob(blob, name);
      showToast(t('toastImageDownloaded'));
    }

    // 加载文件内容到编辑器（文件输入与拖放共用）
    function loadFile(file, handle = null) {
      if (!/\.(md|markdown)$/i.test(file.name)) return showToast(t('toastDropUnsupported'));
      const reader = new FileReader();
      reader.onload = (e) => {
        setMarkdown(e.target.result);
        clearTimeout(historyTimer);
        historyTimer = null;
        historyStack = [createHistorySnapshot()];
        historyIndex = 0;
        lastHistoryText = editor.value;
        const name = file.name;
        setDocumentImportTime(true);
        committedFilename = name;
        globalThis.folderEditor?.changed();
        globalThis.folderEditor?.refreshTitle();
        syncDocumentTitle();
        updatePreview();
        updateCount();
        saveToLocal();
        showToast(t('toastFileImported'));
      };
      reader.readAsText(file);
    }
function handleImportClick(){} // The label activates the file input.
    function importFile(input) {
      const file = input.files[0];
      if (file) loadFile(file);
      input.value = '';
    }

    // Theme button shows the action that will be taken, not the current mode.
    function updateThemeButton() {
      const dark = document.body.getAttribute('data-theme') === 'dark';
      const label = t(dark ? 'themeLight' : 'themeDark');
      [['theme-toggle', 'theme-label'], ['reading-theme-toggle', 'reading-theme-label']].forEach(([id, labelId]) => {
        const button = document.getElementById(id);
        button.querySelector('#' + labelId).textContent = label;
        button.querySelector('use').setAttribute('href', dark ? '#icon-sun' : '#icon-moon');
        button.title = label;
        button.setAttribute('aria-label', label);
      });
    }

    // 切换主题
    function toggleTheme() {
      const current = document.body.getAttribute('data-theme');
      const next = current === 'dark' ? 'light' : 'dark';
      document.body.setAttribute('data-theme', next);
      updateThemeButton();
      localStorage.setItem(THEME_KEY, next);
      if (typeof mermaid !== 'undefined') {
        mermaid.initialize({
          startOnLoad: false,
          theme: next === 'dark' ? 'dark' : 'default'
        });
      }
      updatePreview();
    }

    // 历史记录保存折叠文本的增量差异；图片 payload 只保留资源引用。
    function pushHistory() {
      clearTimeout(historyTimer);
      historyTimer = null;
      recordHistory();
    }

    function snapshotHistoryImageData() {
      const images = new Map();
      for (const match of editor.value.matchAll(IMAGE_MARKER_RE)) {
        const dataUrl = imageDataMap.get(match[0]);
        if (dataUrl) images.set(match[0], dataUrl);
      }
      return images;
    }

    function createHistorySnapshot() {
      return {
        type: 'snapshot',
        text: editor.value,
        imageData: snapshotHistoryImageData()
      };
    }

    function createHistoryPatch(before, after) {
      let start = 0;
      const sharedLength = Math.min(before.length, after.length);
      while (start < sharedLength &&
             before.charCodeAt(start) === after.charCodeAt(start)) start++;

      let beforeEnd = before.length;
      let afterEnd = after.length;
      while (beforeEnd > start && afterEnd > start &&
             before.charCodeAt(beforeEnd - 1) === after.charCodeAt(afterEnd - 1)) {
        beforeEnd--;
        afterEnd--;
      }

      return {
        type: 'patch',
        start,
        removed: before.slice(start, beforeEnd),
        inserted: after.slice(start, afterEnd),
        imageData: snapshotHistoryImageData()
      };
    }

    function applyHistoryPatch(text, patch, forward) {
      const removed = forward ? patch.removed : patch.inserted;
      const inserted = forward ? patch.inserted : patch.removed;
      return text.slice(0, patch.start) + inserted +
        text.slice(patch.start + removed.length);
    }

    function restoreHistoryImageData(state) {
      imageDataMap.clear();
      if (!state || !state.imageData) return;
      for (const [marker, dataUrl] of state.imageData) {
        imageDataMap.set(marker, dataUrl);
      }
    }

    function recordHistory() {
      const text = editor.value;
      if (text === lastHistoryText) return;
      if (typeof lastHistoryText !== 'string' || !historyStack.length || historyIndex < 0) {
        historyStack = [createHistorySnapshot()];
        historyIndex = 0;
        lastHistoryText = text;
        return;
      }

      historyStack = historyStack.slice(0, historyIndex + 1);
      historyStack.push(createHistoryPatch(lastHistoryText, text));

      // Keep one base snapshot plus at most MAX_HISTORY small patches.
      // Fold the oldest patch into the base when the history limit is reached.
      if (historyStack.length > MAX_HISTORY + 1) {
        const oldestPatch = historyStack[1];
        const base = historyStack[0];
        historyStack[0] = {
          type: 'snapshot',
          text: applyHistoryPatch(base.text, oldestPatch, true),
          imageData: new Map(oldestPatch.imageData)
        };
        historyStack.splice(1, 1);
      }

      historyIndex = historyStack.length - 1;
      lastHistoryText = text;
    }

    function flushHistoryBeforeTraversal() {
      if (historyTimer !== null) {
        clearTimeout(historyTimer);
        historyTimer = null;
      }
      recordHistory();
    }

    function undo() {
      flushHistoryBeforeTraversal();
      if (historyIndex <= 0) return;
      const patch = historyStack[historyIndex];
      if (!patch || patch.type !== 'patch') return;
      editor.value = applyHistoryPatch(editor.value, patch, false);
      historyIndex--;
      restoreHistoryImageData(historyStack[historyIndex]);
      lastHistoryText = editor.value;
      updatePreview();
      updateCount();
      autoSave();
      editor.focus();
      showToast(t('toastUndone'));
    }

    function redo() {
      flushHistoryBeforeTraversal();
      if (historyIndex >= historyStack.length - 1) return;
      const patch = historyStack[historyIndex + 1];
      if (!patch || patch.type !== 'patch') return;
      editor.value = applyHistoryPatch(editor.value, patch, true);
      historyIndex++;
      restoreHistoryImageData(historyStack[historyIndex]);
      lastHistoryText = editor.value;
      updatePreview();
      updateCount();
      autoSave();
      editor.focus();
      showToast(t('toastRedone'));
    }

    // 工具栏格式化
    function formatBold() {
      pushHistory();
      wrapSelection('**', '**');
    }
    function formatItalic() {
      pushHistory();
      wrapSelection('*', '*');
    }
    function formatUnderline() {
      pushHistory();
      wrapSelection('<u>', '</u>');
    }
    function formatStrikethrough() {
      pushHistory();
      wrapSelection('~~', '~~');
    }
    function formatSubscript() {
      pushHistory();
      wrapSelection('<sub>', '</sub>');
    }
    function formatSuperscript() {
      pushHistory();
      wrapSelection('<sup>', '</sup>');
    }
    function insertCodeRow() {
      pushHistory();
      wrapSelection('`', '`');
    }
    function insertCode() {
      pushHistory();
      const el = editor;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const text = el.value;
      const selected = text.slice(start, end);
      // A fenced block must start and end on separate lines.
      const before = start > 0 && text[start - 1] !== '\n' ? '\n' : '';
      const after = end < text.length && text[end] !== '\n' ? '\n' : '';
      const opening = '```code\n';
      const insert = before + opening + selected + (selected.endsWith('\n') ? '' : '\n') + '```' + after;
      el.setRangeText(insert, start, end, 'end');
      const bodyStart = start + before.length + opening.length;
      el.setSelectionRange(bodyStart, bodyStart + selected.length);
      updatePreview();
      updateCount();
      autoSave();
      el.focus();
    }
    function wrapSelection(before, after) {
      const el = editor;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const text = el.value;
      const selected = text.slice(start, end);
      el.setRangeText(before + selected + after, start, end, 'select');
      updatePreview();
      updateCount();
      autoSave();
      el.focus();
    }

    function formatQuote() {
      pushHistory();
      const el = editor;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const selected = el.value.slice(start, end) || t('quote');
      const quoted = '> ' + selected.replace(/\n/g, '\n> ');
      el.setRangeText(quoted, start, end, 'select');
      updatePreview();
      updateCount();
      autoSave();
      el.focus();
    }

    function formatUnorderedList() {
      prefixLines('- ');
    }
    function formatOrderedList() {
      prefixLines('1. ');
    }
    function formatTaskList() {
      prefixLines('- [ ] ');
    }

    function prefixLines(prefix) {
      pushHistory();
      const el = editor;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const before = el.value.slice(0, start);
      const selected = el.value.slice(start, end) || t('unordered');
      const after = el.value.slice(end);
      const firstLineStart = before.lastIndexOf('\n') + 1;
      const lines = selected.split('\n');
      const prefixed = lines.map(line => (line ? prefix + line : line)).join('\n');
      el.setRangeText(prefixed, firstLineStart, end, 'end');
      updatePreview();
      updateCount();
      autoSave();
      el.focus();
    }

    function insertHeading(level) {
      pushHistory();
      const el = editor;
      const start = el.selectionStart;
      const before = el.value.slice(0, start);
      const lineStart = before.lastIndexOf('\n') + 1;
      const lineEnd = el.value.indexOf('\n', lineStart);
      const end = lineEnd === -1 ? el.value.length : lineEnd;
      const currentLine = el.value.slice(lineStart, end);
      const newLine = '#'.repeat(level) + ' ' + currentLine.replace(/^#{0,6}\s*/, '');
      el.setRangeText(newLine, lineStart, end, 'end');
      updatePreview();
      updateCount();
      autoSave();
      el.focus();
    }

    function toggleHeadingMenu() {
      document.getElementById('heading-menu').classList.toggle('show');
    }
    function closeHeadingMenu() {
      document.getElementById('heading-menu').classList.remove('show');
    }

    let linkSelection = null;

    function openLinkModal() {
      // Keep the selection even when the dialog takes keyboard focus.
      linkSelection = { start: editor.selectionStart, end: editor.selectionEnd };
      const selected = editor.value.slice(linkSelection.start, linkSelection.end);
      document.getElementById('link-text-input').value = selected || t('link');
      document.getElementById('link-url-input').value = '';
      const dialog = document.getElementById('link-modal');
      dialog.style.display = 'flex';
      void dialog.offsetWidth;
      dialog.classList.add('show');
      document.getElementById('link-url-input').focus();
    }

    function closeLinkModal() {
      const dialog = document.getElementById('link-modal');
      dialog.classList.remove('show');
      setTimeout(() => { if (!dialog.classList.contains('show')) dialog.style.display = 'none'; }, 200);
      linkSelection = null;
    }

    function confirmLinkInsert() {
      const url = document.getElementById('link-url-input').value.trim();
      if (!url) {
        showToast(t('promptLinkUrl'));
        document.getElementById('link-url-input').focus();
        return;
      }
      const label = document.getElementById('link-text-input').value.trim() || t('link');
      const selection = linkSelection;
      if (!selection) return;
      pushHistory();
      // Escape Markdown link punctuation without changing the underlying URL.
      const safeLabel = label.replace(/\\/g, '\\\\').replace(/\]/g, '\\]');
      const safeUrl = url.replace(/\\/g, '\\\\').replace(/\)/g, '\\)');
      editor.setRangeText('[' + safeLabel + '](' + safeUrl + ')', selection.start, selection.end, 'end');
      updatePreview();
      updateCount();
      autoSave();
      closeLinkModal();
      editor.focus();
    }

    // Ctrl+K retains its existing handler while using the same modal as the toolbar.
    function insertLink() {
      openLinkModal();
    }

    function insertImageMarkdown(alt, url) {
      pushHistory();
      const safeAlt = String(alt).replace(/\]/g, '\\]');
      const el = editor;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      el.setRangeText('![' + (safeAlt || t('image')) + '](' + collapseImageData(url).text + ')', start, end, 'end');
      updatePreview();
      updateCount();
      autoSave();
      el.focus();
    }

    const TABLE_GRID_ROWS = 8;
    const TABLE_GRID_COLS = 8;

    function initTableGrid() {
      const grid = document.getElementById('table-grid');
      if (!grid || grid.children.length) return;
      grid.innerHTML = '';
      for (let r = 1; r <= TABLE_GRID_ROWS; r++) {
        for (let c = 1; c <= TABLE_GRID_COLS; c++) {
          const cell = document.createElement('div');
          cell.className = 'table-grid-cell';
          cell.dataset.row = r;
          cell.dataset.col = c;
          grid.appendChild(cell);
        }
      }
      grid.addEventListener('mouseover', (e) => {
        if (!e.target.classList.contains('table-grid-cell')) return;
        highlightTableCells(parseInt(e.target.dataset.row), parseInt(e.target.dataset.col));
      });
      grid.addEventListener('click', (e) => {
        if (!e.target.classList.contains('table-grid-cell')) return;
        const rows = parseInt(e.target.dataset.row);
        const cols = parseInt(e.target.dataset.col);
        insertTable(rows, cols);
        closeTableMenu();
      });
      grid.addEventListener('mouseleave', () => {
        highlightTableCells(0, 0);
      });
    }

    function highlightTableCells(rows, cols) {
      document.querySelectorAll('.table-grid-cell').forEach(cell => {
        const r = parseInt(cell.dataset.row);
        const c = parseInt(cell.dataset.col);
        cell.classList.toggle('active', r <= rows && c <= cols);
      });
      const label = document.getElementById('table-size-label');
      if (label) label.textContent = t('tableSizeLabel', rows, cols);
    }

    function toggleTableMenu() {
      initTableGrid();
      highlightTableCells(0, 0);
      document.getElementById('table-menu').classList.toggle('show');
    }

    function closeTableMenu() {
      document.getElementById('table-menu').classList.remove('show');
    }

    function insertTable(rows, cols) {
      if (!rows || !cols) return;
      pushHistory();
      const headerCols = Array.from({ length: cols }, (_, i) => ' 列' + (i + 1) + ' ').join('|');
      const separator = '|' + Array.from({ length: cols }, () => ' --- ').join('|') + '|';
      const dataCols = '|' + Array.from({ length: cols }, () => ' 内容 ').join('|') + '|';
      let table = '\n|' + headerCols + '|\n' + separator;
      for (let r = 2; r <= rows; r++) {
        table += '\n' + dataCols;
      }
      table += '\n';
      const el = editor;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      el.setRangeText(table, start, end, 'end');
      updatePreview();
      updateCount();
      autoSave();
      el.focus();
    }

    // 图片上传模态框
    let pendingImageDataUrl = '';

    function openImageModal() {
      pendingImageDataUrl = '';
      document.getElementById('image-url-input').value = '';
      document.getElementById('image-url-alt').value = '';
      document.getElementById('image-upload-alt').value = '';
      document.getElementById('image-upload-preview').innerHTML = '';
      document.getElementById('image-file-input').value = '';
      switchImageTab('url');
      const el = document.getElementById('image-modal');
      el.style.display = 'flex';
      void el.offsetWidth;
      el.classList.add('show');
    }

    function closeImageModal() {
      const el = document.getElementById('image-modal');
      el.classList.remove('show');
      setTimeout(() => { if (!el.classList.contains('show')) el.style.display = 'none'; }, 200);
      pendingImageDataUrl = '';
    }

    function switchImageTab(tab) {
      document.querySelectorAll('.image-tab').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tab);
      });
      document.querySelectorAll('.image-tab-panel').forEach(panel => {
        panel.classList.toggle('active', panel.id === 'image-tab-' + tab);
      });
    }

    function handleImageFileSelect(input) {
      const file = input.files[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        showToast(t('toastSelectImageFile'));
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        showToast(t('toastImageTooLarge'));
        pendingImageDataUrl = '';
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        if (!confirm(t('imageLargeWarning', (file.size / 1024 / 1024).toFixed(1)))) {
          pendingImageDataUrl = '';
          return;
        }
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        pendingImageDataUrl = e.target.result;
        document.getElementById('image-upload-preview').innerHTML = '<img src="' + pendingImageDataUrl + '" alt="' + t('exportImagePreviewAlt') + '" >';
        switchImageTab('upload');
      };
      reader.onerror = () => showToast(t('toastImageReadFailed'));
      reader.readAsDataURL(file);
    }

    function confirmImageInsert() {
      const activeTab = document.querySelector('.image-tab.active').dataset.tab;
      let url = '';
      let alt = '';
      if (activeTab === 'url') {
        url = document.getElementById('image-url-input').value.trim();
        alt = document.getElementById('image-url-alt').value.trim();
        if (!url) {
          showToast(t('toastEnterImageUrl'));
          return;
        }
      } else {
        url = pendingImageDataUrl;
        alt = document.getElementById('image-upload-alt').value.trim();
        if (!url) {
          showToast(t('toastSelectImageFirst'));
          return;
        }
      }
      insertImageMarkdown(alt || t('image'), url);
      closeImageModal();
    }

    // Clipboard image paste BEGIN
    // PowerPoint, screenshots and other applications may expose a raster
    // image alongside text/html. Prefer an actual clipboard image File over
    // HTML/text so Ctrl+V creates a self-contained Markdown image.
    function getClipboardRasterImage(clipboard) {
      if (!clipboard) return null;
      const supported = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/bmp'];
      const candidates = [];
      if (clipboard.items) {
        for (const item of Array.from(clipboard.items)) {
          if (item.kind !== 'file' || typeof item.getAsFile !== 'function') continue;
          const file = item.getAsFile();
          if (!file) continue;
          const mime = [item.type, file.type].map(type => (type || '').toLowerCase())
            .find(type => supported.includes(type));
          if (mime) candidates.push({ file, mime });
        }
      }
      if (!candidates.length && clipboard.files) {
        for (const file of Array.from(clipboard.files)) {
          const mime = (file.type || '').toLowerCase();
          if (supported.includes(mime)) candidates.push({ file, mime });
        }
      }
      for (const mime of supported) {
        const match = candidates.find(candidate => candidate.mime === mime);
        if (match) return match;
      }
      return null;
    }

    function handleEditorImagePaste(event) {
      const clipboard = event.clipboardData;
      const image = getClipboardRasterImage(clipboard);
      if (!image) {
        // Avoid swallowing normal text/HTML paste. Some PowerPoint clipboard
        // variants expose only EMF/WMF/TIFF, which browsers cannot turn into
        // a PNG Blob using a standard paste event.
        const imageOnly = clipboard &&
          (Array.from(clipboard.items || []).some(item =>
            item.kind === 'file' && /^image\//i.test(item.type || '')) ||
           Array.from(clipboard.files || []).some(file =>
            /^image\//i.test(file.type || ''))) &&
          !Array.from(clipboard.types || []).includes('text/plain');
        if (imageOnly) {
          event.preventDefault();
          showToast(t('toastPasteImageUnsupported'));
        }
        return;
      }

      event.preventDefault();
      const file = image.file;
      if (file.size > 5 * 1024 * 1024) {
        showToast(t('toastImageTooLarge'));
        return;
      }
      if (file.size > 2 * 1024 * 1024 &&
          !confirm(t('imageLargeWarning', (file.size / 1024 / 1024).toFixed(1)))) {
        return;
      }

      // FileReader is asynchronous. Preserve the original selection if the
      // textarea is unchanged, but do not overwrite new typing if it changed.
      const previousText = editor.value;
      const start = editor.selectionStart, end = editor.selectionEnd;
      const reader = new FileReader();
      reader.onload = () => {
        let dataUrl = reader.result;
        if (typeof dataUrl !== 'string' || !/^data:[^,]*;base64,/i.test(dataUrl)) {
          showToast(t('toastImageReadFailed'));
          return;
        }
        // A clipboard DataTransferItem can know its MIME type even when the
        // File it provides has an empty type. Preserve that validated format.
        dataUrl = dataUrl.replace(/^data:[^,]*;base64,/i, 'data:' + image.mime + ';base64,');
        const unchanged = editor.value === previousText;
        const insertionStart = unchanged ? start : editor.selectionStart;
        const insertionEnd = unchanged ? end : editor.selectionStart;
        pushHistory();
        const folded = collapseImageData(dataUrl).text;
        editor.setRangeText('![' + t('image') + '](' + folded + ')',
          insertionStart, insertionEnd, 'end');
        updatePreview();
        updateCount();
        autoSave();
        recordHistory();
        showToast(t('toastImageInserted'));
      };
      reader.onerror = () => showToast(t('toastImageReadFailed'));
      try {
        reader.readAsDataURL(file);
      } catch (error) {
        showToast(t('toastImageReadFailed'));
      }
    }
    // Clipboard image paste END

    // Mermaid 图表
    const MERMAID_TEMPLATES = {
      mindmap: `mindmap\n  root((主题))\n    子主题 A\n      子节点 A1\n      子节点 A2\n    子主题 B\n      子节点 B1`,
      flowchart: `flowchart TD\n    A[开始] --> B{判断}\n    B -->|是| C[执行]\n    B -->|否| D[结束]`
    };

    function openMermaidModal() {
      document.getElementById('mermaid-type').value = 'mindmap';
      updateMermaidTemplate();
      const el = document.getElementById('mermaid-modal');
      el.style.display = 'flex';
      void el.offsetWidth;
      el.classList.add('show');
    }

    function closeMermaidModal() {
      const el = document.getElementById('mermaid-modal');
      el.classList.remove('show');
      setTimeout(() => { if (!el.classList.contains('show')) el.style.display = 'none'; }, 200);
    }

    function updateMermaidTemplate() {
      const type = document.getElementById('mermaid-type').value;
      document.getElementById('mermaid-code').value = MERMAID_TEMPLATES[type] || MERMAID_TEMPLATES.mindmap;
    }

    function confirmMermaidInsert() {
      const code = document.getElementById('mermaid-code').value.trim();
      if (!code) {
        showToast(t('toastMermaidEmpty'));
        return;
      }
      pushHistory();
      const el = editor;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const fenced = '\n```mermaid\n' + code + '\n```\n\n';
      el.setRangeText(fenced, start, end, 'end');
      updatePreview();
      updateCount();
      autoSave();
      closeMermaidModal();
      showToast(t('toastMermaidInserted'));
    }

    function renderMermaidBlocks() {
      if (typeof mermaid === 'undefined') return;
      const blocks = preview.querySelectorAll('.markdown-body pre code.language-mermaid');
      if (!blocks.length) return;
      blocks.forEach(code => {
        const pre = code.parentElement;
        const source = code.textContent.trim();
        if (!source) return;
        const container = document.createElement('div');
        container.className = 'mermaid';
        container.textContent = source;
        pre.replaceWith(container);
      });
      try {
        Promise.resolve(mermaid.run({ querySelector: '.markdown-body .mermaid' }))
          .then(() => updateCount())
          .catch(err => console.error('Mermaid render error:', err));
      } catch (err) {
        console.error('Mermaid render error:', err);
      }
    }

    // 视图菜单与系统全屏
    function toggleViewMenu() {
      document.getElementById('view-menu').classList.toggle('show');
    }
    function closeViewMenu() {
      document.getElementById('view-menu').classList.remove('show');
    }
    function toggleFullscreen() {
      if (!document.fullscreenEnabled && !document.webkitFullscreenEnabled) {
        showToast(t('toastNoFullscreenApi'));
        return;
      }
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        if (document.exitFullscreen) document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } else {
        const el = document.documentElement;
        if (el.requestFullscreen) el.requestFullscreen();
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      }
    }

    // 帮助模态框
    function openHelp() {
      const el = document.getElementById('help-modal');
      el.style.display = 'flex';
      void el.offsetWidth;
      el.classList.add('show');
    }
    function closeHelp() {
      const el = document.getElementById('help-modal');
      el.classList.remove('show');
      setTimeout(() => { if (!el.classList.contains('show')) el.style.display = 'none'; }, 200);
      localStorage.setItem(HELP_SHOWN_KEY, 'true');
    }

    // 查找与替换
    let findIndex = 0;

    function openFindModal() {
      const el = document.getElementById('find-modal');
      el.style.display = 'flex';
      void el.offsetWidth;
      el.classList.add('show');
      const findInput = document.getElementById('find-input');
      const ed = editor;
      if (ed.selectionStart !== ed.selectionEnd) {
        findInput.value = ed.value.slice(ed.selectionStart, ed.selectionEnd);
      }
      document.getElementById('find-status').textContent = '';
      findInput.focus();
      findInput.select();
    }

    function closeFindModal() {
      const el = document.getElementById('find-modal');
      el.classList.remove('show');
      setTimeout(() => { if (!el.classList.contains('show')) el.style.display = 'none'; }, 200);
      document.getElementById('find-status').textContent = '';
    }

    function findNext() {
      const query = document.getElementById('find-input').value;
      const status = document.getElementById('find-status');
      const el = editor;
      if (!query) {
        status.textContent = '';
        return;
      }
      const text = el.value;
      let pos = text.indexOf(query, findIndex);
      if (pos === -1) {
        pos = text.indexOf(query, 0);
      }
      if (pos === -1) {
        status.textContent = t('statusNoMatch');
        return;
      }
      findIndex = pos + query.length;
      el.setSelectionRange(pos, findIndex);
      el.focus();
      status.textContent = t('statusFoundMatch');
    }

    function replaceOne() {
      const query = document.getElementById('find-input').value;
      const replacement = document.getElementById('replace-input').value;
      const status = document.getElementById('find-status');
      const el = editor;
      if (!query) {
        status.textContent = '';
        return;
      }
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const selected = el.value.slice(start, end);
      if (selected !== query) {
        findNext();
        return;
      }
      if (!replacement && start === 0 && end === el.value.length) {
        closeFindModal();
        return folderEditor.newDocument();
      }
      el.setRangeText(replacement, start, end, 'end');
      findIndex = start + replacement.length;
      updatePreview();
      updateCount();
      autoSave();
      findNext();
    }

    function replaceAll() {
      const query = document.getElementById('find-input').value;
      const replacement = document.getElementById('replace-input').value;
      const status = document.getElementById('find-status');
      const el = editor;
      if (!query) {
        status.textContent = '';
        return;
      }
      let count = 0;
      let text = el.value;
      let pos = text.indexOf(query);
      while (pos !== -1) {
        count++;
        text = text.slice(0, pos) + replacement + text.slice(pos + query.length);
        pos = text.indexOf(query, pos + replacement.length);
      }
      if (count > 0 && !text) {
        closeFindModal();
        return folderEditor.newDocument();
      }
      if (count > 0) {
        el.value = text;
        findIndex = 0;
        updatePreview();
        updateCount();
        autoSave();
      }
      status.textContent = count > 0 ? t('statusReplacedCount', count) : t('statusNoMatch');
    }

    // Toast 提示
    function showToast(msg) {
      toast.textContent = msg;
      toast.classList.add('show');
      setTimeout(() => toast.classList.remove('show'), 2000);
    }

    // 事件监听
    // Keep the main-thread input path small. Preview, history, and browser
    // backup work are scheduled only after composition/input has settled.
    let editorCompositionActive = false;
    let editorPreviewTimer = null;

    function scheduleEditorPreview() {
      clearTimeout(editorPreviewTimer);
      editorPreviewTimer = setTimeout(() => {
        editorPreviewTimer = null;
        if (editorCompositionActive) return;
        updatePreview();
        updateCount();
      }, 300);
    }

    function commitEditorChange(event) {
      if (editorCompositionActive) return;
      // Folding a pasted data URL is useful, but scanning the entire document
      // on every keystroke is not. Normal typing never enters this path.
      if (event && /^(insertFromPaste|insertFromDrop)/.test(event.inputType || '')) {
        collapseTextareaData(editor);
      }
      clearTimeout(historyTimer);
      historyTimer = setTimeout(() => {
        historyTimer = null;
        recordHistory();
      }, 400);
      scheduleEditorPreview();
      autoSave();
    }

    function handleEditorInput(event) {
      if (editorCompositionActive || (event && event.isComposing)) return;
      commitEditorChange(event);
    }

    function handleEditorCompositionStart() {
      editorCompositionActive = true;
      clearTimeout(editorPreviewTimer);
      editorPreviewTimer = null;
      clearTimeout(historyTimer);
      historyTimer = null;
    }

    function handleEditorCompositionEnd() {
      editorCompositionActive = false;
      commitEditorChange();
    }

    editor.addEventListener('compositionstart', handleEditorCompositionStart);
    editor.addEventListener('compositionend', handleEditorCompositionEnd);
    editor.addEventListener('input', handleEditorInput);
    editor.addEventListener('beforeinput', protectBase64Marker);
    editor.addEventListener('copy', copyExpandedBase64);
    // Table paste BEGIN
    function clipboardHtmlRows(html) {
      if (!/<table\b/i.test(html)) return null;
      // Parse in an inert template. Never insert clipboard markup in the page.
      const template = document.createElement('template');
      template.innerHTML = html;
      const fragment = template.content;
      const tables = fragment.querySelectorAll('table');
      if (tables.length !== 1) return null;
      const table = tables[0];
      table.remove();
      fragment.querySelectorAll('style,script,title,xml').forEach(node => node.remove());
      if (fragment.textContent.trim() || fragment.querySelector('img,svg') ||
          table.querySelector('img,svg,caption,[colspan]:not([colspan="1"]),[rowspan]:not([rowspan="1"])')) return null;
      table.querySelectorAll('style,script').forEach(node => node.remove());
      table.querySelectorAll('br').forEach(br => br.replaceWith('\n'));
      return Array.from(table.rows, row => Array.from(row.cells, cell =>
        cell.textContent.replace(/\u00a0/g, ' ').trim()));
    }

    function clipboardTableMarkdown(plain, html) {
      if (!plain.includes('\t') && !/<table\b/i.test(html)) return '';
      const text = plain.replace(/\r\n?/g, '\n').replace(/\n$/, '');
      if (/^[ \t]*\|?[ \t]*:?-{3,}:?[ \t]*\|[ \t]*:?-{3,}/m.test(text)) return '';
      let rows = clipboardHtmlRows(html);
      if (!rows) {
        if (/<table\b/i.test(html) || !text.includes('\t') || !text.includes('\n')) return '';
        rows = text.split('\n').map(line => line.split('\t'));
        if (rows[0].length < 2) return '';
      }
      const width = rows[0]?.length;
      if (!width || rows.some(row => row.length !== width)) return '';
      const escapeCell = value => value.trim().replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/\\/g, '&#92;').replace(/\|/g, '\\|').replace(/\r\n?|\n/g, '<br>');
      const lines = rows.map(row => '| ' + row.map(escapeCell).join(' | ') + ' |');
      lines.splice(1, 0, '| ' + Array(width).fill('---').join(' | ') + ' |');
      return lines.join('\n');
    }

    function inPasteCodeBlock(before) {
      let fence = '';
      for (const line of before.split('\n')) {
        const match = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
        if (!match) continue;
        if (!fence) fence = match[1];
        else if (match[1].startsWith(fence) && !match[2].trim()) fence = '';
      }
      return !!fence || /(?:^|\n)(?: {4}|\t)[^\n]*$/.test(before);
    }

    let pastePlainText = false;
    editor.addEventListener('keydown', event => {
      pastePlainText = (event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'v';
    });
    editor.addEventListener('keyup', () => { pastePlainText = false; });
    editor.addEventListener('blur', () => { pastePlainText = false; });

    function handleTablePaste(event) {
      const raw = pastePlainText;
      pastePlainText = false;
      const data = event.clipboardData;
      if (columnMode || editorCompositionActive || event.defaultPrevented || !data?.getData) return;
      const plain = data.getData('text/plain');
      if (raw) {
        // Leave native plain-text insertion intact, bypassing image paste too.
        if (plain) event.stopImmediatePropagation();
        return;
      }
      const table = clipboardTableMarkdown(plain, data.getData('text/html'));
      if (!table) return;
      const {value, selectionStart:start, selectionEnd:end} = editor;
      const before = value.slice(0, start), after = value.slice(end);
      event.stopImmediatePropagation();
      if (inPasteCodeBlock(before)) return;
      event.preventDefault();
      const prefix = !before || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
      const suffix = !after || after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n';
      pushHistory();
      editor.setRangeText(prefix + table + suffix, start, end, 'end');
      recordHistory();
      updatePreview();
      updateCount();
      autoSave();
    }
    // Table paste END

    editor.addEventListener('paste', handleTablePaste);
    editor.addEventListener('paste', handleEditorImagePaste);


    // Column editing BEGIN
    // Native textarea supports only one continuous range. Keep rectangular
    // selections as row/column coordinates and render them in a passive layer.
    // No additional editor framework is needed.
    const columnOverlay = document.getElementById('column-selection-overlay');
    let columnMode = false;
    let columnDragging = false;
    let columnPointerDown = false;
    let columnMultiCaret = false;
    let columnCarets = null;
    let columnDragRanges = null;
    let columnMouseAnchorX = 0;
    let columnMouseX = 0;
    let columnAnchor = { line: 0, col: 0 };
    let columnHead = { line: 0, col: 0 };
    const columnCanvas = document.createElement('canvas');
    const columnContext = columnCanvas.getContext('2d');

    function columnLines() {
      return editor.value.split('\n');
    }
    function columnCoordinates(offset, text = editor.value) {
      const before = text.slice(0, Math.min(Math.max(0, offset), text.length));
      const line = before.split('\n');
      return { line: line.length - 1, col: line[line.length - 1].length };
    }
    function columnOffset(point, lines = columnLines()) {
      const line = Math.max(0, Math.min(lines.length - 1, point.line));
      let offset = 0;
      for (let index = 0; index < line; index++) offset += lines[index].length + 1;
      return offset + Math.min(lines[line].length, Math.max(0, point.col));
    }
    function columnBounds() {
      return {
        top: Math.min(columnAnchor.line, columnHead.line),
        bottom: Math.max(columnAnchor.line, columnHead.line),
        left: Math.min(columnAnchor.col, columnHead.col),
        right: Math.max(columnAnchor.col, columnHead.col)
      };
    }
    function columnFont() {
      const style = getComputedStyle(editor);
      if (columnContext) columnContext.font = style.font;
      return style;
    }
    // A real browser canvas measures proportional/CJK glyphs correctly. Tabs
    // advance to the same four-space stops as the textarea.
    function columnTextWidth(text, style) {
      if (!columnContext) return text.length * 8;
      const space = columnContext.measureText(' ').width || 8;
      const tabStop = space * 4;
      let width = 0;
      const parts = text.split('\t');
      for (let i = 0; i < parts.length; i++) {
        width += columnContext.measureText(parts[i]).width;
        if (i < parts.length - 1) width = (Math.floor(width / tabStop) + 1) * tabStop;
      }
      return width;
    }
    // Mirror textarea wrapping with real browser layout, retaining logical row identity.
    let columnLayoutCache = null;
    function columnLayout(style, lines) {
      if (!document.body || !document.createRange) return null;
      const signature = [editor.value, editor.clientWidth, style.font, style.lineHeight,
        style.letterSpacing, style.wordSpacing, style.whiteSpace, style.overflowWrap,
        style.wordBreak, style.tabSize, style.paddingLeft, style.paddingRight].join('\u0000');
      if (columnLayoutCache && columnLayoutCache.signature === signature) return columnLayoutCache;
      if (columnLayoutCache) columnLayoutCache.mirror.remove();
      const mirror = document.createElement('div');
      Object.assign(mirror.style, {position:'fixed',left:'-100000px',top:'0',
        visibility:'hidden',pointerEvents:'none',boxSizing:'content-box',margin:'0',padding:'0',
        width:Math.max(1,editor.clientWidth-parseFloat(style.paddingLeft||0)-parseFloat(style.paddingRight||0))+'px',
        font:style.font,lineHeight:style.lineHeight,letterSpacing:style.letterSpacing,
        wordSpacing:style.wordSpacing,whiteSpace:style.whiteSpace,overflowWrap:style.overflowWrap,
        wordBreak:style.wordBreak,tabSize:style.tabSize,direction:style.direction});
      const rows = lines.map(line => {
        const block = document.createElement('div');
        block.style.minHeight = style.lineHeight;
        const node = document.createTextNode(line || '\u200b');
        block.appendChild(node); mirror.appendChild(block);
        return {block,node,length:line.length};
      });
      document.body.appendChild(mirror);
      const origin = mirror.getBoundingClientRect();
      const range = document.createRange();
      function point(row,col) {
        const item=rows[row], offset=Math.min(item.length,Math.max(0,col));
        range.setStart(item.node,offset); range.collapse(true);
        const rect=range.getBoundingClientRect();
        return {x:rect.left-origin.left,y:rect.top-origin.top};
      }
      function hit(x,y) {
        let lo=0,hi=rows.length-1;
        while(lo<hi){const mid=Math.floor((lo+hi)/2);
          if(rows[mid].block.getBoundingClientRect().bottom-origin.top<=y) lo=mid+1; else hi=mid;}
        const row=lo, length=rows[row].length;
        const h=parseFloat(style.lineHeight)||20;
        let a=0,b=length;
        while(a<b){const mid=Math.floor((a+b)/2); if(point(row,mid).x<x) a=mid+1; else b=mid;}
        if(a>0 && Math.abs(point(row,a-1).x-x)<=Math.abs(point(row,a).x-x)) a--;
        return {line:row,col:a};
      }
      return columnLayoutCache={signature,mirror,point,hit};
    }
    // Resolve a pointer X coordinate independently on each logical row.
    // Range geometry is the source of truth; canvas measurement is the fallback.
    function columnHitAtX(row, x, style, lines = columnLines()) {
      const line = lines[row] || '';
      const layout = columnLayout(style, lines);
      const widthAt = col => layout
        ? layout.point(row, col).x
        : columnTextWidth(line.slice(0, col), style);
      let low = 0, high = line.length;
      while (low < high) {
        const mid = Math.floor((low + high) / 2);
        if (widthAt(mid) < x) low = mid + 1;
        else high = mid;
      }
      if (low > 0 && Math.abs(widthAt(low - 1) - x) <= Math.abs(widthAt(low) - x)) low--;
      return low;
    }

    function columnPointFromMouse(event, referenceLine = null) {
      const style = columnFont();
      const bounds = editor.getBoundingClientRect();
      const lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.8;
      const y = event.clientY - bounds.top + editor.scrollTop - parseFloat(style.paddingTop);
      const lines = columnLines();
      const line = Math.max(0, Math.min(lines.length - 1, Math.floor(y / lineHeight)));
      const row = lines[referenceLine === null ? line : referenceLine];
      const x = Math.max(0, event.clientX - bounds.left + editor.scrollLeft - parseFloat(style.paddingLeft));
      const layout = columnLayout(style, lines);
      if (layout) {
        const hit = layout.hit(x,y);
        if (referenceLine !== null) {
          hit.col = columnHitAtX(referenceLine, x, style, lines);
        }
        return hit;
      }
      const targetLine = referenceLine === null ? line : referenceLine;
      return { line, col: columnHitAtX(targetLine, x, style, lines) };
    }
    function drawColumnSelection() {
      columnOverlay.replaceChildren();
      if (!columnMode) return;
      const style = columnFont();
      const lines = columnLines();
      const area = columnBounds();
      const lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.8;
      const leftPadding = parseFloat(style.paddingLeft) || 0;
      const topPadding = parseFloat(style.paddingTop) || 0;
      const layout = columnLayout(style, lines);
      // Do not create DOM nodes for rows outside the visible viewport.
      for (let row = area.top; row <= Math.min(area.bottom, lines.length - 1); row++) {
        const line = lines[row];
        const dragRange = columnDragRanges?.[row-area.top];
        const col = columnCarets ? columnCarets[row-area.top] : (dragRange ? dragRange.end : columnHead.col);
        const pos = layout ? layout.point(row,col) : {x:columnTextWidth(line.slice(0,Math.min(col,line.length)),style),y:row*lineHeight};
        const top = topPadding + pos.y - editor.scrollTop;
        if (top + lineHeight < 0 || top > editor.clientHeight) continue;
        const x1 = dragRange ? (layout ? layout.point(row,Math.min(dragRange.start,dragRange.end)).x : columnTextWidth(line.slice(0,Math.min(dragRange.start,dragRange.end)),style)) : columnTextWidth(line.slice(0, Math.min(area.left, line.length)), style);
        const x2 = dragRange ? (layout ? layout.point(row,Math.max(dragRange.start,dragRange.end)).x : columnTextWidth(line.slice(0,Math.max(dragRange.start,dragRange.end)),style)) : columnTextWidth(line.slice(0, Math.min(area.right, line.length)), style);
        const marker = document.createElement('div');
        marker.className = 'column-selection-row';
        marker.style.top = top + 'px';
        marker.style.left = (leftPadding + x1 - editor.scrollLeft) + 'px';
        marker.style.width = Math.max(2, x2 - x1) + 'px';
        marker.style.height = lineHeight + 'px';
        if (dragRange) columnOverlay.appendChild(marker);
        else if (area.left !== area.right && !layout) columnOverlay.appendChild(marker);
        else if (area.left !== area.right && layout) {
          const a=layout.point(row,area.left), b=layout.point(row,area.right);
          if (a.y===b.y) {marker.style.left=(leftPadding+a.x-editor.scrollLeft)+'px';marker.style.width=Math.max(2,b.x-a.x)+'px';columnOverlay.appendChild(marker);}
        }
        const caret = document.createElement('div');
        caret.className = 'column-caret';
        caret.style.top = top + 'px';
        caret.style.left = (leftPadding + pos.x - editor.scrollLeft) + 'px';
        caret.style.height = lineHeight + 'px';
        columnOverlay.appendChild(caret);
      }
    }
    function setColumnMode(enabled) {
      columnMode = enabled;
      columnCarets = null;
      columnDragRanges = null;
      if (!enabled && columnLayoutCache) {columnLayoutCache.mirror.remove();columnLayoutCache=null;}
      columnDragging = false;
      columnPointerDown = false;
      columnMultiCaret = false;
      editor.closest('.editor-pane').classList.toggle('column-mode', enabled);
      if (enabled) {
        columnAnchor = columnCoordinates(editor.selectionStart);
        columnHead = { ...columnAnchor };
        editor.setSelectionRange(editor.selectionStart, editor.selectionStart);
      }
      drawColumnSelection();
    }
    function columnSelectionText() {
      const lines = columnLines();
      const bounds = columnBounds();
      return lines.slice(bounds.top, bounds.bottom + 1)
        .map((line,index) => { const range=columnDragRanges?.[index]; return expandImageData(line.slice(range ? Math.min(range.start,range.end) : bounds.left, range ? Math.max(range.start,range.end) : bounds.right)); }).join('\n');
    }
    function columnTouchesMarker(line, start, end) {
      if (!imageDataCollapsed) return false;
      for (const marker of imageDataMap.keys()) {
        let at = line.indexOf(marker);
        while (at !== -1) {
          const finish = at + marker.length;
          if ((start < finish && end > at && !(start <= at && end >= finish)) ||
              (start === end && start > at && start < finish)) return true;
          at = line.indexOf(marker, finish);
        }
      }
      return false;
    }
    function replaceColumnSelection(text, deleting = false, direction = '') {
      if (!columnMode || editorCompositionActive) return false;
      const lines = columnLines();
      const bounds = columnBounds();
      const pasteRows = String(text).replace(/\r\n?/g, '\n').split('\n');
      const count = Math.max(bounds.bottom - bounds.top + 1, pasteRows.length);
      const updated = lines.slice();
      let widest = 0;
      const nextCarets = [];
      for (let i = 0; i < count; i++) {
        const row = bounds.top + i;
        while (row >= updated.length) updated.push('');
        const original = updated[row];
        const dragRange=columnDragRanges?.[i];
        let start = Math.min(dragRange ? Math.min(dragRange.start,dragRange.end) : (columnCarets?.[i] ?? bounds.left), original.length);
        let end = Math.min(dragRange ? Math.max(dragRange.start,dragRange.end) : (columnCarets?.[i] ?? bounds.right), original.length);
        if (start === end && direction === 'Backspace') start = Math.max(0,start-1);
        if (start === end && direction === 'Delete') end = Math.min(original.length,end+1);
        // If a folded Base64 marker is touched, abort the whole transaction.
        if (columnTouchesMarker(original, start, end)) {
          showToast(t('base64MarkerProtected'));
          return false;
        }
        let replacement = pasteRows.length === 1 ? pasteRows[0] : (pasteRows[i] || '');
        if (deleting) replacement = '';
        updated[row] = original.slice(0, start) + replacement + original.slice(end);
        nextCarets.push(start + replacement.length);
        widest = Math.max(widest, start + replacement.length);
      }
      const result = updated.join('\n');
      if (result === editor.value) return true;
      if (!result && editor.value && globalThis.folderEditor) {
        folderEditor.newDocument();
        return true;
      }
      pushHistory();
      editor.value = result;
      recordHistory();
      columnMultiCaret = true;
      columnCarets = nextCarets;
      columnDragRanges = null;
      columnAnchor = { line: bounds.top, col: widest };
      columnHead = { line: bounds.top + count - 1, col: widest };
      const offset = columnOffset({line:columnHead.line,col:nextCarets[nextCarets.length-1]}, updated);
      editor.setSelectionRange(offset, offset);
      drawColumnSelection();
      scheduleEditorPreview();
      autoSave();
      return true;
    }
    function handleColumnMouseDown(event) {
      if (!columnMode || event.button !== 0) return;
      event.preventDefault();
      columnAnchor = columnPointFromMouse(event);
      columnCarets = null;
      columnDragRanges = null;
      const bounds=editor.getBoundingClientRect();
      columnMouseAnchorX=event.clientX-bounds.left+editor.scrollLeft-parseFloat(columnFont().paddingLeft||0);
      columnMouseX = event.clientX;
      columnMultiCaret = false;
      columnHead = { ...columnAnchor };
      columnPointerDown = true;
      columnDragging = false;
      editor.focus();
      const offset = columnOffset(columnAnchor);
      editor.setSelectionRange(offset, offset);
      drawColumnSelection();
    }
    function handleColumnMouseMove(event) {
      if (!columnMode || !columnPointerDown) return;
      columnDragging = true;
      event.preventDefault();
      columnHead = columnPointFromMouse(event, columnAnchor.line);
      if (Math.abs(event.clientX - columnMouseX) < 3) columnHead.col = columnAnchor.col;
      const style=columnFont(), lines=columnLines(), bounds=editor.getBoundingClientRect();
      const targetX=event.clientX-bounds.left+editor.scrollLeft-parseFloat(style.paddingLeft||0);
      const top=Math.min(columnAnchor.line,columnHead.line), bottom=Math.max(columnAnchor.line,columnHead.line);
      columnDragRanges=[];
      for(let row=top;row<=bottom;row++) columnDragRanges.push({start:columnHitAtX(row,columnMouseAnchorX,style,lines),end:columnHitAtX(row,targetX,style,lines)});
      columnHead.col=columnDragRanges[columnDragRanges.length-1]?.end ?? columnHead.col;
      drawColumnSelection();
    }
    function handleColumnMouseUp() {
      if (columnMode && columnPointerDown && !columnDragging) {
        // Native selection was suppressed on mousedown; restore a single caret explicitly.
        const offset = columnOffset(columnAnchor);
        setColumnMode(false);
        editor.setSelectionRange(offset, offset);
      }
      if (columnMode && columnDragging) columnMultiCaret = true;
      columnPointerDown = false;
      columnDragging = false;
    }
    function handleColumnKeydown(event) {
      if ((event.key === 'Alt' || event.key === 'Shift') &&
          event.altKey && event.shiftKey && !event.repeat) {
        event.preventDefault();
        setColumnMode(!columnMode);
        return true;
      }
      if (!columnMode) return false;
      if (event.key === 'Escape') {
        event.preventDefault();
        setColumnMode(false);
        return true;
      }
      if (event.ctrlKey || event.metaKey || (event.altKey && event.key !== 'Alt')) return false;
      const lineMax = columnLines().length - 1;
      const key = event.key;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) {
        event.preventDefault();
        if (columnMultiCaret && !event.shiftKey) {
          if (columnDragRanges) { columnCarets=columnDragRanges.map(range=>range.end); columnDragRanges=null; }
          const area = columnBounds();
          let col = columnHead.col;
          let top = area.top, bottom = area.bottom;
          if (key === 'ArrowLeft') col = Math.max(0, col - 1);
          if (key === 'ArrowRight') col++;
          if (key === 'ArrowUp' && top > 0) { top--; bottom--; }
          if (key === 'ArrowDown' && bottom < lineMax) { top++; bottom++; }
          if (columnCarets) {
            const lines=columnLines();
            columnCarets=columnCarets.map((c,i)=>Math.max(0,Math.min(lines[top+i].length,c+(key==='ArrowLeft'?-1:key==='ArrowRight'?1:0))));
          }
          columnAnchor = {line:top,col};
          columnHead = {line:bottom,col};
          const offset = columnOffset({line:bottom,col:columnCarets?.[columnCarets.length-1] ?? col});
          editor.setSelectionRange(offset, offset);
          drawColumnSelection();
          return true;
        }
        columnCarets = null;
        if (key === 'ArrowLeft') columnHead.col = Math.max(0, columnHead.col - 1);
        if (key === 'ArrowRight') columnHead.col++;
        if (key === 'ArrowUp') columnHead.line = Math.max(0, columnHead.line - 1);
        if (key === 'ArrowDown') columnHead.line = Math.min(lineMax, columnHead.line + 1);
        drawColumnSelection();
        return true;
      }
      if (key === 'Backspace' || key === 'Delete') {
        event.preventDefault();
        replaceColumnSelection('', true, key);
        return true;
      }
      if (key === 'Tab') {
        event.preventDefault();
        replaceColumnSelection('    ');
        return true;
      }
      // Do not rely on beforeinput alone: some browsers/IME combinations
      // dispatch input differently for textarea. Consume ordinary printable
      // keys here so the same character is inserted at every selected row.
      if (!event.isComposing && !event.ctrlKey && !event.metaKey &&
          !event.altKey && Array.from(key).length === 1) {
        event.preventDefault();
        replaceColumnSelection(key);
        return true;
      }
      return false;
    }
    function handleColumnBeforeInput(event) {
      if (!columnMode || event.isComposing || editorCompositionActive) return;
      if (event.inputType === 'insertText' && event.data != null) {
        event.preventDefault();
        replaceColumnSelection(event.data);
      }
    }
    function handleColumnPaste(event) {
      if (!columnMode) return;
      const clipboard = event.clipboardData;
      const text = clipboard && clipboard.getData('text/plain');
      if (typeof text !== 'string' || !text) return;
      event.preventDefault();
      if (event.stopImmediatePropagation) event.stopImmediatePropagation();
      replaceColumnSelection(text);
    }
    function handleColumnCopy(event) {
      if (!columnMode || !event.clipboardData) return;
      const bounds = columnBounds();
      if (!columnDragRanges && bounds.left === bounds.right) return;
      event.preventDefault();
      event.clipboardData.setData('text/plain', columnSelectionText());
    }
    function handleColumnCut(event) {
      if (!columnMode || !event.clipboardData) return;
      event.preventDefault();
      if (event.stopImmediatePropagation) event.stopImmediatePropagation();
      const bounds=columnBounds();
      if ((!columnDragRanges && bounds.left===bounds.right) || columnCarets) return;
      const selected=columnSelectionText();
      if (replaceColumnSelection('',true)) event.clipboardData.setData('text/plain',selected);
    }
    editor.addEventListener('cut', handleColumnCut, true);
    editor.addEventListener('mousedown', handleColumnMouseDown);
    const columnEditorPane = editor.closest('.editor-pane');
    document.addEventListener('mousedown', event => {
      if (columnMode && event.target !== editor && columnEditorPane.contains(event.target)) {
        setColumnMode(false);
      }
    });
    document.addEventListener('mousemove', handleColumnMouseMove);
    document.addEventListener('mouseup', handleColumnMouseUp);
    editor.addEventListener('scroll', drawColumnSelection, { passive: true });
    editor.addEventListener('beforeinput', handleColumnBeforeInput, true);
    editor.addEventListener('paste', handleColumnPaste, true);
    editor.addEventListener('copy', handleColumnCopy);
    // IME edits a single native caret temporarily; replay its committed text
    // against the unchanged logical multi-caret snapshot.
    let columnComposition = null;
    editor.addEventListener('compositionstart', () => {
      if (columnMode) columnComposition = {value:editor.value,offset:editor.selectionStart};
    }, true);
    editor.addEventListener('compositionend', event => {
      if (!columnComposition) return;
      const snapshot=columnComposition; columnComposition=null;
      editor.value=snapshot.value;
      editor.setSelectionRange(snapshot.offset,snapshot.offset);
      editorCompositionActive=false;
      if (event.data) replaceColumnSelection(event.data);
      if (event.stopImmediatePropagation) event.stopImmediatePropagation();
    }, true);
    window.addEventListener('resize', drawColumnSelection);
    // Column editing END

    // Preview table selection BEGIN
    function previewTableRange(anchor, head) {
      const table = anchor.closest('table');
      const a = anchor.parentElement.rowIndex, b = head.parentElement.rowIndex;
      const left = Math.min(anchor.cellIndex, head.cellIndex);
      const right = Math.max(anchor.cellIndex, head.cellIndex);
      const rows = [];
      for (let i = Math.min(a,b); i <= Math.max(a,b); i++) {
        const row = [];
        for (let j = left; j <= right; j++) row.push(table.rows[i].cells[j]);
        rows.push(row);
      }
      return rows;
    }

    function previewTableText(rows) {
      // Keep embedded line breaks and tabs from splitting a cell in a spreadsheet.
      return rows.map(row => row.map(cell =>
        cell ? cell.innerText.replace(/[\r\n\t]+/g, ' ') : ''
      ).join('\t')).join('\n');
    }

    let previewAnchor = null, previewHead = null, previewDragging = false;
    function removeTableHighlight() {
      previewAnchor.closest('table')?.classList.remove('table-fully-selected');
      preview.querySelectorAll('[data-selection-edges]').forEach(cell => {
        delete cell.dataset.selectionEdges;
        cell.classList.remove('table-anchor');
      });
    }
    function clearPreviewColumns() {
      if (previewAnchor) removeTableHighlight();
      previewAnchor = previewHead = null;
      finishPreviewDrag();
    }

    function extendPreviewColumns(cell) {
      if (!cell || cell === previewHead || cell.closest('table') !== previewAnchor.closest('table')) return;
      if (previewHead) removeTableHighlight();
      previewHead = cell;
      const rows = previewTableRange(previewAnchor, cell);
      const table = previewAnchor.closest('table');
      if (rows.length === table.rows.length && rows[0].length === table.rows[0].cells.length) {
        table.classList.add('table-fully-selected');
      }
      rows.forEach((row, y) => row.forEach((item, x) => {
        if (!item) return;
        const edges = [];
        if (y === 0) edges.push('top');
        if (y === rows.length - 1) edges.push('bottom');
        if (x === 0) edges.push('left');
        if (x === row.length - 1) edges.push('right');
        item.dataset.selectionEdges = edges.join(' ');
      }));
      previewAnchor.classList.add('table-anchor');
    }

    document.addEventListener('mousedown', event => {
      if (event.button !== 0) return;
      clearPreviewColumns();
      if (!preview.contains(event.target)) return;
      if (columnMode) setColumnMode(false);
      const cell = event.target.closest('th, td');
      if (!cell || !cell.closest('table')) return;
      event.preventDefault();
      preview.focus({preventScroll:true});
      window.getSelection()?.removeAllRanges();
      previewAnchor = cell;
      previewDragging = true;
      extendPreviewColumns(cell);
    });
    // Keep tracking the cell under a stationary pointer as the preview scrolls.
    let previewFrame = null, previewPoint = null, lastPreviewTime = null;
    function cancelPreviewScroll() {
      if (previewFrame !== null) cancelAnimationFrame(previewFrame);
      previewFrame = lastPreviewTime = previewPoint = null;
    }
    function finishPreviewDrag() {
      previewDragging = false;
      cancelPreviewScroll();
    }

    function previewScrollStep(y, top, bottom, tableTop, tableBottom, elapsed) {
      const band = Math.min(32, (bottom - top) / 4);
      if (band <= 0) return 0;
      const distance = Math.min(y - top, bottom - y);
      if (distance >= band) return 0;
      const speed = 90 + 630 * (1 - Math.max(0, distance) / band);
      const step = Math.ceil(speed * Math.min(elapsed, 40) / 1000);
      return y < top + band
        ? -Math.min(step, Math.max(0, Math.ceil(top - tableTop)))
        : Math.min(step, Math.max(0, Math.ceil(tableBottom - bottom)));
    }

    function scrollPreviewSelection(time) {
      previewFrame = null;
      if (!previewDragging || !preview.contains(previewAnchor)) return finishPreviewDrag();
      const {x, y} = previewPoint;
      const pane = preview.getBoundingClientRect();
      const top = pane.top + preview.clientTop, bottom = top + preview.clientHeight;
      const table = previewAnchor.closest('table');
      const bounds = table.getBoundingClientRect();
      const elapsed = lastPreviewTime === null ? 16 : time - lastPreviewTime;
      const step = previewScrollStep(y, top, bottom, bounds.top, bounds.bottom, elapsed);
      const old = preview.scrollTop;
      if (step) preview.scrollTop += step;
      const moved = preview.scrollTop - old;
      // Clamp to the visible part of this table even when the pointer overshoots.
      const left = Math.max(pane.left + preview.clientLeft, bounds.left);
      const right = Math.min(pane.left + preview.clientLeft + preview.clientWidth, bounds.right);
      const first = Math.max(top, bounds.top - moved);
      const last = Math.min(bottom, bounds.bottom - moved);
      if (right > left && last > first) {
        const target = document.elementFromPoint(
          Math.max(left + 2, Math.min(x, right - 2)),
          Math.max(first + 2, Math.min(y, last - 2)));
        extendPreviewColumns(target?.closest('th, td'));
      }
      if (!moved) return cancelPreviewScroll();
      lastPreviewTime = time;
      previewFrame = requestAnimationFrame(scrollPreviewSelection);
    }

    document.addEventListener('mousemove', event => {
      if (!previewDragging) return;
      if (!(event.buttons & 1)) return finishPreviewDrag();
      extendPreviewColumns(event.target.closest('th, td'));
      previewPoint = {x:event.clientX, y:event.clientY};
      if (previewFrame === null) previewFrame = requestAnimationFrame(scrollPreviewSelection);
    });
    document.addEventListener('mouseup', finishPreviewDrag);
    window.addEventListener('blur', finishPreviewDrag);
    preview.addEventListener('blur', clearPreviewColumns);
    preview.addEventListener('click', event => {
      if (previewAnchor && previewAnchor !== previewHead) event.preventDefault();
    }, true);
    preview.addEventListener('copy', event => {
      if (!previewAnchor || !preview.contains(previewAnchor) || !event.clipboardData) return;
      event.preventDefault();
      const rows = previewTableRange(previewAnchor, previewHead);
      event.clipboardData.setData('text/plain', previewTableText(rows));
      const table = document.createElement('table');
      for (const row of rows) {
        const tr = table.insertRow();
        for (const cell of row) {
          const td = tr.insertCell();
          for (const [i, line] of (cell?.innerText || '').split('\n').entries()) {
            if (i) td.append(document.createElement('br'));
            td.append(line);
          }
        }
      }
      event.clipboardData.setData('text/html', table.outerHTML);
    });
    // Preview table selection END


    // 拖放文件打开
    const dropOverlay = document.getElementById('drop-overlay');
    let dragCounter = 0;

    function showDropOverlay() {
      if (dropOverlay) dropOverlay.classList.add('show');
    }

    function hideDropOverlay() {
      if (dropOverlay) dropOverlay.classList.remove('show');
    }

    document.addEventListener('dragenter', (e) => {
      e.preventDefault();
      dragCounter++;
      showDropOverlay();
    });

    document.addEventListener('dragleave', (e) => {
      dragCounter--;
      if (dragCounter <= 0) {
        dragCounter = 0;
        hideDropOverlay();
      }
    });

    document.addEventListener('dragover', (e) => {
      e.preventDefault();
    });

    document.addEventListener('drop', (e) => {
      e.preventDefault();
      dragCounter = 0;
      hideDropOverlay();
      const files = e.dataTransfer.files;
      if (!files.length) return;
      const file = files[0];
      const ext = file.name.split('.').pop().toLowerCase();

      const allowedText = ['md', 'markdown'];
      if (allowedText.includes(ext)) {
        loadFile(file);
        return;
      }

      if (file.type.startsWith('image/')) {
        if (file.size > 5 * 1024 * 1024) {
          showToast(t('toastImageTooLarge'));
          return;
        }
        const reader = new FileReader();
        reader.onload = (ev) => {
          insertImageMarkdown(file.name, ev.target.result);
          showToast(t('toastImageInserted'));
        };
        reader.readAsDataURL(file);
        return;
      }

      showToast(t('toastDropUnsupported'));
    });

    // 点击外部关闭下拉菜单
    document.addEventListener('click', (e) => {
      const exportDropdown = document.getElementById('export-dropdown');
      if (exportDropdown && !exportDropdown.contains(e.target)) {
        closeExportMenu();
      }
      const headingDropdown = document.getElementById('heading-dropdown');
      if (headingDropdown && !headingDropdown.contains(e.target)) {
        closeHeadingMenu();
      }
      const viewDropdown = document.getElementById('view-dropdown');
      if (viewDropdown && !viewDropdown.contains(e.target)) {
        closeViewMenu();
      }
      const tableDropdown = document.getElementById('table-dropdown');
      if (tableDropdown && !tableDropdown.contains(e.target)) {
        closeTableMenu();
      }
      const langDropdown = document.getElementById('lang-dropdown');
      if (langDropdown && !langDropdown.contains(e.target)) {
        closeLangMenu();
      }
      const moreDropdown = document.getElementById('more-dropdown');
      const moreMenu = document.getElementById('more-menu');
      if (moreDropdown && moreMenu.classList.contains('show') &&
          !moreDropdown.contains(e.target)) {
        closeMoreMenu();
      }
    });

    // Listen at document level so editor Ctrl/Cmd+S works reliably after mouse focus.
    // Do not intercept shortcuts used outside the editor.
    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 's' &&
          (e.target === editor || document.activeElement === editor)) {
        e.preventDefault();
        void saveMarkdown();
      }
    });

    // 快捷键
    function handleEditorKeydown(e) {
      if (typeof handleColumnKeydown === 'function' && handleColumnKeydown(e)) return;
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'z' && !e.shiftKey) {
          e.preventDefault();
          undo();
        } else if (e.key === 'y' || (e.key === 'z' && e.shiftKey)) {
          e.preventDefault();
          redo();
        } else if (e.key === 'b') {
          e.preventDefault();
          formatBold();
        } else if (e.key === 'u') {
          e.preventDefault();
          formatUnderline();
        } else if (e.key === 'i' && !e.shiftKey) {
          e.preventDefault();
          formatItalic();
        } else if (e.key === 'k') {
          e.preventDefault();
          insertLink();
        } else if (e.shiftKey && (e.key === 'K')) {
          e.preventDefault();
          openImageModal();
        } else if (e.key === 'f') {
          e.preventDefault();
          openFindModal();
        } else if (e.key === 'h') {
          e.preventDefault();
          openFindModal(true);
        }
      }
      // Tab 缩进
      if (e.key === 'Tab') {
        e.preventDefault();
        const el = editor;
        const start = el.selectionStart;
        const end = el.selectionEnd;
        el.setRangeText('    ', start, end, 'end');
        updatePreview();
        updateCount();
      }
    }
    editor.addEventListener('keydown', handleEditorKeydown);
    // Modifier activation is also handled while focus remains in the editor.
    // For pointer interactions, the editor keydown handler is sufficient.


function createFolderEditor() {
  const byId = id => document.getElementById(id);
  const toggle = byId('folder-toggle'), menu = byId('files-menu');
  const filter = byId('file-filter'), list = byId('file-list');
  const folderIcon = toggle.innerHTML;
let dirty=false,sessionStored=false,pending=0
const position=()=>[editor.selectionStart,editor.selectionEnd,editor.scrollTop,preview.scrollTop]
const usesStore=()=>sessionStored||imageDataMap.size>0
const read=readMarkdown
  // The draft contains complete Markdown. Old split records migrate on the next backup.
  let dbPromise, writes = Promise.resolve();
  function database() {
    if (!dbPromise) dbPromise = new Promise((resolve,reject) => {
      const req = indexedDB.open('lengyi-workspace'+workspaceSuffix,3);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('session')) db.createObjectStore('session');
        if (db.objectStoreNames.contains('folders')) db.deleteObjectStore('folders');
        // Strip legacy directory references atomically, keeping split image records.
        const store = req.transaction.objectStore('session');
        const active = store.get('active');
        active.onsuccess = () => {
          if (!active.result) return;
          const {root,defaultDir,path,version,...draft} = active.result;
          store.put(draft,'active');
        };
      };
      req.onsuccess = () => {
        req.result.onversionchange = () => req.result.close();
        resolve(req.result);
      };
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }
  function backup() {
    const draft = {dirty,
      name:committedFilename, markdown:getMarkdown(), position:position()};
    writes = writes.then(async () => {
      const db = await database();
      await new Promise((resolve,reject) => {
        const tx = db.transaction('session','readwrite');
        tx.oncomplete = resolve;
        tx.onabort = () => reject(tx.error);
        const store = tx.objectStore('session');
        try {
          store.clear();
          store.put(draft,'active');
        } catch (e) { tx.abort(); reject(e); }
      });
      sessionStored = true;
      localStorage.setItem(sessionKey,'1');
      localStorage.removeItem(STORAGE_KEY);
      return true;
    }).catch(e => { console.warn(e); showToast(t('toastBrowserBackupFailed')); return false; });
    return writes;
  }
  async function readDraft() {
    const db = await database();
    return new Promise((resolve,reject) => {
      const tx = db.transaction('session'), store = tx.objectStore('session');
      const request = store.get('active'), images = new Map();
      tx.onabort = () => reject(tx.error);
      request.onsuccess = () => {
        for (const marker of request.result?.markers || []) {
          const payload = store.get(marker);
          payload.onsuccess = () => images.set(marker,payload.result);
        }
      };
      tx.oncomplete = () => {
        const draft = request.result;
        if (draft?.markdown != null) {
          resolve(read(new Blob([draft.markdown])).then(data=>({...draft,text:data.text,images:data.images})));
        } else {
          if ([...images.values()].some(v=>!v)) return reject(new Error(t('missingImages')));
          resolve({...draft,images});
        }
      };
    });
  }
  let hasDocument = false;
  function refreshTitle() {
    syncDocumentTitle();
const name=hasDocument?committedFilename:''
    if (!name) toggle.innerHTML = folderIcon;
    else {
      const label = document.createElement('span');
      label.textContent = name;
      toggle.replaceChildren(label);
    }
    toggle.title = name || t('pickFolder');
    toggle.setAttribute('aria-label',toggle.title);
  }
  function display(entry, data, name, pos) {
    ++documentEditRevision;
    clearTimeout(saveTimer);
    clearTimeout(historyTimer);
    clearTimeout(editorPreviewTimer);
    setColumnMode(false);
    committedFilename = name;
    hasDocument = !!entry || !!data.text || !!data.dirty || name !== t('filenameDefault');
    dirty = !!data.dirty;
    imageDataCollapsed = true;
    imageDataMap.clear();
    imageMarkerByData.clear();
    imageMarkerNumber = data.number || 0;
    for (const [value,key] of data.reverse || []) imageMarkerByData.set(value,key);
    for (const [key,value] of data.images) {
      imageDataMap.set(key,value);
      imageMarkerByData.set(value,key);
      imageMarkerNumber = Math.max(imageMarkerNumber,Number(key.match(/#(\d+)/)[1]));
    }
    editor.value = data.text;
    historyStack = data.historyStack || [createHistorySnapshot()];
    historyIndex = data.historyIndex ?? 0;
    lastHistoryText = editor.value;
    setDocumentImportTime(!!entry);
    refreshTitle();
    updatePreview();
    updateCount();
    const [a,b,y,z] = pos || [0,0,0,0];
    editor.setSelectionRange(a,b);
    editor.scrollTop = y;
    preview.scrollTop = z;
  }
  async function restore() {
    refreshTitle();
    const revision = documentEditRevision;
    try {
      await database(); // Also migrate old handles when no draft is active.
      const draft = localStorage.getItem(sessionKey) ? await readDraft() : null;
      if (revision!==documentEditRevision || pending) return;
      if (draft?.text != null) {
        sessionStored = true;
        display(null,draft,draft.name,draft.position);
      } else if (localStorage.getItem(STORAGE_KEY)!==null) markDraft();
    } catch (e) { showToast(e.message); }
  }
  function markDraft() {
    dirty = true;
    if (!hasDocument) {
      hasDocument = true;
      refreshTitle();
    }
  }

const dialog=byId('name-dialog'),stem=byId('name-stem')
let previousSelection
function askName(){
 if(dialog.open)return
 previousSelection=position()
 stem.value=''
 byId('name-extension').textContent='.md'
 byId('name-label').textContent=t('newDocument')
 byId('name-submit').textContent=t('createFile')
 byId('name-message').textContent=t('protect')
 dialog.showModal()
}
function dismiss(){
 dialog.close();editor.focus({preventScroll:true});editor.setSelectionRange(...previousSelection.slice(0,2))
}
dialog.oncancel=e=>{e.preventDefault();dismiss()}
byId('name-cancel').onclick=dismiss
byId('name-form').onsubmit=e=>{
 e.preventDefault()
 const value=stem.value.trim()
 if(!value||/[\\/:*?"<>|]/.test(value)||/[. ]$/.test(value)){byId('name-message').textContent=t('invalidName');return}
 if(editor.value)exportFile()
 dialog.close()
 display(null,{text:'',images:new Map()},value+'.md')
 editor.focus()
 void backup()
}
toggle.addEventListener('click',selectFolder)
  // Preserve selection and text before a native deletion, including cut and
  // word/line deletes whose actual range is only known after the input event.
  let deletion;
  editor.addEventListener('beforeinput',e=>{
    deletion = null;
    if (columnMode || e.isComposing || !e.inputType?.startsWith('delete') ||
        e.inputType==='deleteByDrag' || !editor.value || editor.readOnly) return;
    const [a,b] = position();
    if (e.cancelable && a===0 && b===editor.value.length) {
      e.preventDefault();
      e.stopImmediatePropagation();
      askName();
    } else deletion = {text:editor.value,a,b};
  },true);
  editor.addEventListener('input',e=>{
    const prior = deletion;
    deletion = null;
    if (!prior || editor.value || !e.inputType?.startsWith('delete')) return;
    e.stopImmediatePropagation();
    editor.value = prior.text;
    editor.setSelectionRange(prior.a,prior.b);
    askName();
  },true);
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden && usesStore()) void backup();
  });
  const observer = window.IntersectionObserver && new IntersectionObserver(entries=>{
    for (const item of entries) if (item.isIntersecting && item.target.isConnected) {
      observer.unobserve(item.target);
      loadImage(item.target);
    }
  },{root:preview,rootMargin:'150% 0px'});
  function loadImage(img) {
    const payload = imageDataMap.get('⟦Base64图片#'+img.dataset.folded+'已折叠⟧');
    if (payload) {
      img.src = getImageBlobUrl(payload);
      imageLinkPairs = {body:null,rows:null,pairs:[]};
      scheduleImageConnections();
    }
  }
  function materialize() {
    for (const img of preview.querySelectorAll('img[data-folded]:not([src])')) loadImage(img);
  }
  function observeImages() {
    observer?.disconnect();
    for (const img of preview.querySelectorAll('img[src^="md-image:"]')) {
      img.dataset.folded = img.getAttribute('src').slice(9);
      img.removeAttribute('src');
      img.decoding = 'async';
      if (observer) observer.observe(img);
      else loadImage(img);
    }
  }
return {backup,usesStore,refreshTitle,restore,observeImages,materialize,newDocument:askName,changed:markDraft}
}
const folderEditor=createFolderEditor()
window.folderEditor=folderEditor
window.addEventListener('beforeprint',folderEditor.materialize)
document.getElementById('outline-list').addEventListener('click',e=>{
 const row=e.target.closest('[data-heading]')
 if(row)jumpToHeading(Number(row.dataset.heading))
})
bind({
undo:(event,element)=>{undo()},
redo:(event,element)=>{redo()},
formatBold:(event,element)=>{formatBold()},
formatItalic:(event,element)=>{formatItalic()},
formatUnderline:(event,element)=>{formatUnderline()},
formatStrikethrough:(event,element)=>{formatStrikethrough()},
formatSubscript:(event,element)=>{formatSubscript()},
formatSuperscript:(event,element)=>{formatSuperscript()},
toggleHeadingMenu:(event,element)=>{toggleHeadingMenu()},
insertHeading:(event,element)=>{insertHeading(1); closeHeadingMenu();},
insertHeading2:(event,element)=>{insertHeading(2); closeHeadingMenu();},
insertHeading3:(event,element)=>{insertHeading(3); closeHeadingMenu();},
insertHeading4:(event,element)=>{insertHeading(4); closeHeadingMenu();},
insertHeading5:(event,element)=>{insertHeading(5); closeHeadingMenu();},
insertHeading6:(event,element)=>{insertHeading(6); closeHeadingMenu();},
formatQuote:(event,element)=>{formatQuote()},
formatUnorderedList:(event,element)=>{formatUnorderedList()},
formatOrderedList:(event,element)=>{formatOrderedList()},
formatTaskList:(event,element)=>{formatTaskList()},
insertCodeRow:(event,element)=>{insertCodeRow()},
insertCode:(event,element)=>{insertCode()},
openLinkModal:(event,element)=>{openLinkModal()},
openImageModal:(event,element)=>{openImageModal()},
toggleTableMenu:(event,element)=>{toggleTableMenu()},
openMermaidModal:(event,element)=>{openMermaidModal()},
handleImportClick:(event,element)=>{handleImportClick(event)},
importFile:(event,element)=>{importFile(element)},
toggleExportMenu:(event,element)=>{toggleExportMenu()},
exportWord:(event,element)=>{exportWord(); closeExportMenu();},
exportPDF:(event,element)=>{exportPDF(); closeExportMenu();},
exportHTML:(event,element)=>{exportHTML(); closeExportMenu();},
openExportImageModal:(event,element)=>{openExportImageModal(); closeExportMenu();},
toggleTheme:(event,element)=>{toggleTheme()},
toggleViewMenu:(event,element)=>{toggleViewMenu()},
setReadingMode:(event,element)=>{setReadingMode(true); closeViewMenu();},
toggleFullscreen:(event,element)=>{toggleFullscreen(); closeViewMenu();},
openHelp:(event,element)=>{openHelp()},
toggleMoreMenu:(event,element)=>{toggleMoreMenu()},
togglePane:(event,element)=>{togglePane('editor')},
toggleOutline:(event,element)=>{toggleOutline()},
setReadingMode2:(event,element)=>{setReadingMode(false)},
toggleLangMenu:(event,element)=>{toggleLangMenu()},
setLanguage:(event,element)=>{setLanguage('zh-CN'); closeLangMenu();},
setLanguage2:(event,element)=>{setLanguage('en'); closeLangMenu();},
setReadingMode3:(event,element)=>{setReadingMode(true)},
closeHelp:(event,element)=>{closeHelp()},
closeFindModal:(event,element)=>{closeFindModal()},
replaceAll:(event,element)=>{replaceAll()},
replaceOne:(event,element)=>{replaceOne()},
findNext:(event,element)=>{findNext()},
closeExportImageModal:(event,element)=>{closeExportImageModal()},
selectImageRatio:(event,element)=>{selectImageRatio('9:16')},
selectImageRatio2:(event,element)=>{selectImageRatio('4:5')},
selectImageRatio3:(event,element)=>{selectImageRatio('3:4')},
selectImageRatio4:(event,element)=>{selectImageRatio('1:1')},
selectImageRatio5:(event,element)=>{selectImageRatio('16:9')},
renderExportImagePreview:(event,element)=>{renderExportImagePreview()},
downloadExportImage:(event,element)=>{downloadExportImage()},
closeLinkModal:(event,element)=>{closeLinkModal()},
submitLink:(event,element)=>{if(event.key === 'Enter') { event.preventDefault(); confirmLinkInsert(); }},
confirmLinkInsert:(event,element)=>{confirmLinkInsert()},
closeImageModal:(event,element)=>{closeImageModal()},
switchImageTab:(event,element)=>{switchImageTab('url')},
switchImageTab2:(event,element)=>{switchImageTab('upload')},
handleImageFileSelect:(event,element)=>{handleImageFileSelect(element)},
confirmImageInsert:(event,element)=>{confirmImageInsert()},
closeMermaidModal:(event,element)=>{closeMermaidModal()},
updateMermaidTemplate:(event,element)=>{updateMermaidTemplate()},
confirmMermaidInsert:(event,element)=>{confirmMermaidInsert()},
})
init()
void folderEditor.restore()
}
