#!/usr/bin/env node
// Re-runnable FFmpeg assembly script for examples/sample-ep01 (OpenDrama drama-edit standard).
// Produces episodes/ep001/edit/sample-ep01.mp4 at 1280x720 24fps, -14 LUFS, with bilingual ASS subtitles.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const EP = join(ROOT, 'episodes', 'ep001');
const CLIPS = join(EP, 'clips');
const EDIT = join(EP, 'edit');
const FINAL_DIR = join(ROOT, 'final');
mkdirSync(EDIT, { recursive: true });
mkdirSync(FINAL_DIR, { recursive: true });

// Cut list: tight neo-noir pacing with word-timestamp-aligned bilingual subtitles.
const CUTS = [
  {
    id: 'S1-01',
    in: 0.25,
    out: 6.45,
    subs: [
      { s: 2.30, e: 4.35, zh: '老板，这只表……', en: 'Boss, this watch...' },
      { s: 4.40, e: 6.05, zh: '正在倒着走。', en: "It's ticking backwards." },
    ],
  },
  {
    id: 'S1-02',
    in: 0.40,
    out: 6.48,
    subs: [
      { s: 2.38, e: 3.90, zh: '它不是坏了，', en: "It isn't broken." },
      { s: 3.95, e: 5.95, zh: '是在替你买时间。', en: "It's buying you time." },
    ],
  },
  {
    id: 'S1-03',
    in: 0.35,
    out: 6.95,
    subs: [
      { s: 2.95, e: 4.55, zh: '买时间？', en: 'Buying time?' },
      { s: 4.65, e: 6.45, zh: '拿什么换？', en: 'In exchange for what?' },
    ],
  },
  {
    id: 'S1-04',
    in: 0.30,
    out: 6.20,
    subs: [
      { s: 2.55, e: 5.45, zh: '你最不想忘掉的那段记忆。', en: "The one memory you'd never want to lose." },
    ],
  },
  {
    id: 'S1-05',
    in: 0.45,
    out: 6.45,
    subs: [
      { s: 2.20, e: 3.40, zh: '成交。', en: 'Deal.' },
      { s: 3.85, e: 5.75, zh: '帮我回到三年前。', en: 'Send me back three years.' },
    ],
  },
];

const END_CARD_SEC = 3.8;

