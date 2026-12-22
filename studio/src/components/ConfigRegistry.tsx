import { useState } from 'react';
import { ArrowRight, Check, Copy, FolderInput, Layers, Wrench } from 'lucide-react';
import type { CastMember, OpenDramaConfig, SkillDoc, TemplateDoc } from '../types';
import { ApiProviderPanel } from './ApiProviderPanel';

interface ConfigRegistryProps {
  config: OpenDramaConfig;
  cast: Record<string, CastMember>;
  skills: SkillDoc[];
  templates: TemplateDoc[];
  liveSynced: boolean;
}

export function ConfigRegistry({ config, cast, skills, templates, liveSynced }: ConfigRegistryProps) {
  const [selectedSkillId, setSelectedSkillId] = useState(skills[0]?.id ?? '');
  const [selectedTplId, setSelectedTplId] = useState(templates[0]?.id ?? '');
  const [importEp, setImportEp] = useState('1');
  const [importPrefix, setImportPrefix] = useState('E01-');
  const [manifestPath, setManifestPath] = useState('pack/manifest.json');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeSkill = skills.find((s) => s.id === selectedSkillId) ?? skills[0];
  const activeTpl = templates.find((t) => t.id === selectedTplId) ?? templates[0];

  const importCmd = `node pipeline/opendrama.mjs import ${manifestPath} ${importEp || '1'}${
    importPrefix.trim() ? ` --prefix ${importPrefix.trim()}` : ''
  }`;
  const runCmd = `node pipeline/opendrama.mjs run ${importEp || '1'} ${importEp || '1'}`;

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore in restricted clipboard contexts
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
  };

  return (
    <>
      <header className="page-head">
        <div>
          <h1 className="page-head__title">API 配置、流水线参数与技能矩阵</h1>
          <p className="page-head__sub">
            {liveSynced ? '实时读取' : '静态快照读取'}仓库 <span className="mono">config.example.json</span>、
            <span className="mono">cast.json</span>、<span className="mono">skills/</span> 与{' '}
            <span className="mono">templates/</span>；支持为 BYOK 与可选星桥 AI 中转生成{' '}
            <span className="mono">opendrama.config.json</span> 片段。
          </p>
        </div>
        <div className="page-head__controls">
          <span className="source-chip source-chip--live">
            <span className="status-dot" />
            {liveSynced ? '实时工作区数据' : '工作区快照'} · {skills.length} skills
          </span>
        </div>
      </header>

      {/* Flagship BYOK + Optional Xingqiao AI Provider Configuration */}
      <ApiProviderPanel comfyUrl={config.render.url} />

      <div className="config-grid">
        {/* Left Column: Agents & Failover Chains + ComfyUI Node Wiring */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section className="panel" aria-label="Agent 角色链与额度切换">
            <div className="panel__head">
              <h2 className="panel__title">
                <Wrench size={15} />
                Agent 角色分工与额度自动切换
              </h2>
              <span className="panel__sub mono">
                等待 {config.quota.waitMinutes}m · 上限 {config.quota.maxWaitHours}h
              </span>
            </div>
            <div className="panel__body">
              {(
                [
                  ['prep', '备料分段 (prep)', config.roles.prep],
                  ['edit', '自动剪辑 (edit)', config.roles.edit],
                  ['gate', '成片终审 (gate)', config.roles.gate],
                ] as const
              ).map(([roleKey, label, chain]) => (
                <div key={roleKey} className="chain-row">
                  <div>
                    <div style={{ fontWeight: 500, fontSize: 14 }}>{label}</div>
                    <div className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
                      roles.{roleKey}
                    </div>
                  </div>
                  <div className="chain-nodes">
                    {chain.map((agentName, idx) => {
                      const spec = config.agents[agentName];
                      return (
                        <span key={agentName} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                          {idx > 0 && <ArrowRight size={13} style={{ color: 'var(--muted)' }} />}
                          <span className="agent-pill">
                            <span>{agentName}</span>
                            {spec && (
                              <span
                                style={{
                                  fontSize: 11,
                                  color: spec.seesVideo ? 'var(--ok)' : 'var(--muted)',
                                }}
                              >
                                {spec.seesVideo ? 'video' : '1fps'}
                              </span>
                            )}
                          </span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="panel" aria-label="ComfyUI 节点注入映射">
            <div className="panel__head">
              <h2 className="panel__title">ComfyUI 工作流节点映射 (buildGraph)</h2>
              <span className="panel__sub mono">{config.render.url}</span>
            </div>
            <div className="panel__body">
              <div className="node-wiring">
                <div className="node-box">
                  <span className="node-box__id">NODE [{config.render.nodes.prompt[0]}]</span>
                  <span className="node-box__name">提示词注入 (prompt)</span>
                  <span className="node-box__detail">input: {config.render.nodes.prompt[1]}</span>
                </div>
                <div className="node-box">
                  <span className="node-box__id">NODE [{config.render.nodes.seconds[0]}]</span>
                  <span className="node-box__name">视频时长 (seconds)</span>
                  <span className="node-box__detail">
                    input: {config.render.nodes.seconds[1]} ({config.episodes.minSeconds}–{config.episodes.maxSeconds}s)
                  </span>
                </div>
                <div className="node-box">
                  <span className="node-box__id">
                    NODE [{config.render.nodes.firstImage?.[0] ?? '—'}] + [
                    {config.render.nodes.extraImages?.node ?? '—'}]
                  </span>
                  <span className="node-box__name">多图参考链 (&lt;Picture 1..5&gt;)</span>
                  <span className="node-box__detail">
                    {config.render.nodes.extraImages?.input ?? 'imageSlots'}
                  </span>
                </div>
                <div className="node-box">
                  <span className="node-box__id">NODE [{config.render.nodes.output}]</span>
                  <span className="node-box__name">成片输出下载 (output)</span>
                  <span className="node-box__detail">
                    maxRounds={config.render.maxRounds} · 自动对齐本机模型子目录
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Cast Registry */}
          <section className="panel" aria-label="角色与场景表 cast.json">
            <div className="panel__head">
              <h2 className="panel__title">角色与场景映射 (examples/demo/cast.json)</h2>
              <span className="panel__sub mono">自动挂参考图</span>
            </div>
            <div className="panel__body">
              <div className="fact-rows">
                {Object.entries(cast).map(([key, member]) => (
                  <div key={key} className="fact-row">
                    <div>
                      <span className="mono" style={{ color: 'var(--accent)', fontWeight: 500, marginRight: 8 }}>
                        [{key}]
                      </span>
                      <span style={{ fontWeight: 500 }}>{member.name}</span>
                      <span className="mono" style={{ marginLeft: 8, fontSize: 12, color: 'var(--muted)' }}>
                        refs/{member.dir}/default/
                      </span>
                    </div>
                    <span style={{ fontSize: 12.5, color: 'var(--ink-2)', maxWidth: 320, textAlign: 'right' }}>
                      {member.who}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: H3 Production Pack Importer + Skills & Templates */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section className="panel" aria-label="H3 投产包导入流程">
            <div className="panel__head">
              <h2 className="panel__title">
                <FolderInput size={15} />
                导入 shuohao-skills H3 投产包
              </h2>
              <span className="panel__sub mono">importer.mjs</span>
            </div>
            <div className="panel__body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-2)' }}>
                前半程由 <span className="mono">novel-storyboard</span> 导出 <span className="mono">manifest.json</span>{' '}
                与分段参考图；OpenDrama 导入后自动剥离 <span className="mono">---</span> 之前的说明头，保持{' '}
                <span className="mono">&lt;Picture N&gt;</span> 编号顺序并落盘至 <span className="mono">frames/</span>。
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 0.6fr 0.8fr', gap: 10 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5, color: 'var(--muted)' }}>
                  manifest 路径
                  <input
                    className="search-input mono"
                    style={{ minWidth: 0, width: '100%' }}
                    value={manifestPath}
                    onChange={(e) => setManifestPath(e.target.value)}
                  />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5, color: 'var(--muted)' }}>
                  目标集号
                  <input
                    className="search-input mono"
                    style={{ minWidth: 0, width: '100%' }}
                    value={importEp}
                    onChange={(e) => setImportEp(e.target.value)}
                  />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5, color: 'var(--muted)' }}>
                  分段前缀
                  <input
                    className="search-input mono"
                    style={{ minWidth: 0, width: '100%' }}
                    value={importPrefix}
                    onChange={(e) => setImportPrefix(e.target.value)}
                  />
                </label>
              </div>

              <div className="cli-box">
                <code>{importCmd}</code>
                <button
                  type="button"
                  className="btn btn--sm"
                  onClick={() => copyText('import', importCmd)}
                >
                  {copiedId === 'import' ? <Check size={13} /> : <Copy size={13} />}
                  {copiedId === 'import' ? '已复制' : '复制'}
                </button>
              </div>

              <div className="cli-box">
                <code>{runCmd}</code>
                <button
                  type="button"
                  className="btn btn--sm"
                  onClick={() => copyText('run', runCmd)}
                >
                  {copiedId === 'run' ? <Check size={13} /> : <Copy size={13} />}
                  {copiedId === 'run' ? '已复制' : '复制'}
                </button>
              </div>
            </div>
          </section>

          <section className="panel" aria-label="仓库技能与提示词模板">
            <div className="panel__head">
              <h2 className="panel__title">
                <Layers size={15} />
                技能包 (skills/) 与中文模板 (templates/)
              </h2>
              <span className="panel__sub mono">
                {skills.length} skills · {templates.length} templates
              </span>
            </div>
            <div className="panel__body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="skill-tabs" role="tablist" aria-label="选择技能">
                {skills.map((sk) => (
                  <button
                    key={sk.id}
                    type="button"
                    role="tab"
                    aria-selected={sk.id === activeSkill?.id}
                    className={`seg-toggle ${sk.id === activeSkill?.id ? 'is-checked' : ''}`}
                    onClick={() => setSelectedSkillId(sk.id)}
                  >
                    {sk.name}
                  </button>
                ))}
              </div>

              {activeSkill && (
                <div className="verdict-box">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 }}>
                    <strong className="mono" style={{ fontSize: 13.5, whiteSpace: 'nowrap' }}>
                      {activeSkill.path}
                    </strong>
                    {activeSkill.references.length > 0 && (
                      <span className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                        refs: {activeSkill.references.join(', ')}
                      </span>
                    )}
                  </div>
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-2)', lineHeight: 1.55 }}>
                    {activeSkill.description}
                  </p>
                  {activeSkill.headings.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                      {activeSkill.headings.map((h) => (
                        <span key={h} className="lane-flow__step" style={{ fontSize: 11.5 }}>
                          {h}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 8,
                    gap: 8,
                    flexWrap: 'wrap',
                  }}
                >
                  <span style={{ fontSize: 13.5, fontWeight: 500 }}>流程模板预览 (templates/*.zh.md)</span>
                  <select
                    className="search-input mono"
                    style={{ minWidth: 180, height: 30, fontSize: 12 }}
                    value={activeTpl?.id ?? ''}
                    onChange={(e) => setSelectedTplId(e.target.value)}
                    aria-label="选择模板文件"
                  >
                    {templates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.file}
                      </option>
                    ))}
                  </select>
                </div>
                {activeTpl && (
                  <pre className="prompt-preview" style={{ margin: 0, maxHeight: 200, overflow: 'auto' }}>
                    {activeTpl.content}
                  </pre>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
