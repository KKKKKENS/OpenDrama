// Settings that the coding agents and the pipeline really read.
//
// The pipeline starts Claude Code, Codex and Gemini CLI itself. It passes on the
// terminal's environment plus `agents.<name>.env` from opendrama.config.json, and it
// does not load .env files. Variable names:
//   Claude Code  https://code.claude.com/docs/en/env-vars.md
//   Codex        https://developers.openai.com/codex/noninteractive.md
//   Gemini CLI   https://github.com/google-gemini/gemini-cli/blob/main/docs/reference/configuration.md

/** Claude Code and Gemini CLI add /v1/messages or /v1beta themselves. */
export const withoutVersion = (url) => url.trim().replace(/\/+$/, '').replace(/\/v1(beta)?(\/openai)?$/, '');

const OFFICIAL_ANTHROPIC = 'https://api.anthropic.com';
const OFFICIAL_GEMINI = 'https://generativelanguage.googleapis.com';

/**
 * @param {string} presetId
 * @param {{ baseUrl: string, apiKey: string, model: string, comfyUrl: string }} input
 * @returns {{ agents: Record<string, Record<string, string>>, shellOnly?: Record<string, string>, renderUrl: string }}
 */
export function providerSettings(presetId, { baseUrl, apiKey, model, comfyUrl }) {
  const key = apiKey.trim() || '<your-api-key>';
  const root = withoutVersion(baseUrl);
  const renderUrl = comfyUrl.trim();
  switch (presetId) {
    case 'openai':
      return { agents: { codex: { CODEX_API_KEY: key } }, renderUrl };
    case 'anthropic': {
      const env = {
        ...(root && root !== OFFICIAL_ANTHROPIC ? { ANTHROPIC_BASE_URL: root } : {}),
        ANTHROPIC_API_KEY: key,
      };
      return { agents: { claude: env, 'claude-sonnet': env }, renderUrl };
    }
    case 'gemini':
      return {
        agents: {
          gemini: {
            ...(root && root !== OFFICIAL_GEMINI ? { GOOGLE_GEMINI_BASE_URL: root } : {}),
            GEMINI_API_KEY: key,
            ...(model.trim() ? { GEMINI_MODEL: model.trim() } : {}),
          },
        },
        renderUrl,
      };
    case 'xingqiao': {
      const claude = { ANTHROPIC_BASE_URL: root, ANTHROPIC_AUTH_TOKEN: key };
      return {
        agents: {
          // The example config runs `--model opus` and `--model sonnet`; map both to names the relay lists.
          claude: { ...claude, ANTHROPIC_DEFAULT_OPUS_MODEL: model.trim() || 'claude-opus-5-5' },
          'claude-sonnet': { ...claude, ANTHROPIC_DEFAULT_SONNET_MODEL: 'claude-sonnet-5-5' },
          gemini: { GOOGLE_GEMINI_BASE_URL: root, GEMINI_API_KEY: key, GEMINI_MODEL: 'gemini-4-carbon' },
        },
        renderUrl,
      };
    }
    case 'custom':
      return { agents: {}, shellOnly: { OPENAI_BASE_URL: baseUrl.trim(), OPENAI_API_KEY: key }, renderUrl };
    default:
      return { agents: {}, renderUrl };
  }
}

/** @param {ReturnType<typeof providerSettings>} settings @param {'config' | 'bash' | 'powershell'} format */
export function formatSettings(settings, format) {
  if (format === 'config') {
    const agents = Object.fromEntries(Object.entries(settings.agents).map(([name, env]) => [name, { env }]));
    return JSON.stringify(
      { ...(Object.keys(agents).length ? { agents } : {}), render: { url: settings.renderUrl } },
      null,
      2,
    );
  }
  const vars = Object.assign({}, ...Object.values(settings.agents), settings.shellOnly);
  const lines = Object.entries(vars).map(([name, value]) =>
    // Single quotes: neither shell expands anything inside them.
    format === 'bash'
      ? `export ${name}='${value.replaceAll("'", `'\\''`)}'`
      : `$env:${name} = '${value.replaceAll("'", "''")}'`,
  );
  return lines.join('\n') || '# 不需要环境变量';
}
