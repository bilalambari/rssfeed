import OpenAI from "openai";
import { RssItem, FeedData } from "../types";

const DEFAULT_API_KEY = process.env.API_KEY || "";

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function fetchPageContent(url: string, onStatusUpdate?: (status: string) => void): Promise<string> {
  const strategies = [
    {
      name: "CorsProxy",
      fetch: async (u: string) => {
        const res = await fetch(`https://corsproxy.io/?${encodeURIComponent(u)}`);
        if (!res.ok) throw new Error(`Status ${res.status}`);
        return await res.text();
      }
    },
    {
      name: "AllOrigins",
      fetch: async (u: string) => {
        const res = await fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(u)}`);
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const data = await res.json();
        return data.contents;
      }
    },
    {
      name: "ThingProxy",
      fetch: async (u: string) => {
        const res = await fetch(`https://thingproxy.freeboard.io/fetch/${u}`);
        if (!res.ok) throw new Error(`Status ${res.status}`);
        return await res.text();
      }
    }
  ];

  let rawHtml = "";

  for (const strategy of strategies) {
    try {
      onStatusUpdate?.(`Fetching via ${strategy.name}...`);
      rawHtml = await strategy.fetch(url);
      
      if (rawHtml && rawHtml.length > 500) {
        break; 
      } else {
        throw new Error("Content too short or invalid");
      }
    } catch (error) {
      console.warn(`${strategy.name} failed:`, error);
      await delay(1000);
    }
  }

  if (!rawHtml) return "";

  try {
    onStatusUpdate?.("Cleaning HTML content...");
    const cleanHtml = rawHtml
      .replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gm, "")
      .replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gm, "")
      .replace(/<svg\b[^>]*>([\s\S]*?)<\/svg>/gm, "")
      .replace(/<iframe\b[^>]*>([\s\S]*?)<\/iframe>/gm, "")
      .replace(/<noscript\b[^>]*>([\s\S]*?)<\/noscript>/gm, "")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/\s+/g, " ")
      .trim();

    return cleanHtml.substring(0, 30000);
  } catch (e) {
    return "";
  }
}

export const generateFeedFromUrl = async (
  input: string, 
  userApiKey?: string, 
  onStatusUpdate?: (status: string) => void
): Promise<FeedData> => {
  try {
    const apiKeyToUse = userApiKey || DEFAULT_API_KEY;

    if (!apiKeyToUse || apiKeyToUse.includes("TEMPEL_API_KEY")) {
       throw new Error("OpenAI API Key is missing. Please provide one in the settings.");
    }

    onStatusUpdate?.("Initializing AI engine...");
    const openai = new OpenAI({
      apiKey: apiKeyToUse, 
      dangerouslyAllowBrowser: true 
    });

    let targetUrl = input;
    let isSearch = false;
    const isUrl = /^(http|https):\/\/[^ "]+$/.test(input) || input.includes('.com') || input.includes('.org');

    if (!isUrl) {
      isSearch = true;
      targetUrl = `https://news.google.com/search?q=${encodeURIComponent(input)}&hl=en-US&gl=US&ceid=US:en`;
    }

    onStatusUpdate?.("Attempting to scrape web content...");
    let pageContent = await fetchPageContent(targetUrl, onStatusUpdate);

    let prompt = "";
    if (pageContent) {
      onStatusUpdate?.("Analyzing content with GPT-4o-mini...");
      prompt = `
        You are an intelligent RSS Feed Extractor. 
        I have scraped the HTML content from this URL: "${targetUrl}".
        HTML CONTENT: "${pageContent}"
        YOUR TASK: Analyze the HTML and extract the top 10 most relevant news items.
        Output strictly valid JSON.
      `;
    } else {
      onStatusUpdate?.("Scraping failed. Generating synthetic feed based on AI knowledge...");
      prompt = `
        You are an intelligent RSS Feed Generator.
        The user wants an RSS feed for: "${input}".
        I couldn't scrape the site, so generate a realistic, recent-sounding feed.
        Output strictly valid JSON.
      `;
    }

    prompt += `
      JSON SCHEMA:
      {
        "title": "Feed Title",
        "description": "Feed Description",
        "items": [
          {
            "title": "Article Title",
            "link": "Full URL",
            "pubDate": "UTC Date String",
            "description": "Short summary",
            "author": "Publisher",
            "category": "Topic"
          }
        ]
      }
    `;

    const completion = await openai.chat.completions.create({
      messages: [{ role: "system", content: "You are a helpful assistant that outputs JSON." }, { role: "user", content: prompt }],
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      temperature: 0.2,
    });

    onStatusUpdate?.("Formatting RSS data...");
    const content = completion.choices[0].message.content;
    if (!content) throw new Error("Empty response from AI engine");

    const parsed = JSON.parse(content);

    return {
      id: crypto.randomUUID(),
      originalUrl: targetUrl,
      title: parsed.title || "Generated Feed",
      description: parsed.description || `RSS Feed for ${input}`,
      lastBuildDate: new Date().toUTCString(),
      items: parsed.items || [],
      imageUrl: `https://picsum.photos/seed/${encodeURIComponent(parsed.title || input)}/200/200`
    };

  } catch (error: any) {
    console.error("OpenAI Service Error:", error);
    throw error;
  }
};

export const convertToXml = (feed: FeedData): string => {
  const itemsXml = feed.items.map(item => `
    <item>
      <title><![CDATA[${item.title}]]></title>
      <link>${item.link}</link>
      <guid>${item.link}</guid>
      <pubDate>${item.pubDate}</pubDate>
      <description><![CDATA[${item.description}]]></description>
      ${item.author ? `<author>${item.author}</author>` : ''}
      ${item.category ? `<category>${item.category}</category>` : ''}
    </item>
  `).join('');

  return `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title><![CDATA[${feed.title}]]></title>
    <link>${feed.originalUrl}</link>
    <description><![CDATA[${feed.description}]]></description>
    <lastBuildDate>${feed.lastBuildDate}</lastBuildDate>
    <generator>RSS Flow AI</generator>
    ${itemsXml}
  </channel>
</rss>`;
};