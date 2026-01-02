import React, { useRef } from 'react';
import { Paperclip, X, FileText, Image as ImageIcon } from 'lucide-react';
import { FileAttachment } from '../types';

interface FileUploaderProps {
  files: FileAttachment[];
  onFilesChange: (files: FileAttachment[]) => void;
  disabled?: boolean;
}

export const FileUploader: React.FC<FileUploaderProps> = ({ files, onFilesChange, disabled }) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles: FileAttachment[] = Array.from(e.target.files).map(file => ({
        file,
        id: Math.random().toString(36).substring(7)
      }));
      onFilesChange([...files, ...newFiles]);
    }
    // Reset input so same file can be selected again if needed
    if (inputRef.current) inputRef.current.value = '';
  };

  const removeFile = (id: string) => {
    onFilesChange(files.filter(f => f.id !== id));
  };

  return (
    <div className="mt-2">
      <div className="flex flex-wrap gap-2 mb-2">
        {files.map((item) => (
          <div key={item.id} className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded px-2 py-1 text-xs text-slate-300">
            {item.file.type.startsWith('image/') ? <ImageIcon size={12} className="text-purple-400"/> : <FileText size={12} className="text-blue-400"/>}
            <span className="max-w-[120px] truncate">{item.file.name}</span>
            <button 
              onClick={() => removeFile(item.id)}
              disabled={disabled}
              className="text-slate-500 hover:text-red-400"
            >
              <X size={12} />
            </button>
          </div>
        ))}
      </div>
      
      <input
        type="file"
        ref={inputRef}
        onChange={handleFileChange}
        className="hidden"
        multiple
        accept="image/*,application/pdf,text/plain"
        disabled={disabled}
      />
      <button
        onClick={() => inputRef.current?.click()}
        disabled={disabled}
        className="flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-indigo-400 transition-colors disabled:opacity-50"
      >
        <Paperclip size={14} />
        <span>資料を添付 (PDF, テキスト, 画像)</span>
      </button>
    </div>
  );
};