function fmtAss(sec) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${h}:${String(m).padStart(2, '0')}:${s.toFixed(2).padStart(5, '0')}`;
}

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', ...opts });
  if (r.status !== 0) {
    throw new Error(`${cmd} failed (${r.status}):\n${(r.stderr || r.stdout || '').slice(-1500)}`);
  }
  return r;
}

// 1. Build ASS script (bilingual subtitles + opening cold-open title overlay + minimalist end card)
let cursor = 0;
const dialogueLines = [];
for (const c of CUTS) {
  const dur = +(c.out - c.in).toFixed(3);
  for (const sub of c.subs) {
    const t0 = cursor + sub.s;
    const t1 = cursor + sub.e;
    dialogueLines.push(`Dialogue: 1,${fmtAss(t0)},${fmtAss(t1)},SubZH,,0,0,0,,{\\fad(90,90)}${sub.zh}`);
    dialogueLines.push(`Dialogue: 1,${fmtAss(t0)},${fmtAss(t1)},SubEN,,0,0,0,,{\\fad(90,90)}${sub.en}`);
  }
  cursor = +(cursor + dur).toFixed(3);
}

const totalDramaSec = cursor;
const totalSec = +(totalDramaSec + END_CARD_SEC).toFixed(3);

// Opening title slate over cold-open hook (t=0.30..2.20s, upper-center clear of faces)
dialogueLines.push(
  `Dialogue: 2,${fmtAss(0.30)},${fmtAss(2.20)},TitleZH,,0,0,0,,{\\an8\\pos(640,56)\\fsp14\\fad(320,420)}逆 时 当 铺`,
  `Dialogue: 2,${fmtAss(0.45)},${fmtAss(2.20)},TitleEN,,0,0,0,,{\\an8\\pos(640,118)\\fsp5\\fad(320,420)}THE REVERSE PAWNSHOP  ·  EP. 01`
);

// Minimalist ink-black cinema end card
const e0 = totalDramaSec + 0.15;
const e1 = totalSec - 0.15;
dialogueLines.push(
  `Dialogue: 2,${fmtAss(e0)},${fmtAss(e1)},EndKicker,,0,0,0,,{\\an5\\pos(640,262)\\fsp6\\fad(450,500)}逆时当铺  ·  第一集 完`,
  `Dialogue: 2,${fmtAss(e0 + 0.20)},${fmtAss(e1)},EndNextZH,,0,0,0,,{\\an5\\pos(640,342)\\fsp8\\fad(450,500)}下集：《三年前的雨夜》`,
  `Dialogue: 2,${fmtAss(e0 + 0.35)},${fmtAss(e1)},EndNextEN,,0,0,0,,{\\an5\\pos(640,404)\\fsp4\\fad(450,500)}NEXT EPISODE  ·  THE RAIN THREE YEARS AGO`,
  `Dialogue: 2,${fmtAss(e0 + 0.55)},${fmtAss(e1)},EndMeta,,0,0,0,,{\\an5\\pos(640,540)\\fsp2\\fad(500,500)}OpenDrama Open-Source Pipeline  ·  Rendered Locally on RTX 4060 8GB`
);

const assContent = `[Script Info]
Title: The Reverse Pawnshop - Ep 01
ScriptType: v4.00+
PlayResX: 1280
PlayResY: 720
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: SubZH,Microsoft YaHei,35,&H00FAFAFA,&H000000FF,&H000B0D12,&H96000000,-1,0,0,0,100,100,1.2,0,1,2.2,1.2,2,48,48,50,1
Style: SubEN,Microsoft YaHei,19,&H00E4D8C6,&H000000FF,&H000B0D12,&H96000000,0,0,0,0,100,100,0.4,0,1,1.6,0.9,2,48,48,20,1
Style: TitleZH,Noto Serif SC,50,&H00A8D6F0,&H000000FF,&H00080A0F,&H80000000,-1,0,0,0,100,100,0,0,1,1.8,2.0,8,40,40,40,1
Style: TitleEN,Microsoft YaHei,16,&H00DDE4EB,&H000000FF,&H00080A0F,&H80000000,0,0,0,0,100,100,0,0,1,1.2,1.2,8,40,40,40,1
Style: EndKicker,Microsoft YaHei,18,&H00B5C0CC,&H000000FF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,5,40,40,40,1
Style: EndNextZH,Noto Serif SC,44,&H00A8D6F0,&H000000FF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,0,1.5,5,40,40,40,1
Style: EndNextEN,Microsoft YaHei,17,&H00D8DFE6,&H000000FF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,5,40,40,40,1
Style: EndMeta,Microsoft YaHei,14,&H007E8994,&H000000FF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,5,40,40,40,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
${dialogueLines.join('\n')}
`;

const assPath = join(EDIT, 'subtitles.ass');
writeFileSync(assPath, assContent, 'utf8');
console.log(`Wrote ${assPath} (drama=${totalDramaSec}s, total=${totalSec}s)`);

// 2. Build trimmed segment intermediates (rock-steady 1280x720 24fps yuv420p + 48kHz stereo vocal-clarified audio)
const segFiles = [];
for (const c of CUTS) {
  const src = join(CLIPS, `${c.id}.mp4`);
  if (!existsSync(src)) throw new Error(`Missing clip: ${src}`);
  const dst = join(EDIT, `seg_${c.id}.mp4`);
  const dur = +(c.out - c.in).toFixed(3);
  run('ffmpeg', [
    '-y',
    '-ss', String(c.in),
    '-to', String(c.out),
    '-i', src,
    '-vf', 'scale=1280:720:flags=lanczos,setsar=1,fps=24,eq=contrast=1.04:saturation=1.05:gamma=0.98,vignette=angle=0.28',
    '-af', `aresample=48000,highpass=f=80,equalizer=f=2800:t=q:w=1.2:g=2.5,acompressor=threshold=-20dB:ratio=2.4:attack=10:release=110,afade=t=in:st=0:d=0.025,afade=t=out:st=${(dur - 0.03).toFixed(3)}:d=0.03`,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p',
    '-c:a', 'pcm_s16le', '-ac', '2', '-ar', '48000',
    dst,
  ]);
  segFiles.push(dst);
}

// 3. Create minimalist ink-black end-card segment (with subtle warm gold hairline rule)
const endCardFile = join(EDIT, 'seg_END.mp4');
run('ffmpeg', [
  '-y',
  '-f', 'lavfi', '-i', `color=c=#07090D:s=1280x720:r=24:d=${END_CARD_SEC}`,
  '-f', 'lavfi', '-i', `anullsrc=channel_layout=stereo:sample_rate=48000:d=${END_CARD_SEC}`,
  '-vf', 'drawbox=x=540:y=292:w=200:h=2:color=#D6B882@0.65:t=fill',
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p',
  '-c:a', 'pcm_s16le', '-ac', '2', '-ar', '48000',
  '-shortest',
  endCardFile,
]);
segFiles.push(endCardFile);

