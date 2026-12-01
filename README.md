# CoCo 一年级数学英语大冒险 · Grade 1 Math & English Adventure

一款面向小学一年级学生的动画互动数学与英语启蒙网页应用，**100% 纯静态**，可直接部署至 Cloudflare Pages。

## ✨ 核心特性
- **完整覆盖小学一年级上下册 40 课**：上册 20 课 + 下册 20 课，循序渐进的闯关解锁模式（支持自由选课开关）。
- **自然儿童神经语音（`en-US-AnaNeural`）**：内置 183 条裁切静音后的整句 + 词汇 MP3（2.6 MB），Web Audio API 无缝调度播放，零后台依赖。
- **跨版本永久存档**：采用固定 `localStorage` 键 + `IndexedDB` 双重镜像，网页更新不丢失学习进度与星星。

## 🚀 Cloudflare Pages 部署配置
- **Framework preset**：`None`
- **Build command**：留空
- **Build output directory**：`/`
