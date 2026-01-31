// 环境变量配置
export const config = {
  // Server
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',

  // API Keys
  claudeApiKey: process.env.CLAUDE_API_KEY || '',
  codexApiKey: process.env.CODEX_API_KEY || '',
  geminiApiKey: process.env.GEMINI_API_KEY || '',

  // Timeouts (ms)
  defaultTimeout: parseInt(process.env.DEFAULT_TIMEOUT || '30000'),
  maxTimeout: parseInt(process.env.MAX_TIMEOUT || '60000'),

  // CORS
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
};

// 验证必要配置
export function validateConfig(): void {
  const missing: string[] = [];

  if (!config.claudeApiKey) missing.push('CLAUDE_API_KEY');
  if (!config.codexApiKey) missing.push('CODEX_API_KEY');
  if (!config.geminiApiKey) missing.push('GEMINI_API_KEY');

  if (missing.length > 0) {
    console.warn(`⚠️  Missing environment variables: ${missing.join(', ')}`);
    console.warn('   Some models may not function correctly.');
  }
}
