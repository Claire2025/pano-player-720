import { GoogleGenAI } from "@google/genai";

const getGeminiClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API_KEY not found in environment variables.");
  }
  return new GoogleGenAI({ apiKey });
};

export const generateSceneDescription = async (base64Data: string, mimeType: string): Promise<string> => {
  try {
    const ai = getGeminiClient();
    
    // Using gemini-2.5-flash-image for efficient image analysis
    // Or gemini-2.5-flash-latest if preferred, but explicit model names are safer per guidelines
    const modelId = 'gemini-2.5-flash-image';
    
    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Data,
              mimeType: mimeType,
            }
          },
          {
            text: "You are an expert photographer and location scout. Analyze this 360 panoramic image. Describe the environment, key landmarks, lighting, atmosphere, and any interesting details visible in the scene. Keep the tone immersive and descriptive."
          }
        ]
      }
    });

    return response.text || "No description generated.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};