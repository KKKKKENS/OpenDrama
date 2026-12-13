import { Fragment, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileCode2, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react';
import type { EpisodeRecord, SegmentItem } from '../types';
import { verifySegmentPromptClient } from '../utils/verifyClient';
import { ShotSlate } from './ShotSlate';
import { ClipBadge, StageBadge, VerdictBadge } from './StatusBadge';

interface EpisodeInspectorProps {
  episodes: EpisodeRecord[];
  selectedEpisodeId: string;
  maxRerender: number;
  englishPrompt: boolean;
  onSelectEpisode: (epId: string) => void;
  onUpdatePrompt: (epId: string, segId: string, newPrompt: string) => void;
  onSimulateRefsReady: (epId: string) => void;
  onToggleRerenderSegment: (epId: string, segId: string) => void;
  onExecuteRework: (epId: string) => void;
}

function renderHighlightedPrompt(text: string) {
  const regex = /(<Subject \d+>|<Picture \d+>|<d>[\s\S]*?<\/d>|\[Shot \d+\])/g;
  const parts = text.split(regex);
  return parts.map((part, i) => {
    if (/^<Subject \d+>$/.test(part)) {
      return (
        <span key={i} className="tok-subject">
          {part}
        </span>
      );
    }
    if (/^<Picture \d+>$/.test(part)) {
      return (
        <span key={i} className="tok-picture">
          {part}
        </span>
      );
    }
    if (/^<d>[\s\S]*?<\/d>$/.test(part)) {
      return (
        <span key={i} className="tok-dialogue">
          {part}
        </span>
      );
    }
    if (/^\[Shot \d+\]$/.test(part)) {
      return (
        <span key={i} className="tok-shot">
          {part}
        </span>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

export function EpisodeInspector({
  episodes,
  selectedEpisodeId,
  maxRerender,
  englishPrompt,
  onSelectEpisode,
  onUpdatePrompt,
  onSimulateRefsReady,
  onToggleRerenderSegment,
  onExecuteRework,
}: EpisodeInspectorProps) {
  const episode = episodes.find((e) => e.id === selectedEpisodeId) ?? episodes[0];
  const preferredSegId =
    episode.segments.find((s) => s.clipStatus === 'rerender' || s.clipStatus === 'blocked')?.id ??
    episode.segments[0]?.id ??
    '';
  const [selectedSegId, setSelectedSegId] = useState<string>(preferredSegId);
  const [editMode, setEditMode] = useState(false);
  const [checkErrors, setCheckErrors] = useState<string[]>([]);
  const [checking, setChecking] = useState(false);
  const [showScript, setShowScript] = useState(false);

  useEffect(() => {
    const nextPreferred =
      episode.segments.find((s) => s.clipStatus === 'rerender' || s.clipStatus === 'blocked')?.id ??
      episode.segments[0]?.id ??
      '';
    setSelectedSegId(nextPreferred);
    setEditMode(false);
  }, [episode.id]);

  const activeSegment: SegmentItem | undefined = useMemo(
    () => episode.segments.find((s) => s.id === selectedSegId) ?? episode.segments[0],
    [episode.segments, selectedSegId],
  );

  useEffect(() => {
    if (!activeSegment) {
      setCheckErrors([]);
      return;
    }
    let cancelled = false;
    const localErrors = verifySegmentPromptClient(
      activeSegment.promptText,
      activeSegment.refs,
      englishPrompt,
    );
    setCheckErrors(localErrors);

    const runServerCheck = async () => {
      setChecking(true);
      try {
        const res = await fetch('/api/check-prompt', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            promptText: activeSegment.promptText,
            refs: activeSegment.refs,
            englishPrompt,
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { errors?: string[] };
        if (!cancelled && Array.isArray(data.errors)) {
          setCheckErrors(data.errors);
        }
      } catch {
        // Fallback to client verify rules in static production build
      } finally {
        if (!cancelled) setChecking(false);
      }
    };

    runServerCheck();
    return () => {
      cancelled = true;
    };
  }, [activeSegment, englishPrompt]);

  const missingRefsCount = episode.segments.reduce(
    (sum, seg) => sum + seg.refs.filter((r) => !r.exists).length,
    0,
  );

  const injectCheckFault = (kind: 'stranger' | 'cjk') => {
    if (!activeSegment) return;
    if (kind === 'stranger') {
      const injected = `${activeSegment.promptText.trim()}\nIn the monitor reflection a blurred figure stands behind the shelf.`;
      onUpdatePrompt(episode.id, activeSegment.id, injected);
    } else {
      const injected = `${activeSegment.promptText.trim()}\n镜头缓缓推进，强调雨夜氛围。`;
      onUpdatePrompt(episode.id, activeSegment.id, injected);
    }
    setEditMode(true);
  };

  return (
    <>
      <header className="page-head">
        <div>
          <h1 className="page-head__title">
            <span className="mono" style={{ marginRight: 10, color: 'var(--accent)' }}>
              {episode.id}
            </span>
            {episode.title}
          </h1>
          <p className="page-head__sub" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span>
              下集钩子：《{episode.next}》 · {episode.segments.length} 个视频分段
            </span>
            {episode.source === 'disk' ? (
              <span
                className="source-chip source-chip--live"
                title="实时读取自仓库 examples/demo/episodes/ep001，提示词校验由 pipeline/lib/verify.mjs 实时执行"
              >
                <span className="status-dot" />
                实时工作区 · examples/demo
              </span>
            ) : (
              <span
                className="source-chip source-chip--preview"
                title="演示剧集预览数据；下方提示词核对仍由真实 verify.mjs 规则实时执行"
              >
                交互预览态
              </span>
            )}
          </p>
        </div>
        <div className="page-head__controls">
          <StageBadge stage={episode.stage} />
          <button
            type="button"
            className="btn"
            onClick={() => setShowScript((v) => !v)}
            aria-expanded={showScript}
          >
            <FileCode2 size={14} />
            {showScript ? '收起定稿剧本' : '查看 script.md'}
          </button>
          {missingRefsCount > 0 && (
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => onSimulateRefsReady(episode.id)}
              title="交互预览：仅在浏览器状态中演练参考图齐备与 .ready 签发，不会修改磁盘文件"
            >
              <Sparkles size={14} />
              模拟补齐参考图 (.ready)
            </button>
          )}
        </div>
      </header>

      {/* Episode Switcher Strip */}
      <div className="ep-strip" role="tablist" aria-label="切换检视剧集">
        {episodes.map((ep) => (
          <button
            key={ep.id}
            type="button"
            role="tab"
            aria-selected={ep.id === episode.id}
            className={`ep-chip ${ep.id === episode.id ? 'is-selected' : ''}`}
            onClick={() => onSelectEpisode(ep.id)}
          >
            <span className="mono" style={{ fontWeight: 500 }}>
              {ep.id}
            </span>
            <span>{ep.title}</span>
          </button>
        ))}
      </div>

      {/* Locked Script Drawer */}
      {showScript && (
        <section className="panel" aria-label="定稿剧本 script.md">
          <div className="panel__head">
            <h2 className="panel__title">定稿剧本 · episodes/{episode.id}/script.md</h2>
            <span className="panel__sub">下游禁止修改台词，终审以此文件逐句核对</span>
          </div>
          <div className="panel__body">
            <pre className="prompt-preview" style={{ margin: 0 }}>
              {episode.script}
            </pre>
          </div>
        </section>
      )}

      {episode.segments.length === 0 ? (
        <section className="panel">
          <div className="panel__body" style={{ padding: '40px 24px', textAlign: 'center' }}>
            <div style={{ fontSize: 15, fontWeight: 500, marginBottom: 6 }}>
              {episode.id} 尚处于剧本静置阶段（script）
            </div>
            <div style={{ fontSize: 13.5, color: 'var(--muted)' }}>
              script.md 满 90 秒无改动后，prepLane 将自动调用 prep agent 生成 episode.json 与分段提示词。
            </div>
          </div>
        </section>
      ) : (
        <div className="inspector-grid">
          {/* Left Column: Storyboard Filmstrip */}
          <aside className="panel" aria-label="分镜与分段列表">
            <div className="panel__head">
              <h2 className="panel__title">分镜分段 ({episode.segments.length})</h2>
              <span className="panel__sub mono">
                共 {episode.segments.reduce((a, b) => a + b.seconds, 0)}s
              </span>
            </div>
            <div className="panel__body" style={{ padding: 12 }}>
              <div className="shot-list">
                {episode.segments.map((seg) => {
                  const selected = seg.id === activeSegment?.id;
                  const markedForFix = episode.rerenderSelection.includes(seg.id);
                  return (
                    <button
                      key={seg.id}
                      type="button"
                      className={`shot-card ${selected ? 'is-selected' : ''}`}
                      onClick={() => setSelectedSegId(seg.id)}
                    >
                      <ShotSlate segment={seg} />
                      <div className="shot-card__meta">
                        <span className="mono" style={{ fontWeight: 500, fontSize: 13 }}>
                          {seg.id}
                          {seg.v1Archived ? ' · v2' : ''}
                        </span>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          {markedForFix && (
                            <span className="mono" style={{ fontSize: 11, color: 'var(--accent)' }}>
                              rerender
                            </span>
                          )}
                          <ClipBadge status={seg.clipStatus} />
                        </div>
                      </div>
                      <p className="shot-card__desc">{seg.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Center Column: Active Shot Prompt & Ref Order & Machine Checks */}
          {activeSegment && (
            <section className="panel" aria-label="镜头提示词与参考图核对">
              <div className="panel__head">
                <div>
                  <h2 className="panel__title">
                    <span className="mono">{activeSegment.id}</span>
                    <span>· 镜头提示词与机器核对</span>
                  </h2>
                  <span className="panel__sub mono">
                    {activeSegment.prompt} · {activeSegment.seconds}s · {activeSegment.refs.length} 张参考图
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn--sm"
                    onClick={() => injectCheckFault('stranger')}
                    title="在提示词尾部插入未绑定 Subject 的监控人影，验证 verify.mjs 实时拦截"
                  >
                    测试拦截陌生人
                  </button>
                  <button
                    type="button"
                    className="btn btn--sm"
                    onClick={() => setEditMode((v) => !v)}
                  >
                    {editMode ? '完成编辑' : '编辑提示词'}
                  </button>
                </div>
              </div>

              <div className="panel__body" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                {/* Large Storyboard Frame */}
                <ShotSlate segment={activeSegment} large />

                {/* Machine Verification Status Banner (Real verify.mjs rules) */}
                <div
                  className={`check-banner ${checkErrors.length === 0 ? 'check-banner--ok' : 'check-banner--err'}`}
                  role="status"
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 13.5 }}>
                      {checkErrors.length === 0 ? (
                        <>
                          <CheckCircle2 size={15} />
                          机器核对通过（verify.mjs · 0 problems）
                        </>
                      ) : (
                        <>
                          <AlertTriangle size={15} />
                          机器核对拦截（{checkErrors.length} 项问题 · 不过关不消耗显卡）
                        </>
                      )}
                    </strong>
                    <span className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                      {checking ? '校验中…' : '实时校验 · verify.mjs'}
                    </span>
                  </div>
                  {checkErrors.length > 0 && (
                    <ul className="check-list">
                      {checkErrors.map((err, i) => (
                        <li key={i} className="mono" style={{ fontSize: 12 }}>
                          {err}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* <Picture 1..N> Upload Order Strip */}
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'baseline',
                      marginBottom: 10,
                    }}
                  >
                    <h3 style={{ margin: 0, fontSize: 14, fontWeight: 500 }}>
                      参考图上传次序（pickRefs → &lt;Picture N&gt;）
                    </h3>
                    <span className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
                      1人=正脸+全身 · 2人+=全身+faces加正脸 · 最多5张
                    </span>
                  </div>
                  <div className="refs-grid">
                    {activeSegment.refs.map((ref) => (
                      <div key={ref.n} className={`ref-slot ${ref.exists ? '' : 'is-missing'}`}>
                        <div className="ref-slot__head">
                          <span style={{ color: 'var(--warn)', fontWeight: 500 }}>
                            &lt;Picture {ref.n}&gt;
                          </span>
                          <span
                            style={{
                              color: ref.exists ? 'var(--ok)' : 'var(--err)',
                              fontSize: 11.5,
                            }}
                          >
                            {ref.exists ? '已就绪' : '缺失'}
                          </span>
                        </div>
                        <div className="ref-slot__name">
                          {ref.name} ·{' '}
                          <span className="mono" style={{ fontSize: 12, color: 'var(--ink-2)' }}>
                            {ref.kind}
                          </span>
                        </div>
                        <div className="ref-slot__path">{ref.relPath}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Prompt Body (Syntax Highlighted or Live Editable) */}
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'baseline',
                      marginBottom: 8,
                    }}
                  >
                    <h3 style={{ margin: 0, fontSize: 14, fontWeight: 500 }}>
                      视频生成提示词正文
                    </h3>
                    <span className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
                      台词仅允许写在 &lt;d&gt;…&lt;/d&gt; 内
                    </span>
                  </div>
                  {editMode ? (
                    <textarea
                      className="prompt-editor"
                      value={activeSegment.promptText}
                      onChange={(e) => onUpdatePrompt(episode.id, activeSegment.id, e.target.value)}
                      aria-label={`${activeSegment.id} 提示词编辑器`}
                    />
                  ) : (
                    <div className="prompt-preview">
                      {renderHighlightedPrompt(activeSegment.promptText)}
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Right Column: Final Gate Audit & One-Click Rework Workbench */}
          <aside className="panel" aria-label="成片终审与返工工作台">
            <div className="panel__head">
              <h2 className="panel__title">
                <ShieldCheck size={16} />
                成片终审与返工
              </h2>
              <VerdictBadge level={episode.gate.level} />
            </div>

            <div className="panel__body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {/* Gate Verdict Box */}
              <div className="verdict-box">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 12,
                    color: 'var(--muted)',
                  }}
                >
                  <span className="mono">
                    评审：{episode.gate.reviewerAgent} (
                    {episode.gate.reviewMode === 'native-video' ? '直看 720p' : '1fps 抽帧 + ASR'})
                  </span>
                  <span className="mono">{episode.gate.reviewedAt}</span>
                </div>
                <p className="verdict-box__line">{episode.gate.verdictLine}</p>
                {!episode.gate.canHearAudio && (
                  <div className="mono" style={{ fontSize: 12, color: 'var(--warn)' }}>
                    注：当前评审 agent 听不到声音，台词核对以 faster-whisper ASR 为准
                  </div>
                )}
              </div>

              {/* Edit & Loudness Metrics */}
              {episode.editMetrics && (
                <div>
                  <h3 style={{ margin: '0 0 8px', fontSize: 13.5, fontWeight: 500 }}>
                    剪辑与音频指标（drama-edit）
                  </h3>
                  <div className="fact-rows">
                    <div className="fact-row">
                      <span className="fact-row__k">成片时长 / 片名卡</span>
                      <span className="fact-row__v mono">
                        {episode.editMetrics.durationSec}s · @{episode.editMetrics.titleCardAt}
                      </span>
                    </div>
                    <div className="fact-row">
                      <span className="fact-row__k">响度 / 真峰值</span>
                      <span className="fact-row__v mono">
                        {episode.editMetrics.loudnessLufs} LUFS / {episode.editMetrics.truePeakDbtp} dBTP
                      </span>
                    </div>
                    <div className="fact-row">
                      <span className="fact-row__k">人声分离</span>
                      <span className="fact-row__v">{episode.editMetrics.vocalSep}</span>
                    </div>
                    <div className="fact-row">
                      <span className="fact-row__k">CC0 配乐</span>
                      <span className="fact-row__v">{episode.editMetrics.musicTrack}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* ASR Transcript Evidence */}
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    marginBottom: 8,
                  }}
                >
                  <h3 style={{ margin: 0, fontSize: 13.5, fontWeight: 500 }}>
                    本地语音证据 (faster-whisper)
                  </h3>
                  <span className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                    {episode.gate.asrModel}
                  </span>
                </div>
                <div className="prompt-preview" style={{ padding: '10px 12px', fontSize: 12 }}>
                  {episode.gate.asrSnippet.join('\n')}
                </div>
              </div>

              {/* Defect List */}
              {episode.gate.issues.length > 0 && (
                <div>
                  <h3 style={{ margin: '0 0 10px', fontSize: 13.5, fontWeight: 500 }}>
                    终审问题明细（{episode.gate.issues.length} 条）
                  </h3>
                  <div className="issue-list">
                    {episode.gate.issues.map((issue) => (
                      <div key={issue.id} className="issue-item">
                        <div className="issue-item__top">
                          <span className="mono" style={{ fontSize: 12, color: 'var(--ink)' }}>
                            {issue.timestamp} · {issue.segmentId}
                          </span>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <span
                              className={`status-badge ${
                                issue.severity === 'blocker'
                                  ? 'status-badge--err'
                                  : issue.severity === 'minor'
                                    ? 'status-badge--warn'
                                    : 'status-badge--neutral'
                              }`}
                            >
                              {issue.category}
                            </span>
                            <span className="status-badge status-badge--neutral">
                              {issue.disposition}
                            </span>
                          </div>
                        </div>
                        <p className="issue-item__summary">{issue.summary}</p>
                        <p className="issue-item__fix">处置：{issue.fixNote}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* One-Click Rework Action Box */}
              {(episode.stage === 'gate-failed' || episode.stage === 'failed-after-fix') && (
                <div
                  style={{
                    borderTop: '1px solid var(--line)',
                    paddingTop: 16,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'baseline',
                    }}
                  >
                    <h3 style={{ margin: 0, fontSize: 13.5, fontWeight: 500 }}>
                      返工调度（fix/rerender.json）
                    </h3>
                    <span className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
                      已选 {episode.rerenderSelection.length} / {maxRerender} 段
                    </span>
                  </div>

                  <div className="rerender-checks">
                    {episode.segments.map((seg) => {
                      const checked = episode.rerenderSelection.includes(seg.id);
                      return (
                        <button
                          key={seg.id}
                          type="button"
                          className={`seg-toggle ${checked ? 'is-checked' : ''}`}
                          onClick={() => onToggleRerenderSegment(episode.id, seg.id)}
                          aria-pressed={checked}
                        >
                          <span>{checked ? '✓' : '+'}</span>
                          <span>{seg.id}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="prompt-preview" style={{ padding: '10px 12px', fontSize: 12 }}>
                    {`{"segments": ${JSON.stringify(episode.rerenderSelection)}}`}
                  </div>

                  <button
                    type="button"
                    className="btn btn--primary"
                    disabled={episode.rerenderSelection.length === 0}
                    onClick={() => onExecuteRework(episode.id)}
                    title="交互预览：仅演练 clips/_v1 归档与返工复审状态变化，不触发真实 ComfyUI 渲染任务"
                  >
                    <RotateCcw size={14} />
                    预览返工流程（模拟重渲复剪）
                  </button>
                  <p className="preview-hint">
                    交互预览操作不会启动本地 ComfyUI GPU 渲染；真实执行请运行{' '}
                    <span className="mono">opendrama run</span>。
                  </p>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
