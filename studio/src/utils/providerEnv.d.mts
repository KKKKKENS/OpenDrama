export interface ProviderSettings {
  agents: Record<string, Record<string, string>>;
  /** For your own scripts; the pipeline's agents do not read these. */
  shellOnly?: Record<string, string>;
  renderUrl: string;
}
export declare const withoutVersion: (url: string) => string;
export declare function providerSettings(
  presetId: string,
  input: { baseUrl: string; apiKey: string; model: string; comfyUrl: string },
): ProviderSettings;
export declare function formatSettings(settings: ProviderSettings, format: 'config' | 'bash' | 'powershell'): string;
