export enum GenerationStatus {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  STREAMING = 'STREAMING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}

export interface NovelState {
  globalPrompt: string;
  scenePrompt: string;
  generatedText: string;
  status: GenerationStatus;
  error?: string;
}

export interface FileAttachment {
  file: File;
  id: string;
}

export interface GenerateParams {
  globalPrompt: string;
  scenePrompt: string;
  files: FileAttachment[];
  minCharCount?: number;
  onChunk: (text: string) => void;
}

export interface RefineParams {
  globalPrompt: string;
  currentText: string;
  instruction: string;
  onChunk: (text: string) => void;
}