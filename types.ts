
export interface RssItem {
  title: string;
  link: string;
  pubDate: string;
  description: string;
  author?: string;
  category?: string;
}

export interface FeedData {
  id: string;
  originalUrl: string; // The URL user input
  title: string;
  description: string;
  lastBuildDate: string;
  items: RssItem[];
  imageUrl?: string;
}

export interface WidgetConfig {
  theme: 'light' | 'dark';
  height: number;
  showImage: boolean;
  showDate: boolean;
  accentColor: string;
}

export type AIProvider = 'openai' | 'gemini';

export enum AppView {
  LOGIN = 'LOGIN',
  DASHBOARD = 'DASHBOARD',
  GENERATOR = 'GENERATOR',
  DETAILS = 'DETAILS'
}
