# 真安卓键盘测试

用手指点软键盘上的键，在安卓 Chrome 里写字、选字、点工具栏，再读屏幕和文档核对。按键走真正的输入法（Gboard），所以能测出组字、自动更正、键盘遮挡和系统菜单的问题；`test:browsers` 里的 `android` 只是手机尺寸的桌面 Chrome，测不到这些。

```bash
bun run test:android                                   # 连着的手机或模拟器上跑全部场景
bun run test:android --scene typing/,keyboard/caret    # 只跑几个
bun run test:android --record                          # 每个场景录屏
```

需要 `adb`（`ANDROID_HOME` 或 `ADB` 指向它），默认设备是 `emulator-5570`，用 `--serial` 换。结果在 `android-report/`：`results.json`，失败的场景各有一张截图。

## 准备设备

- 系统镜像用 `google_apis`，里面有 Chrome 和 Gboard。先打开一次 Chrome，过掉欢迎页。
- 模拟器设 `hw.keyboard=no`，否则 Gboard 只显示一条小工具条。
- 键盘装英文 QWERTY 和中文拼音（26 键）两种，每组场景开始前会自己切换；没装拼音时 `pinyin/` 各项算失败。Gboard 的拼音设置里打开「内嵌显示拼音」（Inline composing），才测得到组字。
- Gboard 的「按键长按延迟」（Key long press delay）拉到最长。机器忙时点一下会变成长按，打出键角上的小数字，普通文本框里也一样。
- 按键位置按屏幕宽度和密度算，见 [keyboard.mjs](keyboard.mjs)。

## 写场景时注意

- 判断有没有丢字，和普通文本框比：同样的按键打进 `#plain`，两边应当一样。Gboard 会自动更正，不能和按下的字母比。
- 换页前等键盘收起，点进去以后等它弹出，`open` 和 `tapText` 已经这样做了。
- 要改编辑器状态就点按钮、打字，不要用调试接口塞文字。
