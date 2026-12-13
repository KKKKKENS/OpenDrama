import { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, Eye, EyeOff, KeyRound, ShieldAlert, Terminal } from 'lucide-react';

type ProviderId = 'openai' | 'anthropic' | 'gemini' | 'xingqiao' | 'custom' | 'local';
type SnippetFormat = 'dotenv' | 'bash' | 'powershell';

interface ProviderPreset {
  id: ProviderId;
  name: string;
  badge: string;
  subtitle: string;
  baseUrl: string;
  defaultModel: string;
  mirrorEnvKey?: string;
  mirrorBaseUrlEnv?: string;
  needsApiKey: boolean;
  isRelay?: boolean;
  docsUrl?: string;
  docsLabel?: string;
  note: string;
}

const PROVIDER_PRESETS: ProviderPreset[] = [
  {
    id: 'openai',
    name: 'OpenAI',
    badge: '官方 BYOK',
    subtitle: 'GPT / Codex 官方直连',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4.1',
    mirrorEnvKey: 'OPENAI_API_KEY',
    mirrorBaseUrlEnv: 'OPENAI_BASE_URL',
    needsApiKey: true,
    note: '使用 OpenAI 官方端点直连；支持 Codex CLI 及标准 OpenAI SDK 环境变量。',
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    badge: '官方 BYOK',
    subtitle: 'Claude 官方直连',
    baseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-sonnet-4-5',
    mirrorEnvKey: 'ANTHROPIC_API_KEY',
    mirrorBaseUrlEnv: 'ANTHROPIC_BASE_URL',
    needsApiKey: true,
    note: '使用 Anthropic 官方端点直连；适合 Claude Code 承担 prep / edit 角色。',
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    badge: '官方 BYOK',
    subtitle: '原生看视频终审直连',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    defaultModel: 'gemini-2.5-pro',
    mirrorEnvKey: 'GEMINI_API_KEY',
    needsApiKey: true,
    note: 'Google 官方 OpenAI 兼容入口；Gemini CLI 支持直看 720p 成片执行 final-gate。',
  },
  {
    id: 'xingqiao',
    name: '星桥 AI',
    badge: '可选中转',
    subtitle: '1 Key 聚合 GPT/Claude/Gemini/DeepSeek',
    baseUrl: 'https://thexingqiaoai.com/v1',
    defaultModel: 'claude-sonnet-4-5',
    mirrorEnvKey: 'OPENAI_API_KEY',
    mirrorBaseUrlEnv: 'OPENAI_BASE_URL',
    needsApiKey: true,
    isRelay: true,
    docsUrl: 'https://thexingqiaoai.com/',
    docsLabel: 'thexingqiaoai.com',
    note: '作者维护的可选聚合中转服务：一个 Key 即可按 OpenAI 兼容协议调用 GPT、Claude、Gemini 与 DeepSeek；随时可切换任意官方 API 或本地模型，零锁定。',
  },
  {
    id: 'custom',
    name: '自定义端点',
    badge: 'OpenAI 兼容',
    subtitle: '自建网关 / OpenRouter / vLLM',
    baseUrl: 'https://your-gateway.example/v1',
    defaultModel: 'deepseek-chat',
    mirrorEnvKey: 'OPENAI_API_KEY',
    mirrorBaseUrlEnv: 'OPENAI_BASE_URL',
    needsApiKey: true,
    note: '填写任意 OpenAI-compatible 网关、企业代理或自部署 vLLM / LiteLLM 端点。',
  },
  {
    id: 'local',
    name: '本地 ComfyUI',
    badge: '纯本地 / 离线',
    subtitle: '本机渲染 + Ollama 免云端 Key',
    baseUrl: 'http://127.0.0.1:11434/v1',
    defaultModel: 'qwen2.5:14b',
    needsApiKey: false,
    note: '纯本地模式：视频渲染走本机 ComfyUI，文本模型可选接 Ollama/LM Studio，无需云端 API Key。',
  },
];

interface ApiProviderPanelProps {
  comfyUrl: string;
}

