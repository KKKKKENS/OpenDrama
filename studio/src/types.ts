export type EpisodeStage =
  | 'script'
  | 'prepared'
  | 'ready'
  | 'rendering'
  | 'rendered'
  | 'gate-failed'
  | 'failed-after-fix'
  | 'done';

export type GateVerdictLevel = 'pass' | 'minor' | 'hold' | 'pending';

export type ClipStatus = 'rendered' | 'rendering' | 'queued' | 'rerender' | 'blocked';

export type WorkspaceTab = 'pipeline' | 'episodes' | 'inspector' | 'config';

export interface CastMember {
  name: string;
  dir: string;
  kind?: 'place';
  who: string;
}

export interface RefPicture {
  n: number;
  key: string;
  name: string;
  kind: 'face' | 'full' | 'location' | 'image';
  exists: boolean;
  relPath: string;
}

export interface SegmentShotVisual {
  shotLabel: string;
  camera: string;
  lighting: string;
  palette: [string, string, string];
  subjects: Array<{
    code: string;
    label: string;
    x: number;
    y: number;
    scale: number;
    accent?: boolean;
  }>;
  rain?: boolean;
  screenGlitch?: boolean;
  faceDrift?: boolean;
}

export interface SegmentItem {
  id: string;
  seconds: number;
  chars?: string[];
  faces?: string[];
  screen?: string[];
  desc: string;
  prompt: string;
  promptText: string;
  refs: RefPicture[];
  clipStatus: ClipStatus;
  renderMinutes?: number;
  v1Archived?: boolean;
  shotVisual: SegmentShotVisual;
}

export interface GateDefect {
  id: string;
  timestamp: string;
  severity: 'blocker' | 'minor' | 'unsure';
  category:
    | '人物变脸'
    | '屏幕陌生人'
    | '台词字幕不符'
    | '手部变形'
    | '口型音画'
    | '片尾下集标题'
    | '字幕遮脸';
  summary: string;
  segmentId: string;
  segmentTime: string;
  disposition: '重渲' | '剪辑' | '不处理';
  fixNote: string;
}

export interface EditMetrics {
  backend: 'ffmpeg' | 'openfilm';
  durationSec: number;
  titleCardAt: string;
  loudnessLufs: number;
  truePeakDbtp: number;
  fps: number;
  musicTrack: string;
  vocalSep: string;
}

export interface GateReview {
  level: GateVerdictLevel;
  verdictLine: string;
  reviewerAgent: string;
  reviewMode: 'native-video' | '1fps-frames+asr';
  canHearAudio: boolean;
  asrModel: string;
  asrSnippet: string[];
  issues: GateDefect[];
  reviewedAt: string;
}

export interface EpisodeRecord {
  id: string;
  ep: number;
  title: string;
  next: string;
  source: 'disk' | 'demo-series';
  stage: EpisodeStage;
  elapsedMinutes: number;
  fixRound: number;
  maxFixRounds: number;
  prepAgent: string;
  editAgent: string;
  script: string;
  segments: SegmentItem[];
  editMetrics?: EditMetrics;
  gate: GateReview;
  fixPlanNotes?: string;
  rerenderSelection: string[];
}

export interface SkillDoc {
  id: string;
  name: string;
  description: string;
  path: string;
  references: string[];
  headings: string[];
  excerpt: string;
}

export interface TemplateDoc {
  id: string;
  file: string;
  title: string;
  vars: string[];
  content: string;
}

export interface OpenDramaConfig {
  title: string;
  lang: string;
  root: string;
  agents: Record<
    string,
    {
      cmd: string;
      args: string[];
      prompt: string;
      addDir?: string;
      seesVideo: boolean;
    }
  >;
  roles: {
    prep: string[];
    edit: string[];
    gate: string[];
  };
  episodes: {
    minSegments: number;
    maxSegments: number;
    minSeconds: number;
    maxSeconds: number;
    maxRefs: number;
    maxFacesPerSegment: number;
    englishPrompt: boolean;
  };
  render: {
    backend: string;
    url: string;
    workflow: string;
    nodes: {
      prompt: [string, string];
      seconds: [string, string];
      output: string;
      prefix?: [string, string];
      firstImage?: [string, string];
      extraImages?: { node: string; input: string };
      remove?: string[];
      removeInputs?: [string, string][];
      set?: [string, string, unknown][];
    };
    maxRounds: number;
    startCmd: string | null;
  };
  edit: {
    backend: 'ffmpeg' | 'openfilm';
    openfilm: string;
    fps: number;
    loudness: number;
    reference: string | null;
    style: string;
  };
  gate: {
    python: string;
    asr: boolean;
    asrModel: string;
    asrLanguage: string;
    nextTitle: string;
  };
  fix: {
    enabled: boolean;
    maxRerender: number;
  };
  quota: {
    waitMinutes: number;
    maxWaitHours: number;
  };
}

export interface WorkspaceSeed {
  loadedAt: string;
  sourceLabel: string;
  config: OpenDramaConfig;
  cast: Record<string, CastMember>;
  demoEpisode: {
    id: string;
    ep: number;
    stage: string;
    next: string;
    script: string;
    verifyErrors: string[];
    segments: Array<{
      id: string;
      seconds: number;
      chars?: string[];
      faces?: string[];
      screen?: string[];
      desc: string;
      prompt: string;
      promptText: string;
      refs: RefPicture[];
      checks: {
        pictureErrors: string[];
        anonymousPeople: string[];
        cjkOutsideDialogue: boolean;
        missingRefs: string[];
      };
    }>;
  };
  skills: SkillDoc[];
  templates: TemplateDoc[];
}

export interface LogEntry {
  id: string;
  time: string;
  lane: 'prep' | 'render' | 'edit' | 'gate' | 'fix';
  epId: string;
  message: string;
  tone: 'neutral' | 'ok' | 'warn' | 'err';
}
