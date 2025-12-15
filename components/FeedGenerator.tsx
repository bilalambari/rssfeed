import React, { useState, useEffect } from 'react';
import { generateFeedFromUrl as generateOpenAI, convertToXml } from '../services/openaiService';
import { generateFeedFromGemini } from '../services/geminiService';
import { FeedData, AIProvider } from '../types';
import { Loader2, FileCode, ArrowRight, Save, Globe, Zap, Bot, Key } from 'lucide-react';
import WidgetPreview from './WidgetPreview';

interface FeedGeneratorProps {
  onSave: (feed: FeedData) => void;
}

const FeedGenerator: React.FC<FeedGeneratorProps> = ({ onSave }) => {
  const [url, setUrl] = useState('');
  const [provider, setProvider] = useState<AIProvider>('gemini');
  
  // API Key State
  const [geminiKey, setGeminiKey] = useState('');
  const [openaiKey, setOpenaiKey] = useState('');
  const [showKeyInput, setShowKeyInput] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [generatedFeed, setGeneratedFeed] = useState<FeedData | null>(null);
  const [activeTab, setActiveTab] = useState<'xml' | 'widget'>('widget');
  const [error, setError] = useState<string | null>(null);

  // Load keys from localStorage on mount
  useEffect(() => {
    const savedGemini = localStorage.getItem('gemini_api_key');
    const savedOpenAI = localStorage.getItem('openai_api_key');
    if (savedGemini) setGeminiKey(savedGemini);
    if (savedOpenAI) setOpenaiKey(savedOpenAI);
  }, []);

  // Save keys to localStorage when changed
  const handleKeyChange = (key: string, type: 'gemini' | 'openai') => {
    if (type === 'gemini') {
      setGeminiKey(key);
      localStorage.setItem('gemini_api_key', key);
    } else {
      setOpenaiKey(key);
      localStorage.setItem('openai_api_key', key);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setIsLoading(true);
    setError(null);
    setGeneratedFeed(null);

    try {
      let feed: FeedData;
      
      if (provider === 'openai') {
        if (!openaiKey && !process.env.API_KEY) {
           // Optional: Warn if no key provided, but service might have default
        }
        feed = await generateOpenAI(url, openaiKey);
      } else {
        feed = await generateFeedFromGemini(url, geminiKey);
      }
      
      setGeneratedFeed(feed);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = () => {
    if (generatedFeed) {
      onSave(generatedFeed);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Create New Feed</h1>
        <p className="text-slate-500">Transform any website URL or topic into a structured RSS feed using AI.</p>
      </div>

      {/* Input Section */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <form onSubmit={handleGenerate} className="space-y-6">
          
          {/* Provider Selection */}
          <div className="flex flex-col sm:flex-row gap-4">
             <label 
               className={`flex-1 flex items-center p-4 border rounded-xl cursor-pointer transition-all ${provider === 'gemini' ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500' : 'border-slate-200 hover:border-slate-300'}`}
               onClick={() => setProvider('gemini')}
             >
                <div className="bg-white p-2 rounded-full shadow-sm mr-3 text-blue-600">
                  <Zap size={20} fill="currentColor" />
                </div>
                <div>
                  <div className="font-semibold text-slate-900">Google Gemini</div>
                  <div className="text-xs text-slate-500">Free Tier Friendly • Live Search Data</div>
                </div>
                <input 
                  type="radio" 
                  name="provider" 
                  checked={provider === 'gemini'} 
                  onChange={() => setProvider('gemini')} 
                  className="ml-auto accent-blue-600"
                />
             </label>

             <label 
               className={`flex-1 flex items-center p-4 border rounded-xl cursor-pointer transition-all ${provider === 'openai' ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500' : 'border-slate-200 hover:border-slate-300'}`}
               onClick={() => setProvider('openai')}
             >
                <div className="bg-white p-2 rounded-full shadow-sm mr-3 text-emerald-600">
                  <Bot size={20} />
                </div>
                <div>
                  <div className="font-semibold text-slate-900">OpenAI (GPT)</div>
                  <div className="text-xs text-slate-500">Advanced Analysis • Web Scraping</div>
                </div>
                <input 
                  type="radio" 
                  name="provider" 
                  checked={provider === 'openai'} 
                  onChange={() => setProvider('openai')} 
                  className="ml-auto accent-emerald-600"
                />
             </label>
          </div>

          {/* API Key Input (Conditional) */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-semibold text-slate-700 flex items-center">
                <Key size={16} className="mr-2 text-slate-500" />
                {provider === 'gemini' ? 'Gemini API Key' : 'OpenAI API Key'}
              </label>
              <button 
                type="button" 
                onClick={() => setShowKeyInput(!showKeyInput)}
                className="text-xs text-blue-600 hover:underline"
              >
                {showKeyInput ? 'Hide Key' : 'Show/Edit Key'}
              </button>
            </div>
            
            {(showKeyInput || (!geminiKey && provider === 'gemini') || (!openaiKey && provider === 'openai')) ? (
              <div className="space-y-2">
                <input
                  type="password"
                  value={provider === 'gemini' ? geminiKey : openaiKey}
                  onChange={(e) => handleKeyChange(e.target.value, provider === 'gemini' ? 'gemini' : 'openai')}
                  placeholder={`Paste your ${provider === 'gemini' ? 'Gemini' : 'OpenAI'} API Key here starting with ${provider === 'gemini' ? 'AI...' : 'sk-...'}`}
                  className="block w-full rounded-lg border-slate-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2.5"
                />
                <p className="text-[10px] text-slate-500">
                  <span className="font-semibold text-amber-600">Note:</span> Your key is stored locally in your browser for convenience. We do not save it on any server.
                </p>
              </div>
            ) : (
              <div className="flex items-center text-sm text-emerald-600 bg-emerald-50 border border-emerald-100 px-3 py-2 rounded-lg">
                <div className="w-2 h-2 bg-emerald-500 rounded-full mr-2"></div>
                API Key configured
              </div>
            )}
          </div>

          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Globe className="h-5 w-5 text-slate-500" />
              </div>
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder={provider === 'gemini' ? "Enter topic (e.g., 'Climate Change') or URL" : "Paste URL to scrape or topic"}
                className="pl-10 block w-full rounded-xl border-slate-200 bg-slate-50 border focus:bg-white focus:border-blue-500 focus:ring-blue-500 sm:text-sm py-4 transition-all text-slate-900 placeholder:text-slate-400 font-medium"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading || !url}
              className={`inline-flex items-center justify-center px-8 py-4 border border-transparent text-base font-medium rounded-xl shadow-sm text-white focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all ${provider === 'gemini' ? 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500' : 'bg-emerald-600 hover:bg-emerald-700 focus:ring-emerald-500'}`}
            >
              {isLoading ? (
                <>
                  <Loader2 className="animate-spin -ml-1 mr-2 h-5 w-5" />
                  Generating...
                </>
              ) : (
                <>
                  Generate Feed
                  <ArrowRight className="ml-2 h-5 w-5" />
                </>
              )}
            </button>
          </div>
        </form>
        <div className="mt-4 flex flex-wrap gap-2 text-sm text-slate-500">
          <span className="font-medium text-slate-700">Try:</span>
          <button onClick={() => setUrl('https://news.google.com/search?q=minimalist%20bedroom&hl=en-US&gl=US&ceid=US%3Aen')} className="px-3 py-1 bg-slate-100 rounded-full hover:bg-slate-200 transition-colors text-slate-600 font-medium border border-slate-200">Minimalist Bedroom</button>
          <button onClick={() => setUrl('Artificial Intelligence Trends')} className="px-3 py-1 bg-slate-100 rounded-full hover:bg-slate-200 transition-colors text-slate-600 border border-slate-200">AI Trends</button>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 flex items-start">
           <div className="mr-3 mt-0.5">⚠️</div>
           <div>
             <p className="font-bold">Generation Failed</p>
             <p className="text-sm mt-1">{error}</p>
             <p className="text-xs mt-2 opacity-75">Tip: Check if your API Key is correct.</p>
           </div>
        </div>
      )}

      {/* Results Section */}
      {generatedFeed && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-xl font-bold text-slate-900">{generatedFeed.title}</h2>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${provider === 'gemini' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'}`}>
                  {provider}
                </span>
              </div>
              <p className="text-slate-500 text-sm">{generatedFeed.items.length} items found • Updated just now</p>
            </div>
            <button
              onClick={handleSave}
              className="flex items-center space-x-2 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors shadow-sm"
            >
              <Save size={18} />
              <span>Save to Dashboard</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="border-b border-slate-200 flex">
              <button
                onClick={() => setActiveTab('widget')}
                className={`flex-1 py-4 text-sm font-medium text-center border-b-2 transition-colors ${activeTab === 'widget' ? 'border-blue-500 text-blue-600 bg-blue-50/50' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
              >
                <div className="flex items-center justify-center space-x-2">
                  <LayoutGeneratorIcon />
                  <span>Widget Preview</span>
                </div>
              </button>
              <button
                onClick={() => setActiveTab('xml')}
                className={`flex-1 py-4 text-sm font-medium text-center border-b-2 transition-colors ${activeTab === 'xml' ? 'border-blue-500 text-blue-600 bg-blue-50/50' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
              >
                <div className="flex items-center justify-center space-x-2">
                  <FileCode size={18} />
                  <span>XML Output</span>
                </div>
              </button>
            </div>

            <div className="p-6">
              {activeTab === 'widget' ? (
                <WidgetPreview feed={generatedFeed} />
              ) : (
                <div className="relative">
                   <div className="absolute right-4 top-4">
                      <button 
                        onClick={() => navigator.clipboard.writeText(convertToXml(generatedFeed))}
                        className="p-2 bg-slate-800 text-slate-300 rounded hover:bg-slate-700 transition-colors"
                        title="Copy XML"
                      >
                        <CopyIcon />
                      </button>
                   </div>
                  <pre className="bg-slate-900 text-slate-50 p-6 rounded-xl overflow-x-auto text-sm font-mono custom-scrollbar max-h-[500px]">
                    {convertToXml(generatedFeed)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Simple icons for local usage
const LayoutGeneratorIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
    <line x1="3" y1="9" x2="21" y2="9"></line>
    <line x1="9" y1="21" x2="9" y2="9"></line>
  </svg>
);

const CopyIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
  </svg>
);

export default FeedGenerator;