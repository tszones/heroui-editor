# Clipboard samples

Each file is the `text/html` another application puts on the clipboard, with our own
sample text. `<case>.plain.txt` is the matching `text/plain`
and `<case>.rtf.txt` the matching `text/rtf`. The `.txt` ending keeps the
formatter away: white space and unclosed tags are part of the sample.

`expected/<case>.txt` is the result for every source. `expected/<source>/<case>.txt`
replaces it where the source carries less or more. Write expectations from what the
source document shows, never from what the importer returns.

| Source | Where the markup comes from |
| --- | --- |
| `github`, `vscode` | Copied in Chrome from pages rendered by GitHub's Markdown API and by Monaco |
| `google-sheets`, `notion`, `feishu`, `yuque` | Structure of real copies from public pages, with the text replaced |
| `google-docs` | Structure of the samples in the Lexical test suite (MIT) |
| `word`, `word-mac`, `excel` | Structure of the samples in the Microsoft RoosterJS test suite (MIT) |
| `libreoffice` | Exported by LibreOffice 26.2 with the filter it uses for the clipboard; `widths` by Calc |
| `wechat` | Written from the published article structure, then copied in Chrome |
| `safari` | Copied in WebKit from a web page, with the styles removed |
| `wps` | Written from descriptions of its Word-like output; not yet checked against WPS |
| `markdown` | Plain text |
| `plain-text` | Plain text without any Markdown |

`widths` is `merged` or `table` with columns of different widths, written the way each
source writes them.

Not taken from a real copy: the list level and code block markup in `yuque`.
