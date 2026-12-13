import { ArrowRight, Pause, Play, StepForward } from 'lucide-react';
import { README_BENCHMARK } from '../data/studioData';
import type { EpisodeRecord, LogEntry, OpenDramaConfig } from '../types';
import { StageBadge, VerdictBadge } from './StatusBadge';

interface PipelineOverviewProps {
  episodes: EpisodeRecord[];
  config: OpenDramaConfig;
  skillsCount: number;
  liveSynced: boolean;
  logs: LogEntry[];
  simRunning: boolean;
  onToggleSim: () => void;
  onStepSim: () => void;
  onOpenEpisode: (epId: string) => void;
}

export function PipelineOverview({
  episodes,
  config,
  skillsCount,
  liveSynced,
  logs,
  simRunning,
  onToggleSim,
  onStepSim,
  onOpenEpisode,
}: PipelineOverviewProps) {
  const doneCount = episodes.filter((e) => e.stage === 'done').length;
  const blockedCount = episodes.filter(
    (e) => e.stage === 'gate-failed' || e.stage === 'failed-after-fix',
  ).length;
  const totalClips = episodes.reduce((acc, e) => acc + e.segments.length, 0);
  const renderedClips = episodes.reduce(
    (acc, e) => acc + e.segments.filter((s) => s.clipStatus === 'rendered').length,
    0,
  );

  const prepQueue = episodes.filter((e) => e.stage === 'script' || e.stage === 'prepared');
  const renderQueue = episodes.filter((e) => e.stage === 'rendering' || e.stage === 'ready');
  const editQueue = episodes.filter(
    (e) => e.stage === 'gate-failed' || e.stage === 'failed-after-fix' || e.stage === 'done' || e.stage === 'rendered',
  );

  const activeRender = episodes.find((e) => e.stage === 'rendering') ?? renderQueue[0];
  const activeRenderDone = activeRender
    ? activeRender.segments.filter((s) => s.clipStatus === 'rendered').length
    : 0;
  const activeRenderTotal = activeRender?.segments.length ?? 0;
  const activeRenderPct = activeRenderTotal ? Math.round((activeRenderDone / activeRenderTotal) * 100) : 0;

  const activeGate = episodes.find((e) => e.stage === 'gate-failed') ?? editQueue[0];

  const b = README_BENCHMARK;

  return (
    <>
      <header className="page-head">
        <div>
          <h1 className="page-head__title">多线并发流水线控制台</h1>
          <p className="page-head__sub">
            备料、ComfyUI 渲染、自动剪辑与终审返工三条通道并行调度。显卡不等待 agent，每步落盘断点续跑。
          </p>
        </div>
        <div className="page-head__controls">
          <button
            type="button"
            className="btn"
            onClick={onStepSim}
            title="交互预览：在浏览器内推进一个状态步，不会触发真实 ComfyUI 显卡渲染或 CLI 调用"
          >
            <StepForward size={14} />
            模拟推进一步
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={onToggleSim}
            aria-pressed={simRunning}
            title="交互预览：定时演练三线并发流转，不消耗真实显卡或 API 额度"
          >
            {simRunning ? <Pause size={14} /> : <Play size={14} />}
            {simRunning ? '暂停状态模拟' : '启动状态模拟'}
          </button>
        </div>
      </header>

      {/* Honest Editorial Boundary: Live Workspace Data vs Interactive Preview */}
      <div className="boundary-strip" role="note" aria-label="实时数据与交互预览说明">
        <div className="boundary-strip__item">
          <span
            className="source-chip source-chip--live"
            title="通过 Vite 工作区桥接插件直接读取仓库文件并调用 pipeline/lib/verify.mjs"
          >
            <span className="status-dot" />
            {liveSynced ? '实时工作区数据' : '工作区快照'}
          </span>
          <span>
            <span className="mono">config.example.json</span> · <span className="mono">examples/demo/ep001</span> ·{' '}
            <span className="mono">{skillsCount} skills</span> · 真实 <span className="mono">verify.mjs</span> 核对
          </span>
        </div>
        <div className="boundary-strip__item">
          <span
            className="source-chip source-chip--preview"
            title="浏览器内交互演练，不向本地 ComfyUI 或 Agent CLI 下发真实渲染任务"
          >
            交互预览 / 模拟
          </span>
          <span>
            <span className="mono">ep002–ep008</span> 与推进/返工按钮仅本地演练，真实渲染请用 <span className="mono">opendrama run</span>
          </span>
        </div>
      </div>

      {/* Editorial Factual Telemetry Strip */}
      <section className="telemetry-strip" aria-label="制片状态总览">
        <div className="telemetry-cell">
          <div className="telemetry-cell__label">
            <span>已交付成片 final/</span>
            <span className="mono">{episodes.length} 集在案</span>
          </div>
          <div className="telemetry-cell__value num">
            {doneCount} / {episodes.length}
          </div>
          <div className="telemetry-cell__meta">仅通过终审的剧集允许写入 final/</div>
        </div>

        <div className="telemetry-cell">
          <div className="telemetry-cell__label">
            <span>分段渲染完成度</span>
            <span className="mono">{config.render.backend}</span>
          </div>
          <div className="telemetry-cell__value num">
            {renderedClips} / {totalClips}
          </div>
          <div className="telemetry-cell__meta">
            缺哪段渲哪段 · 单集上限 {config.episodes.maxSegments} 段
          </div>
        </div>

        <div className="telemetry-cell">
          <div className="telemetry-cell__label">
            <span>终审拦截与返工</span>
            <span className="mono">maxRerender={config.fix.maxRerender}</span>
          </div>
          <div className="telemetry-cell__value num">{blockedCount} 集待处理</div>
          <div className="telemetry-cell__meta">审核无结论一律按「先别上传」阻断</div>
        </div>

        <div className="telemetry-cell">
          <div className="telemetry-cell__label">
            <span>成片封装规范</span>
            <span className="mono">{config.edit.backend}</span>
          </div>
          <div className="telemetry-cell__value mono">
            {config.edit.loudness} LUFS · {config.edit.fps}fps
          </div>
          <div className="telemetry-cell__meta">
            ASR {config.gate.asrModel} · 双语无底框字幕
          </div>
        </div>
      </section>

      {/* 3-Lane Concurrent Pipeline Visualizer */}
      <section aria-label="三线并发调度">
        <div className="lanes-grid">
          {/* Lane 1: Prep */}
          <article className="lane-card">
            <div className="lane-card__head">
              <div>
                <div className="lane-card__index">LANE 01 · prepLane()</div>
                <h2 className="lane-card__title">备料与机器核对</h2>
              </div>
              <span className="status-badge status-badge--warn">
                {prepQueue.length} 集待签发
              </span>
            </div>
            <div className="lane-card__body">
              <div className="lane-flow">
                <span className="lane-flow__step">script.md</span>
                <ArrowRight size={11} />
                <span className="lane-flow__step is-active">prep agent</span>
                <ArrowRight size={11} />
                <span className="lane-flow__step">verify</span>
                <ArrowRight size={11} />
                <span className="lane-flow__step">.ready</span>
              </div>

              <div className="lane-active-box">
                <div className="lane-active-box__top">
                  <span className="mono" style={{ fontSize: 12.5 }}>
                    角色链：{config.roles.prep.join(' → ')}
                  </span>
                  <span className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
                    最多重试 3 次
                  </span>
                </div>
                <div style={{ fontSize: 13, color: 'var(--ink-2)' }}>
                  核对参考图齐备性、&lt;Picture N&gt; 上传位次、台词外无中文、屏幕/倒影无陌生人影。不过关绝不消耗显卡。
                </div>
              </div>

              <div className="lane-queue">
                {prepQueue.map((ep) => (
                  <button
                    key={ep.id}
                    type="button"
                    className="lane-queue__row"
                    onClick={() => onOpenEpisode(ep.id)}
                  >
                    <span>
                      <span className="mono" style={{ fontWeight: 500, marginRight: 8 }}>
                        {ep.id}
                      </span>
                      {ep.title}
                    </span>
                    <StageBadge stage={ep.stage} />
                  </button>
                ))}
              </div>
            </div>
          </article>

          {/* Lane 2: Render */}
          <article className={`lane-card ${activeRender ? 'lane-card--active' : ''}`}>
            <div className="lane-card__head">
              <div>
                <div className="lane-card__index">LANE 02 · renderLane()</div>
                <h2 className="lane-card__title">ComfyUI 视频渲染</h2>
              </div>
              <span className="status-badge status-badge--info">
                <span className={`live-pulse ${simRunning ? 'is-running' : ''}`} />
                {activeRender ? `${activeRender.id} 占用锁` : '显卡空闲'}
              </span>
            </div>
            <div className="lane-card__body">
              <div className="lane-flow">
                <span className="lane-flow__step">.ready</span>
                <ArrowRight size={12} />
                <span className="lane-flow__step">pickRefs</span>
                <ArrowRight size={12} />
                <span className="lane-flow__step is-active">buildGraph</span>
                <ArrowRight size={12} />
                <span className="lane-flow__step">clips/*.mp4</span>
              </div>

              {activeRender ? (
                <div className="lane-active-box">
                  <div className="lane-active-box__top">
                    <span className="mono" style={{ fontSize: 12.5, fontWeight: 500 }}>
                      {activeRender.id} · {activeRender.title}
                    </span>
                    <span className="mono" style={{ fontSize: 12 }}>
                      {activeRenderDone}/{activeRenderTotal} 段 ({activeRenderPct}%)
                    </span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-track__fill" style={{ width: `${activeRenderPct}%` }} />
                  </div>
                  <div className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
                    {config.render.url.replace(/^https?:\/\//, '')} · [{config.render.nodes.prompt[0]}] prompt · [
                    {config.render.nodes.output}] mp4
                  </div>
                </div>
              ) : (
                <div className="lane-active-box">
                  <span style={{ fontSize: 13, color: 'var(--ink-2)' }}>
                    所有 .ready 剧集均已完成分段渲染，等待新剧集签发。
                  </span>
                </div>
              )}

              <div className="lane-queue">
                {renderQueue.map((ep) => (
                  <button
                    key={ep.id}
                    type="button"
                    className="lane-queue__row"
                    onClick={() => onOpenEpisode(ep.id)}
                  >
                    <span>
                      <span className="mono" style={{ fontWeight: 500, marginRight: 8 }}>
                        {ep.id}
                      </span>
                      {ep.title}
                    </span>
                    <span className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
                      {ep.segments.filter((s) => s.clipStatus === 'rendered').length}/{ep.segments.length} clips
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </article>

          {/* Lane 3: Edit & Gate */}
          <article className="lane-card">
            <div className="lane-card__head">
              <div>
                <div className="lane-card__index">LANE 03 · editLane()</div>
                <h2 className="lane-card__title">自动剪辑与成片终审</h2>
              </div>
              <span className="status-badge status-badge--err">
                {blockedCount} 集待返工/人工
              </span>
            </div>
            <div className="lane-card__body">
              <div className="lane-flow">
                <span className="lane-flow__step">drama-edit</span>
                <ArrowRight size={11} />
                <span className="lane-flow__step">ASR+720p</span>
                <ArrowRight size={11} />
                <span className="lane-flow__step is-active">final-gate</span>
                <ArrowRight size={11} />
                <span className="lane-flow__step">final/fix</span>
              </div>

              {activeGate && (
                <div className="lane-active-box">
                  <div className="lane-active-box__top">
                    <span className="mono" style={{ fontSize: 12.5, fontWeight: 500 }}>
                      焦点：{activeGate.id} · {activeGate.title}
                    </span>
                    <VerdictBadge level={activeGate.gate.level} />
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--ink-2)' }}>
                    {activeGate.gate.verdictLine}
                  </div>
                </div>
              )}

              <div className="lane-queue">
                {editQueue.slice(0, 3).map((ep) => (
                  <button
                    key={ep.id}
                    type="button"
                    className="lane-queue__row"
                    onClick={() => onOpenEpisode(ep.id)}
                  >
                    <span>
                      <span className="mono" style={{ fontWeight: 500, marginRight: 8 }}>
                        {ep.id}
                      </span>
                      {ep.title}
                    </span>
                    <VerdictBadge level={ep.gate.level} />
                  </button>
                ))}
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* Lower Split: Live Pipeline Log Tail + README Real Production Benchmark */}
      <section className="overview-split">
        <div className="panel">
          <div className="panel__head">
            <h2 className="panel__title">流水线演练日志 (pipeline.log 预览)</h2>
            <span className="panel__sub mono">交互预览日志 · 真实运行由 opendrama run 落盘</span>
          </div>
          <div className="log-list">
            {logs.map((row) => (
              <div key={row.id} className="log-row">
                <span className="log-row__time">{row.time}</span>
                <span className="log-row__lane">[{row.lane}]</span>
                <span className="log-row__ep">{row.epId}</span>
                <span className={`log-row__msg--${row.tone}`}>{row.message}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <div className="panel__head">
            <h2 className="panel__title">60 集生产实测基线 (README)</h2>
            <span className="panel__sub mono">截至 {b.asOf}</span>
          </div>
          <div className="panel__body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 13,
                  marginBottom: 8,
                }}
              >
                <span style={{ color: 'var(--ink-2)' }}>60 次成片终审三档分布</span>
                <span className="mono" style={{ color: 'var(--muted)' }}>
                  通过率 {Math.round(((b.verdicts.pass + b.verdicts.minor) / b.gateRuns) * 100)}%
                </span>
              </div>
              <div className="dist-bar" role="img" aria-label="60次终审分布：3可以上传、33小问题可上传、23先别上传、1未审成">
                <div
                  className="dist-bar__seg--pass"
                  style={{ width: `${(b.verdicts.pass / b.gateRuns) * 100}%` }}
                  title="可以上传: 3"
                />
                <div
                  className="dist-bar__seg--minor"
                  style={{ width: `${(b.verdicts.minor / b.gateRuns) * 100}%` }}
                  title="小问题可上传: 33"
                />
                <div
                  className="dist-bar__seg--hold"
                  style={{ width: `${(b.verdicts.hold / b.gateRuns) * 100}%` }}
                  title="先别上传: 23"
                />
                <div
                  className="dist-bar__seg--unreviewed"
                  style={{ width: `${(b.verdicts.unreviewedAsHold / b.gateRuns) * 100}%` }}
                  title="没审成按不通过: 1"
                />
              </div>
            </div>

            <div className="fact-rows">
              <div className="fact-row">
                <span className="fact-row__k">无人值守完片 / 总剧本</span>
                <span className="fact-row__v mono">
                  {b.unattendedDone} / {b.scriptsTotal} 集（换过 {b.agentsRotated} 种 agent）
                </span>
              </div>
              <div className="fact-row">
                <span className="fact-row__k">可以上传 / 小问题可上传</span>
                <span className="fact-row__v mono">
                  {b.verdicts.pass} 次 / {b.verdicts.minor} 次
                </span>
              </div>
              <div className="fact-row">
                <span className="fact-row__k">先别上传 / 未审成拦截</span>
                <span className="fact-row__v mono" style={{ color: 'var(--err)' }}>
                  {b.verdicts.hold} 次 / {b.verdicts.unreviewedAsHold} 次
                </span>
              </div>
              <div className="fact-row">
                <span className="fact-row__k">高频拦截原因</span>
                <span className="fact-row__v">{b.topBlockers.join(' · ')}</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
