# Gemini 星灵喵 ✦ Windows 原生透明桌面宠物

一款基于 Electron 构建的 **Windows 原生全透明互动桌面宠物**（无需浏览器、无需配置任何环境，直接下载 `.exe` 安装包即可在 Windows 桌面上运行）。

## 📥 一键下载 Windows 桌面版（直接运行，无需网页）

| 版本类型 | 直接下载链接 | 说明 |
| :--- | :--- | :--- |
| **💿 标准桌面安装包（推荐）** | [**点击直接下载 `Gemini-Desktop-Pet-Setup-v1.1.0.exe`**](https://github.com/yipingezi-hash/gemini-desktop-pet/releases/download/v1.1.0/Gemini-Desktop-Pet-Setup-v1.1.0.exe) | 含安装向导，支持自选安装目录、自动创建桌面快捷方式与开始菜单图标，支持系统托盘**开机自启** |
| **📦 免安装单文件桌面版** | [**点击直接下载 `Gemini-Desktop-Pet-Portable-v1.1.0.exe`**](https://github.com/yipingezi-hash/gemini-desktop-pet/releases/download/v1.1.0/Gemini-Desktop-Pet-Portable-v1.1.0.exe) | 免安装绿色版，下载后直接双击即可在桌面上召唤星灵喵 |

> 也可以前往 [**Releases 发布页**](https://github.com/yipingezi-hash/gemini-desktop-pet/releases/tag/v1.1.0) 查看版本详情并下载。  
> *提示：首次运行若弹出 Windows SmartScreen 提示，点击「更多信息」→「仍要运行」即可。*

---

## 🐾 桌面交互指南

- **全屏透明无边框 + 像素级鼠标穿透**：星灵喵可直接在你的 Windows 桌面上自由散步，透明空白区域完全不影响正常点击桌面图标和其他软件窗口。
- **左键拖拽与位置记忆**：鼠标左键按住星灵喵即可拖放到桌面任意位置，松手后自动记住落点。
- **唤出悬浮控制面板与状态栏**：
  - 鼠标移到星灵喵身上，头顶会轻量浮现 `✦ 状态`（悬停查看等级/心情/饱食/星能/番茄钟/设置）与 `🎛️ 面板` 快捷按钮。
  - **双击角色**、点击 `🎛️ 面板` 或 **右键点击角色** 即可在角色旁边弹出防屏幕边缘溢出的紧凑互动/换装/对话面板。
- **多状态全身动画与独立换装**：
  - 内置待机、挥手、害羞、吃星饼、自由散步、抱星睡觉、委屈哭哭、生气 180° 转身等 46 张高精细度全身立绘。
  - 7 件独立穿脱衣物单品（星发饰、荷叶宽袖、星空外裙、荷叶内衬裙、星纱裹衬、过膝长袜、蝴蝶结短靴）+ 星空卫衣套装，支持单品拖回穿戴与**桌宠自动走过去捡衣穿回**。
- **右下角系统托盘**：支持显示/隐藏桌宠、置顶切换、打开控制面板、重置位置、开机自启开关与退出程序。

---

## 🛠️ 开发者二次构建说明

```bash
# 1. 安装依赖
npm install

# 2. 本地启动透明桌面宠物
npm run dev:pet

# 3. 重新打包 Windows 安装包与免安装 exe（输出至 dist/ 目录）
npm run build:exe
```

> 自定义语音文字：直接编辑 `public/voice-lines.js` 中对应序号（1～107）的文本后重新运行或打包即可。
