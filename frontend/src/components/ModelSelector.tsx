import React, { useEffect, useState } from 'react';

type ModelType = 'claude' | 'codex' | 'gemini';

interface ModelSelectorProps {
  selectedModels: ModelType[];
  preset: string;
  mode: 'parallel' | 'sequential';
  onModelToggle: (model: ModelType) => void;
  onPresetChange: (preset: string) => void;
  onModeChange: (mode: 'parallel' | 'sequential') => void;
}

interface Preset {
  name: string;
  models: string[];
  mode: 'parallel' | 'sequential';
  description: string;
}

function ModelSelector({
  selectedModels,
  preset,
  mode,
  onModelToggle,
  onPresetChange,
  onModeChange,
}: ModelSelectorProps) {
  const [presets, setPresets] = useState<Preset[]>([]);

  useEffect(() => {
    // 加载预设列表
    fetch('/api/task/presets')
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setPresets(data.presets);
        }
      })
      .catch(console.error);
  }, []);

  const modelLabels: Record<ModelType, string> = {
    claude: 'Claude',
    codex: 'Codex',
    gemini: 'Gemini',
  };

  const modelColors: Record<ModelType, string> = {
    claude: '#d97757',
    codex: '#4a154b',
    gemini: '#4285f4',
  };

  return (
    <div className="panel model-selector">
      <h3>🎯 选择模型</h3>

      <div className="preset-section">
        <label>预设组合：</label>
        <select
          value={preset}
          onChange={(e) => onPresetChange(e.target.value)}
        >
          <option value="">自定义选择</option>
          {presets.map((p) => (
            <option key={p.name} value={p.name}>
              {p.name} - {p.description}
            </option>
          ))}
        </select>
      </div>

      <div className="models-grid">
        {(Object.keys(modelLabels) as ModelType[]).map((model) => (
          <label
            key={model}
            className={`model-checkbox ${
              selectedModels.includes(model) ? 'selected' : ''
            }`}
            style={{
              borderColor: selectedModels.includes(model)
                ? modelColors[model]
                : undefined,
              backgroundColor: selectedModels.includes(model)
                ? `${modelColors[model]}15`
                : undefined,
            }}
          >
            <input
              type="checkbox"
              checked={selectedModels.includes(model)}
              onChange={() => onModelToggle(model)}
              disabled={!!preset}
            />
            <span style={{ color: modelColors[model] }}>
              {modelLabels[model]}
            </span>
          </label>
        ))}
      </div>

      <div className="mode-selector">
        <label>执行模式：</label>
        <div className="mode-options">
          <label className={mode === 'parallel' ? 'active' : ''}>
            <input
              type="radio"
              name="mode"
              checked={mode === 'parallel'}
              onChange={() => onModeChange('parallel')}
              disabled={!!preset}
            />
            并行执行
          </label>
          <label className={mode === 'sequential' ? 'active' : ''}>
            <input
              type="radio"
              name="mode"
              checked={mode === 'sequential'}
              onChange={() => onModeChange('sequential')}
              disabled={!!preset}
            />
            顺序执行
          </label>
        </div>
      </div>
    </div>
  );
}

export default ModelSelector;
