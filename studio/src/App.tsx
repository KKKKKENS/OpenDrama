import { useCallback, useEffect, useState } from 'react';
import { Clapperboard, Film, GitBranch, Moon, SlidersHorizontal, Sun } from 'lucide-react';
import { WORKSPACE_SEED } from 'virtual:opendrama-seed';
import { ConfigRegistry } from './components/ConfigRegistry';
import { EpisodeBoard } from './components/EpisodeBoard';
import { EpisodeInspector } from './components/EpisodeInspector';
import { PipelineOverview } from './components/PipelineOverview';
import { buildStudioEpisodes, INITIAL_PIPELINE_LOGS } from './data/studioData';
import type { EpisodeRecord, LogEntry, WorkspaceSeed, WorkspaceTab } from './types';

function nowTime(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

export function App() {
  const [seed, setSeed] = useState<WorkspaceSeed>(WORKSPACE_SEED);
  const [tab, setTab] = useState<WorkspaceTab>('pipeline');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [episodes, setEpisodes] = useState<EpisodeRecord[]>(() => buildStudioEpisodes(WORKSPACE_SEED));
  const [selectedEpId, setSelectedEpId] = useState<string>('ep003');
  const [logs, setLogs] = useState<LogEntry[]>(INITIAL_PIPELINE_LOGS);
  const [simRunning, setSimRunning] = useState<boolean>(false);
  const [liveSynced, setLiveSynced] = useState<boolean>(false);

  // Sync live workspace data from Vite dev middleware if available
  useEffect(() => {
    let cancelled = false;
    fetch('/api/workspace')
      .then((r) => (r.ok ? r.json() : null))
      .then((fresh: WorkspaceSeed | null) => {
        if (!cancelled && fresh && fresh.demoEpisode) {
          setSeed(fresh);
          setLiveSynced(true);
        }
      })
      .catch(() => {
        // Static build gracefully uses virtual:opendrama-seed
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('theme-switching');
    root.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0c0c0e' : '#f2f1ed');
    const raf = window.requestAnimationFrame(() => {
      root.classList.remove('theme-switching');
    });
    return () => window.cancelAnimationFrame(raf);
  }, [theme]);

  const appendLog = useCallback((entry: Omit<LogEntry, 'id' | 'time'>) => {
    setLogs((prev) => [
      { ...entry, id: `log-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`, time: nowTime() },
      ...prev.slice(0, 14),
    ]);
  }, []);

  const stepSimulation = useCallback(() => {
    setEpisodes((prev) => {
      const targetIdx = prev.findIndex((e) => e.stage === 'rendering' || e.stage === 'ready');
      if (targetIdx < 0) return prev;

      const ep = prev[targetIdx];
      const nextList = [...prev];
      const segs = ep.segments.map((s) => ({ ...s }));

      const activeIdx = segs.findIndex((s) => s.clipStatus === 'rendering');
      if (activeIdx >= 0) {
        segs[activeIdx].clipStatus = 'rendered';
        segs[activeIdx].renderMinutes = 4;
        const nextQueued = segs.findIndex((s) => s.clipStatus === 'queued');
        if (nextQueued >= 0) {
          segs[nextQueued].clipStatus = 'rendering';
          appendLog({
            lane: 'render',
            epId: ep.id,
            message: `${segs[activeIdx].id} render ok (4 min) → 下发 ${segs[nextQueued].id}`,
            tone: 'ok',
          });
          nextList[targetIdx] = {
            ...ep,
            stage: 'rendering',
            elapsedMinutes: ep.elapsedMinutes + 4,
            segments: segs,
          };
        } else {
          appendLog({
            lane: 'edit',
            epId: ep.id,
            message: `全部分段渲染完成 → 进入 drama-edit (-14 LUFS) 与 final-gate`,
            tone: 'ok',
          });
          nextList[targetIdx] = {
            ...ep,
            stage: 'done',
            elapsedMinutes: ep.elapsedMinutes + 8,
            segments: segs,
            editMetrics: {
              backend: seed.config.edit.backend,
              durationSec: 44,
              titleCardAt: '00:05.2',
              loudnessLufs: -14.0,
              truePeakDbtp: -1.1,
              fps: seed.config.edit.fps,
              musicTrack: 'CC0 · Nocturne Pulse (90 BPM)',
              vocalSep: 'Demucs CPU · 人声分离',
            },
            gate: {
              ...ep.gate,
              level: 'pass',
              verdictLine: '终审：可以上传 — 成片音画同步，台词与字幕逐字吻合，已归档至 final/。',
              reviewerAgent: 'gemini',
              reviewedAt: '刚刚',
            },
          };
        }
        return nextList;
      }

      const firstQueued = segs.findIndex((s) => s.clipStatus === 'queued');
      if (firstQueued >= 0) {
        segs[firstQueued].clipStatus = 'rendering';
        appendLog({
          lane: 'render',
          epId: ep.id,
          message: `获取 .render.lock → ${segs[firstQueued].id} render start (${segs[firstQueued].seconds}s)`,
          tone: 'neutral',
        });
        nextList[targetIdx] = { ...ep, stage: 'rendering', segments: segs };
      }
      return nextList;
    });
  }, [appendLog, seed.config.edit.backend, seed.config.edit.fps]);

  useEffect(() => {
    if (!simRunning) return;
    const timer = window.setInterval(stepSimulation, 3200);
    return () => window.clearInterval(timer);
  }, [simRunning, stepSimulation]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [tab]);

  const handleOpenEpisode = (epId: string) => {
    setSelectedEpId(epId);
    setTab('inspector');
  };

  const handleUpdatePrompt = (epId: string, segId: string, newPrompt: string) => {
    setEpisodes((prev) =>
      prev.map((ep) => {
        if (ep.id !== epId) return ep;
        return {
          ...ep,
          segments: ep.segments.map((s) => (s.id === segId ? { ...s, promptText: newPrompt } : s)),
        };
      }),
    );
  };

  const handleSimulateRefsReady = (epId: string) => {
    setEpisodes((prev) =>
      prev.map((ep) => {
        if (ep.id !== epId) return ep;
        return {
          ...ep,
          stage: 'ready',
          segments: ep.segments.map((s) => ({
            ...s,
            clipStatus: s.clipStatus === 'blocked' ? 'queued' : s.clipStatus,
            refs: s.refs.map((r) => ({ ...r, exists: true })),
          })),
          gate: {
            ...ep.gate,
            verdictLine: '全部参考图已就绪且 verifyEpisode() 0 problems，已签发 .ready 等待 ComfyUI 渲染',
          },
        };
      }),
    );
    appendLog({
      lane: 'prep',
      epId,
      message: '参考图补齐，verifyEpisode() 通过 → 签发 .ready 进入 renderLane 队列',
      tone: 'ok',
    });
  };

  const handleToggleRerenderSegment = (epId: string, segId: string) => {
    setEpisodes((prev) =>
      prev.map((ep) => {
        if (ep.id !== epId) return ep;
        const exists = ep.rerenderSelection.includes(segId);
        if (exists) {
          return { ...ep, rerenderSelection: ep.rerenderSelection.filter((x) => x !== segId) };
        }
        if (ep.rerenderSelection.length >= seed.config.fix.maxRerender) return ep;
        return { ...ep, rerenderSelection: [...ep.rerenderSelection, segId] };
      }),
    );
  };

  const handleExecuteRework = (epId: string) => {
    const target = episodes.find((e) => e.id === epId);
    if (!target || target.rerenderSelection.length === 0) return;
    const ids = target.rerenderSelection;

    setEpisodes((prev) =>
      prev.map((ep) => {
        if (ep.id !== epId) return ep;
        return {
          ...ep,
          stage: 'done',
          fixRound: Math.min(ep.maxFixRounds, ep.fixRound + 1),
          elapsedMinutes: ep.elapsedMinutes + ids.length * 5,
          rerenderSelection: [],
          segments: ep.segments.map((s) =>
            ids.includes(s.id)
              ? {
                  ...s,
                  clipStatus: 'rendered',
                  v1Archived: true,
                  promptText: s.promptText.replace(
                    /The dark monitor glass shows a faint figure standing by the beverage aisle\./,
                    'The dark monitor glass reflects empty shelves with no person on screen.',
                  ),
                  shotVisual: {
                    ...s.shotVisual,
                    shotLabel: s.shotVisual.shotLabel.replace(/异常|变脸|畸变/, '返工通过'),
                    palette: ['#151e1c', '#243632', '#5d9e77'],
                    screenGlitch: false,
                    faceDrift: false,
                    subjects: s.shotVisual.subjects.filter((sub) => sub.code !== '?'),
                  },
                }
              : s,
          ),
          gate: {
            ...ep.gate,
            level: 'minor',
            verdictLine: `终审：小问题可上传（返工复审通过） — 已重渲 ${ids.join(', ')} 并归档原片至 clips/_v1/，硬伤清除，已写入 final/${ep.id}.mp4。`,
            reviewedAt: '刚刚',
            issues: ep.gate.issues.filter((iss) => iss.disposition === '不处理'),
          },
        };
      }),
    );

    appendLog({
      lane: 'fix',
      epId,
      message: `归档 clips/_v1/{${ids.join(',')}} → 重渲 ${ids.length} 段 → 复剪终审通过 → final/${epId}.mp4`,
      tone: 'ok',
    });
  };

  const blockedCount = episodes.filter(
    (e) => e.stage === 'gate-failed' || e.stage === 'failed-after-fix',
  ).length;

  return (
    <div className="studio-shell">
      {/* Sticky Top Masthead */}
      <header className="masthead">
        <div className="masthead__inner">
          <a className="skip-link" href="#studio-main">
            跳转到主工作区
          </a>
          <div className="brand">
            <span className="brand__mark" aria-hidden="true">
              <span className="brand__dot" />
            </span>
            <span className="brand__name">OpenDrama Studio</span>
            <span
              className="brand__preview"
              title="实验性预览：实时读取仓库配置、技能与示例剧集；界面内的推进与返工按钮为交互演练，不会启动真实 ComfyUI GPU 渲染任务。"
            >
              Experimental Preview
            </span>
            <span className="brand__sep">/</span>
            <span className="brand__project">《{seed.config.title}》</span>
            <span className="brand__tag">{seed.config.edit.backend} · {seed.config.render.backend}</span>
          </div>

          <nav className="nav-tabs" aria-label="制片工作区导航">
            <button
              type="button"
              className="nav-tab"
              aria-current={tab === 'pipeline' ? 'page' : undefined}
              onClick={() => setTab('pipeline')}
            >
              <GitBranch size={15} />
              流水线总览
            </button>
            <button
              type="button"
              className="nav-tab"
              aria-current={tab === 'episodes' ? 'page' : undefined}
              onClick={() => setTab('episodes')}
            >
              <Film size={15} />
              分集看板
              <span className="nav-tab__count">{episodes.length}</span>
            </button>
            <button
              type="button"
              className="nav-tab"
              aria-current={tab === 'inspector' ? 'page' : undefined}
              onClick={() => setTab('inspector')}
            >
              <Clapperboard size={15} />
              分镜与终审
              {blockedCount > 0 && (
                <span className="nav-tab__count" style={{ color: 'var(--err)' }}>
                  {blockedCount}
                </span>
              )}
            </button>
            <button
              type="button"
              className="nav-tab"
              aria-current={tab === 'config' ? 'page' : undefined}
              onClick={() => setTab('config')}
            >
              <SlidersHorizontal size={15} />
              配置与技能
            </button>
          </nav>

          <div className="masthead__actions">
            <button
              type="button"
              className="btn btn--icon"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? '切换浅色纸面主题' : '切换暗色影棚主题'}
              title={theme === 'dark' ? '切换浅色纸面主题' : '切换暗色影棚主题'}
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main id="studio-main" className="studio-main">
        {tab === 'pipeline' && (
          <PipelineOverview
            episodes={episodes}
            config={seed.config}
            skillsCount={seed.skills.length}
            liveSynced={liveSynced}
            logs={logs}
            simRunning={simRunning}
            onToggleSim={() => setSimRunning((v) => !v)}
            onStepSim={stepSimulation}
            onOpenEpisode={handleOpenEpisode}
          />
        )}

        {tab === 'episodes' && (
          <EpisodeBoard
            episodes={episodes}
            onInspectEpisode={handleOpenEpisode}
            onQuickRework={handleOpenEpisode}
          />
        )}

        {tab === 'inspector' && (
          <EpisodeInspector
            episodes={episodes}
            selectedEpisodeId={selectedEpId}
            maxRerender={seed.config.fix.maxRerender}
            englishPrompt={seed.config.episodes.englishPrompt}
            onSelectEpisode={setSelectedEpId}
            onUpdatePrompt={handleUpdatePrompt}
            onSimulateRefsReady={handleSimulateRefsReady}
            onToggleRerenderSegment={handleToggleRerenderSegment}
            onExecuteRework={handleExecuteRework}
          />
        )}

        {tab === 'config' && (
          <ConfigRegistry
            config={seed.config}
            cast={seed.cast}
            skills={seed.skills}
            templates={seed.templates}
            liveSynced={liveSynced}
          />
        )}
      </main>

      <footer className="studio-footer">
        <div className="studio-footer__inner">
          <span>
            OpenDrama Studio · Experimental Preview · 源码公开，非商用免费（本地预览控制台：界面交互不触发真实 GPU 渲染，不落盘密钥）
          </span>
          <span className="mono">
            {liveSynced ? 'Live Workspace' : 'Snapshot'} · {seed.sourceLabel}
          </span>
        </div>
      </footer>
    </div>
  );
}
