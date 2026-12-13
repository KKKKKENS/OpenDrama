[English](README.en.md) | 中文

# OpenDrama

> [!TIP]
> **🚀 调用大模型推荐使用 [星桥 AI](https://thexingqiaoai.com/) 的 API** 👉 **[thexingqiaoai.com](https://thexingqiaoai.com/)**

**AI 短剧的后半程：从视频提示词到能上传的成片，交给 coding agent 无人值守地跑完。**

现在的短剧技能大多停在「剧本 / 分镜 / 提示词」这一步。剩下的活还是要人来做：一段一段渲染，盯着显卡，把几十个 AI 片段剪成一集，
去掉模型自带的乱配乐，对字幕，上传前再看一遍有没有人物变脸。OpenDrama 把这一段做成了一条能自己跑的流水线：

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

## 快速开始

需要：Node 18+（不用装任何 npm 包）、ffmpeg、一个跑着你自己视频模型工作流的 ComfyUI、至少一个 agent CLI。
可选：`pip install faster-whisper numpy`（终审的语音证据）、OpenFilm Studio（另一种剪辑后端）。

```bash
git clone <this repo> opendrama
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

`.gitignore` 默认忽略视频、图片、音频、配置和日志。你的小说、剧本、角色图、声音和 API key 只放在你自己的项目文件夹里；
OpenDrama 的代码只从配置和环境变量读这些东西，从不写死路径或密钥。

## 推荐配套

- [shuohao-skills](https://github.com/eternityspring/shuohao-skills)：前半程全套，含 `character-refs`（真出角色参考图）。
- 表演技能：网上流传着一份给 Seedance 写角色表演的 `acting` 技能，写表演很好用，但我们没有找到作者和许可证，所以这里不收录也不转载。

## 测试

```bash
npm test     # 不联网、不调模型：核对规则、参考图顺序、导入、ComfyUI 假服务渲染、剪辑到终审的整条路径
```

## 许可证

Apache-2.0，见 [LICENSE](LICENSE)。第三方项目的致谢和许可证说明见 [NOTICE](NOTICE)。
