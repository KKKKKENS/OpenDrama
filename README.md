[English](README.en.md) | 中文

# OpenDrama

**AI 短剧的后半程：从视频提示词到能上传的成片，交给 coding agent 无人值守地跑完。**

| 在线免费网页版（零安装） | 一键下载 Windows 便携版 `.exe`（v2.0.0） | 观看 34 秒 RTX 4060 真机成片 |
|---|---|---|
| [**打开在线免费网页版工作台 →**](https://drama.thexingqiaoai.com)<br>零安装，浏览器直接体验 OpenDrama Studio 制片台 | [**一键下载 Windows 便携版 `.exe`（106.8 MB）→**](https://github.com/KKKKKENS/OpenDrama/releases/download/v2.0.0/OpenDrama-Desktop-2.0.0-win-portable.exe)<br>单文件免安装 · [查看 v2.0.0 Release 发布说明](https://github.com/KKKKKENS/OpenDrama/releases/tag/v2.0.0) | [**观看 34 秒 RTX 4060 真机成片 MP4 →**](https://github.com/KKKKKENS/OpenDrama/releases/download/v1.0.0/sample-ep01.mp4)<br>1280×720 有声双语成片（11.2 MB） |

> [!IMPORTANT]
> **v2.0.0 更新说明 — 内置星桥 AI Seedance 云端视频渲染 & 步骤 4 双引擎切换（[查看 Release 说明](https://github.com/KKKKKENS/OpenDrama/releases/tag/v2.0.0)）**
> - **浏览器 / 桌面端直出真实 MP4**：内置 [星桥 AI（thexingqiaoai.com）](https://thexingqiaoai.com) Seedance 云端视频渲染（自动识别图生视频 I2V / 文生视频 T2V），支持一键触发渲染、实时任务进度轮询、内嵌播放器预览与逐镜 MP4 下载。
> - **步骤 4「云端 Seedance / 本地 ComfyUI」双引擎切换**：零显卡用户可直接切到云端 Seedance 引擎逐镜或批量渲染 MP4，本地 GPU 用户无缝切回 ComfyUI 本地工作流；BYOK 设置新增独立云端视频模型选择器。

> [!TIP]
> **家里没有本地显卡？** [星桥 AI（thexingqiaoai.com）](https://thexingqiaoai.com) API 已原生接入字节 **Seedance** 视频（`dreamina-seedance-2-5-260628`、`dreamina-seedance-2-5-flash-261115`、`dreamina-seedance-2-0-260128` 等）与 **Seedream** 生图模型（`dola-seedream-5-5-261028`、`dola-seedream-5-0-pro-260628`、`seedream-5-0-260128` 等），配合 [OpenDrama 网页工作台](https://drama.thexingqiaoai.com) 零显卡也能云端跑通全流程。

> **Windows 首次运行提示**：当前开源构建暂未进行商业代码签名，首次双击运行若弹出 Windows SmartScreen 拦截提示，点击 **「更多信息（More info）」→「仍要运行（Run anyway）」** 即可启动。

### 实机端到端成片演示：《逆时当铺 · 最后一秒》（单卡 RTX 4060 8GB 本地直出）

> **100% 原创实机演示**：从零生成角色/场景参考图 → `opendrama check` 机器核对 → `opendrama render` 本地 ComfyUI 多参考音画渲染 → 本地配乐 + 中英双语字幕 + −14 LUFS 混音导出，全程在单张 **RTX 4060 8 GB** 本地完成，不调用任何云端视频 API。

| 实机成片动图预览（点击观看/下载完整 35 秒有声 HD MP4） | 剧照海报（角色与场景多镜一致性实测） |
|---|---|
| [![《逆时当铺 · 最后一秒》实机成片预览](docs/demo/sample-ep01-preview.gif)](https://github.com/KKKKKENS/OpenDrama/releases/download/v1.0.0/sample-ep01.mp4) | [![《逆时当铺 · 最后一秒》海报](docs/demo/sample-ep01-poster.jpg)](https://github.com/KKKKKENS/OpenDrama/releases/download/v1.0.0/sample-ep01.mp4) |

- **观看 / 下载完整有声成片（含中文原声对白 + 原创配乐 + 双语字幕）**：[`sample-ep01.mp4`（34.7 s · 1280×720 @ 24 fps · 11.2 MB）](https://github.com/KKKKKENS/OpenDrama/releases/download/v1.0.0/sample-ep01.mp4)
- **实机规格与耗时**：单卡 **RTX 4060 8 GB**，端到端约 **60 分钟**（5 张 `Qwen-Image 2.1` 角色/场景参考图 ~7.3 min + 5 段 `MiniMax H3 Ref2VA` 音画片段 ~50.3 min + `MiniMax Music 3` 原创配乐 ~2.7 min + `FFmpeg` 剪辑与 −14.1 LUFS 响度标准化 15 s），完整剧本、分镜与剪辑脚本见 [`examples/sample-ep01/`](examples/sample-ep01/)。

> [!NOTE]
> **OpenDrama Studio（Experimental Preview）现已上线**：本地可视化制片控制台，实时读取仓库配置、`examples/demo` 示例剧集、技能库与 `verify.mjs` 机器核对规则，并提供三线并发流转、终审返工与 BYOK API 配置的交互预览。真实 GPU 渲染与成片导出仍由下方 CLI（`opendrama run`）执行。

### OpenDrama Studio（Experimental Preview）

![OpenDrama Studio — 三线并发流水线总览（暗色影棚主题）](docs/screenshots/01-pipeline-overview-dark.png)

| 分镜提示词核对与成片终审返工 | BYOK / 可选星桥 AI 配置与技能矩阵（浅色纸面主题） |
|---|---|
| ![分镜提示词核对与终审返工](docs/screenshots/02-episode-inspector-gate-rework.png) | ![BYOK API 配置与技能矩阵](docs/screenshots/03-config-skills-light.png) |

#### 三条命令启动 Studio 预览

```bash
git clone https://github.com/KKKKKENS/OpenDrama.git && cd OpenDrama
npm run studio:install
npm run studio
```

启动后访问 `http://127.0.0.1:5178`（仅安装前端预览依赖；核心 CLI 流水线 `pipeline/opendrama.mjs` 依然保持 **Node 18+ 零 npm 依赖**）。

---

## 为什么做 OpenDrama

现在的短剧技能大多停在「剧本 / 分镜 / 提示词」这一步。剩下的活还是要人来做：一段一段渲染，盯着显卡，把几十个 AI 片段剪成一集，去掉模型自带的乱配乐，对字幕，上传前再看一遍有没有人物变脸。OpenDrama 把这一段做成了一条能自己跑的流水线：

![OpenDrama 流水线](docs/assets/pipeline.zh.svg)

```
剧本 ──► 分段 + 视频提示词 ──► 机器核对 ──► ComfyUI 渲染 ──► agent 剪辑 ──► 导出 ──► 终审 ──► final/
         (prep agent)          (不过不渲)     (缺哪段渲哪段)   (技能驱动)            (可以上传 / 小问题 / 先别上传)
                                                                         └── 没过：返工方案 → 只重渲救不了的段 → 再剪 → 再审
```

- **三条线并行**：备料、渲染、剪辑同时跑，显卡不等 agent，agent 也不等显卡。
- **断了重跑就行**：每一步都把结果落成文件，崩溃、重启、断电后再运行一次，做过的步骤自动跳过。
- **额度用完不算失败**：每个角色（备料 / 剪辑 / 终审）可以配一串 agent（Claude Code、Codex、Gemini CLI……）。一个没额度就换下一个，全都没额度就按它报的恢复时间等。
- **渲染前先机器核对**：参考图齐不齐、顺序和提示词里的 `<Picture N>` 是否一一对应、台词以外有没有中文、屏幕和倒影里有没有「无名人影」（模型会现编一个陌生人）。不过关不花显卡。
- **终审只审成片，并且审不成就不放行**：看不了视频的模型拿每秒一帧加本地语音识别来审；没有结论一律按「先别上传」处理。

## 实测

作者用这套流程做一部 60 集的 AI 短剧（截至 2026-12-12）：

- 61 集剧本，**35 集已无人值守做完**：渲染、剪辑、导出、终审全部由流水线完成，期间换过四种 agent。
- 终审跑了 60 次，**23 次判「先别上传」**、33 次「小问题可上传」、3 次「可以上传」、1 次没审成（按不通过处理）。拦下的主要是人物变脸、屏幕里冒出陌生人、台词和字幕对不上。

这些数字来自作者自己的项目，剧本和素材不公开。

## 模型 API（BYOK）与可选星桥 AI 中转

OpenDrama 完全支持 **BYOK（自带密钥）** 与纯本地工作流，不绑定任何模型厂商：

- **官方直连**：OpenAI、Anthropic、Google Gemini 均可通过各自官方 CLI 或环境变量接入。
- **自定义端点 / 本地模型**：支持任意 OpenAI 兼容网关、vLLM、Ollama 及本地 ComfyUI。
- **可选一站式聚合中转（星桥 AI）**：如果你不想分别维护多家海外账号，或家里没有本地显卡，也可以选用作者维护的聚合 API 中转 **[星桥 AI（thexingqiaoai.com）](https://thexingqiaoai.com/)**，一个 Key 即可按 OpenAI 兼容协议调用 GPT / Claude / Gemini / DeepSeek 以及原生 **Seedance** 云端视频与 **Seedream** 云端生图模型（完全可选、零锁定，也可在 Studio 的「配置与技能」页一键生成本地 `.env`）：

```bash
# 可选：写入你本地项目目录的 .env（已被 .gitignore 忽略，切勿提交密钥）
OPENDRAMA_API_BASE_URL=https://thexingqiaoai.com/v1
OPENDRAMA_API_KEY=<your-api-key>
```

> 透明说明：`thexingqiaoai.com` 为项目作者维护的可选便利中转服务；OpenDrama 所有代码与技能均对官方 API、第三方兼容网关和本地模型完全开放。

## 和 shuohao-skills 的关系

前半程（小说改编大纲、角色、美术设定、剧本、站位、分镜、角色参考图）推荐用 [@eternityspring](https://x.com/eternityspring) 的
[**shuohao-skills**](https://github.com/eternityspring/shuohao-skills)（Apache-2.0）。OpenDrama **不包含、不改写**那套技能，只接在它后面：

```bash
# 前半程：shuohao-skills 的 novel-storyboard 导出 H3 投产包
node novel-storyboard.mjs export my-storyboard.json --script my-script.json --out pack --frames frames
# 后半程：OpenDrama 接手
opendrama import pack/manifest.json 1 --prefix E01-
opendrama run 1 1
```

不用 shuohao-skills 也可以：让 prep agent 直接从 `script.md` 写 `episode.json` 和提示词（见 `templates/prep.zh.md`）。

## 生产流水线 CLI 快速开始

**硬件 / 渲染方式（二选一）：**
- **无本地显卡（零 GPU 云端全流程）**：无需本地显卡或 ComfyUI。使用 **[星桥 AI（thexingqiaoai.com）](https://thexingqiaoai.com)** API 即可原生调用字节云端视频与生图模型，配合 [OpenDrama 网页工作台](https://drama.thexingqiaoai.com) 零显卡也能云端跑通全流程：
  - **Seedance 云端视频**：`dreamina-seedance-2-5-260628`、`dreamina-seedance-2-5-flash-261115`、`dreamina-seedance-2-0-260128`、`dreamina-seedance-2-0-fast-260128`、`dreamina-seedance-2-0-mini-260615`
  - **Seedream 云端生图**：`dola-seedream-5-5-261028`、`dola-seedream-5-0-pro-260628`、`dola-seedream-5-0-flash-260915`、`seedream-5-0-260128`、`seedream-4-5-251128`、`seedream-4-0-250828`
- **本地显卡（纯本地 ComfyUI）**：需要 Node 18+（CLI 不用装任何 npm 包）、ffmpeg、一个跑着你自己视频模型工作流的 ComfyUI、至少一个 agent CLI。可选：`pip install faster-whisper numpy`（终审的语音证据）、OpenFilm Studio（另一种剪辑后端）。

```bash
git clone https://github.com/KKKKKENS/OpenDrama.git opendrama
node opendrama/pipeline/opendrama.mjs init my-drama   # 建项目，带一集原创示例
cd my-drama
# 1. 编辑 opendrama.config.json：agents、roles、render.workflow 和节点号
# 2. 把 ComfyUI 工作流导出成 API 格式，存成 workflow-api.json
node ../opendrama/pipeline/opendrama.mjs doctor       # 检查环境
node ../opendrama/pipeline/opendrama.mjs check 1      # 机器核对（示例会告诉你缺哪些参考图）
node ../opendrama/pipeline/opendrama.mjs run 1 10     # 无人值守跑第 1～10 集
node ../opendrama/pipeline/opendrama.mjs status       # 每集到哪一步了
```

技能装给 agent：把 `skills/` 下的文件夹复制（或软链）到 `~/.claude/skills/`、`~/.codex/skills/` 等目录。

| 技能 | 做什么 |
|---|---|
| `drama-edit` | 剪辑标准：黄金 3 秒、去掉 AI 自带配乐、可商用配乐卡点、双语字幕、-14 LUFS；分现代都市和 3D 古装两套参考，OpenFilm 和 ffmpeg 两种后端 |
| `drama-final-gate` | 成片终审：查什么、不查什么、三档结论的格式、已知误报 |
| `drama-pipeline` | 让 agent 会跑、会看进度、会排查这条流水线 |
| `openfilm-short-drama-editing` | 在 OpenFilm Studio 里剪现代都市短剧的导演剪辑标准（作者实际在用的原版） |
| `openfilm-3d-historical-anime-editing` | 在 OpenFilm Studio 里剪 3D 古装、穿越、系统流漫剧的导演剪辑标准（作者实际在用的原版） |

## 项目文件夹

```
my-drama/
  opendrama.config.json        agents、角色分工、ComfyUI 工作流节点、剪辑后端（不要提交到公开仓库）
  cast.json                    角色和场景（自动挂参考图用）
  refs/<角色>/<造型>/front-full.v1.png, face-front.v1.png
  episodes/ep001/
    script.md                  定稿剧本
    episode.json               分段：一段 = 一次视频生成
    prompts/S1-01.txt          每段的提示词
    clips/S1-01.mp4            渲染结果
    edit/                      剪辑工作区，edit/agent.log 是剪辑 agent 的输出
    review/gate.md             终审结论（没过是 gate-failed.md）
    fix/plan.md                返工方案
  final/ep001.mp4              只有终审通过的才会出现在这里
```

参考图规则（按这个顺序上传，就是提示词里 `<Picture N>` 的编号）：一个人给正脸 + 全身；两个人及以上只给全身，`faces` 里点名的人加正脸；
场景一张；屏幕、照片、倒影里的角色（`screen`）只给全身。每段最多 5 张。规则在 `pipeline/lib/refs.mjs`，渲染和核对共用同一个函数。

## 渲染后端

OpenDrama 不带工作流，也不带模型。用你自己的 ComfyUI 工作流（API 格式导出），在配置里写清楚提示词、时长、参考图分别填进哪个节点：

```json
"nodes": {
  "prompt": ["253", "prompt"], "seconds": ["55", "value"], "output": "181",
  "firstImage": ["18", "image"],
  "extraImages": { "node": "199", "input": "ref_images.ref_image_{i}" }
}
```

工作流里模型文件带着原作者的子目录名也没关系，渲染前会按文件名自动对到你本机的模型。

## 隐私

`.gitignore` 默认忽略视频、图片、音频、配置、`.env` 和日志。你的小说、剧本、角色图、声音和 API key 只放在你自己的项目文件夹里；
OpenDrama 的代码只从配置和环境变量读这些东西，从不写死路径或密钥。

## 定制工作流与团队部署（Custom Workflows & Studio Deployment）

如果你的短剧团队、MCN 或工作室需要定制化落地支持——例如角色一致性 LoRA / 参考图管线定制、多卡 ComfyUI 集群调度、或内网 OpenDrama Studio 定制集成——欢迎通过 [GitHub Issues](https://github.com/KKKKKENS/OpenDrama/issues) 发起需求讨论（可标注 `workflow-custom` / `deployment`），或通过仓库主页联系方式与作者沟通。

## 推荐配套

- [shuohao-skills](https://github.com/eternityspring/shuohao-skills)：前半程全套，含 `character-refs`（真出角色参考图）。
- 表演技能：网上流传着一份给 Seedance 写角色表演的 `acting` 技能，写表演很好用，但我们没有找到作者和许可证，所以这里不收录也不转载。

## 测试

```bash
npm test            # 不联网、不调模型：核对规则、参考图顺序、导入、ComfyUI 假服务渲染、剪辑到终审的整条路径
npm run studio:build # 校验 OpenDrama Studio TypeScript 与生产构建
```

## 许可证

Apache-2.0，见 [LICENSE](LICENSE)。第三方项目的致谢和许可证说明见 [NOTICE](NOTICE)。