// 4. Concatenate all segments
const concatList = join(EDIT, 'concat.txt');
writeFileSync(concatList, segFiles.map((f) => `file '${f.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n') + '\n', 'utf8');
const rawJoined = join(EDIT, 'joined.mkv');
run('ffmpeg', [
  '-y', '-f', 'concat', '-safe', '0', '-i', concatList,
  '-c:v', 'copy', '-c:a', 'pcm_s16le',
  rawJoined,
]);

// 5. Mix dialogue + locally generated MiniMax Music 3 BGM (with sidechain ducking) + two-pass -14 LUFS loudnorm
const bgmPath = join(EDIT, 'bgm.mp3');
const mixedAudio = join(EDIT, 'mixed.wav');

if (existsSync(bgmPath)) {
  console.log('Mixing dialogue with locally generated BGM (crossfade-extended + sidechain ducked)...');
  const filter = [
    `[0:a]asplit=2[dlg][dlg_sc]`,
    `[1:a]aresample=48000,asplit=2[b1][b2]`,
    `[b1]atrim=0:21.0,asetpts=PTS-STARTPTS[b1t]`,
    `[b2]atrim=3.5:23.0,asetpts=PTS-STARTPTS[b2t]`,
    `[b1t][b2t]acrossfade=d=3.0:c1=tri:c2=tri,atrim=0:${totalSec},asetpts=PTS-STARTPTS,lowpass=f=11000,volume=0.20,afade=t=in:st=0:d=1.2,afade=t=out:st=${(totalSec - 1.6).toFixed(2)}:d=1.6[bgm_raw]`,
    `[bgm_raw][dlg_sc]sidechaincompress=threshold=0.025:ratio=4.5:attack=25:release=320:makeup=1[bgm_duck]`,
    `[dlg][bgm_duck]amix=inputs=2:duration=first:normalize=0[mix]`,
  ].join(';');
  run('ffmpeg', [
    '-y', '-i', rawJoined, '-i', bgmPath,
    '-filter_complex', filter,
    '-map', '[mix]', '-c:a', 'pcm_s16le', '-ar', '48000', '-ac', '2',
    mixedAudio,
  ]);
} else {
  console.log('No bgm.mp3 found, using dialogue track directly.');
  run('ffmpeg', ['-y', '-i', rawJoined, '-vn', '-c:a', 'pcm_s16le', '-ar', '48000', '-ac', '2', mixedAudio]);
}

// Two-pass EBU R128 loudnorm (-14 LUFS, -1 dBTP)
const pass1 = run('ffmpeg', [
  '-i', mixedAudio,
  '-af', 'loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json',
  '-f', 'null', process.platform === 'win32' ? 'NUL' : '/dev/null',
]);
const m = pass1.stderr.match(/\{[\s\S]*?"input_i"[\s\S]*?\}/);
if (!m) throw new Error('loudnorm pass 1 JSON not found');
const ln = JSON.parse(m[0]);
const normAudio = join(EDIT, 'norm.wav');
run('ffmpeg', [
  '-y', '-i', mixedAudio,
  '-af', `loudnorm=I=-14:TP=-1.0:LRA=11:measured_I=${ln.input_i}:measured_TP=${ln.input_tp}:measured_LRA=${ln.input_lra}:measured_thresh=${ln.input_thresh}:offset=${ln.target_offset}:linear=true`,
  '-c:a', 'pcm_s16le', '-ar', '48000', '-ac', '2',
  normAudio,
]);

// 6. Burn bilingual ASS subtitles + subtle fade-in/out into final MP4
const finalMp4 = join(FINAL_DIR, 'sample-ep01.mp4');
const assEscaped = assPath.replace(/\\/g, '/').replace(/:/g, '\\:');
run('ffmpeg', [
  '-y',
  '-i', rawJoined,
  '-i', normAudio,
  '-map', '0:v:0', '-map', '1:a:0',
  '-vf', `fade=t=in:st=0:d=0.25,ass='${assEscaped}',fade=t=out:st=${(totalSec - 0.35).toFixed(2)}:d=0.35`,
  '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.1', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
  '-movflags', '+faststart',
  finalMp4,
]);

console.log(`DONE: ${finalMp4}`);
