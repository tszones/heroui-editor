# 兼容性

| 项目 | 版本 |
| --- | --- |
| React 和 React DOM | 19 |
| HeroUI | 3.0.2 或更新的 3.x |
| Tailwind CSS | 4 |
| `heroui-editor` | 0.10.0，随安装包一起装上 |
| Lexical | 0.54.0，随安装包一起装上 |
| TypeScript | 5.7 或更新，`moduleResolution` 设为 `bundler` |
| 浏览器 | 当前版本的 Chrome、Edge、Safari 和 Firefox |
| `create` 生成的应用 | Node.js 22.13 或更新，或者 Docker |

你的应用里，React、HeroUI、Lexical 和 `heroui-editor` 都只能有一份。如果页面一直空白，控制台又提到 node class 或缺少 context，用 `npm ls lexical heroui-editor` 看看是不是装了两份。

存在浏览器里的文档放在 IndexedDB。清除网站数据会把它们删掉，无痕窗口也可能存不了。不能丢的内容，请用你自己的 `repository`。
