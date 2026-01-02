import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { GenerateParams, RefineParams } from '../types';

const MODEL_NAME = "gemini-3-pro-preview"; 

// Helper to convert File to Gemini Part
const fileToPart = (file: File): Promise<any> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        const base64Data = reader.result.split(',')[1];
        resolve({
          inlineData: {
            data: base64Data,
            mimeType: file.type
          }
        });
      } else {
        reject(new Error("Failed to read file"));
      }
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const optimizePrompt = async (text: string): Promise<string> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing.");
  }
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = `
    あなたはAIプロンプトエンジニアです。以下のテキストは、小説執筆のための「設定資料」または「あらすじ指示」のメモ書きです。
    このテキストを、AI（LLM）が理解しやすく、かつ執筆の精度が高まるような「構造化されたマークダウン形式」に整形・拡充してください。
    内容は変えず、整理整頓を行ってください。

    入力テキスト:
    ${text}

    出力形式:
    マークダウンのみを出力してください（Markdown code blockは不要）。
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
    });
    return response.text?.trim() || text;
  } catch (error) {
    console.error("Optimize Error:", error);
    throw error;
  }
};

export const streamNovelContent = async ({
  globalPrompt,
  scenePrompt,
  files,
  minCharCount,
  onChunk
}: GenerateParams): Promise<void> => {
  
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing. Please check your environment configuration.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Prepare prompt parts
  const parts: any[] = [];

  // 1. Add files first (multimodal context)
  if (files && files.length > 0) {
    try {
      const fileParts = await Promise.all(files.map(f => fileToPart(f.file)));
      parts.push(...fileParts);
    } catch (e) {
      console.error("Error processing files", e);
      throw new Error("ファイルの読み込みに失敗しました。");
    }
  }

  // 2. Add text prompt
  let promptText = `
    あなたはプロの小説家、クリエイティブライティングのアシスタントです。日本語で執筆してください。
    
    ### 添付資料について:
    もしファイルが添付されている場合、それは前章までの原稿(PDF/テキスト)や、舞台設定の資料(画像)です。
    これらを参照し、文脈や設定を引き継いで執筆してください。

    ### 全体設定 (世界観、キャラクター、あらすじ):
    ${globalPrompt}

    ### 現在の場面・章の指示 (今書くべき内容):
    ${scenePrompt}
  `;

  if (minCharCount && minCharCount > 0) {
    promptText += `
    ### 執筆量の目安:
    少なくとも ${minCharCount} 文字以上になるように執筆してください。
    描写を深め、会話や情景を丁寧に書くことで、十分な長さを確保してください。
    `;
  }

  promptText += `
    ### タスク:
    上記の設定、添付資料、指示に基づいて、小説の本文を執筆してください。
    説明的ではなく、描写や会話を通じて読者に情景が伝わるように書いてください（Show, Don't Tell）。
    「こちらは小説の本文です」などの前置きや結びの言葉は不要です。小説の本文のみを出力してください。
  `;

  parts.push({ text: promptText });

  try {
    const response = await ai.models.generateContentStream({
      model: MODEL_NAME,
      contents: { parts }, // Pass parts array
      config: {
        thinkingConfig: { thinkingBudget: 2048 },
        temperature: 0.8,
        maxOutputTokens: 8192,
      },
    });

    for await (const chunk of response) {
      const c = chunk as GenerateContentResponse;
      if (c.text) {
        onChunk(c.text);
      }
    }
  } catch (error: any) {
    console.error("Gemini Generation Error:", error);
    throw new Error(error.message || "執筆中にエラーが発生しました。");
  }
};

export const streamRefinement = async ({
  globalPrompt,
  currentText,
  instruction,
  onChunk
}: RefineParams): Promise<void> => {
  
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const fullPrompt = `
    あなたはプロの小説家、編集者です。
    
    ### 全体設定:
    ${globalPrompt}

    ### 現在の原稿:
    ${currentText}

    ### 修正・加筆の指示:
    ${instruction}

    ### タスク:
    上記の「修正・加筆の指示」に従って、「現在の原稿」をリライトしてください。
    全体設定との整合性を保ちながら、より魅力的な文章にしてください。
    リライト後の小説の本文のみを日本語で出力してください。
  `;

  try {
    const response = await ai.models.generateContentStream({
      model: MODEL_NAME,
      contents: fullPrompt,
      config: {
        thinkingConfig: { thinkingBudget: 2048 },
        temperature: 0.8,
        maxOutputTokens: 8192,
      },
    });

    for await (const chunk of response) {
      const c = chunk as GenerateContentResponse;
      if (c.text) {
        onChunk(c.text);
      }
    }
  } catch (error: any) {
    console.error("Gemini Refinement Error:", error);
    throw new Error(error.message || "修正中にエラーが発生しました。");
  }
};