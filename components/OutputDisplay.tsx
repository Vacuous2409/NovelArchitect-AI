import React, { useRef, useEffect } from 'react';
import { Copy, BookOpen, RotateCcw } from 'lucide-react';
import { GenerationStatus } from '../types';

interface OutputDisplayProps {
  content: string;
  status: GenerationStatus;
  onUndo?: () => void;
  canUndo?: boolean;
}

export const OutputDisplay: React.FC<OutputDisplayProps> = ({ 
  content, 
  status,
  onUndo,
  canUndo = false
}) => {
  const bottomRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (status === GenerationStatus.STREAMING && containerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
      if (scrollHeight - scrollTop - clientHeight < 200) {
         bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [content, status]);

  const copyToClipboard = () => {
    if (content) {
      navigator.clipboard.writeText(content);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 rounded-lg border border-slate-800 shadow-xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-900/50">
        <div className="flex items-center gap-2">
           <BookOpen className="w-4 h-4 text-indigo-400" />
           <span className="text-sm font-semibold text-slate-300 uppercase tracking-wider">執筆結果</span>
        </div>
        <div className="flex items-center gap-2">
          {onUndo && (
            <button
              onClick={onUndo}
              disabled={!canUndo || status === GenerationStatus.STREAMING}
              className="flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              title="修正前の状態に戻す"
            >
              <RotateCcw size={14} />
              元に戻す
            </button>
          )}
          <div className="w-px h-4 bg-slate-800 mx-1"></div>
          <button 
            onClick={copyToClipboard}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors"
            title="コピー"
          >
            <Copy size={16} />
          </button>
        </div>
      </div>

      <div 
        ref={containerRef}
        className="flex-grow p-6 md:p-8 overflow-y-auto font-serif text-lg leading-relaxed text-slate-200 whitespace-pre-wrap selection:bg-indigo-500/30"
      >
        {content ? (
          <>
            {content}
            {status === GenerationStatus.STREAMING && (
              <span className="inline-block w-2 h-5 ml-1 bg-indigo-500 animate-pulse align-middle" />
            )}
          </>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-slate-600 italic font-sans">
            <p>準備完了</p>
            <p className="text-sm mt-2">設定と場面を入力して執筆を開始してください。</p>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};