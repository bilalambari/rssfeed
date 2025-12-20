import React, { useState, useEffect } from 'react';
import { generateFeedFromUrl as generateOpenAI, convertToXml } from '../services/openaiService';
import { generateFeedFromGemini } from '../services/geminiService';
import { FeedData, AIProvider } from '../types';
import { Loader2, FileCode, ArrowRight, Save, Globe, Zap, Bot, Key, History, X, Search } from 'lucide-react';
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

  // History State
  const [history, setHistory] = useState<string[]>([]);

  // Generation State
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<string>('');
  const [generatedFeed, setGeneratedFeed] = useState<FeedData | null>(null);
  const [activeTab, setActiveTab] = useState<'xml' | 'widget'>('widget');
  const [error, setError] = useState<string | null>(null);

  // Load data from localStorage on mount
  useEffect(() => {
    const savedGemini = localStorage.getItem('gemini_api_key');
    const savedOpenAI = localStorage.getItem('openai_api_key');
    const savedHistory = localStorage.getItem('search_history');

    if (savedGemini) setGeminiKey(savedGemini);
    if (savedOpenAI) setOpenaiKey(savedOpenAI);
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        setHistory([]);
      }
    }
  }, []);

  const handleKeyChange = (key: string, type: 'gemini' | 'openai') => {
    if (type === 'gemini') {
      setGeminiKey(key);
      localStorage.setItem('gemini_api_key', key);
    } else {
      setOpenaiKey(key);
      localStorage.setItem('openai_api_key', key);
    }
  };

  const addToHistory = (item: string) => {
    const trimmedItem = item.trim();
    if (!trimmedItem) return;
    
    setHistory(prev => {
      const filtered = prev.filter(i => i.toLowerCase() !== trimmedItem.toLowerCase());
      const newHistory = [trimmedItem, ...filtered].slice(0, 8);
      localStorage.setItem('search_history', JSON.stringify(newHistory));
      return newHistory;
    });
  };

  const clearHistoryItem = (e: React.MouseEvent, item: string) => {
    e.stopPropagation();
    setHistory(prev => {
      const newHistory = prev.filter(i => i !== item);
      localStorage.setItem('search_history', JSON.stringify(newHistory));
      return newHistory;
    });
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setIsLoading(true);
    setError(null);
    setGeneratedFeed(null);
    setStatus('Preparing generation...');

    try {
      let feed: FeedData;
      
      if (provider === 'openai') {
        feed = await generateOpenAI(url, openaiKey, (s) => setStatus(s));
      } else {
        feed = await generateFeedFromGemini(url, geminiKey, (s) => setStatus(s));
      }
      
      setGeneratedFeed(feed);
      addToHistory(url);
      setStatus('Success!');
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred during generation.");
      setStatus('');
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
    <div className="space-y-8 pb-20">
      {/* Header */}
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Create New Feed</h1>
          <p className="text-slate-500">Transform topics or URLs into smart RSS feeds.</p>
        </div>
      </div>

      {/* Main Form */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <form onSubmit={handleGenerate} className="space-y-6">
          
          {/* Provider Selection */}
          <div className="flex flex-col sm:flex-row gap-4">
             <label 
               className={`flex-1 flex items-center p-4 border rounded-xl cursor-pointer transition-all ${provider === 'gemini' ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500 shadow-sm' : 'border-slate-200 hover:border-slate-300'}`}
               onClick={() => setProvider('gemini')}
             >
                <div className="bg-white p-2 rounded-full shadow-sm mr-3 text-blue-600">
                  <Zap size={20} fill="currentColor" />
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-slate-900">Google Gemini</div>
                  <div className="text-xs text-slate-500">Best for general topics & search</div>
                </div>
                <input type="radio" checked={provider === 'gemini'} readOnly className="ml-auto accent-blue-600" />
             </label>

             <label 
               className={`flex-1 flex items-center p-4 border rounded-xl cursor-pointer transition-all ${provider === 'openai' ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500 shadow-sm' : 'border-slate-200 hover:border-slate-300'}`}
               onClick={() => setProvider('openai')}
             >
                <div className="bg-white p-2 rounded-full shadow-sm mr-3 text-emerald-600">
                  <Bot size={20} />
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-slate-900">OpenAI (GPT)</div>
                  <div className="text-xs text-slate-500">Best for specific URL scraping</div>
                </div>
                <input type="radio" checked={provider === 'openai'} readOnly className="ml-auto accent-emerald-600" />
             </label>
          </div>

          {/* API Key Input */}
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
                {showKeyInput ? 'Hide Settings' : 'Configure API Key'}
              </button>
            </div>
            
            {(showKeyInput || (provider === 'gemini' && !geminiKey) || (provider === 'openai' && !openaiKey)) && (
              <div className="space-y-2">
                <input
                  type="password"
                  value={provider === 'gemini' ? geminiKey : openaiKey}
                  onChange={(e) => handleKeyChange(e.target.value, provider === 'gemini' ? 'gemini' : 'openai')}
                  placeholder={`Enter ${provider === 'gemini' ? 'Gemini' : 'OpenAI'} Key...`}
                  className="block w-full rounded-lg border-slate-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-3 bg-white"
                />
                <p className="text-[10px] text-slate-400">
                  Your key is stored locally in your browser.
                </p>
              </div>
            )}
            {!(showKeyInput || (provider === 'gemini' && !geminiKey) || (provider === 'openai' && !openaiKey)) && (
              <div className="text-xs text-emerald-600 flex items-center">
                <div className="w-2 h-2 bg-emerald-500 rounded-full mr-2"></div>
                API Key configured locally
              </div>
            )}
          </div>

          {/* Main Search Input */}
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Search className={`h-5 w-5 ${isLoading ? 'text-blue-500 animate-pulse' : 'text-slate-400'}`} />
                </div>
                <input
                  type="text"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder={provider === 'gemini' ? "e.g. 'SpaceX News' or 'Tech Trends'" : "e.g. 'https://techcrunch.com'"}
                  className="pl-12 block w-full rounded-xl border-slate-200 bg-slate-50 border focus:bg-white focus:border-blue-500 focus:ring-blue-500 sm:text-lg py-5 transition-all text-slate-900 font-medium"
                />
              </div>
              <button
                type="submit"
                disabled={isLoading || !url}
                className={`inline-flex items-center justify-center px-10 py-5 border border-transparent text-lg font-bold rounded-xl shadow-lg text-white focus:outline-none transition-all active:scale-95 disabled:opacity-50 disabled:active:scale-100 ${provider === 'gemini' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-emerald-600 hover:bg-emerald-700'}`}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="animate-spin -ml-1 mr-3 h-6 w-6" />
                    Processing...
                  </>
                ) : (
                  <>
                    Generate
                    <ArrowRight className="ml-2 h-6 w-6" />
                  </>
                )}
              </button>
            </div>

            {/* Granular Feedback Status */}
            {isLoading && status && (
              <div className="flex items-center text-sm text-blue-600 font-medium animate-pulse">
                <Loader2 size={14} className="animate-spin mr-2" />
                {status}
              </div>
            )}

            {/* History Tags */}
            {history.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <div className="flex items-center text-xs font-bold text-slate-400 uppercase tracking-widest mr-2">
                  <History size={14} className="mr-1" />
                  Recent
                </div>
                {history.map((item, idx) => (
                  <div 
                    key={idx}
                    onClick={() => setUrl(item)}
                    className="group flex items-center bg-slate-100 hover:bg-slate-200 text-slate-600 px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors border border-slate-200"
                  >
                    <span className="truncate max-w-[120px]">{item}</span>
                    <button 
                      onClick={(e) => clearHistoryItem(e, item)}
                      className="ml-2 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </form>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 rounded-xl p-5 text-red-800 animate-in fade-in slide-in-from-left-4">
           <div className="flex items-start">
             <div className="text-xl mr-3">⚠️</div>
             <div className="flex-1">
               <p className="font-bold mb-1">We hit a snag</p>
               <p className="text-sm opacity-90">{error}</p>
             </div>
             <button onClick={() => setError(null)} className="text-red-400 hover:text-red-600">
               <X size={20} />
             </button>
           </div>
        </div>
      )}

      {/* Results Section */}
      {generatedFeed && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-700">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <div className="flex items-center space-x-3 mb-1">
                <h2 className="text-2xl font-bold text-slate-900">{generatedFeed.title}</h2>
                <div className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest ${provider === 'gemini' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'}`}>
                  {provider}
                </div>
              </div>
              <p className="text-slate-500 text-sm flex items-center">
                <Globe size={14} className="mr-1.5" />
                {generatedFeed.items.length} news items extracted successfully
              </p>
            </div>
            <button
              onClick={handleSave}
              className="flex items-center space-x-2 px-6 py-3 bg-slate-900 text-white rounded-xl hover:bg-slate-800 transition-all shadow-xl hover:-translate-y-1 active:translate-y-0"
            >
              <Save size={18} />
              <span className="font-bold">Save to Dashboard</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="border-b border-slate-200 flex bg-slate-50/50">
              <button
                onClick={() => setActiveTab('widget')}
                className={`flex-1 py-4 text-sm font-bold text-center border-b-2 transition-all ${activeTab === 'widget' ? 'border-blue-500 text-blue-600 bg-white' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
              >
                Widget Preview
              </button>
              <button
                onClick={() => setActiveTab('xml')}
                className={`flex-1 py-4 text-sm font-bold text-center border-b-2 transition-all ${activeTab === 'xml' ? 'border-blue-500 text-blue-600 bg-white' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
              >
                XML Output
              </button>
            </div>

            <div className="p-6">
              {activeTab === 'widget' ? (
                <WidgetPreview feed={generatedFeed} />
              ) : (
                <div className="relative group">
                   <div className="absolute right-4 top-4 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => {
                          navigator.clipboard.writeText(convertToXml(generatedFeed));
                          setStatus('Copied to clipboard!');
                          setTimeout(() => setStatus(''), 2000);
                        }}
                        className="flex items-center space-x-2 px-3 py-1.5 bg-white/10 backdrop-blur-md text-white border border-white/20 rounded-lg text-xs font-bold hover:bg-white/20"
                      >
                        <FileCode size={14} />
                        <span>Copy XML</span>
                      </button>
                   </div>
                  <pre className="bg-slate-900 text-blue-300 p-8 rounded-2xl overflow-x-auto text-sm font-mono custom-scrollbar max-h-[600px] border border-slate-800 shadow-inner">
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

export default FeedGenerator;