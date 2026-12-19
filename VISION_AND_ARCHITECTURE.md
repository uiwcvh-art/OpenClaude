# OpenClaude — 项目愿景与 MVP 架构设计书

> **定位**：把运行在云端纯净网关与家里电脑上的重型 Claude Code Agent，封装成一个**拥有官方 Claude App 级极简原生手感、同时开放极客级自定义自由**的青蓝反色开源手机 App。

---

## 1. 项目愿景（North Star）

- **解决的核心矛盾**：订阅着 Claude Pro/Max，却因为远程网页端加载慢、易掉线、运维噪音重、不能随手传图/语音/收推送，日常被迫继续用 GPT，浪费订阅价值。
- **产品目标**：
  1. **外观与交互 1:1 对标官方 Claude Android App（Material 3 Expressive 极简美学）**：清爽无负担、秒开常驻、单手顺手；
  2. **视觉标识采用“青蓝反色”**：将官方暖陶土/橘黄色整体反色为**清透青蓝（Cyan / Glacial Blue）**，配合深海青炭（Dark）与冰川浅白（Light）双主题及原创青蓝星芒几何图标；
  3. **比官方更自由**：内置多服务端连接、日常极简模式 / 工程审批模式一键切换、自定义系统提示词与快捷模板、自由切换模型与推理强度、自定义字号/字体/主题色、原生离线推送与手机拍照/传图/传文件。
- **架构底线（零侵入 + 防封合规）**：
  - 不魔改 `cc-desk-tunnel` 核心代码，直接作为其原生伴侣 App 对接现有 `/api/login` + `/api/ws`（Protocol v36）；
  - 不逆向 OAuth、不破解订阅，所有 Claude 推理 100% 仍在你现有的美国家宽隔离容器内原生运行。

---

## 2. 青蓝反色设计系统（Cyan-Inverted Palette）

| Token | 浅色模式（Glacial Light） | 深色模式（Abyssal Dark） | 对应官方感受 |
|---|---|---|---|
| **主强调色（Accent）** | `#0891B2`（青蓝 Cyan-600） | `#22D3EE`（亮青 Cyan-400） | 镜像反色官方暖陶土橘 |
| **强调浅底（Accent Soft）** | `#ECFEFF` | `#0F2933` | 选中胶囊 / 按钮底色 |
| **页面背景（Canvas）** | `#F4F8FA`（冰川微蓝白） | `#11161B`（深青炭黑） | 镜像反色官方暖米白/深棕灰 |
| **卡片/输入框底色（Surface）** | `#FFFFFF` | `#1A2229` | 悬浮圆角大输入框与抽屉 |
| **边框（Border）** | `#DCE7EE` | `#26333D` | 极克制 1px 分隔线 |
| **主文字（Text Primary）** | `#0F1B24` | `#ECF3F7` | 高可读宽行距正文 |
| **次文字（Text Muted）** | `#5B7282` | `#8BA1B0` | 时间戳 / 折叠工具摘要 |

- **原创图标**：深青炭圆角底 + 青蓝几何八角星芒（100% 原创矢量，不复用任何官方素材）。

---

## 3. 1:1 复刻官方 Claude Android App 页面蓝图

1. **顶部栏（Top App Bar）**：
   - 左：汉堡菜单（呼出历史会话与项目抽屉）；
   - 中：简洁的 **模型切换胶囊**（点击弹出底部半屏 Sheet 切换 Opus / Sonnet / Haiku 与推理强度）；
   - 右：新建对话图标（`+`）+ 模式快切（日常模式 / 工程模式）。
2. **空白新对话页（Home / New Chat）**：
   - 居中青蓝星芒图标 + 时间问候语（如“晚上好，今天想聊什么？”）；
   - 底部高圆角悬浮大输入框（阴影柔和、单手好点）；
   - 输入框下方轻巧的 2～3 个可自定义快捷提示胶囊。
