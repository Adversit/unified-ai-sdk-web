import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  executeTask,
  executePreset,
  getPresets,
  ws,
  wsConnect,
  wsSubscribeTask,
  wsOnProgress,
  wsOnCompleted,
  wsOnConnected,
  TaskProgress,
} from '../services/api';
import InputPanel from '../components/InputPanel';
import ModelSelector from '../components/ModelSelector';
import OutputPanel from '../components/OutputPanel';

type ModelType = 'claude' | 'codex' | 'gemini';

interface ModelResult {
  success: boolean;
  output: string;
  latency: number;
  error?: string;
}

interface TaskResponse {
  success: boolean;
  results: Record<ModelType, ModelResult>;
  meta: {
    latency: Record<ModelType, number>;
    errors: Record<ModelType, string | null>;
    totalLatency: number;
  };
}

interface ProgressState {
  taskId: string;
  progresses: TaskProgress[];
}

function App() {
  const [input, setInput] = useState('');
  const [selectedModels, setSelectedModels] = useState<ModelType[]>(['claude']);
  const [taskType, setTaskType] = useState('generate');
  const [mode, setMode] = useState<'parallel' | 'sequential'>('parallel');
  const [preset, setPreset] = useState<string>('');
  const [results, setResults] = useState<TaskResponse | null>(null);
  const [progress, setProgress] = useState<ProgressState | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const progressRef = useRef<Map<string, TaskProgress[]>>(new Map());

  // WebSocket 连接
  useEffect(() => {
    wsConnect();

    const unsubConnected = wsOnConnected((data) => {
      setWsConnected(data.connected);
    });

    const unsubProgress = wsOnProgress((data) => {
      const taskId = data.taskId;
      if (!progressRef.current.has(taskId)) {
        progressRef.current.set(taskId, []);
      }
      progressRef.current.get(taskId)!.push(data);

      // 更新 UI
      setProgress({
        taskId,
        progresses: progressRef.current.get(taskId)!,
      });
    });

    return () => {
      unsubConnected();
      unsubProgress();
      ws.close();
    };
  }, []);

  const handleModelToggle = useCallback((model: ModelType) => {
    setSelectedModels((prev) =>
      prev.includes(model)
        ? prev.filter((m) => m !== model)
        : [...prev, model]
    );
    setPreset('');
  }, []);

  const handleSubmit = async () => {
    if (!input.trim()) {
      setError('请输入任务内容');
      return;
    }

    setLoading(true);
    setError(null);
    setResults(null);
    setProgress(null);
    progressRef.current.clear();

    try {
      let response: TaskResponse;

      if (preset) {
        response = await executePreset(input, preset);
      } else {
        response = await executeTask({
          input,
          models: selectedModels,
          mode,
          taskType,
        });
      }

      setResults(response);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '请求失败';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <header className="header">
        <h1>🤖 Unified AI SDK Web Platform</h1>
        <p>
          多模型聚合开发平台 (Claude + Codex + Gemini)
          <span className={`ws-status ${wsConnected ? 'connected' : ''}`}>
            {wsConnected ? '● WebSocket 已连接' : '○ WebSocket 未连接'}
          </span>
        </p>
      </header>

      <main className="main">
        <div className="input-section">
          <InputPanel
            input={input}
            taskType={taskType}
            onInputChange={setInput}
            onTaskTypeChange={setTaskType}
          />

          <ModelSelector
            selectedModels={selectedModels}
            preset={preset}
            mode={mode}
            onModelToggle={handleModelToggle}
            onPresetChange={setPreset}
            onModeChange={setMode}
          />

          <button
            className="submit-btn"
            onClick={handleSubmit}
            disabled={loading || (!input.trim() && !preset)}
          >
            {loading ? '执行中...' : '🚀 执行任务'}
          </button>

          {error && <div className="error-message">{error}</div>}
        </div>

        {/* 实时进度显示 */}
        {progress && progress.progresses.length > 0 && (
          <div className="progress-section">
            <h3>📊 实时进度</h3>
            <div className="progress-list">
              {progress.progresses.map((p, index) => (
                <div
                  key={index}
                  className={`progress-item ${p.status}`}
                >
                  <span className="progress-model">{p.model}</span>
                  <span className="progress-message">{p.message}</span>
                  {p.status === 'completed' && p.data && (
                    <span className="progress-latency">
                      {p.data.latency}ms
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 结果展示 */}
        {results && (
          <div className="output-section">
            <div className="meta-info">
              <span>总耗时: {results.meta.totalLatency}ms</span>
            </div>
            <div className="results-grid">
              {Object.entries(results.results).map(([model, result]) => (
                <OutputPanel
                  key={model}
                  model={model as ModelType}
                  result={result}
                />
              ))}
            </div>
          </div>
        )}
      </main>

      <footer className="footer">
        <p>Powered by Claude SDK · Codex SDK · Gemini SDK</p>
      </footer>
    </div>
  );
}

export default App;
