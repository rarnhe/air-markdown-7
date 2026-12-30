# 历史断言清单

[基线](https://github.com/rarnhe/lengyi-markdown-editor/tree/f27b4219bd8bb53d7dada1885817674e4c6f1f59) · [历史测试报告](https://github.com/rarnhe/lengyi-markdown-editor/blob/f27b4219bd8bb53d7dada1885817674e4c6f1f59/test_report.md) · [下载旧版](https://raw.githubusercontent.com/rarnhe/lengyi-markdown-editor/f27b4219bd8bb53d7dada1885817674e4c6f1f59/dist/markdown-editor.html)

以下为迁移计划，全部待执行。历史报告对应 a1c8bc2，不能作为本仓库通过证据。先在旧页面恢复并保存完整 Markdown，核对图片后再导入新版。动态端口不能继承旧页面数据库。

| 编号 | 原测试组 | 断言 | 迁移方式 |
| --- | --- | --- | --- |
| 1 | HTML default directory and creation permissions | file URL names preserve spaces, Unicode and all but the last extension | 等价替换为宿主契约或浏览器回归 |
| 2 | HTML default directory and creation permissions | existing folder is reused and refusal never requests creation | 等价替换为宿主契约或浏览器回归 |
| 3 | HTML default directory and creation permissions | permission errors are never treated as missing folders | 等价替换为宿主契约或浏览器回归 |
| 4 | HTML default directory and creation permissions | upgrade removes both legacy folder stores and draft paths without losing Markdown | 等价替换为宿主契约或浏览器回归 |
| 5 | HTML default directory and creation permissions | startup tries Documents directly and a blocked picker can be retried | 保留行为断言 |
| 6 | Regression tests | standalone HTML editor and companion i18n.js exist | 等价替换为宿主契约或浏览器回归 |
| 7 | Regression tests | import and export preserve Markdown as plain text | 保留行为断言 |
| 8 | Regression tests | both image insertion paths remain available | 保留行为断言 |
| 9 | Regression tests | translations remain available in all 10 existing languages | 改验中英双语 |
| 10 | Regression tests | no npm toolchain or added runtime dependencies | 保留行为断言 |
| 11 | Regression tests | Base64 images fold to markers, expand to exact original data, and keep external links | 保留行为断言 |
| 12 | Regression tests | save and editing use full Markdown even while Base64 is hidden; toggling is lossless | 保留行为断言 |
| 13 | Regression tests | pasting data URLs into a folded textarea preserves cursor and complete image | 保留行为断言 |
| 14 | Regression tests | small data and ordinary Markdown remain unchanged | 保留行为断言 |
| 15 | Regression tests | right pane is preview-only with no source-mode runtime | 保留行为断言 |
| 16 | Regression tests | copying hidden Base64 transfers complete Markdown, not a placeholder | 保留行为断言 |
| 17 | Regression tests | import/export have no separate frame and share the utilities row | 保留行为断言 |
| 18 | Regression tests | rename uses a basename and the tab retains full filename | 保留行为断言 |
| 19 | Regression tests | Base64 status is read-only, appears after Edit, and preview uses complete Markdown | 保留行为断言 |
| 20 | Regression tests | counter counts rendered text, not Markdown syntax, image alt text or Base64 | 保留行为断言 |
| 21 | Regression tests | single Chinese README replaces duplicate language files and documents standalone build | 等价替换为宿主契约或浏览器回归 |
| 22 | Regression tests | outline extracts headings from Markdown without preview-source mode | 保留行为断言 |
| 23 | Regression tests | outline panel persists visibility and width with ten-language labels | 改验中英双语 |
| 24 | Regression tests | Mermaid SVG labels are counted and the count refreshes after render promise | 保留行为断言 |
| 25 | Regression tests | code-block toolbar always inserts a fenced block, with an editable body | 保留行为断言 |
| 26 | Regression tests | Standard layout keeps independent editor and outline fold controls | 保留行为断言 |
| 27 | Regression tests | outline collapse arrow moves to the left, switches direction and preserves width | 保留行为断言 |
| 28 | Regression tests | ten languages use outline titles without obsolete view options | 改验中英双语 |
| 29 | Regression tests | Reading mode hides editing chrome and replaces Page Fullscreen | 保留行为断言 |
| 30 | Regression tests | Reading mode toggle preserves the previous standard editor and outline states | 保留行为断言 |
| 31 | Regression tests | Reading outline position clamps to window and responds to resize | 保留行为断言 |
| 32 | Regression tests | Reading outline drag uses pointer events and remembers the bounded position | 保留行为断言 |
| 33 | Regression tests | Reading mode translations, refresh restore and outline navigation remain functional | 保留行为断言 |
| 34 | Regression tests | preview title centers the file selector; rendered count lives in the footer | 保留行为断言 |
| 35 | Regression tests | browser tab keeps Markdown import time after autosave, manual save and export | 保留行为断言 |
| 36 | Regression tests | responsive overflow moves one control at a time using actual available width | 保留行为断言 |
| 37 | Regression tests | directional movement converges at both edges without forcing intermediate positions | 保留行为断言 |
| 38 | Regression tests | native scroll events mirror wheel and scrollbar dragging, without a feedback loop | 保留行为断言 |
| 39 | Regression tests | reading-mode outline jumps to preview without focusing or scrolling the hidden editor | 保留行为断言 |
| 40 | Regression tests | image export success/error notifications stay in front of the blurred overlay | 保留行为断言 |
| 41 | Regression tests | textarea measurement uses its actual client width, accounting for scrollbar wrapping | 保留行为断言 |
| 42 | Regression tests | deep and last editor headings can always be brought to top with verified scroll room | 保留行为断言 |
| 43 | Regression tests | dead proportional sync and orphan Standard/fullscreen handlers have been removed | 保留行为断言 |
| 44 | Regression tests | standard-mode outline aligns both headings without cross-pane correction | 保留行为断言 |
| 45 | Regression tests | cleaned help content and Chinese README reflect current editor behavior | 保留行为断言 |
| 46 | Regression tests | More menu toggles independently of the footer language menu | 保留行为断言 |
| 47 | Regression tests | theme action swaps 夜间 and 日间 on click, language change and stored dark theme | 保留行为断言 |
| 48 | Regression tests | filename is editable only via the workspace menu | 等价替换为宿主契约或浏览器回归 |
| 49 | Regression tests | link editing uses a standard modal and captures the selected text before focusing URL | 保留行为断言 |
| 50 | Regression tests | main inline JavaScript and translations parse without new runtime dependencies | 保留行为断言 |
| 51 | Regression tests | format tools and More remain on one row even at very narrow widths | 保留行为断言 |
| 52 | Regression tests | footer language button is text-only and reflects the selected language | 保留行为断言 |
| 53 | Regression tests | rename and create actions are localized in every language | 改验中英双语 |
| 54 | Regression tests | footer reading button is icon-only, accessible, and enters reading mode | 保留行为断言 |
| 55 | Regression tests | floating outline offers a separate theme button beside Exit, without dragging | 保留行为断言 |
| 56 | Regression tests | file menu is centered and its actions follow theme colors | 保留行为断言 |
| 57 | Regression tests | read-only folded status appears only for embedded Base64 images | 保留行为断言 |
| 58 | Regression tests | View menu chevron points left in overflow while remaining down inline | 保留行为断言 |
| 59 | Regression tests | Export and View overflow triggers are left-aligned and keep menus | 保留行为断言 |
| 60 | Regression tests | footer Language menu opens upward and maintains expanded state | 保留行为断言 |
| 61 | Regression tests | clicking inline Language must not be closed by the inactive More menu | 保留行为断言 |
| 62 | Regression tests | editor collapse hides scrollable textarea exactly as outline collapse hides its list | 保留行为断言 |
| 63 | Regression tests | preview header contains the file selector, with count in footer | 保留行为断言 |
| 64 | Regression tests | preview bottom-edge progress reaches 100% at the document bottom | 保留行为断言 |
| 65 | Regression tests | right-top code label follows fenced language and is empty without one | 保留行为断言 |
| 66 | Regression tests | collapsed and expanded editor headings use the localized Edit label | 保留行为断言 |
| 67 | Regression tests | exports still use the current document after moving rename to the menu | 保留行为断言 |
| 68 | Regression tests | expanded Base64 uses shorter textarea segment; folded mode stays unchanged | 保留行为断言 |
| 69 | Regression tests | expanded-mode measurement ignores the quantity of Base64 data before a late heading | 保留行为断言 |
| 70 | Regression tests | outline targets map through actual folded placeholders, including IDs crossing 9 to 10 | 保留行为断言 |
| 71 | Regression tests | editor Ctrl/Cmd+S saves directly; Shift+S and unrelated shortcuts remain untouched | 保留行为断言 |
| 72 | Regression tests | removed webpage conversion is absent from markup and runtime | 保留行为断言 |
| 73 | Regression tests | standalone builder keeps file-origin image previews on Data URLs | 等价替换为宿主契约或浏览器回归 |
| 74 | Regression tests | standalone full build accepts LF and CRLF with flexible function spacing | 等价替换为宿主契约或浏览器回归 |
| 75 | Regression tests | scrolling format toolbar stretches the overflow group and button without clipping its menu | 保留行为断言 |
| 76 | Regression tests | help attribution and contact are removed from default markup and all translations | 保留行为断言 |
| 77 | Column editing tests | Alt+Shift toggles visible column mode; Esc returns to ordinary editing | 保留行为断言 |
| 78 | Column editing tests | arrow keys extend rectangular selection and replace multiple rows in one history action | 保留行为断言 |
| 79 | Column editing tests | paste different lines into rectangular selection without padding short rows | 保留行为断言 |
| 80 | Column editing tests | click-drag coordinates respect scrolling, font padding and line height | 保留行为断言 |
| 81 | Column editing tests | copy is a rectangular plain text selection | 保留行为断言 |
| 82 | Column editing tests | Backspace deletes a single column from all selected rows | 保留行为断言 |
| 83 | Column editing tests | folded Base64 placeholder cannot be partially modified | 保留行为断言 |
| 84 | Column editing tests | column insertText uses beforeinput; normal editor input remains available after exit | 保留行为断言 |
| 85 | Column editing tests | typing one printable key inserts the same character on every selected row | 保留行为断言 |
| 86 | Column editing tests | one-line paste repeats across the entire selected rectangle | 保留行为断言 |
| 87 | Column editing tests | plain click exits column mode and restores a collapsed caret | 保留行为断言 |
| 88 | Column editing tests | column mode does not override textarea typography or show a mode badge | 保留行为断言 |
| 89 | Column editing tests | rectangular drag suppresses native selection from mouse down through mouse up | 保留行为断言 |
| 90 | Column editing tests | vertical drag uses initial row column even across short and empty rows | 保留行为断言 |
| 91 | Column editing tests | arrow keys move all mouse-created carets together | 保留行为断言 |
| 92 | Column editing tests | wrapped visual rows map to one logical caret and subsequent paragraph | 保留行为断言 |
| 93 | Column editing tests | IME commit replays text on all logical carets | 保留行为断言 |
| 94 | Column editing tests | text clipboard takes precedence over raster clipboard in column mode | 保留行为断言 |
| 95 | Column editing tests | successive input and paste retain independent caret positions without padding | 保留行为断言 |
| 96 | Column editing tests | mouse drag resolves each row by measured pixel position, not shared character count | 保留行为断言 |
| 97 | Column editing tests | a short anchor row does not clamp a rightward rectangular drag | 保留行为断言 |
| 98 | Column editing tests | cut copies rectangular text and deletes it in one transaction | 保留行为断言 |
| 99 | Preview table column copy | header behaves like body, vertical drag includes blank values | 保留行为断言 |
| 100 | Preview table column copy | reversed body drag keeps row order and empty cells | 保留行为断言 |
| 101 | Preview table column copy | drag scroll accelerates near either edge and stays inside the source table | 保留行为断言 |
| 102 | Preview table column copy | Chrome handles light/dark table borders, preview focus, rounded selection corners, edge scrolling, preview gestures, single-column paste and HTML tables | 保留行为断言 |
| 103 | Markdown table paste | replace selection with a separate Markdown block and undo/redo in one step | 保留行为断言 |
| 104 | Markdown table paste | preserve blank cells, backslashes, literal tags and pipes | 保留行为断言 |
| 105 | Markdown table paste | avoid guessing on prose, CSV, single column/row, uneven TSV and Markdown | 保留行为断言 |
| 106 | Markdown table paste | bypass code blocks, column editing, composition, and plain paste | 保留行为断言 |
| 107 | PowerPoint image clipboard paste tests | PPT PNG clipboard image is pasted as Markdown Base64 and folded in editor | 保留行为断言 |
| 108 | PowerPoint image clipboard paste tests | Among multiple clipboard variants prefer PNG over GIF or JPEG | 保留行为断言 |
| 109 | PowerPoint image clipboard paste tests | PPT clipboard MIME can be on DataTransferItem when File.type is blank | 保留行为断言 |
| 110 | PowerPoint image clipboard paste tests | Unsupported image in clipboard.files without items shows a helpful warning | 保留行为断言 |
| 111 | PowerPoint image clipboard paste tests | ClipboardData.files fallback handles image without items | 保留行为断言 |
| 112 | PowerPoint image clipboard paste tests | Ordinary text paste remains native and does not modify the editor | 保留行为断言 |
| 113 | PowerPoint image clipboard paste tests | Unsupported PPT EMF-only clipboard receives a warning without injecting fake Base64 | 保留行为断言 |
| 114 | PowerPoint image clipboard paste tests | Unsupported image with text/plain leaves native text paste untouched | 保留行为断言 |
| 115 | PowerPoint image clipboard paste tests | Images larger than 5 MiB are rejected before FileReader | 保留行为断言 |
| 116 | PowerPoint image clipboard paste tests | 2-5 MiB clipboard images require confirmation; cancellation does not mutate content | 保留行为断言 |
| 117 | PowerPoint image clipboard paste tests | FileReader failure leaves editor content and undo history unchanged | 保留行为断言 |
| 118 | PowerPoint image clipboard paste tests | Async image paste preserves original selection when editor is unchanged | 保留行为断言 |
| 119 | PowerPoint image clipboard paste tests | Async paste never replaces text entered after the clipboard event | 保留行为断言 |
| 120 | PowerPoint image clipboard paste tests | Clipboard image uses only native APIs and all translations are present | 保留行为断言 |
| 121 | Word text-width and Base64 undo tests | Ctrl+Z and Ctrl+Y reuse exactly the same visible Base64 identifier | 保留行为断言 |
| 122 | Word text-width and Base64 undo tests | after 30 images Ctrl+Z never renumbers #28 or other unchanged images | 保留行为断言 |
| 123 | Word text-width and Base64 undo tests | same image URI keeps its existing marker after deletion and history restore | 保留行为断言 |
| 124 | Word text-width and Base64 undo tests | identical image URI shares a stable identity without losing either picture | 保留行为断言 |
| 125 | Word text-width and Base64 undo tests | new clipboard/image insertion receives a new ID, older image remains stable | 保留行为断言 |
| 126 | Word text-width and Base64 undo tests | Word printable A4 text width is exactly 15.92cm regardless of original image size | 保留行为断言 |
| 127 | Word text-width and Base64 undo tests | very tall images retain original aspect: no fixed max height and no cropping | 保留行为断言 |
| 128 | Word text-width and Base64 undo tests | Word HTML emits physical width and proportional height in attributes and CSS | 保留行为断言 |
| 129 | Word text-width and Base64 undo tests | history snapshots and edits store folded text patches, never duplicate Base64 payloads | 保留行为断言 |
| 130 | Word text-width and Base64 undo tests | incremental history can undo and redo text and image-resource references | 保留行为断言 |
| 131 | Word text-width and Base64 undo tests | history limit folds the oldest patch into its base snapshot without losing undo/redo | 保留行为断言 |
| 132 | Word text-width and Base64 undo tests | Ctrl+Z flushes pending input into a patch before undoing it | 保留行为断言 |
| 133 | Image source-to-preview SVG connector tests | read-only folded state appears after Edit, not a toggle | 保留行为断言 |
| 134 | Image source-to-preview SVG connector tests | Markdown image scanner skips fenced code and finds Base64, remote images | 保留行为断言 |
| 135 | Image source-to-preview SVG connector tests | source measurement caches mirror geometry during scrolling and refreshes on width changes | 保留行为断言 |
| 136 | Image source-to-preview SVG connector tests | matching images draw two green highlights and one tapered VS Code-style connector | 保留行为断言 |
| 137 | Image source-to-preview SVG connector tests | matched megabyte-size image sources are not repeatedly compared on scroll | 保留行为断言 |
| 138 | Image source-to-preview SVG connector tests | unmatched/offscreen images, reading, collapsed and mobile views omit links | 保留行为断言 |
| 139 | Image source-to-preview SVG connector tests | connections update on scroll, image load, rendering and pane resizing | 保留行为断言 |
| 140 | Image source-to-preview SVG connector tests | Base64 source matches its rendered Blob URL through the existing cache | 保留行为断言 |
| 141 | Image source-to-preview SVG connector tests | remote image matching remains URL-based after adding Blob URL matching | 保留行为断言 |
| 142 | Image source-to-preview SVG connector tests | raw Base64 Markdown image rows also pair with their cached Blob URL | 保留行为断言 |
| 143 | Image source-to-preview SVG connector tests | Blob URL connector lookup reuses the existing cache without decoding image bytes | 保留行为断言 |
| 144 | Native Markdown overwrite and filename display tests | last location handle survives a fresh editor context through IndexedDB | 等价替换为宿主契约或浏览器回归 |
| 145 | Native Markdown overwrite and filename display tests | import and export pickers share the remembered directory and picker ID | 等价替换为宿主契约或浏览器回归 |
| 146 | Native Markdown overwrite and filename display tests | first Ctrl+S chooses a file once, then overwrites that selected file | 保留行为断言 |
| 147 | Native Markdown overwrite and filename display tests | imported Markdown with unchanged title is overwritten directly without a save picker | 保留行为断言 |
| 148 | Native Markdown overwrite and filename display tests | renaming imported Markdown creates a new file in the original directory | 等价替换为宿主契约或浏览器回归 |
| 149 | Native Markdown overwrite and filename display tests | import-time permission is requested before getFile and original handle is passed to loader | 等价替换为宿主契约或浏览器回归 |
| 150 | Native Markdown overwrite and filename display tests | loadFile stores imported handle and its disk filename; handle-less imports clear association | 保留行为断言 |
| 151 | Native Markdown overwrite and filename display tests | denied imported-file permission prevents writing instead of silently falling back to another file | 等价替换为宿主契约或浏览器回归 |
| 152 | Native Markdown overwrite and filename display tests | renamed-file picker cancellation preserves original association and does not overwrite it | 保留行为断言 |
| 153 | Native Markdown overwrite and filename display tests | unsupported File System Access API retains Ctrl+S download fallback | 保留行为断言 |
| 154 | Native Markdown overwrite and filename display tests | failed write does not claim success or persist a successful disk save | 保留行为断言 |
| 155 | Native Markdown overwrite and filename display tests | toolbar has no Markdown save/export commands; Ctrl+S is the only Markdown save command | 保留行为断言 |
| 156 | Large Markdown browser backup and quota fallback tests | small Markdown remains in localStorage with original filename and no IndexedDB | 等价替换为宿主契约或浏览器回归 |
| 157 | Large Markdown browser backup and quota fallback tests | large Markdown bypasses limited localStorage and is recoverable from IndexedDB | 等价替换为宿主契约或浏览器回归 |
| 158 | Large Markdown browser backup and quota fallback tests | smaller Markdown that hits an unexpectedly full localStorage also falls back | 保留行为断言 |
| 159 | Large Markdown browser backup and quota fallback tests | when both browser stores fail, only a browser-cache warning is shown once | 保留行为断言 |
| 160 | Large Markdown browser backup and quota fallback tests | large backups restore full Markdown, filename and undo history | 保留行为断言 |
| 161 | Large Markdown browser backup and quota fallback tests | asynchronous recovery cannot overwrite an edit made while database is opening | 保留行为断言 |
| 162 | Large Markdown browser backup and quota fallback tests | an earlier queued IndexedDB write cannot delete a newer localStorage backup | 等价替换为宿主契约或浏览器回归 |
| 163 | Large Markdown browser backup and quota fallback tests | an already-successful disk write is never misreported as a disk failure if browser backup fails | 保留行为断言 |
| 164 | Large Markdown browser backup and quota fallback tests | startup only consults large IndexedDB backup when localStorage has no Markdown | 等价替换为宿主契约或浏览器回归 |
| 165 | Large Markdown input and IME responsiveness tests | IME composition does not mutate, render, count, record history, or autosave mid-composition | 保留行为断言 |
| 166 | Large Markdown input and IME responsiveness tests | ordinary keystrokes defer preview and never scan/fold the entire document | 保留行为断言 |
| 167 | Large Markdown input and IME responsiveness tests | pasted or dropped Markdown still folds embedded Base64 data URLs | 保留行为断言 |
| 168 | Large Markdown input and IME responsiveness tests | editor input event is composition-aware and preview work is not synchronous | 保留行为断言 |
| 169 | Large Markdown input and IME responsiveness tests | preview substitutes cached Blob URLs without expanding Base64 into parser input | 保留行为断言 |
| 170 | Large Markdown input and IME responsiveness tests | preview supports expanded Base64 display without passing data URLs to Marked | 保留行为断言 |
| 171 | Large Markdown input and IME responsiveness tests | unused image Blob URLs are revoked and recreated only if undo restores the image | 保留行为断言 |
| 172 | Large Markdown input and IME responsiveness tests | Base64 status check and outline extraction avoid getMarkdown expansion | 保留行为断言 |
| 173 | Large Markdown input and IME responsiveness tests | preview keeps Base64 examples in code blocks literal while converting real image links | 保留行为断言 |
