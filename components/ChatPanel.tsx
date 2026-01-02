import React, { useState } from 'react';
import { Send, MessageSquarePlus, Sparkles } from 'lucide-react';

interface RefinementControlProps {
  onRefine: (instruction: string) => void;
  isProcessing: boolean;
  disabled: boolean;
}

export const RefinementControl: React.FC<RefinementControlProps> = ({ 
  onRefine, 
  isProcessing,
  disabled 
}) => {
  const [instruction, setInstruction] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (instruction.trim() && !isProcessing && !disabled) {
      onRefine(instruction.trim());
      setInstruction('');
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/50 rounded-lg border border-slate-800 overflow-hidden">
      <div className="px-4 py-2 border-b border-slate-800 bg-slate-800/30 flex items-center gap-2">
        <MessageSquarePlus className="w-4 h-4 text-indigo-400" />
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">加筆・修正指示</span>
      </div>

      <div className="flex-grow p-4 flex flex-col">
        <p className="text-xs text-slate-500 mb-2">
          現在の執筆結果に対して、修正や追加の指示を入力してください。<br/>
          (例: 「もっと感情的に」「情景描写を増やして」)
        </p>
        <textarea
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          placeholder={disabled ? "執筆結果がある場合のみ利用可能です" : "指示を入力..."}
          disabled={disabled || isProcessing}
          className="flex-grow w-full bg-slate-800 text-slate-200 text-sm rounded-md p-3 focus:outline-none focus:ring-1 focus:ring-indigo-500 border border-slate-700 placeholder-slate-500 disabled:opacity-50 resize-none"
        />
        <div className="mt-3 flex justify-end">
          <button
            onClick={handleSubmit}
            disabled={!instruction.trim() || isProcessing || disabled}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-md transition-all shadow-lg hover:shadow-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
          >
            {isProcessing ? (
              <span className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            ) : (
              <Sparkles size={16} />
            )}
            リライト実行
          </button>
        </div>
      </div>
    </div>
  );
};