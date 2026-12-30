# 基线断言迁移清单

[基线](https://github.com/rarnhe/lengyi-markdown-editor/tree/f27b4219bd8bb53d7dada1885817674e4c6f1f59) · [历史测试报告](https://github.com/rarnhe/lengyi-markdown-editor/blob/f27b4219bd8bb53d7dada1885817674e4c6f1f59/test_report.md) · [下载旧版](https://raw.githubusercontent.com/rarnhe/lengyi-markdown-editor/f27b4219bd8bb53d7dada1885817674e4c6f1f59/dist/markdown-editor.html)

旧版 tests/run_tests.mjs 及下表中除 test_default_folder.mjs 外的 10 个测试文件直接依赖 assets/index.html。旧入口由 npm test 和独立的基线 CI 取代。默认目录测试另依赖 workspace.js，一并列入。按固定提交的执行顺序核对 173 项，A 编号为新版验收目标，尚未迁移的断言继续由旧版运行。

旧页面先恢复草稿，导出 Markdown 并核对图片。新服务不能跨来源读取旧数据库。

| ID | 原文件 | 原断言 | 去向 | 验收 |
| --- | --- | --- | --- | --- |
| 1 | test_default_folder.mjs | file URL names preserve spaces, Unicode and all but the last extension | 替换为宿主目录与文件契约 | A10 |
| 2 | test_default_folder.mjs | existing folder is reused and refusal never requests creation | 替换为宿主目录与文件契约 | A10 |
| 3 | test_default_folder.mjs | permission errors are never treated as missing folders | 替换为宿主目录与文件契约 | A10 |
| 4 | test_default_folder.mjs | upgrade removes both legacy folder stores and draft paths without losing Markdown | 替换为宿主目录与文件契约 | A10 |
| 5 | test_default_folder.mjs | startup tries Documents directly and a blocked picker can be retried | 替换为宿主目录与文件契约 | A10 |
| 6 | test_editor.mjs | standalone HTML editor and companion i18n.js exist | 替换为三脚本构建及离线依赖检查 | A24 |
| 7 | test_editor.mjs | import and export preserve Markdown as plain text | 保留行为，浏览器回归 | A12 |
| 8 | test_editor.mjs | both image insertion paths remain available | 保留行为，浏览器回归 | A09 |
| 9 | test_editor.mjs | translations remain available in all 10 existing languages | 保留交互，仅验中英词典 | A25 |
| 10 | test_editor.mjs | no npm toolchain or added runtime dependencies | 替换为三脚本构建及离线依赖检查 | A21 |
| 11 | test_editor.mjs | Base64 images fold to markers, expand to exact original data, and keep external links | 保留行为，浏览器回归 | A09 |
| 12 | test_editor.mjs | save and editing use full Markdown even while Base64 is hidden; toggling is lossless | 保留行为，浏览器回归 | A09 |
| 13 | test_editor.mjs | pasting data URLs into a folded textarea preserves cursor and complete image | 保留行为，浏览器回归 | A09 |
| 14 | test_editor.mjs | small data and ordinary Markdown remain unchanged | 保留行为，浏览器回归 | A09 |
| 15 | test_editor.mjs | right pane is preview-only with no source-mode runtime | 保留行为，浏览器回归 | A08 |
| 16 | test_editor.mjs | copying hidden Base64 transfers complete Markdown, not a placeholder | 保留行为，浏览器回归 | A09 |
| 17 | test_editor.mjs | import/export have no separate frame and share the utilities row | 保留行为，浏览器回归 | A16 |
| 18 | test_editor.mjs | rename uses a basename and the tab retains full filename | 保留行为，浏览器回归 | A14 |
| 19 | test_editor.mjs | Base64 status is read-only, appears after Edit, and preview uses complete Markdown | 保留行为，浏览器回归 | A09 |
| 20 | test_editor.mjs | counter counts rendered text, not Markdown syntax, image alt text or Base64 | 保留行为，浏览器回归 | A03 |
| 21 | test_editor.mjs | single Chinese README replaces duplicate language files and documents standalone build | 替换为三脚本构建及离线依赖检查 | A21 |
| 22 | test_editor.mjs | outline extracts headings from Markdown without preview-source mode | 保留行为，浏览器回归 | A02 |
| 23 | test_editor.mjs | outline panel persists visibility and width with ten-language labels | 保留交互，仅验中英词典 | A25 |
| 24 | test_editor.mjs | Mermaid SVG labels are counted and the count refreshes after render promise | 保留行为，浏览器回归 | A03 |
| 25 | test_editor.mjs | code-block toolbar always inserts a fenced block, with an editable body | 保留行为，浏览器回归 | A04 |
| 26 | test_editor.mjs | Standard layout keeps independent editor and outline fold controls | 保留行为，浏览器回归 | A02 |
| 27 | test_editor.mjs | outline collapse arrow moves to the left, switches direction and preserves width | 保留行为，浏览器回归 | A02 |
| 28 | test_editor.mjs | ten languages use outline titles without obsolete view options | 保留交互，仅验中英词典 | A25 |
| 29 | test_editor.mjs | Reading mode hides editing chrome and replaces Page Fullscreen | 保留行为，浏览器回归 | A01 |
| 30 | test_editor.mjs | Reading mode toggle preserves the previous standard editor and outline states | 保留行为，浏览器回归 | A01 |
| 31 | test_editor.mjs | Reading outline position clamps to window and responds to resize | 保留行为，浏览器回归 | A02 |
| 32 | test_editor.mjs | Reading outline drag uses pointer events and remembers the bounded position | 保留行为，浏览器回归 | A02 |
| 33 | test_editor.mjs | Reading mode translations, refresh restore and outline navigation remain functional | 保留行为，浏览器回归 | A01 |
| 34 | test_editor.mjs | preview title centers the file selector; rendered count lives in the footer | 保留行为，浏览器回归 | A10 |
| 35 | test_editor.mjs | browser tab keeps Markdown import time after autosave, manual save and export | 保留行为，浏览器回归 | A01 |
| 36 | test_editor.mjs | responsive overflow moves one control at a time using actual available width | 保留行为，浏览器回归 | A01 |
| 37 | test_editor.mjs | directional movement converges at both edges without forcing intermediate positions | 保留行为，浏览器回归 | A02 |
| 38 | test_editor.mjs | native scroll events mirror wheel and scrollbar dragging, without a feedback loop | 保留行为，浏览器回归 | A02 |
| 39 | test_editor.mjs | reading-mode outline jumps to preview without focusing or scrolling the hidden editor | 保留行为，浏览器回归 | A02 |
| 40 | test_editor.mjs | image export success/error notifications stay in front of the blurred overlay | 保留行为，浏览器回归 | A16 |
| 41 | test_editor.mjs | textarea measurement uses its actual client width, accounting for scrollbar wrapping | 保留行为，浏览器回归 | A02 |
| 42 | test_editor.mjs | deep and last editor headings can always be brought to top with verified scroll room | 保留行为，浏览器回归 | A02 |
| 43 | test_editor.mjs | dead proportional sync and orphan Standard/fullscreen handlers have been removed | 保留行为，浏览器回归 | A02 |
| 44 | test_editor.mjs | standard-mode outline aligns both headings without cross-pane correction | 保留行为，浏览器回归 | A02 |
| 45 | test_editor.mjs | cleaned help content and Chinese README reflect current editor behavior | 保留行为，浏览器回归 | A25 |
| 46 | test_editor.mjs | More menu toggles independently of the footer language menu | 保留行为，浏览器回归 | A01 |
| 47 | test_editor.mjs | theme action swaps 夜间 and 日间 on click, language change and stored dark theme | 保留行为，浏览器回归 | A01 |
| 48 | test_editor.mjs | filename is editable only via the workspace menu | 保留行为，浏览器回归 | A14 |
| 49 | test_editor.mjs | link editing uses a standard modal and captures the selected text before focusing URL | 保留行为，浏览器回归 | A04 |
| 50 | test_editor.mjs | main inline JavaScript and translations parse without new runtime dependencies | 替换为三脚本构建及离线依赖检查 | A22 |
| 51 | test_editor.mjs | format tools and More remain on one row even at very narrow widths | 保留行为，浏览器回归 | A01 |
| 52 | test_editor.mjs | footer language button is text-only and reflects the selected language | 保留行为，浏览器回归 | A25 |
| 53 | test_editor.mjs | rename and create actions are localized in every language | 保留交互，仅验中英词典 | A25 |
| 54 | test_editor.mjs | footer reading button is icon-only, accessible, and enters reading mode | 保留行为，浏览器回归 | A01 |
| 55 | test_editor.mjs | floating outline offers a separate theme button beside Exit, without dragging | 保留行为，浏览器回归 | A01 |
| 56 | test_editor.mjs | file menu is centered and its actions follow theme colors | 保留行为，浏览器回归 | A10 |
| 57 | test_editor.mjs | read-only folded status appears only for embedded Base64 images | 保留行为，浏览器回归 | A09 |
| 58 | test_editor.mjs | View menu chevron points left in overflow while remaining down inline | 保留行为，浏览器回归 | A01 |
| 59 | test_editor.mjs | Export and View overflow triggers are left-aligned and keep menus | 保留行为，浏览器回归 | A01 |
| 60 | test_editor.mjs | footer Language menu opens upward and maintains expanded state | 保留行为，浏览器回归 | A25 |
| 61 | test_editor.mjs | clicking inline Language must not be closed by the inactive More menu | 保留行为，浏览器回归 | A25 |
| 62 | test_editor.mjs | editor collapse hides scrollable textarea exactly as outline collapse hides its list | 保留行为，浏览器回归 | A02 |
| 63 | test_editor.mjs | preview header contains the file selector, with count in footer | 保留行为，浏览器回归 | A10 |
| 64 | test_editor.mjs | preview bottom-edge progress reaches 100% at the document bottom | 保留行为，浏览器回归 | A02 |
| 65 | test_editor.mjs | right-top code label follows fenced language and is empty without one | 保留行为，浏览器回归 | A08 |
| 66 | test_editor.mjs | collapsed and expanded editor headings use the localized Edit label | 保留行为，浏览器回归 | A02 |
| 67 | test_editor.mjs | exports still use the current document after moving rename to the menu | 保留行为，浏览器回归 | A16 |
| 68 | test_editor.mjs | expanded Base64 uses shorter textarea segment; folded mode stays unchanged | 保留行为，浏览器回归 | A09 |
| 69 | test_editor.mjs | expanded-mode measurement ignores the quantity of Base64 data before a late heading | 保留行为，浏览器回归 | A09 |
| 70 | test_editor.mjs | outline targets map through actual folded placeholders, including IDs crossing 9 to 10 | 保留行为，浏览器回归 | A02 |
| 71 | test_editor.mjs | editor Ctrl/Cmd+S saves directly; Shift+S and unrelated shortcuts remain untouched | 保留行为，浏览器回归 | A12 |
| 72 | test_editor.mjs | removed webpage conversion is absent from markup and runtime | 保留行为，浏览器回归 | A24 |
| 73 | test_editor.mjs | standalone builder keeps file-origin image previews on Data URLs | 替换为 HTTP 预览及导出原图校验 | A32 |
| 74 | test_editor.mjs | standalone full build accepts LF and CRLF with flexible function spacing | 替换为三脚本构建及离线依赖检查 | A22 |
| 75 | test_editor.mjs | scrolling format toolbar stretches the overflow group and button without clipping its menu | 保留行为，浏览器回归 | A01 |
| 76 | test_editor.mjs | help attribution and contact are removed from default markup and all translations | 保留行为，浏览器回归 | A25 |
| 77 | test_column_edit.mjs | Alt+Shift toggles visible column mode; Esc returns to ordinary editing | 保留行为，浏览器回归 | A05 |
| 78 | test_column_edit.mjs | arrow keys extend rectangular selection and replace multiple rows in one history action | 保留行为，浏览器回归 | A05 |
| 79 | test_column_edit.mjs | paste different lines into rectangular selection without padding short rows | 保留行为，浏览器回归 | A05 |
| 80 | test_column_edit.mjs | click-drag coordinates respect scrolling, font padding and line height | 保留行为，浏览器回归 | A05 |
| 81 | test_column_edit.mjs | copy is a rectangular plain text selection | 保留行为，浏览器回归 | A05 |
| 82 | test_column_edit.mjs | Backspace deletes a single column from all selected rows | 保留行为，浏览器回归 | A05 |
| 83 | test_column_edit.mjs | folded Base64 placeholder cannot be partially modified | 保留行为，浏览器回归 | A05 |
| 84 | test_column_edit.mjs | column insertText uses beforeinput; normal editor input remains available after exit | 保留行为，浏览器回归 | A05 |
| 85 | test_column_edit.mjs | typing one printable key inserts the same character on every selected row | 保留行为，浏览器回归 | A05 |
| 86 | test_column_edit.mjs | one-line paste repeats across the entire selected rectangle | 保留行为，浏览器回归 | A05 |
| 87 | test_column_edit.mjs | plain click exits column mode and restores a collapsed caret | 保留行为，浏览器回归 | A05 |
| 88 | test_column_edit.mjs | column mode does not override textarea typography or show a mode badge | 保留行为，浏览器回归 | A05 |
| 89 | test_column_edit.mjs | rectangular drag suppresses native selection from mouse down through mouse up | 保留行为，浏览器回归 | A05 |
| 90 | test_column_edit.mjs | vertical drag uses initial row column even across short and empty rows | 保留行为，浏览器回归 | A05 |
| 91 | test_column_edit.mjs | arrow keys move all mouse-created carets together | 保留行为，浏览器回归 | A05 |
| 92 | test_column_edit.mjs | wrapped visual rows map to one logical caret and subsequent paragraph | 保留行为，浏览器回归 | A05 |
| 93 | test_column_edit.mjs | IME commit replays text on all logical carets | 保留行为，浏览器回归 | A05 |
| 94 | test_column_edit.mjs | text clipboard takes precedence over raster clipboard in column mode | 保留行为，浏览器回归 | A05 |
| 95 | test_column_edit.mjs | successive input and paste retain independent caret positions without padding | 保留行为，浏览器回归 | A05 |
| 96 | test_column_edit.mjs | mouse drag resolves each row by measured pixel position, not shared character count | 保留行为，浏览器回归 | A05 |
| 97 | test_column_edit.mjs | a short anchor row does not clamp a rightward rectangular drag | 保留行为，浏览器回归 | A05 |
| 98 | test_column_edit.mjs | cut copies rectangular text and deletes it in one transaction | 保留行为，浏览器回归 | A05 |
| 99 | test_preview_columns.mjs | header behaves like body, vertical drag includes blank values | 保留行为，浏览器回归 | A07 |
| 100 | test_preview_columns.mjs | reversed body drag keeps row order and empty cells | 保留行为，浏览器回归 | A07 |
| 101 | test_preview_columns.mjs | drag scroll accelerates near either edge and stays inside the source table | 保留行为，浏览器回归 | A07 |
| 102 | test_preview_columns.mjs | Chrome handles light/dark table borders, preview focus, rounded selection corners, edge scrolling, preview gestures, single-column paste and HTML tables | 保留行为，浏览器回归 | A07 |
| 103 | test_table_paste.mjs | replace selection with a separate Markdown block and undo/redo in one step | 保留行为，浏览器回归 | A06 |
| 104 | test_table_paste.mjs | preserve blank cells, backslashes, literal tags and pipes | 保留行为，浏览器回归 | A06 |
| 105 | test_table_paste.mjs | avoid guessing on prose, CSV, single column/row, uneven TSV and Markdown | 保留行为，浏览器回归 | A06 |
| 106 | test_table_paste.mjs | bypass code blocks, column editing, composition, and plain paste | 保留行为，浏览器回归 | A06 |
| 107 | test_clipboard_image.mjs | PPT PNG clipboard image is pasted as Markdown Base64 and folded in editor | 保留行为，浏览器回归 | A09 |
| 108 | test_clipboard_image.mjs | Among multiple clipboard variants prefer PNG over GIF or JPEG | 保留行为，浏览器回归 | A09 |
| 109 | test_clipboard_image.mjs | PPT clipboard MIME can be on DataTransferItem when File.type is blank | 保留行为，浏览器回归 | A09 |
| 110 | test_clipboard_image.mjs | Unsupported image in clipboard.files without items shows a helpful warning | 保留行为，浏览器回归 | A09 |
| 111 | test_clipboard_image.mjs | ClipboardData.files fallback handles image without items | 保留行为，浏览器回归 | A09 |
| 112 | test_clipboard_image.mjs | Ordinary text paste remains native and does not modify the editor | 保留行为，浏览器回归 | A09 |
| 113 | test_clipboard_image.mjs | Unsupported PPT EMF-only clipboard receives a warning without injecting fake Base64 | 保留行为，浏览器回归 | A09 |
| 114 | test_clipboard_image.mjs | Unsupported image with text/plain leaves native text paste untouched | 保留行为，浏览器回归 | A09 |
| 115 | test_clipboard_image.mjs | Images larger than 5 MiB are rejected before FileReader | 保留行为，浏览器回归 | A09 |
| 116 | test_clipboard_image.mjs | 2-5 MiB clipboard images require confirmation; cancellation does not mutate content | 保留行为，浏览器回归 | A09 |
| 117 | test_clipboard_image.mjs | FileReader failure leaves editor content and undo history unchanged | 保留行为，浏览器回归 | A09 |
| 118 | test_clipboard_image.mjs | Async image paste preserves original selection when editor is unchanged | 保留行为，浏览器回归 | A09 |
| 119 | test_clipboard_image.mjs | Async paste never replaces text entered after the clipboard event | 保留行为，浏览器回归 | A09 |
| 120 | test_clipboard_image.mjs | Clipboard image uses only native APIs and all translations are present | 保留交互，仅验中英词典 | A09 |
| 121 | test_word_base64_undo.mjs | Ctrl+Z and Ctrl+Y reuse exactly the same visible Base64 identifier | 直接导入媒体和历史模块 | A17 |
| 122 | test_word_base64_undo.mjs | after 30 images Ctrl+Z never renumbers #28 or other unchanged images | 直接导入媒体和历史模块 | A17 |
| 123 | test_word_base64_undo.mjs | same image URI keeps its existing marker after deletion and history restore | 直接导入媒体和历史模块 | A17 |
| 124 | test_word_base64_undo.mjs | identical image URI shares a stable identity without losing either picture | 直接导入媒体和历史模块 | A17 |
| 125 | test_word_base64_undo.mjs | new clipboard/image insertion receives a new ID, older image remains stable | 直接导入媒体和历史模块 | A17 |
| 126 | test_word_base64_undo.mjs | Word printable A4 text width is exactly 15.92cm regardless of original image size | 保留行为，浏览器回归 | A16 |
| 127 | test_word_base64_undo.mjs | very tall images retain original aspect: no fixed max height and no cropping | 保留行为，浏览器回归 | A16 |
| 128 | test_word_base64_undo.mjs | Word HTML emits physical width and proportional height in attributes and CSS | 保留行为，浏览器回归 | A16 |
| 129 | test_word_base64_undo.mjs | history snapshots and edits store folded text patches, never duplicate Base64 payloads | 直接导入媒体和历史模块 | A17 |
| 130 | test_word_base64_undo.mjs | incremental history can undo and redo text and image-resource references | 直接导入媒体和历史模块 | A17 |
| 131 | test_word_base64_undo.mjs | history limit folds the oldest patch into its base snapshot without losing undo/redo | 直接导入媒体和历史模块 | A17 |
| 132 | test_word_base64_undo.mjs | Ctrl+Z flushes pending input into a patch before undoing it | 直接导入媒体和历史模块 | A17 |
| 133 | test_image_links.mjs | read-only folded state appears after Edit, not a toggle | 保留行为，浏览器回归 | A09 |
| 134 | test_image_links.mjs | Markdown image scanner skips fenced code and finds Base64, remote images | 保留行为，浏览器回归 | A08 |
| 135 | test_image_links.mjs | source measurement caches mirror geometry during scrolling and refreshes on width changes | 保留行为，浏览器回归 | A08 |
| 136 | test_image_links.mjs | matching images draw two green highlights and one tapered VS Code-style connector | 保留行为，浏览器回归 | A08 |
| 137 | test_image_links.mjs | matched megabyte-size image sources are not repeatedly compared on scroll | 保留行为，浏览器回归 | A08 |
| 138 | test_image_links.mjs | unmatched/offscreen images, reading, collapsed and mobile views omit links | 保留行为，浏览器回归 | A08 |
| 139 | test_image_links.mjs | connections update on scroll, image load, rendering and pane resizing | 保留行为，浏览器回归 | A08 |
| 140 | test_image_links.mjs | Base64 source matches its rendered Blob URL through the existing cache | 保留行为，浏览器回归 | A08 |
| 141 | test_image_links.mjs | remote image matching remains URL-based after adding Blob URL matching | 保留行为，浏览器回归 | A08 |
| 142 | test_image_links.mjs | raw Base64 Markdown image rows also pair with their cached Blob URL | 保留行为，浏览器回归 | A08 |
| 143 | test_image_links.mjs | Blob URL connector lookup reuses the existing cache without decoding image bytes | 保留行为，浏览器回归 | A08 |
| 144 | test_file_save.mjs | last location handle survives a fresh editor context through IndexedDB | 删除跨会话目录记忆，验证关闭解除关联 | A10 |
| 145 | test_file_save.mjs | import and export pickers share the remembered directory and picker ID | 删除跨会话目录记忆，验证关闭解除关联 | A10 |
| 146 | test_file_save.mjs | first Ctrl+S chooses a file once, then overwrites that selected file | 替换为宿主目录与文件契约 | A12 |
| 147 | test_file_save.mjs | imported Markdown with unchanged title is overwritten directly without a save picker | 替换为宿主目录与文件契约 | A12 |
| 148 | test_file_save.mjs | renaming imported Markdown creates a new file in the original directory | 替换为宿主目录与文件契约 | A14 |
| 149 | test_file_save.mjs | import-time permission is requested before getFile and original handle is passed to loader | 替换为宿主目录与文件契约 | A10 |
| 150 | test_file_save.mjs | loadFile stores imported handle and its disk filename; handle-less imports clear association | 替换为宿主目录与文件契约 | A12 |
| 151 | test_file_save.mjs | denied imported-file permission prevents writing instead of silently falling back to another file | 替换为宿主目录与文件契约 | A12 |
| 152 | test_file_save.mjs | renamed-file picker cancellation preserves original association and does not overwrite it | 替换为宿主目录与文件契约 | A12 |
| 153 | test_file_save.mjs | unsupported File System Access API retains Ctrl+S download fallback | 替换为宿主目录与文件契约 | A12 |
| 154 | test_file_save.mjs | failed write does not claim success or persist a successful disk save | 替换为宿主目录与文件契约 | A12 |
| 155 | test_file_save.mjs | toolbar has no Markdown save/export commands; Ctrl+S is the only Markdown save command | 保留行为，浏览器回归 | A12 |
| 156 | test_browser_backup.mjs | small Markdown remains in localStorage with original filename and no IndexedDB | 替换为跨端口草稿与失败恢复 | A19 |
| 157 | test_browser_backup.mjs | large Markdown bypasses limited localStorage and is recoverable from IndexedDB | 替换为跨端口草稿与失败恢复 | A19 |
| 158 | test_browser_backup.mjs | smaller Markdown that hits an unexpectedly full localStorage also falls back | 替换为跨端口草稿与失败恢复 | A19 |
| 159 | test_browser_backup.mjs | when both browser stores fail, only a browser-cache warning is shown once | 替换为跨端口草稿与失败恢复 | A19 |
| 160 | test_browser_backup.mjs | large backups restore full Markdown, filename and undo history | 替换为跨端口草稿与失败恢复 | A19 |
| 161 | test_browser_backup.mjs | asynchronous recovery cannot overwrite an edit made while database is opening | 替换为跨端口草稿与失败恢复 | A19 |
| 162 | test_browser_backup.mjs | an earlier queued IndexedDB write cannot delete a newer localStorage backup | 替换为跨端口草稿与失败恢复 | A19 |
| 163 | test_browser_backup.mjs | an already-successful disk write is never misreported as a disk failure if browser backup fails | 替换为跨端口草稿与失败恢复 | A19 |
| 164 | test_browser_backup.mjs | startup only consults large IndexedDB backup when localStorage has no Markdown | 替换为跨端口草稿与失败恢复 | A19 |
| 165 | test_large_markdown_performance.mjs | IME composition does not mutate, render, count, record history, or autosave mid-composition | 保留行为，浏览器回归 | A03 |
| 166 | test_large_markdown_performance.mjs | ordinary keystrokes defer preview and never scan/fold the entire document | 保留行为，浏览器回归 | A18 |
| 167 | test_large_markdown_performance.mjs | pasted or dropped Markdown still folds embedded Base64 data URLs | 保留行为，浏览器回归 | A09 |
| 168 | test_large_markdown_performance.mjs | editor input event is composition-aware and preview work is not synchronous | 保留行为，浏览器回归 | A03 |
| 169 | test_large_markdown_performance.mjs | preview substitutes cached Blob URLs without expanding Base64 into parser input | 保留行为，浏览器回归 | A09 |
| 170 | test_large_markdown_performance.mjs | preview supports expanded Base64 display without passing data URLs to Marked | 保留行为，浏览器回归 | A09 |
| 171 | test_large_markdown_performance.mjs | unused image Blob URLs are revoked and recreated only if undo restores the image | 保留行为，浏览器回归 | A09 |
| 172 | test_large_markdown_performance.mjs | Base64 status check and outline extraction avoid getMarkdown expansion | 保留行为，浏览器回归 | A18 |
| 173 | test_large_markdown_performance.mjs | preview keeps Base64 examples in code blocks literal while converting real image links | 保留行为，浏览器回归 | A09 |
