# 任务：《{title}》第 {ep} 集：分段 + 视频提示词

全自动完成，不要提问。{problem}

## 依据
- 剧本（已定稿，**台词一字不改，剧情不改**）：`{script}`。前一集剧本：`{prev}`（如果存在）。
- 角色和场景表：`{cast}`；参考图在 `{refs}/<dir>/<look>/front-full.vN.png`、`face-front.vN.png`。
- 之前各集的 `episode.json` 里已有的角色键、场景键直接沿用，不要改字。
- 有 acting、novel-storyboard 这类技能就先读它们，按它们的写法写表演和镜头。

## 要产出（都写在 `{dir}`）
1. `episode.json`：`{"ep": {ep}, "next": "下集标题", "segments": [...]}`。每段：`id`（如 S1-01，按剧本顺序）、`seconds`、`chars`（cast.json 的键，**每段都带场景键**）、`desc`（一句话说这段拍什么，给剪辑看）、`prompt`（`prompts/<id>.txt`），按需 `faces` / `noFace` / `screen` / `looks`。
2. `prompts/<id>.txt`：每段一个视频提示词。参考图按上传顺序编号为 `<Picture N>`，顺序规则见下。
3. 剧本里新出现、cast.json 和 refs 里还没有的角色或场景：补进 cast.json，并用你手上的出图工具出参考图（角色：白底全身竖版 + 以全身为参考的正脸；场景：16:9、没有人、没有文字）。没有出图工具就在 `{dir}/missing-refs.md` 列出来。

## 参考图顺序（和渲染时上传的顺序完全一致）
- 按 `chars` 的顺序。1 个人：正脸 + 全身；2 个人及以上：只有全身，说话或脸更重要的人写进 `faces` 加正脸。场景只有一张，写成 `(the location)`。
- 每段参考图最多 {maxRefs} 张，有脸的人最多 {maxFaces} 个。
- 写法：`<Subject 1> is …, defined by <Picture 1> (front face) and <Picture 2> (full body).`

## 硬规则
- 每段 {minSeconds}～{maxSeconds} 秒，一段一个主要动作；动作太多就拆成两段。
- **屏幕、照片、倒影、远景里的人也要带参考图**：加进 `chars` 并写进 `screen`，提示词里写成 `<Subject N>`。不许写「模糊人影」「a figure」这类匿名说法，模型会现编一个陌生人。塞不下就改成画面里没人。
- 衣服、道具、左右站位整场写死，每段写法一致（screen-left / screen-right）。不要写会被当成脱衣服的描述。
- 眼睛看谁写清楚，不许看镜头。
- 变身、爆光、凭空出东西：拆成「光铺满」和「光散开露出新东西」两段。
- 没台词的段写清 no human voice；有台词的段只有一个人说话，台词放 `<d>…</d>`，句末带标点。
- 提示词全英文（`<d>` 里的台词除外），不要配乐，画面里不要有可读文字。
- 除了上面列出的文件，不要改别的文件，不要渲染，不要创建 `.ready`。
