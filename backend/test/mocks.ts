// 测试 mock 数据
export const mockTaskOptions = {
  input: '解释这个函数：function add(a, b) { return a + b; }',
  taskType: 'explain' as const,
};

export const mockClaudeResponse = {
  success: true,
  output: '这是一个简单的加法函数...',
  latency: 1200,
};

export const mockCodexResponse = {
  success: true,
  output: '该函数接受两个参数并返回它们的和。',
  latency: 800,
};

export const mockGeminiResponse = {
  success: true,
  output: '这是一个基础的数学运算函数。',
  latency: 1500,
};

export const mockErrorResponse = {
  success: false,
  output: '',
  latency: 500,
  error: 'API Error',
};
