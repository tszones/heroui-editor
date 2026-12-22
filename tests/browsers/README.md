# 真实浏览器测试

用真实的按键、鼠标、触摸和输入法组字，在每个浏览器里走一遍编辑器的各组场景，最后得到一张「浏览器 × 场景」的表。它比单元测试慢得多，所以是单独一条命令，不在每次提交时跑。只有打字、组字、选区、撤销和手机键盘这几组会在 CI 里用 Chrome 跑一遍（[browsers-smoke.test.ts](../browsers-smoke.test.ts)）。

```bash
bun run test:browsers                          # 这台电脑上能跑的浏览器全跑
bun run test:browsers --browser chrome --scene paste   # 只跑一个浏览器的一组场景，多组用逗号隔开
bun run test:browsers --repeat 2               # 每个用例跑两遍，找不稳定的
```

结果在 `browser-report/`（`--out` 可改）：`report.md` 是表格，`results.json` 是明细，失败的用例各有一张截图。第一次运行前装浏览器：`bunx playwright install firefox webkit`；Chrome 和 Edge 用系统里装好的。

## 改了编辑器以后

改到选区、输入法、剪贴板、拖动或触屏时跑相关的那组场景。上线前跑全套。

## 加一个用例

在 `scenes/` 里对应的文件加一项。`t` 是 [editor-page.mjs](editor-page.mjs) 里的操作：`open` 打开一份文档，`click`、`drag`、`select`、`press`、`type` 都走浏览器的真实输入，`markdown()` 和 `blocks()` 读结果。

- 不要直接改编辑器状态，那样测不出浏览器的差别。
- 用到剪贴板、按住鼠标或组字的用例加 `alone: true`。这些东西整个浏览器只有一份，并行会互相抢。
- 某个浏览器确实测不了时，用 `skip` 返回原因，它会写进表里。

## 每个浏览器怎么测的

- **中文组字**：Chrome 和 Edge 用 `Input.imeSetComposition`；Firefox 用它自己的 `nsITextInputProcessor`。两种都产生可信的组字事件，但不经过系统输入法。
- **WebKit**：Playwright 的 WebKit 和 Safari 用同一个内核，剪贴板、字体和输入法不同，也没有组字接口。它通过不代表 Safari 一定没问题。
- **Firefox**：Playwright 自带的版本，不是系统里装的那个。
- **手机**：手机尺寸加触摸事件，不是真手机，没有屏幕键盘。
