
import { GoogleGenAI } from "@google/genai";

export const analyzeFrame = async (base64Image: string): Promise<string> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) return "API key missing. Unable to analyze frame.";

  const ai = new GoogleGenAI({ apiKey });
  
  // Strip metadata prefix if present
  const base64Data = base64Image.split(',')[1] || base64Image;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/png',
              data: base64Data,
            },
          },
          {
            text: 'Provide a professional and detailed artistic description of this high-definition video frame. Mention colors, subjects, composition, and mood.',
          },
        ],
      },
      config: {
        temperature: 0.7,
        topP: 0.9,
      }
    });

    return response.text || "No description available.";
  } catch (error) {
    console.error("Analysis failed:", error);
    return "Error during AI analysis.";
  }
};