3. **对话主界面（Chat Canvas）**：
   - **宽敞无负担排版**：用户消息用极浅青蓝圆角胶囊右对齐，AI 回复直接铺开在画布上（衬线/无衬线与字号在设置里自由调）；
   - **折叠式“思考 / 执行”胶囊**：默认把 `thinking.delta`、`tool.requested`、`tool.result` 聚合成一行清爽的动态状态条（如 `思考了 6 秒 · 查阅了 2 个文件 >`），日常聊天完全干净，点击可展开完整过程；
   - **代码与 Artifacts 卡片**：代码块一键复制、高亮展示，长文档/网页预览可全屏卡片阅读；
   - **单手审批 / 提问底部弹窗（Bottom Sheet）**：当收到 `approval.requested` 或 `AskUserQuestion` 时，从底部滑出大按钮卡片（允许 / 拒绝 / 查看命令详情 / 多选作答）。
4. **底部悬浮输入栏（Input Bar）**：
   - 左：`+` 按钮（拍照、相册选图、选文件、快捷模板）；
   - 中：自适应多行输入框；
   - 右：语音输入图标（空闲时）/ 青蓝圆形发送按钮（有字时）/ 停止按钮（运行中，支持长按排队发送 `queue.add`）。
5. **左侧抽屉（History & Projects Drawer）**：
   - 顶部搜索框 + 置顶会话；
   - 按今天 / 昨天 / 更早分组的历史会话列表（同步服务端真实标题）；
   - 在线电脑项目入口（直接在家里电脑项目里开新会话）；
   - 底部账号/额度进度条入口 + **自由设置页**。
6. **自由设置页（OpenClaude Custom Settings）**：
   - **连接与多服务端**：配置自建 `cc-desk-tunnel` HTTPS 地址（如 `https://your-tunnel.example.com`）与服务凭据（本地 `SecureStore` 加密保存，Cookie/会话自动保活，不再动不动重登）；
   - **外观与阅读**：浅色/深色/跟随系统、自定义强调色（默认青蓝，支持自选）、正文字体（衬线/无衬线）、字号缩放、日常模式/工程模式默认偏好；
   - **提示词与快捷指令**：自定义附加指令模板、新对话快捷胶囊编辑；
   - **推送与通知**：后台轮询/推送服务配置（任务完成、报错、等待审批时弹原生通知）。

---

## 4. 技术栈与协议对接

- **客户端框架**：**React Native (Expo + TypeScript)**
  - 直接复用本机已就绪的 `Node.js` + `Java` + `Android SDK / adb`，可直接编译原生 Android APK 并真机安装；
  - 核心依赖：`expo-router`、`react-native-reanimated`、`react-native-gesture-handler`、`expo-secure-store`、`expo-image-picker`、`expo-document-picker`、`expo-notifications`。
- **后端协议（直连 `cc-desk-tunnel` v0.3.30 / Protocol v36）**：
  - 认证：`GET /api/session`、`POST /api/login`（支持 Token + TOTP，Cookie 持久化）、`POST /api/logout`；
  - 实时通道：`WSS /api/ws`，处理 `session.subscribe`、`session.history`、`message.send`、`queue.add`、`session.configure`、`approval.reply`、`run.cancel` 等命令与 `text.delta` / `thinking.delta` / `tool.*` / `approval.requested` / `native.capabilities` / `native.metrics` 事件；
  - **手机传图/传文件扩展**：在 VPS 旁路挂一个极轻的受保护上传端点（复用同一服务凭据校验），把手机拍的图/PDF 直接存进容器共享目录并自动把路径附进消息发给 Claude。

---

## 5. 开发里程碑

- **M1（骨架 + 1:1 青蓝 UI 原型）**：初始化 Expo 项目、搭建青蓝双主题系统、做出首页 / 对话页 / 抽屉 / 底部输入框 / 模型弹窗 / 自由设置页的完整高保真界面。
- **M2（真机连上自建服务端）**：接通 `/api/login` + `/api/ws` 实时流式对话、历史记录拉取、模型/推理强度切换、单手审批卡片与队列发送。
- **M3（超越官方的日常能力）**：补齐手机拍照/传图/传文件、语音输入、原生离线推送，并在你的安卓手机上实测打包安装 APK。
- **M4（可选二期）**：配套推出独立的「本机 Agent 委派 MCP」，解决跨海 SSH 慢的问题。
