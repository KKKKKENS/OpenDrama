import type { ClipStatus, EpisodeStage, GateVerdictLevel } from '../types';

const STAGE_META: Record<EpisodeStage, { label: string; tone: 'ok' | 'warn' | 'err' | 'info' | 'neutral' }> = {
  done: { label: '已交付 final/', tone: 'ok' },
  rendered: { label: '待剪辑终审', tone: 'info' },
  rendering: { label: 'ComfyUI 渲染中', tone: 'info' },
  ready: { label: '已核对 .ready', tone: 'warn' },
  prepared: { label: '待核对 prepared', tone: 'warn' },
  script: { label: '剧本静置 script', tone: 'neutral' },
  'gate-failed': { label: '终审拦截 · 待返工', tone: 'err' },
  'failed-after-fix': { label: '二轮拦截 · 待人工', tone: 'err' },
};

const VERDICT_META: Record<GateVerdictLevel, { label: string; tone: 'ok' | 'warn' | 'err' | 'neutral' }> = {
  pass: { label: '可以上传', tone: 'ok' },
  minor: { label: '小问题可上传', tone: 'warn' },
  hold: { label: '先别上传', tone: 'err' },
  pending: { label: '待终审', tone: 'neutral' },
};

const CLIP_META: Record<ClipStatus, { label: string; tone: 'ok' | 'warn' | 'err' | 'info' | 'neutral' }> = {
  rendered: { label: '已渲染', tone: 'ok' },
  rendering: { label: '渲染中', tone: 'info' },
  queued: { label: '排队中', tone: 'neutral' },
  rerender: { label: '标记重渲', tone: 'err' },
  blocked: { label: '核对未过', tone: 'warn' },
};

export function StageBadge({ stage }: { stage: EpisodeStage }) {
  const m = STAGE_META[stage];
  return (
    <span className={`status-badge status-badge--${m.tone}`}>
      <span className="status-dot" />
      {m.label}
    </span>
  );
}

export function VerdictBadge({ level }: { level: GateVerdictLevel }) {
  const m = VERDICT_META[level];
  return <span className={`status-badge status-badge--${m.tone}`}>{m.label}</span>;
}

export function ClipBadge({ status }: { status: ClipStatus }) {
  const m = CLIP_META[status];
  return <span className={`status-badge status-badge--${m.tone}`}>{m.label}</span>;
}
