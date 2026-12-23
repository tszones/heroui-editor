# 真实浏览器测试

用真实的按键、鼠标、触摸和输入法组字，在每个浏览器里走一遍编辑器的各组场景，最后得到一张「浏览器 × 场景」的表。它比单元测试慢得多，所以是单独一条命令，不在每次提交时跑。打字、组字、选区、撤销、手机键盘，以及键盘操作、播报、高对比度和快捷键这几组会在 CI 里用 Chrome 跑一遍（清单在 [browsers-smoke.test.ts](../browsers-smoke.test.ts)）。

```bash
bun run test:browsers                          # 这台电脑上能跑的浏览器全跑
bun run test:browsers --browser chrome --scene paste   # 只跑一个浏览器的一组场景，多组用逗号隔开
bun run test:browsers --repeat 2               # 每个用例跑两遍，找不稳定的
```

结果在 `browser-report/`（`--out` 可改）：`report.md` 是表格，`results.json` 是明细，失败的用例各有一张截图。第一次运行前装浏览器：`bunx playwright install firefox webkit`；Chrome 和 Edge 用系统里装好的。

在 Mac 上还会多跑一个真 Safari（第一次先运行 `sudo safaridriver --enable`）。iPhone 模拟器要先开着，装好 [axe](https://github.com/cameroncooke/AXe)，再写 `--browser ios`。

## 在 GitHub 上跑

推到公开仓库的 `check/<名字>` 分支，[checks.yml](../../.github/workflows/checks.yml) 就会在 GitHub 的机器上把 Linux、Windows、macOS 和 iPhone 模拟器各跑一遍，再测九个框架和空项目安装。每个浏览器的表在那次运行的附件里。分支名里写 `-only-safari-ios` 就只跑这两项。iPhone 那项分三台机器跑，每台大约二十五分钟。公开仓库用标准机器不收费。

## 只用键盘和读屏软件

- `write-document`：一篇文档从标题写到导出，中间全部用键盘。
- `keyboard`：Tab、Escape、工具栏、弹层关掉后焦点回到哪里。
- `announcements`：读屏软件会听到的话，读的是页面里真实的播报区。
- `shortcuts`：把文档「快捷键」页每一行真的按一遍。页面多写或少写一行都会失败。
- `high-contrast`：Windows 高对比度下，焦点、选中项和当前匹配看得见。

录一段给人看，画面下方有按下的键和读屏播报：

```bash
node tests/browsers/record.mjs --test write-document/whole
```

结果是 `browser-report/` 里的 `.webm`，旁边的 `recording.json` 写着用了几次鼠标，应该是 0。

## 改了编辑器以后

改到选区、输入法、剪贴板、拖动或触屏时跑相关的那组场景。上线前跑全套。

改到表格、它的样式，或者跟着每次按键、滚动运行的代码时，跑 `--scene table-speed`。它把 300 行 12 列的表、10 行的小表和同样长的普通文字放在一起量，机器忙的时候看比值；数字写在 `report.md` 里，一个浏览器大约两分钟。数字跟着机器变，所以只在写明这个名字时才跑，不算在全套里。

## 加一个用例

在 `scenes/` 里对应的文件加一项。`t` 是 [editor-page.mjs](editor-page.mjs) 里的操作：`open` 打开一份文档，`click`、`drag`、`select`、`press`、`type` 都走浏览器的真实输入，`markdown()` 和 `blocks()` 读结果。

- 不要直接改编辑器状态，那样测不出浏览器的差别。
- 用到剪贴板、按住鼠标或组字的用例加 `alone: true`。这些东西整个浏览器只有一份，并行会互相抢。
- 某个浏览器确实测不了时，用 `skip` 返回原因，它会写进表里。

## 每个浏览器怎么测的

- **中文组字**：Chrome 和 Edge 用 `Input.imeSetComposition`；Firefox 用它自己的 `nsITextInputProcessor`。两种都产生可信的组字事件，但不经过系统输入法。
- **WebKit**：Playwright 的 WebKit 和 Safari 用同一个内核，剪贴板、字体和输入法不同，也没有组字接口。它通过不代表 Safari 一定没问题。
- **Firefox**：Playwright 自带的版本，不是系统里装的那个。
- **Android 和 iPhone 尺寸**：手机尺寸加触摸事件，不是真手机，没有屏幕键盘。
- **真 Safari**：Playwright 接不上，用系统自带的 `safaridriver`。`webdriver*.mjs` 把场景用到的那部分 Playwright 接口接到它上面。没有组字接口，所以中文组字测不了。快捷键按 Mac 的习惯换：Control 换成 Command，Home 在文字里换成 Command+←。按着 Shift 或 Option 再按方向键、F10 这类键时，驱动给的键名是错的，这些键改用系统按键（`osascript`）发，自己的 Mac 上第一次会问要不要允许。
- **iPhone 和 iPad 模拟器**：苹果的 iOS 系统和里面的 Safari，会弹出屏幕键盘。`axe` 在模拟器屏幕上真的点和按键（`simulator*.mjs`），页面自己向测试程序要下一步要做的事、把结果送回来（`page-line.mjs`）。不用 Safari 自带的驱动：它点一下弹不出键盘，按键也变不成字。按键算外接键盘，不是一个个点屏幕键盘，所以自动更正和联想测不到。轻点时光标落在词的边上，要放到词中间得拖动光标；测试里用设置选区代替这一步。
