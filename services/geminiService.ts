import { GoogleGenAI } from "@google/genai";
import { RssItem, FeedData } from "../types";

const DEFAULT_API_KEY = process.env.API_KEY || "";

export const generateFeedFromGemini = async (
  url: string, 
  userApiKey?: string,
  onStatusUpdate?: (status: string) => void
): Promise<FeedData> => {
  try {
    const apiKeyToUse = userApiKey || DEFAULT_API_KEY;

    if (!apiKeyToUse || apiKeyToUse.includes("TEMPEL_API_KEY")) {
      throw new Error("Gemini API Key is missing. Please provide one in the settings.");
    }

    onStatusUpdate?.("Initializing Gemini Flash...");
    const ai = new GoogleGenAI({ apiKey: apiKeyToUse });

    const prompt = `
      You are an advanced RSS Feed Generator.
      USER INPUT: "${url}"
      
      YOUR TASK:
      1. Analyze the Input. 
      2. Use the "googleSearch" tool to find the 10 most recent and relevant articles for this topic or site.
      3. Return a STRICT JSON object.
      
      JSON SCHEMA:
      {
        "title": "A descriptive title",
        "description": "Brief description",
        "items": [
          {
            "title": "Article Title",
            "link": "Direct URL",
            "pubDate": "UTC string",
            "description": "Short summary",
            "author": "Publisher",
            "category": "Topic"
          }
        ]
      }
    `;

    onStatusUpdate?.("Searching for latest news with Google Search...");
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        temperature: 0.1, 
      },
    });

    onStatusUpdate?.("Parsing search results...");
    const text = response.text || "";
    const cleanJson = text.replace(/```json/g, '').replace(/```/g, '').trim();
    
    let parsed;
    try {
      parsed = JSON.parse(cleanJson);
    } catch (e) {
      const start = cleanJson.indexOf('{');
      const end = cleanJson.lastIndexOf('}');
      if (start !== -1 && end !== -1) {
        parsed = JSON.parse(cleanJson.substring(start, end + 1));
      } else {
        throw new Error("AI returned malformed JSON data.");
      }
    }

    onStatusUpdate?.("Finalizing feed structure...");
    return {
      id: crypto.randomUUID(),
      originalUrl: url,
      title: parsed.title || "Generated Feed",
      description: parsed.description || `RSS Feed for ${url}`,
      lastBuildDate: new Date().toUTCString(),
      items: parsed.items || [],
      imageUrl: `https://picsum.photos/seed/${encodeURIComponent(parsed.title || url)}/200/200` 
    };

  } catch (error: any) {
    console.error("Gemini Service Error:", error);
    throw error;
  }
};