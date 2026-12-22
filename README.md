<div align="center">

<img src="docs/assets/banner.svg" alt="OpenDrama" width="100%">

### AI 短剧的后半程：从视频提示词到能上传的成片，交给 coding agent 无人值守地跑完

[![License](https://img.shields.io/badge/license-PolyForm_Noncommercial_1.0.0-3b6fd6)](LICENSE)
[![Release](https://img.shields.io/badge/release-v2.2.3-2f9e6b)](https://github.com/KKKKKENS/OpenDrama/releases/tag/v2.2.3)
[![Node](https://img.shields.io/badge/node-18%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Web](https://img.shields.io/badge/在线网页版-drama.thexingqiaoai.com-d9822b)](https://drama.thexingqiaoai.com)

简体中文 | [English](README.en.md) | [版本发布](https://github.com/KKKKKENS/OpenDrama/releases) | [问题反馈](https://github.com/KKKKKENS/OpenDrama/issues)

</div>

<table align="center">
<tr>
<td align="center" width="33%">
<h3>🌐 在线网页版</h3>
<a href="https://drama.thexingqiaoai.com"><b>打开工作台 →</b></a><br>
<sub>零安装，浏览器直接用 OpenDrama Studio</sub>
</td>
<td align="center" width="33%">
<h3>💻 Windows 桌面版</h3>
<a href="https://github.com/KKKKKENS/OpenDrama/releases/download/v2.2.3/OpenDrama-Desktop-2.2.3-win-portable.exe"><b>下载 v2.2.3 .exe →</b></a><br>
<sub>单文件免安装 · 106.8 MB · <a href="https://github.com/KKKKKENS/OpenDrama/releases/tag/v2.2.3">发布说明</a></sub>
</td>
<td align="center" width="33%">
<h3>🎬 成片演示</h3>
<a href="https://github.com/KKKKKENS/OpenDrama/releases/download/v1.0.0/sample-ep01.mp4"><b>观看 34 秒成片 →</b></a><br>
<sub>RTX 4060 本地直出 · 有声双语字幕 · 11.2 MB</sub>
</td>
</tr>
</table>

## 🎬 成片演示

**《逆时当铺 · 最后一秒》**：100% 原创，全程在单张 **RTX 4060 8 GB** 本地完成，不调用任何云端视频 API。

<table>
<tr>
<th width="50%">实机成片动图（点击观看完整有声 MP4）</th>
<th width="50%">剧照海报（多镜角色与场景一致性）</th>
</tr>
<tr>
<td><a href="https://github.com/KKKKKENS/OpenDrama/releases/download/v1.0.0/sample-ep01.mp4"><img src="docs/demo/sample-ep01-preview.gif" alt="《逆时当铺 · 最后一秒》实机成片预览"></a></td>
<td><a href="https://github.com/KKKKKENS/OpenDrama/releases/download/v1.0.0/sample-ep01.mp4"><img src="docs/demo/sample-ep01-poster.jpg" alt="《逆时当铺 · 最后一秒》海报"></a></td>
</tr>
</table>

- **完整成片**：[`sample-ep01.mp4`](https://github.com/KKKKKENS/OpenDrama/releases/download/v1.0.0/sample-ep01.mp4)（34.7 s · 1280×720 @ 24 fps · 11.2 MB，中文原声对白 + 原创配乐 + 中英双语字幕）
- **流程**：从零生成角色/场景参考图 → `opendrama check` 机器核对 → `opendrama render` 本地 ComfyUI 多参考音画渲染 → 本地配乐 + 双语字幕 + −14 LUFS 混音导出

<details>
<summary><b>实机规格与耗时</b></summary>

单卡 **RTX 4060 8 GB**，端到端约 **60 分钟**：5 张 `Qwen-Image 2.1` 角色/场景参考图 ~7.3 min + 5 段 `MiniMax H3 Ref2VA` 音画片段 ~50.3 min + `MiniMax Music 3` 原创配乐 ~2.7 min + `FFmpeg` 剪辑与 −14.1 LUFS 响度标准化 15 s。完整剧本、分镜与剪辑脚本见 [`examples/sample-ep01/`](examples/sample-ep01/)。

</details>

**v2.2.3：** Seedream 出图不再加「AI generated」水印；在各平台发布 AI 内容时，要不要标注，由发布的人按平台规定处理。[v2.2.3 更新说明](https://github.com/KKKKKENS/OpenDrama/releases/tag/v2.2.3) · [v2.2.2 更新说明](https://github.com/KKKKKENS/OpenDrama/releases/tag/v2.2.2) · [v2.2.1 更新说明](https://github.com/KKKKKENS/OpenDrama/releases/tag/v2.2.1)

## 🆕 v2.2.0：双引擎制片台

- **有本地显卡就能跑 MiniMax H3 Ref2VA**（推荐 8GB+ 显存，RTX 4060 8GB 实测）：int8 混合 H3 + int8 Qwen3-VL 文本编码器 + fp32 音频 VAE，加低显存注意力 / 前馈分块，画面和原生对口型音频一次生成，不用外部 TTS。
- **Qwen-Image 2.1 多参考一致性**：每镜挂 3–4 张角色、道具、场景参考图，跨镜头跨集锁脸锁场景。
- **整集无人值守**：逐镜断点续跑、技术故障静默重启 ComfyUI 重试一次、每集自动清缓存；本地 CPU faster-whisper 对齐中文字幕，两遍响度标准化 + BGM 闪避，输出 CN 发布版 + RawH3 裸拼二剪版。
- **新模板**：[`templates/h3-ref2va-8gb/`](templates/h3-ref2va-8gb/) 独立运行器 + [本地显卡 H3 教程（推荐 8GB+ 显存）](docs/h3-ref2va-8gb-guide.zh.md)；网页版步骤 4 导出的 H3 JSON 自带 `local_h3_ref2va` 段，可直接喂给它。
- **云端 Seedance 费用预估与防重复扣费**：视频接口是星桥时先显示每镜和整批的人民币预估；停止等待后重新提交要二次确认，连点和批量 / 单镜重叠提交会被拦下。
- 网页版 [drama.thexingqiaoai.com](https://drama.thexingqiaoai.com) 与 Windows 便携版 [v2.2.3](https://github.com/KKKKKENS/OpenDrama/releases/tag/v2.2.3) 同步更新；继续按 PolyForm Noncommercial 1.0.0 源码公开、非商用免费。

## ✨ 功能亮点

- 🧵 **三条线并行**：备料、渲染、剪辑同时跑，显卡不等 agent，agent 也不等显卡。
- 🔁 **断了重跑就行**：每一步都落成文件，崩溃、重启、断电后再跑一次，做过的步骤自动跳过。
- 🔋 **额度用完不算失败**：每个角色可配一串 agent（Claude Code、Codex、Gemini CLI……），一个没额度就换下一个。
- 🔍 **渲染前先机器核对**：参考图、`<Picture N>` 顺序、台词外的中文、「无名人影」，不过关不花显卡。
- 🛡️ **终审只审成片，审不成就不放行**：看不了视频的模型用每秒一帧 + 本地语音识别；没有结论一律「先别上传」。
- ☁️ **云端 / 本地双引擎**：零显卡切到云端 Seedance 逐镜或批量出 MP4（出片前先看预估费用，防重复扣费）；有本地显卡（推荐 8GB+ 显存，RTX 4060 8GB 实测）切回本地 ComfyUI 跑 MiniMax H3 Ref2VA，对口型、音画一次出。
- 🔑 **BYOK、零锁定**：官方 API、任意 OpenAI 兼容网关、vLLM、Ollama、本地 ComfyUI 都能接；v2.1.0 起云端视频可单独选服务商和 Key。
- 🧩 **接得上 shuohao-skills**：直接导入 `novel-storyboard` 的 H3 投产包，前半程到后半程一条线。

## 🖥️ 界面预览

<p align="center"><img src="docs/screenshots/01-pipeline-overview-dark.png" alt="OpenDrama Studio — 三线并发流水线总览（暗色影棚主题）"></p>

<table>
<tr>
<th width="50%">分镜提示词核对与成片终审返工</th>
<th width="50%">BYOK / 可选星桥 AI 配置与技能矩阵（浅色主题）</th>
</tr>
<tr>
<td><img src="docs/screenshots/02-episode-inspector-gate-rework.png" alt="分镜提示词核对与终审返工"></td>
<td><img src="docs/screenshots/03-config-skills-light.png" alt="BYOK API 配置与技能矩阵"></td>
</tr>
</table>

## 🚀 快速开始

### 方式一：网页版（零安装）

打开 **[drama.thexingqiaoai.com](https://drama.thexingqiaoai.com)**，在「配置与技能」里填上你的 API（BYOK），步骤 4 选「云端 Seedance」就能在浏览器里逐镜渲染、预览并下载 MP4。没有显卡也能跑通全流程。

### 方式二：Windows 桌面版

下载 **[OpenDrama-Desktop-2.2.3-win-portable.exe](https://github.com/KKKKKENS/OpenDrama/releases/download/v2.2.3/OpenDrama-Desktop-2.2.3-win-portable.exe)**（106.8 MB，单文件免安装），双击运行。

> [!NOTE]
> 当前构建暂未进行代码签名，首次运行若弹出 Windows SmartScreen，点 **「更多信息（More info）」→「仍要运行（Run anyway）」** 即可。

### 方式三：CLI 流水线（本地显卡 + ComfyUI，无人值守）

需要 Node 18+（CLI 不用装任何 npm 包）、ffmpeg、一个跑着你自己视频模型工作流的 ComfyUI、至少一个 agent CLI。可选：`pip install faster-whisper numpy`（终审的语音证据）、OpenFilm Studio（另一种剪辑后端）。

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

<details>
<summary><b>在本地启动 Studio 预览（三条命令）</b></summary>

```bash
git clone https://github.com/KKKKKENS/OpenDrama.git && cd OpenDrama
npm run studio:install
npm run studio
```

启动后访问 `http://127.0.0.1:5178`。Studio 是本地可视化制片控制台（Experimental Preview），实时读取仓库配置、`examples/demo` 示例剧集、技能库与 `verify.mjs` 机器核对规则，并提供三线并发流转、终审返工与 BYOK API 配置的交互预览；真实 GPU 渲染与成片导出仍由 CLI（`opendrama run`）执行。只有 Studio 前端需要装依赖，核心 CLI `pipeline/opendrama.mjs` 依然是 **Node 18+ 零 npm 依赖**。

</details>

## 📈 实测

作者用这套流程做一部 60 集的 AI 短剧（截至 2026-12-12）：

| 剧本 | 无人值守做完 | 终审次数 | 先别上传 | 小问题可上传 | 可以上传 | 没审成（按不通过） |
|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| 61 集 | **35 集** | 60 | **23** | 33 | 3 | 1 |

渲染、剪辑、导出、终审全部由流水线完成，期间换过四种 agent。拦下的主要是人物变脸、屏幕里冒出陌生人、台词和字幕对不上。这些数字来自作者自己的项目，剧本和素材不公开。

## 📚 详细说明

<details>
<summary><b>⚙️ 流水线原理</b></summary>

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

</details>

<details>
<summary><b>📁 项目文件夹</b></summary>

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

</details>

<details>
<summary><b>🎛️ 渲染后端</b></summary>

**本地 ComfyUI。** OpenDrama 不带工作流，也不带模型。用你自己的 ComfyUI 工作流（API 格式导出），在配置里写清楚提示词、时长、参考图分别填进哪个节点：

```json
"nodes": {
  "prompt": ["253", "prompt"], "seconds": ["55", "value"], "output": "181",
  "firstImage": ["18", "image"],
  "extraImages": { "node": "199", "input": "ref_images.ref_image_{i}" }
}
```

工作流里模型文件带着原作者的子目录名也没关系，渲染前会按文件名自动对到你本机的模型。

**云端 Seedance（网页版 / 桌面版）。** 步骤 4 可在「云端 Seedance / 本地 ComfyUI」之间切换。云端引擎自动识别图生视频 I2V / 文生视频 T2V，支持一键渲染、实时任务进度轮询、内嵌播放器预览与逐镜 MP4 下载。

</details>

<details>
<summary><b>🧰 技能列表</b></summary>

| 技能 | 做什么 |
|---|---|
| `drama-edit` | 剪辑标准：黄金 3 秒、去掉 AI 自带配乐、可商用配乐卡点、双语字幕、-14 LUFS；分现代都市和 3D 古装两套参考，OpenFilm 和 ffmpeg 两种后端 |
| `drama-final-gate` | 成片终审：查什么、不查什么、三档结论的格式、已知误报 |
| `drama-pipeline` | 让 agent 会跑、会看进度、会排查这条流水线 |
| `openfilm-short-drama-editing` | 在 OpenFilm Studio 里剪现代都市短剧的导演剪辑标准（作者实际在用的原版） |
| `openfilm-3d-historical-anime-editing` | 在 OpenFilm Studio 里剪 3D 古装、穿越、系统流漫剧的导演剪辑标准（作者实际在用的原版） |

</details>

<details>
<summary><b>🔑 模型 API（BYOK）与可选星桥 AI</b></summary>

OpenDrama 完全支持 **BYOK（自带密钥）** 与纯本地工作流，不绑定任何模型厂商：

- **官方直连**：OpenAI、Anthropic、Google Gemini 均可通过各自官方 CLI 或环境变量接入。
- **自定义端点 / 本地模型**：支持任意 OpenAI 兼容网关、vLLM、Ollama 及本地 ComfyUI。
- **可选一站式聚合中转（星桥 AI）**：如果你不想分别维护多家海外账号，或家里没有本地显卡，也可以选用作者维护的聚合 API 中转 **[星桥 AI（thexingqiaoai.com）](https://thexingqiaoai.com/)**，一个 Key 即可按 OpenAI 兼容协议调用 GPT / Claude / Gemini / DeepSeek 以及原生 **Seedance** 云端视频与 **Seedream** 云端生图模型（完全可选、零锁定，也可在 Studio 的「配置与技能」页生成）。流水线启动 agent 时会带上 `opendrama.config.json` 里的 `env`（该文件已被 .gitignore 忽略，切勿提交密钥），例如给 Claude Code 用：

```json
{ "agents": { "claude": { "env": {
  "ANTHROPIC_BASE_URL": "https://api.thexingqiaoai.com",
  "ANTHROPIC_AUTH_TOKEN": "<your-api-key>",
  "ANTHROPIC_DEFAULT_OPUS_MODEL": "claude-opus-5-5"
} } } }
```

`env` 要加进你配置里已有的同名 agent。`ANTHROPIC_BASE_URL` 末尾不带 `/v1`，流水线也不读取 `.env` 文件。

**v2.1.0：云端视频可单独选服务商。** BYOK 设置里的「云端视频模型 (Seedance)」有三种用法：「跟随上面的设置」（默认，老配置不用改）、「星桥 AI」（文本用别家，视频单独走星桥）、「自定义」（自己填视频 Base URL 和视频 API Key）。视频 Key 只存在本机 localStorage；只有上方也选星桥时才会复用上方 Key，别家的 Key 不会发到星桥。详见 [v2.1.0 发布说明](https://github.com/KKKKKENS/OpenDrama/releases/tag/v2.2.0)。

**星桥 AI 上可用的模型：**

| 类型 | 模型 |
|---|---|
| Seedance 云端视频 | `dreamina-seedance-2-5-260628`、`dreamina-seedance-2-5-flash-261115`、`dreamina-seedance-2-0-260128`、`dreamina-seedance-2-0-fast-260128`、`dreamina-seedance-2-0-mini-260615` |
| Seedream 云端生图 | `dola-seedream-5-5-261028`、`dola-seedream-5-0-pro-260628`、`dola-seedream-5-0-flash-260915`、`seedream-5-0-260128`、`seedream-4-5-251128`、`seedream-4-0-250828` |

> 透明说明：`thexingqiaoai.com` 为项目作者维护的可选便利中转服务；OpenDrama 所有代码与技能均对官方 API、第三方兼容网关和本地模型完全开放。

</details>

<details>
<summary><b>🤝 和 shuohao-skills 的关系</b></summary>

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

</details>

<details>
<summary><b>🔒 隐私</b></summary>

`.gitignore` 默认忽略视频、图片、音频、配置、`.env` 和日志。你的小说、剧本、角色图、声音和 API key 只放在你自己的项目文件夹里；
OpenDrama 的代码只从配置和环境变量读这些东西，从不写死路径或密钥。

</details>

<details>
<summary><b>🧪 测试</b></summary>

```bash
npm test            # 不联网、不调模型：核对规则、参考图顺序、导入、ComfyUI 假服务渲染、剪辑到终审的整条路径
npm run studio:build # 校验 OpenDrama Studio TypeScript 与生产构建
```

</details>

## 🤔 常见问题

<details>
<summary>家里没有显卡，能用吗？</summary>

能。用 [网页版](https://drama.thexingqiaoai.com) 或 Windows 桌面版，步骤 4 切到「云端 Seedance」，填上能调 Seedance 的 API（例如可选的 [星桥 AI](https://thexingqiaoai.com)，或你自己的兼容网关）即可在云端渲染 MP4。可用模型见上方「模型 API（BYOK）与可选星桥 AI」。

</details>

<details>
<summary>Windows 提示「已保护你的电脑」（SmartScreen），怎么办？</summary>

当前构建没有代码签名。点 **「更多信息（More info）」→「仍要运行（Run anyway）」** 即可启动。

</details>

<details>
<summary>一定要用星桥 AI 吗？</summary>

不用。星桥 AI 是作者维护的可选中转，完全可选、零锁定。官方 API、任意 OpenAI 兼容网关、vLLM、Ollama 和本地 ComfyUI 都可以直接接。

</details>

<details>
<summary>一定要先装 shuohao-skills 吗？</summary>

不用。没有它，prep agent 也能直接从 `script.md` 写 `episode.json` 和提示词（见 `templates/prep.zh.md`）。有它的话，可以直接 `opendrama import` 它导出的 H3 投产包。

</details>

<details>
<summary>为什么没有收录 <code>acting</code> 表演技能？</summary>

网上流传着一份给 Seedance 写角色表演的 `acting` 技能，写表演很好用，但我们没有找到作者和许可证，所以这里不收录也不转载。

</details>

<details>
<summary>跑到一半崩了 / agent 额度用完了怎么办？</summary>

再运行一次同样的命令。每一步都落成文件，做过的步骤自动跳过；额度用完会换到下一个 agent，全都没额度就按它报的恢复时间等。用 `opendrama status` 看每集到了哪一步。

</details>

<details>
<summary>能商用吗？我用它做出来的视频归谁？</summary>

OpenDrama 源码公开，个人、学习、研究和非营利用途免费。拿软件本身做商业用途（改了卖、做付费服务、集成进商业产品、公司内部商用等）需要先拿授权，发邮件到 admin.thexingqiaoai@gmail.com。

用 OpenDrama 生成的视频、剧本、图片、提示词等产出归你，可以自由商用，不受本许可证限制。详见 [COMMERCIAL.md](COMMERCIAL.md)。

</details>

<details>
<summary>团队 / 工作室想要定制工作流或内网部署？</summary>

例如角色一致性 LoRA / 参考图管线定制、多卡 ComfyUI 集群调度、或内网 OpenDrama Studio 定制集成，欢迎在 [GitHub Issues](https://github.com/KKKKKENS/OpenDrama/issues) 发起需求讨论（可标注 `workflow-custom` / `deployment`），或发邮件到 admin.thexingqiaoai@gmail.com 与作者沟通。商用授权也走这个邮箱。

</details>

## 🙏 致谢

- [**shuohao-skills**](https://github.com/eternityspring/shuohao-skills)（[@eternityspring](https://x.com/eternityspring)，Apache-2.0）：前半程全套，含 `character-refs`（真出角色参考图）。OpenDrama 不包含、不改写这套技能。
- [ComfyUI](https://github.com/comfyanonymous/ComfyUI)、[FFmpeg](https://ffmpeg.org)、[faster-whisper](https://github.com/SYSTRAN/faster-whisper)、[OpenFilm Studio](https://openfilm.dev)，以及 Claude Code、Codex CLI、Gemini CLI 等 agent。各自许可证见 [NOTICE](NOTICE)。

## 📝 许可证

源码公开，非商用免费：[PolyForm Noncommercial 1.0.0](LICENSE)。

- 个人、学习、研究、非营利用途免费使用。
- 拿软件本身做商业用途（改了卖、做付费服务、商用集成等）请先联系 admin.thexingqiaoai@gmail.com 获取授权。
- 用 OpenDrama 生成的产出（视频、剧本、图片、提示词等）归使用者，可以自由商用，不受本许可证限制。
- v2.1.0 及之前的版本按 Apache-2.0 发布。

详见 [COMMERCIAL.md](COMMERCIAL.md)。第三方项目的致谢和许可证说明见 [NOTICE](NOTICE)。
