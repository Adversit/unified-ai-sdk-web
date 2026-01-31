import React from 'react';

interface InputPanelProps {
  input: string;
  taskType: string;
  onInputChange: (value: string) => void;
  onTaskTypeChange: (value: string) => void;
}

function InputPanel({
  input,
  taskType,
  onInputChange,
  onTaskTypeChange,
}: InputPanelProps) {
  return (
    <div className="panel input-panel">
      <h3>📝 输入任务</h3>
      <textarea
        className="input-textarea"
        value={input}
        onChange={(e) => onInputChange(e.target.value)}
        placeholder="在这里输入你的任务或代码..."
        rows={6}
      />
      <div className="task-type-selector">
        <label>任务类型：</label>
        <select
          value={taskType}
          onChange={(e) => onTaskTypeChange(e.target.value)}
        >
          <option value="explain">解释</option>
          <option value="generate">生成</option>
          <option value="refactor">重构</option>
          <option value="review">审查</option>
        </select>
      </div>
    </div>
  );
}

export default InputPanel;
