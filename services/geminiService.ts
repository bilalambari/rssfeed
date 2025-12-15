import { GoogleGenAI } from "@google/genai";
import { RssItem, FeedData } from "../types";

// ==================================================================================
// KONFIGURASI API KEY GEMINI
// ==================================================================================
// This is the fallback key if none is provided via UI
const DEFAULT_API_KEY = process.env.API_KEY || "";

// ==================================================================================

/**
 * Generates structured RSS data using Google Gemini.
 * Uses 'gemini-2.5-flash' which is efficient and often free-tier eligible.
 * Leverages the 'googleSearch' tool for real-time results.
 */
export const generateFeedFromGemini = async (url: string, userApiKey?: string): Promise<FeedData> => {
  try {
     // Determine which API Key to use
     const apiKeyToUse = userApiKey || DEFAULT_API_KEY;

     // Check if API Key is missing or default placeholder
     if (!apiKeyToUse || apiKeyToUse.includes("TEMPEL_API_KEY")) {
      throw new Error("API Key Gemini belum diatur. Masukkan key di input form atau file konfigurasi.");
     }

    // Initialize Client specifically for this request
    const ai = new GoogleGenAI({ apiKey: apiKeyToUse });

    // We construct a more intelligent prompt that instructs the model to parse URL parameters
    const prompt = `
      You are an advanced RSS Feed Generator.
      
      USER INPUT: "${url}"
      
      YOUR TASK:
      1. Analyze the Input URL/Topic. If it is a Google News URL, extract the query parameters.
      2. Retrieve Content:
         - Use the "googleSearch" tool to find the 10 most recent and relevant articles.
         - **IMPORTANT**: If the user provided a specific topic (like "minimalist bedroom"), strictly search for that.
      
      3. Format Output:
         - Return a STRICT JSON object.
         - Do not include Markdown formatting (no \`\`\`json).
      
      JSON SCHEMA:
      {
        "title": "A descriptive title (e.g., 'Google News - Minimalist Bedroom' or 'TechCrunch Feed')",
        "description": "Brief description of the source and query",
        "items": [
          {
            "title": "Article Title",
            "link": "Direct URL to the article",
            "pubDate": "Publication date (standard UTC string)",
            "description": "A short summary of the article",
            "author": "Publisher Name or Author",
            "category": "Topic tag"
          }
        ]
      }
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        temperature: 0.1, 
      },
    });

    const text = response.text || "";
    
    // Robust cleaning of the response to ensure JSON parsing works
    const cleanJson = text
      .replace(/```json/g, '')
      .replace(/```/g, '')
      .trim();
    
    let parsed;
    try {
      parsed = JSON.parse(cleanJson);
    } catch (e) {
      console.error("JSON Parse Error:", e);
      // Fallback: try to find the first '{' and last '}'
      const start = cleanJson.indexOf('{');
      const end = cleanJson.lastIndexOf('}');
      if (start !== -1 && end !== -1) {
        parsed = JSON.parse(cleanJson.substring(start, end + 1));
      } else {
        throw new Error("Failed to parse AI response into valid feed data.");
      }
    }

    const feed: FeedData = {
      id: crypto.randomUUID(),
      originalUrl: url,
      title: parsed.title || "Generated Feed",
      description: parsed.description || `RSS Feed generated for ${url}`,
      lastBuildDate: new Date().toUTCString(),
      items: parsed.items || [],
      // Generate a relevant placeholder image based on the feed title
      imageUrl: `https://picsum.photos/seed/${encodeURIComponent(parsed.title || url)}/200/200` 
    };

    return feed;

  } catch (error: any) {
    console.error("Error generating feed with Gemini:", error);
    let msg = "Failed to generate RSS feed with Gemini.";
    if (error.message.includes("API Key")) msg = error.message;
    throw new Error(msg);
  }
};