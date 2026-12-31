<h1 align="center">electron-screenshot</h1>
<br/>
<p align="center">
  <img src="https://img.shields.io/badge/screenshot-demo-0ea5e9.svg?style=for-the-badge">
</p>
<p align="center">
  <img alt="vue" src="https://img.shields.io/github/package-json/dependency-version/canvascat/electron-screenshot/vue?logo=vue.js">
  <img alt="vite-plus" src="https://img.shields.io/badge/vite+-unified-646cff.svg">
  <img src="https://img.shields.io/github/license/canvascat/electron-screenshot" alt="GitHub license">
</p>
<br/>

_Online demo: [https://canvascat.github.io/electron-screenshot/](https://canvascat.github.io/electron-screenshot/)_

请使用现代 Chromium / Firefox / Safari 浏览器打开。

## 特性

- **三层 Canvas 渲染**：底图层 / 已提交标注层 / 实时草稿层分离，拖拽预览零全量重绘。
- **GPU 加速马赛克**：通过离屏缩放纹理 + 路径合成实现实时涂抹，多步马赛克与撤销互不干扰。
- **HiDPI / Retina 适配**：自动按 `devicePixelRatio` 放大缓冲区，保持文字与标注锐利。
- **完整标注工具**：文字、矩形、椭圆、直线、箭头、自由画笔、马赛克，支持线宽、字号与颜色拾取。
- **撤销 / 重做与快捷键**：支持 `undo`/`redo`、方向键微调选区、`Shift` 等比/角度约束、像素取色与复制。

## 开发与构建（Vite+ + pnpm）

```bash
pnpm install       # 安装依赖
pnpm run dev       # 启动开发服务器 (vp dev)
pnpm run check     # 运行格式、Lint 与类型检查 (vp check && tsc --runExternalCode --noEmit)
pnpm run fmt       # 自动格式化代码 (vp fmt)
pnpm run test      # 运行单元测试 (vp test)
pnpm run build     # 类型检查并构建生产包 (tsc --runExternalCode --noEmit && vp build)
pnpm run preview   # 预览生产构建产物 (vp preview)
```

## 快捷键

| 快捷键                              | 功能                                       |
| ----------------------------------- | ------------------------------------------ |
| `Esc`                               | 取消文字编辑 / 退出当前标注工具 / 取消选区 |
| `Enter` / 双击选区                  | 确认并复制截图到剪贴板                     |
| `Cmd/Ctrl + S`                      | 保存截图到本地                             |
| `Cmd/Ctrl + Z`                      | 撤销                                       |
| `Cmd/Ctrl + Shift + Z` / `Ctrl + Y` | 重做                                       |
| `C`                                 | 复制鼠标位置 HEX 色值                      |
| `Shift` + 拖拽绘制                  | 约束正方形 / 正圆 / 45° 直线与箭头         |
| 方向键（+ `Shift`）                 | 1px（10px）微调选区位置                    |
| `Cmd/Ctrl + Enter`                  | 在文字工具编辑时立即提交文字               |

## 环境变量

- `VITE_BAIDU_ANALYTICS_ID`：可选，配置后在生产构建时启用统计脚本。

## NOTE

项目当前为纯前端截图标注核心演示，可进一步封装并接入 Electron 主进程与多屏截图能力。
