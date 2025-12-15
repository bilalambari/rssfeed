import OpenAI from "openai";
import { RssItem, FeedData } from "../types";

// ==================================================================================
// KONFIGURASI API KEY
// ==================================================================================
// This is the fallback key if none is provided via UI
const DEFAULT_API_KEY = process.env.API_KEY || "";

// ==================================================================================

/**
 * Utility to delay execution (for retries)
 */
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Helper function to fetch HTML content via multiple CORS proxies (Rotation Strategy).
 * This improves reliability against anti-bot measures and single-proxy failures.
 */
async function fetchPageContent(url: string): Promise<string> {
  // Strategy Definition: List of proxy providers to try in order
  const strategies = [
    // 1. CorsProxy.io (Fast, reliable for most static sites)
    {
      name: "CorsProxy",
      fetch: async (u: string) => {
        const res = await fetch(`https://corsproxy.io/?${encodeURIComponent(u)}`);
        if (!res.ok) throw new Error(`Status ${res.status}`);
        return await res.text();
      }
    },
    // 2. AllOrigins (Returns JSON, good for handling some headers)
    {
      name: "AllOrigins",
      fetch: async (u: string) => {
        const res = await fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(u)}`);
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const data = await res.json();
        return data.contents;
      }
    },
    // 3. ThingProxy (Fallback)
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

  // Execute Proxy Rotation
  for (const strategy of strategies) {
    try {
      console.log(`Attempting fetch via ${strategy.name}...`);
      rawHtml = await strategy.fetch(url);
      
      // Basic validation: If HTML is too short, it might be an error page or CAPTCHA
      if (rawHtml && rawHtml.length > 500) {
        break; // Success
      } else {
        throw new Error("Content too short/empty");
      }
    } catch (error) {
      console.warn(`${strategy.name} failed:`, error);
      // Wait 1.5s before trying the next proxy to avoid rate spamming
      await delay(1500);
    }
  }

  // If all proxies fail, return empty string to trigger the "Synthetic Generation" fallback
  if (!rawHtml) return "";

  try {
    // Advanced Cleanup: Remove noise to save tokens and improve AI focus
    const cleanHtml = rawHtml
      // Remove scripts (executable code)
      .replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gm, "")
      // Remove styles (CSS)
      .replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gm, "")
      // Remove SVGs (graphics)
      .replace(/<svg\b[^>]*>([\s\S]*?)<\/svg>/gm, "")
      // Remove iframes (external embeds often block cors or track)
      .replace(/<iframe\b[^>]*>([\s\S]*?)<\/iframe>/gm, "")
      // Remove noscript tags
      .replace(/<noscript\b[^>]*>([\s\S]*?)<\/noscript>/gm, "")
      // Remove HTML Comments
      .replace(/<!--[\s\S]*?-->/g, "")
      // Collapse whitespace
      .replace(/\s+/g, " ")
      .trim();

    // Limit length to avoid token limits. 
    // We take the first 30,000 characters which usually covers the main feed/news section.
    return cleanHtml.substring(0, 30000);
  } catch (e) {
    console.error("Error during HTML cleaning", e);
    return "";
  }
}

/**
 * Generates structured RSS data using OpenAI.
 * Accepts an optional dynamic API Key from the UI.
 */
export const generateFeedFromUrl = async (input: string, userApiKey?: string): Promise<FeedData> => {
  try {
    // Determine which API Key to use
    const apiKeyToUse = userApiKey || DEFAULT_API_KEY;

    // Check if API Key is missing or default placeholder
    if (!apiKeyToUse || apiKeyToUse.includes("TEMPEL_API_KEY")) {
       throw new Error("API Key OpenAI belum diatur. Masukkan key di input form atau file konfigurasi.");
    }

    // Initialize Client specifically for this request
    const openai = new OpenAI({
      apiKey: apiKeyToUse, 
      dangerouslyAllowBrowser: true 
    });

    let targetUrl = input;
    let isSearch = false;

    // 1. Detect if input is a Topic/Keyword or a URL
    const isUrl = /^(http|https):\/\/[^ "]+$/.test(input) || input.includes('.com') || input.includes('.org');

    if (!isUrl) {
      // If it's a topic, construct a Google News Search URL
      isSearch = true;
      targetUrl = `https://news.google.com/search?q=${encodeURIComponent(input)}&hl=en-US&gl=US&ceid=US:en`;
    } else if (input.includes('search?q=')) {
      isSearch = true;
    }

    // 2. Attempt to fetch page content (Scraping with Rotation)
    let pageContent = "";
    if (isUrl || isSearch) {
      pageContent = await fetchPageContent(targetUrl);
    }

    // 3. Construct the prompt
    let prompt = "";
    
    if (pageContent) {
      // Scenario A: We have HTML content.
      prompt = `
        You are an intelligent RSS Feed Extractor. 
        I have scraped the HTML content from this URL: "${targetUrl}".
        
        HTML CONTENT (Truncated):
        "${pageContent}"

        YOUR TASK:
        Analyze the HTML above and extract the top 10 most relevant news items/articles.
        - Look for common patterns like <article>, <h2> with <a> tags, or list items.
        - Ignore navigation links, footers, and ads.
        - If the page seems to be built with React/JS and content is missing, try to infer headlines from whatever alt text or metadata is visible.
        
        IMPORTANT: 
        - If the link is relative (e.g., "./articles/.."), prepend the base domain of "${targetUrl}".
        - Output strictly valid JSON.
      `;
    } else {
      // Scenario B: Fetch failed (anti-bot, CAPTCHA, or strict firewall). 
      // Ask OpenAI to generate synthetic/knowledge-based feed.
      console.log("Fetching failed or returned empty content. Switching to Synthetic Generation.");
      
      prompt = `
        You are an intelligent RSS Feed Generator.
        The user wants an RSS feed for the topic/URL: "${input}".
        
        I attempted to scrape the website "${targetUrl}" but was blocked by anti-bot measures or CORS policies.
        
        Please generate a *simulated* but realistic RSS feed structure based on your internal knowledge of this website or topic.
        
        If it's a specific URL, generate plausible headlines that would appear on that site today or recently.
        If it's a topic (like "${input}"), generate 5-8 realistic, recent-sounding headlines.
        
        Output strictly valid JSON.
      `;
    }

    // Add JSON Schema instruction
    prompt += `
      JSON SCHEMA:
      {
        "title": "Feed Title (e.g. 'Google News - ${input}')",
        "description": "Feed Description",
        "items": [
          {
            "title": "Article Title",
            "link": "Full URL",
            "pubDate": "UTC Date String",
            "description": "Short summary",
            "author": "Publisher Name",
            "category": "Topic"
          }
        ]
      }
    `;

    // 4. Call OpenAI API
    const completion = await openai.chat.completions.create({
      messages: [{ role: "system", content: "You are a helpful assistant that outputs JSON." }, { role: "user", content: prompt }],
      model: "gpt-4o-mini", // Cost efficient and fast
      response_format: { type: "json_object" },
      temperature: 0.2, // Low temperature for more deterministic extraction
    });

    const content = completion.choices[0].message.content;
    if (!content) throw new Error("No content returned from OpenAI");

    const parsed = JSON.parse(content);

    // 5. Build the Feed Object
    const feed: FeedData = {
      id: crypto.randomUUID(),
      originalUrl: targetUrl,
      title: parsed.title || "Generated Feed",
      description: parsed.description || `RSS Feed generated for ${input}`,
      lastBuildDate: new Date().toUTCString(),
      items: parsed.items || [],
      imageUrl: `https://picsum.photos/seed/${encodeURIComponent(parsed.title || input)}/200/200`
    };

    return feed;

  } catch (error) {
    console.error("Error generating feed with OpenAI:", error);
    throw error;
  }
};

/**
 * Converts internal FeedData object to a standard XML RSS string.
 */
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
    <generator>RSS Flow AI (OpenAI Engine)</generator>
    ${itemsXml}
  </channel>
</rss>`;