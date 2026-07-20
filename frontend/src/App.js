import { useEffect, useState } from 'react';
import { PipelineToolbar } from './toolbar';
import { PipelineUI } from './ui';
import { SubmitButton } from './submit';
import { RunButton } from './execution/RunButton';
import { NodeInspector } from './panels/NodeInspector';
import { ResultToast } from './components/ResultToast';
import { ExecutionToast } from './components/ExecutionToast';
import { ThemeToggle } from './components/ThemeToggle';
import { applyTheme, THEME_STORAGE_KEY } from './theme';

function initialIsDark() {
  return localStorage.getItem(THEME_STORAGE_KEY) === '1';
}

function App() {
  const [isDark, setIsDark] = useState(initialIsDark);

  useEffect(() => {
    applyTheme(isDark);
  }, [isDark]);

  return (
    <div className="flex h-screen flex-col bg-canvas">
      <header className="flex shrink-0 items-center justify-between border-b border-border-idle px-4 py-3">
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-semibold font-title text-ink">Flux</span>
          <span className="font-mono text-[10px] text-ink-muted" title="First pre-release">v0.1.0-pre.1</span>
        </div>
        <div className="flex items-center gap-4">
          <ThemeToggle isDark={isDark} onChange={setIsDark} />
          <SubmitButton />
          <RunButton />
        </div>
      </header>
      <div className="flex flex-1 overflow-hidden">
        <PipelineToolbar />
        <main className="relative flex-1 overflow-hidden">
          <PipelineUI />
          <ExecutionToast />
          <ResultToast />
        </main>
        <NodeInspector />
      </div>
    </div>
  );
}

export default App;