export function ApiProviderPanel({ comfyUrl }: ApiProviderPanelProps) {
  const [presetId, setPresetId] = useState<ProviderId>('xingqiao');
  const [baseUrl, setBaseUrl] = useState<string>('https://thexingqiaoai.com/v1');
  const [apiKey, setApiKey] = useState<string>('');
  const [modelName, setModelName] = useState<string>('claude-sonnet-4-5');
  const [localComfyUrl, setLocalComfyUrl] = useState<string>(comfyUrl);
  const [showKey, setShowKey] = useState<boolean>(false);
  const [format, setFormat] = useState<SnippetFormat>('dotenv');
  const [copied, setCopied] = useState<boolean>(false);

  const activePreset = useMemo(
    () => PROVIDER_PRESETS.find((p) => p.id === presetId) ?? PROVIDER_PRESETS[0],
    [presetId],
  );

  const selectPreset = (preset: ProviderPreset) => {
    setPresetId(preset.id);
    setBaseUrl(preset.baseUrl);
    setModelName(preset.defaultModel);
  };

  const envSnippet = useMemo(() => {
    const cleanUrl = baseUrl.trim() || activePreset.baseUrl;
    const keyVal = apiKey.trim() || '<your-api-key>';
    const cleanModel = modelName.trim() || activePreset.defaultModel;
    const cleanComfy = localComfyUrl.trim() || comfyUrl;

    const pairs: Array<[string, string]> = [];
    const headerLines: string[] = [
      `# OpenDrama BYOK Provider: ${activePreset.name} (${activePreset.badge})`,
      '# Keep .env local only — already ignored by .gitignore, never commit secrets',
    ];

    if (activePreset.id === 'local') {
      pairs.push(['OPENDRAMA_COMFYUI_URL', cleanComfy]);
      pairs.push(['OPENDRAMA_API_BASE_URL', cleanUrl]);
      pairs.push(['OPENDRAMA_API_KEY', 'local-no-key-required']);
      pairs.push(['OPENDRAMA_API_MODEL', cleanModel]);
    } else {
      pairs.push(['OPENDRAMA_API_BASE_URL', cleanUrl]);
      pairs.push(['OPENDRAMA_API_KEY', keyVal]);
      pairs.push(['OPENDRAMA_API_MODEL', cleanModel]);
      if (activePreset.mirrorBaseUrlEnv) {
        pairs.push([activePreset.mirrorBaseUrlEnv, cleanUrl]);
      }
      if (activePreset.mirrorEnvKey) {
        pairs.push([activePreset.mirrorEnvKey, keyVal]);
      }
      pairs.push(['OPENDRAMA_COMFYUI_URL', cleanComfy]);
    }

    if (format === 'bash') {
      return [
        ...headerLines,
        ...pairs.map(([k, v]) => `export ${k}="${v.replace(/"/g, '\\"')}"`),
      ].join('\n');
    }

    if (format === 'powershell') {
      return [
        ...headerLines,
        ...pairs.map(([k, v]) => `$env:${k} = "${v.replace(/"/g, '`"')}"`),
      ].join('\n');
    }

    return [...headerLines, ...pairs.map(([k, v]) => `${k}=${v}`)].join('\n');
  }, [activePreset, apiKey, baseUrl, comfyUrl, format, localComfyUrl, modelName]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(envSnippet);
    } catch {
      // ignore in restricted clipboard contexts
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section className="panel" aria-label="BYOK 模型 API 与中转配置">
      <div className="panel__head">
        <div>
          <h2 className="panel__title">
            <KeyRound size={15} />
            API 服务商配置（BYOK · 可选星桥 AI 中转）
          </h2>
          <span className="panel__sub">
            自由选择官方 API、自定义 OpenAI 兼容网关、本地 ComfyUI，或一键选用作者维护的星桥 AI 聚合中转
          </span>
        </div>
        <span
          className="source-chip source-chip--live"
          title="输入仅保存在当前浏览器页面内存中，不会写入磁盘，也不会提交到 git 仓库"
        >
          <span className="status-dot" />
          仅本地生成 .env · 零落盘密钥
        </span>
      </div>

      <div className="panel__body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {/* 1-Click Provider Presets */}
        <div className="provider-presets" role="radiogroup" aria-label="选择 API 服务商预设">
          {PROVIDER_PRESETS.map((preset) => {
            const selected = preset.id === presetId;
            return (
              <button
                key={preset.id}
                type="button"
                role="radio"
                aria-checked={selected}
                className={`provider-card ${selected ? 'is-selected' : ''}`}
                onClick={() => selectPreset(preset)}
              >
                <div className="provider-card__top">
                  <span className="provider-card__name">{preset.name}</span>
                  <span className="provider-card__tag">{preset.badge}</span>
                </div>
                <span className="provider-card__sub">{preset.subtitle}</span>
              </button>
            );
          })}
        </div>

        {/* Two-column Config Form & Live .env Snippet */}
        <div className="provider-layout">
          <div className="provider-fields">
            <div className="field-row">
              <label className="field-row__label" htmlFor="od-api-base-url">
                <span>接口地址</span>
                <span className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                  OPENDRAMA_API_BASE_URL
                </span>
              </label>
              <input
                id="od-api-base-url"
                type="url"
                className="search-input mono"
                style={{ minWidth: 0, width: '100%' }}
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder="https://api.openai.com/v1"
              />
            </div>

            <div className="provider-pair-grid">
              <div className="field-row">
                <label className="field-row__label" htmlFor="od-api-key">
                  <span>API Key{activePreset.needsApiKey ? '' : '（本地模式可选）'}</span>
                  <span className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                    OPENDRAMA_API_KEY
                  </span>
                </label>
                <div className="field-input-group">
                  <input
                    id="od-api-key"
                    type={showKey ? 'text' : 'password'}
                    className="search-input mono"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder={activePreset.needsApiKey ? '留空将生成 <your-api-key> 占位符' : '本地模式无需填写'}
                    autoComplete="off"
                    spellCheck={false}
                  />
                  <button
                    type="button"
                    className="btn btn--icon"
                    onClick={() => setShowKey((v) => !v)}
                    aria-label={showKey ? '隐藏 API Key' : '显示 API Key'}
                    title={showKey ? '隐藏 API Key' : '显示 API Key'}
                  >
                    {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>

              <div className="field-row">
                <label className="field-row__label" htmlFor="od-api-model">
                  <span>{activePreset.id === 'local' ? '本地模型 / ComfyUI' : '默认模型标识'}</span>
                  <span className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                    {activePreset.id === 'local' ? 'OPENDRAMA_COMFYUI_URL' : 'OPENDRAMA_API_MODEL'}
                  </span>
                </label>
                {activePreset.id === 'local' ? (
                  <input
                    id="od-api-model"
                    type="url"
                    className="search-input mono"
                    style={{ minWidth: 0, width: '100%' }}
                    value={localComfyUrl}
                    onChange={(e) => setLocalComfyUrl(e.target.value)}
                    placeholder="http://127.0.0.1:8188"
                  />
                ) : (
                  <input
                    id="od-api-model"
                    type="text"
                    className="search-input mono"
                    style={{ minWidth: 0, width: '100%' }}
                    value={modelName}
                    onChange={(e) => setModelName(e.target.value)}
                    placeholder="claude-sonnet-4-5"
                  />
                )}
              </div>
            </div>

            {/* Transparent Disclosure Box */}
            <div
              className={`disclosure-box ${activePreset.isRelay ? 'disclosure-box--relay' : ''}`}
              role="note"
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--ink)' }}>
                  <ShieldAlert size={14} />
                  {activePreset.isRelay ? '透明披露 · 可选聚合中转（零锁定）' : `${activePreset.name} · 环境变量说明`}
                </strong>
                {activePreset.docsUrl && (
                  <a
                    className="disclosure-link"
                    href={activePreset.docsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {activePreset.docsLabel}
                    <ExternalLink size={12} />
                  </a>
                )}
              </div>
              <span>{activePreset.note}</span>
            </div>
          </div>

          {/* Copyable .env Snippet Output */}
          <div className="env-card">
            <div className="env-card__head">
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 13, fontWeight: 500 }}>
                <Terminal size={14} style={{ color: 'var(--muted)' }} />
                <span>环境变量片段</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div className="pill-group" role="tablist" aria-label="选择环境变量格式">
                  {(
                    [
                      ['dotenv', '.env'],
                      ['bash', 'Bash'],
                      ['powershell', 'PowerShell'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={format === key}
                      className={`pill-btn pill-btn--xs ${format === key ? 'is-active' : ''}`}
                      onClick={() => setFormat(key)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <button type="button" className="btn btn--sm btn--primary" onClick={handleCopy}>
                  {copied ? <Check size={13} /> : <Copy size={13} />}
                  {copied ? '已复制片段' : '复制配置'}
                </button>
              </div>
            </div>

            <pre className="env-pre" aria-label="生成的环境变量配置">
              <code>{envSnippet}</code>
            </pre>

            <p className="preview-hint">
              将上述片段保存到你自己的剧集项目目录 <span className="mono">.env</span> 中；仓库根{' '}
              <span className="mono">.gitignore</span> 已默认忽略 <span className="mono">.env</span> 与{' '}
              <span className="mono">opendrama.config.json</span>。
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
