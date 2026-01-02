import React from 'react';
import { Wand2, Download, Loader2 } from 'lucide-react';

interface TextAreaFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  onOptimize?: () => void;
  onSave?: () => void;
  isOptimizing?: boolean;
}

export const TextAreaField: React.FC<TextAreaFieldProps> = ({
  label,
  value,
  onChange,
  placeholder,
  className = "",
  disabled = false,
  onOptimize,
  onSave,
  isOptimizing = false
}) => {
  return (
    <div className={`flex flex-col h-full ${className}`}>
      <div className="flex items-center justify-between mb-2">
        <label className="text-sm font-semibold text-slate-400 uppercase tracking-wider">
          {label}
        </label>
        <div className="flex items-center gap-2">
          {onOptimize && (
            <button
              onClick={onOptimize}
              disabled={disabled || isOptimizing || !value.trim()}
              className="flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-indigo-400 hover:text-indigo-300 hover:bg-indigo-400/10 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              title="AIでプロンプト形式に整形"
            >
              {isOptimizing ? <Loader2 size={12} className="animate-spin" /> : <Wand2 size={12} />}
              AI整形
            </button>
          )}
          {onSave && (
            <button
              onClick={onSave}
              disabled={disabled || !value.trim()}
              className="flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-slate-400 hover:text-slate-300 hover:bg-slate-700/50 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              title="テキストファイルとして保存"
            >
              <Download size={12} />
              保存
            </button>
          )}
        </div>
      </div>
      <textarea
        className="flex-grow w-full p-4 bg-slate-800 border border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-slate-200 placeholder-slate-500 resize-none transition-all"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled || isOptimizing}
      />
    </div>
  );
};