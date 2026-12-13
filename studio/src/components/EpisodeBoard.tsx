import { useMemo, useState } from 'react';
import { ArrowUpRight, RotateCcw } from 'lucide-react';
import type { EpisodeRecord } from '../types';
import { StageBadge, VerdictBadge } from './StatusBadge';

interface EpisodeBoardProps {
  episodes: EpisodeRecord[];
  onInspectEpisode: (epId: string) => void;
  onQuickRework: (epId: string) => void;
}

type FilterKey = 'all' | 'done' | 'blocked' | 'active' | 'prep';

export function EpisodeBoard({ episodes, onInspectEpisode, onQuickRework }: EpisodeBoardProps) {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return episodes.filter((ep) => {
      if (filter === 'done' && ep.stage !== 'done') return false;
      if (filter === 'blocked' && ep.stage !== 'gate-failed' && ep.stage !== 'failed-after-fix') return false;
      if (filter === 'active' && ep.stage !== 'rendering' && ep.stage !== 'ready' && ep.stage !== 'rendered') {
        return false;
      }
      if (filter === 'prep' && ep.stage !== 'prepared' && ep.stage !== 'script') return false;
      if (q) {
        const hay = `${ep.id} ${ep.title} ${ep.next} ${ep.gate.verdictLine}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [episodes, filter, query]);

  const counts = useMemo(
    () => ({
      all: episodes.length,
      done: episodes.filter((e) => e.stage === 'done').length,
      blocked: episodes.filter((e) => e.stage === 'gate-failed' || e.stage === 'failed-after-fix').length,
      active: episodes.filter((e) => ['rendering', 'ready', 'rendered'].includes(e.stage)).length,
      prep: episodes.filter((e) => ['prepared', 'script'].includes(e.stage)).length,
    }),
    [episodes],
  );

  return (
    <>
      <header className="page-head">
        <div>
          <h1 className="page-head__title">分集生产看板与进度追踪</h1>
          <p className="page-head__sub">
            对应 CLI <span className="mono">opendrama status</span> 的全集状态台账：追踪每集阶段、分段渲染完成度、耗时、终审结论与返工轮次。
          </p>
        </div>
        <div className="page-head__controls">
          <input
            type="search"
            className="search-input"
            placeholder="搜索集号、标题或下集钩子…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="搜索剧集"
          />
        </div>
      </header>

      <div className="filter-bar">
        <div className="pill-group" role="tablist" aria-label="按阶段筛选剧集">
          {(
            [
              ['all', `全部 (${counts.all})`],
              ['done', `已交付 (${counts.done})`],
              ['blocked', `终审拦截 (${counts.blocked})`],
              ['active', `渲染队列 (${counts.active})`],
              ['prep', `待备料/核对 (${counts.prep})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={filter === key}
              className={`pill-btn ${filter === key ? 'is-active' : ''}`}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="mono" style={{ fontSize: 12.5, color: 'var(--muted)' }}>
          ep001 实时读取自磁盘 examples/demo · ep002–ep008 为交互预览演示态
        </span>
      </div>

      <section className="panel" aria-label="剧集生产台账">
        <div className="ledger-wrap">
          <table className="ledger">
            <thead>
              <tr>
                <th>集号与标题</th>
                <th>当前阶段 (stage)</th>
                <th>分段渲染进度</th>
                <th>总耗时</th>
                <th>终审结论</th>
                <th>返工轮次</th>
                <th>数据来源</th>
                <th style={{ textAlign: 'right' }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((ep) => {
                const total = ep.segments.length;
                const done = ep.segments.filter((s) => s.clipStatus === 'rendered').length;
                const pct = total ? Math.round((done / total) * 100) : 0;

                return (
                  <tr key={ep.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span className="ep-cell__id">{ep.id}</span>
                        <div>
                          <div className="ep-cell__title">{ep.title}</div>
                          <div className="ep-cell__next">下集：《{ep.next}》</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <StageBadge stage={ep.stage} />
                    </td>
                    <td>
                      <div className="clip-meter">
                        <div className="progress-track" style={{ width: 64 }}>
                          <div
                            className={`progress-track__fill ${done === total && total > 0 ? 'progress-track__fill--ok' : ''}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="mono" style={{ fontSize: 12.5, color: 'var(--ink-2)' }}>
                          {total ? `${done}/${total} clips` : '未分段'}
                        </span>
                      </div>
                    </td>
                    <td className="mono" style={{ color: 'var(--ink-2)' }}>
                      {ep.elapsedMinutes > 0 ? `${ep.elapsedMinutes} min` : '—'}
                    </td>
                    <td>
                      <VerdictBadge level={ep.gate.level} />
                    </td>
                    <td className="mono" style={{ color: ep.fixRound > 0 ? 'var(--warn)' : 'var(--muted)' }}>
                      {ep.fixRound} / {ep.maxFixRounds}
                    </td>
                    <td>
                      {ep.source === 'disk' ? (
                        <span
                          className="source-chip source-chip--live"
                          title="实时读取自仓库 examples/demo/episodes/ep001，并运行真实 verifyEpisode()"
                        >
                          <span className="status-dot" />
                          实时工作区
                        </span>
                      ) : (
                        <span
                          className="source-chip source-chip--preview"
                          title="同剧集交互预览态，用于演示渲染进度、终审与返工流转"
                        >
                          交互预览态
                        </span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        {ep.stage === 'gate-failed' && (
                          <button
                            type="button"
                            className="btn btn--sm btn--primary"
                            onClick={() => onQuickRework(ep.id)}
                          >
                            <RotateCcw size={12} />
                            进入返工
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn--sm"
                          onClick={() => onInspectEpisode(ep.id)}
                        >
                          检视分镜
                          <ArrowUpRight size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--muted)' }}>
                    没有匹配的剧集，请调整筛选条件。
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
