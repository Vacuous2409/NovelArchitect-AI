import React, { useState, useCallback } from 'react';
import { TextAreaField } from './components/TextAreaField';
import { OutputDisplay } from './components/OutputDisplay';
import { RefinementControl } from './components/ChatPanel';
import { FileUploader } from './components/FileUploader';
import { streamNovelContent, streamRefinement, optimizePrompt } from './services/geminiService';
import { GenerationStatus, FileAttachment } from './types';
import { PenTool, Sparkles, AlertCircle, Hash } from 'lucide-react';

const App: React.FC = () => {
  const [globalPrompt, setGlobalPrompt] = useState<string>("");
  const [scenePrompt, setScenePrompt] = useState<string>("");
  const [generatedText, setGeneratedText] = useState<string>("");
  const [status, setStatus] = useState<GenerationStatus>(GenerationStatus.IDLE);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [files, setFiles] = useState<FileAttachment[]>([]);
  
  // New: Minimum character count state
  const [minCharCount, setMinCharCount] = useState<string>("");

  // Optimizing State
  const [isOptimizingGlobal, setIsOptimizingGlobal] = useState(false);
  const [isOptimizingScene, setIsOptimizingScene] = useState(false);

  // Undo History
  const [textHistory, setTextHistory] = useState<string[]>([]);

  const handleGenerate = useCallback(async () => {
    if (!globalPrompt.trim() && !scenePrompt.trim() && files.length === 0) {
      setErrorMessage("設定、場面の説明、または資料を入力・アップロードしてください。");
      return;
    }

    // New generation resets history (optional choice, but cleaner)
    setTextHistory([]);
    setStatus(GenerationStatus.LOADING);
    setErrorMessage(null);
    setGeneratedText(""); 

    try {
      setStatus(GenerationStatus.STREAMING);
      
      await streamNovelContent({
        globalPrompt,
        scenePrompt,
        files,
        minCharCount: minCharCount ? parseInt(minCharCount) : undefined,
        onChunk: (chunk) => {
          setGeneratedText((prev) => prev + chunk);
        }
      });

      setStatus(GenerationStatus.COMPLETED);
    } catch (err: any) {
      setStatus(GenerationStatus.ERROR);
      setErrorMessage(err.message || "予期せぬエラーが発生しました。");
    }
  }, [globalPrompt, scenePrompt, files, minCharCount]);

  const handleRefine = useCallback(async (instruction: string) => {
    if (!generatedText) return;

    // Save current state to history before changing it
    setTextHistory(prev => [...prev, generatedText]);

    setStatus(GenerationStatus.LOADING);
    setErrorMessage(null);
    setGeneratedText(""); 

    try {
      setStatus(GenerationStatus.STREAMING);
      
      await streamRefinement({
        globalPrompt,
        currentText: generatedText, // Using the stored generatedText from closure? No, React state might be tricky here.
        // Actually, inside the callback `generatedText` is stale if we rely on closure?
        // Since `generatedText` is in dependency array, the function is recreated.
        // It's safe to use `generatedText` here as the *input* for refinement.
        instruction,
        onChunk: (chunk) => {
          setGeneratedText((prev) => prev + chunk);
        }
      });

      setStatus(GenerationStatus.COMPLETED);
    } catch (err: any) {
      setStatus(GenerationStatus.ERROR);
      setErrorMessage(err.message || "修正中にエラーが発生しました。");
      // Optional: Restore from history on error
    }
  }, [globalPrompt, generatedText]);

  const handleUndo = useCallback(() => {
    if (textHistory.length === 0) return;

    const previousText = textHistory[textHistory.length - 1];
    setGeneratedText(previousText);
    setTextHistory(prev => prev.slice(0, -1)); // Pop last
  }, [textHistory]);

  const handleOptimize = useCallback(async (type: 'global' | 'scene') => {
    const text = type === 'global' ? globalPrompt : scenePrompt;
    if (!text.trim()) return;

    if (type === 'global') setIsOptimizingGlobal(true);
    else setIsOptimizingScene(true);

    try {
      const optimized = await optimizePrompt(text);
      if (type === 'global') setGlobalPrompt(optimized);
      else setScenePrompt(optimized);
    } catch (e) {
      console.error(e);
      // Fail silently or show toast
    } finally {
      if (type === 'global') setIsOptimizingGlobal(false);
      else setIsOptimizingScene(false);
    }
  }, [globalPrompt, scenePrompt]);

  const handleSaveText = useCallback((filename: string, text: string) => {
    if (!text) return;
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, []);

  const isProcessing = status === GenerationStatus.LOADING || status === GenerationStatus.STREAMING;
  const hasContent = generatedText.length > 0 || status === GenerationStatus.COMPLETED;

  return (
    <div className="h-screen w-full flex flex-col bg-slate-900 overflow-hidden">
      {/* Header */}
      <header className="h-14 flex items-center px-6 border-b border-slate-800 bg-slate-900 shrink-0">
        <div className="flex items-center gap-2 text-indigo-400">
          <PenTool className="w-6 h-6" />
          <h1 className="text-xl font-bold tracking-tight text-slate-100">NovelArchitect AI</h1>
        </div>
        <div className="ml-auto flex items-center gap-4">
           {status === GenerationStatus.STREAMING && (
             <span className="flex items-center gap-2 text-xs font-medium text-emerald-400 px-2 py-1 bg-emerald-400/10 rounded-full animate-pulse">
               <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
               執筆中...
             </span>
           )}
        </div>
      </header>

      {/* Main Workspace - 3 Columns */}
      <main className="flex-grow flex flex-col lg:flex-row overflow-hidden">
        
        {/* Left Panel: Global Settings (25%) */}
        <section className="flex-none lg:w-[25%] h-1/3 lg:h-full border-b lg:border-b-0 lg:border-r border-slate-800 p-4 bg-slate-900/50 overflow-y-auto">
          <TextAreaField
            label="世界観・設定 (全体プロンプト)"
            placeholder={`例：\nジャンル：サイバーパンク\n\n主人公：ケイル、義手の元ハッカー。\n\n舞台：2088年、ネオ東京。止まない雨。`}
            value={globalPrompt}
            onChange={setGlobalPrompt}
            disabled={isProcessing}
            onOptimize={() => handleOptimize('global')}
            isOptimizing={isOptimizingGlobal}
            onSave={() => handleSaveText('world_settings', globalPrompt)}
            className="h-full"
          />
        </section>

        {/* Center Panel: Scene Prompt & Refinement (35%) */}
        <section className="flex-none lg:w-[35%] h-1/2 lg:h-full border-b lg:border-b-0 lg:border-r border-slate-800 p-4 flex flex-col gap-4 relative bg-slate-900/50">
          
          {/* Top: Scene Input & Files */}
          <div className="flex-grow flex flex-col min-h-0">
            <div className="flex-grow flex flex-col">
                <TextAreaField
                  label="場面・章のあらすじ"
                  placeholder={`例：\nケイルは路地裏のラーメン屋に入る。そこで情報屋のアリアと接触する。緊迫した雰囲気で、失われたデータチップについて話し合う。`}
                  value={scenePrompt}
                  onChange={setScenePrompt}
                  disabled={isProcessing}
                  onOptimize={() => handleOptimize('scene')}
                  isOptimizing={isOptimizingScene}
                  onSave={() => handleSaveText('scene_prompt', scenePrompt)}
                />
            </div>
            
            {/* Options Row: Min Char Count */}
            <div className="shrink-0 pt-3 flex items-center gap-3">
              <div className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded-md px-3 py-1.5 flex-grow">
                 <Hash size={14} className="text-slate-400" />
                 <span className="text-xs text-slate-400 whitespace-nowrap">最低文字数(目安):</span>
                 <input 
                   type="number"
                   min="0"
                   step="100"
                   placeholder="指定なし"
                   value={minCharCount}
                   onChange={(e) => setMinCharCount(e.target.value)}
                   disabled={isProcessing}
                   className="w-full bg-transparent text-slate-200 text-sm focus:outline-none text-right"
                 />
                 <span className="text-xs text-slate-500">文字</span>
              </div>
            </div>

            {/* File Uploader */}
            <div className="shrink-0 pt-2 pb-1 border-b border-slate-800/50">
                <FileUploader 
                    files={files} 
                    onFilesChange={setFiles} 
                    disabled={isProcessing}
                />
            </div>
          </div>
          
          {/* Middle: Action Button */}
          <div className="shrink-0">
            {errorMessage && (
              <div className="mb-3 p-3 bg-red-900/20 border border-red-800/50 rounded flex items-center gap-2 text-red-300 text-sm">
                <AlertCircle size={16} />
                {errorMessage}
              </div>
            )}
            
            <button
              onClick={handleGenerate}
              disabled={isProcessing || (!globalPrompt && !scenePrompt && files.length === 0)}
              className={`
                w-full py-3 px-4 rounded-lg flex items-center justify-center gap-2 font-semibold transition-all shadow-lg text-sm
                ${isProcessing 
                  ? 'bg-slate-700 text-slate-400 cursor-not-allowed' 
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white hover:shadow-indigo-500/20 active:scale-[0.98]'}
              `}
            >
              {isProcessing ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                  生成中...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  執筆開始 (リセット)
                </>
              )}
            </button>
          </div>

          {/* Bottom: Refinement Control (Fixed height or flex) */}
          <div className="flex-grow-0 h-1/3 min-h-[150px]">
             <RefinementControl 
               onRefine={handleRefine}
               isProcessing={isProcessing}
               disabled={!hasContent}
             />
          </div>

        </section>

        {/* Right Panel: Output (40%) */}
        <section className="flex-grow h-1/3 lg:h-full p-4 bg-slate-950/30">
          <OutputDisplay 
            content={generatedText} 
            status={status} 
            onUndo={handleUndo}
            canUndo={textHistory.length > 0}
          />
        </section>

      </main>
    </div>
  );
};

export default App;