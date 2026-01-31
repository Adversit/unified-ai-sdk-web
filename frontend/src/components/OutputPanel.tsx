import React from 'react';
import Markdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

type ModelType = 'claude' | 'codex' | 'gemini';

interface OutputPanelProps {
  model: ModelType;
  result: {
    success: boolean;
    output: string;
    latency: number;
    error?: string;
  };
}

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

function OutputPanel({ model, result }: OutputPanelProps) {
  const label = modelLabels[model];
  const color = modelColors[model];

  return (
    <div className="output-panel" style={{ borderTopColor: color }}>
      <div className="output-header">
        <h4 style={{ color }}>{label}</h4>
        <span className="latency-badge">{result.latency}ms</span>
      </div>

      <div className="output-content">
        {result.success ? (
          <div className="markdown-content">
            <Markdown
              components={{
                code({ node, inline, className, children, ...props }) {
                  const match = /language-(\w+)/.exec(className || '');
                  return !inline && match ? (
                    <SyntaxHighlighter
                      style={vscDarkPlus}
                      language={match[1]}
                      PreTag="div"
                      {...props}
                    >
                      {String(children).replace(/\n$/, '')}
                    </SyntaxHighlighter>
                  ) : (
                    <code className={className} {...props}>
                      {children}
                    </code>
                  );
                },
              }}
            >
              {result.output}
            </Markdown>
          </div>
        ) : (
          <div className="error-content">
            <span className="error-icon">❌</span>
            <p>{result.error || '未知错误'}</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default OutputPanel;
