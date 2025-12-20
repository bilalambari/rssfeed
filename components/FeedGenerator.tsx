import React, { useState, useEffect } from 'react';
import { generateFeedFromUrl as generateOpenAI, convertToXml } from '../services/openaiService';
import { generateFeedFromGemini } from '../services/geminiService';
import { FeedData, AIProvider } from '../types';
import { Loader2, FileCode, ArrowRight, Save, Globe, Zap, Bot, Key, History, X, Search, Info, AlertTriangle, RefreshCw, Settings } from 'lucide-react';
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

  // Error Guidance Logic
  const getErrorGuidance = (errorMsg: string) => {
    const lowerError = errorMsg.toLowerCase();
    
    if (lowerError.includes('api key is missing') || lowerError.includes('api key belum diatur')) {
      return {
        title: "API Key Required",
        suggestion: `Please provide your ${provider === 'gemini' ? 'Gemini' : 'OpenAI'} API Key in the settings below to continue.`,
        actionLabel: "Configure Keys",
        action: () => setShowKeyInput(true)
      };
    }
    
    if (lowerError.includes('401') || lowerError.includes('unauthorized') || lowerError.includes('invalid api key')) {
      return {
        title: "Invalid API Key",
        suggestion: "The API Key you provided seems to be invalid or expired. Check your provider's dashboard.",
        actionLabel: "Check Key",
        action: () => setShowKeyInput(true)
      };
    }

    if (lowerError.includes('429') || lowerError.includes('too many requests') || lowerError.includes('quota')) {
      return {
        title: "Quota Exceeded",
        suggestion: "You've reached your API usage limit. Please check your billing status or wait a few minutes.",
        actionLabel: "Try again later",
        action: null
      };
    }

    if (lowerError.includes('scraping failed') || lowerError.includes('fetch') || lowerError.includes('cors')) {
      return {
        title: "Content Access Blocked",
        suggestion: `The target website is blocking our scraping tools. Try using the ${provider === 'gemini' ? 'OpenAI' : 'Gemini'} provider instead, as they use different methods.`,
        actionLabel: `Switch to ${provider === 'gemini' ? 'OpenAI' : 'Gemini'}`,
        action: () => setProvider(provider === 'gemini' ? 'openai' : 'gemini')
      };
    }

    if (lowerError.includes('malformed json') || lowerError.includes('empty response')) {
      return {
        title: "AI Analysis Error",
        suggestion: "The AI was unable to parse the content correctly. This can happen with very complex sites. Try refining your input or using a direct topic instead of a URL.",
        actionLabel: "Refine Input",
        action: null
      };
    }

    return {
      title: "Something Went Wrong",
      suggestion: "An unexpected error occurred. Please verify your internet connection and try again.",
      actionLabel: "Try Again",
      action: () => handleGenerate({ preventDefault: () => {} } as any)
    };
  };

  const guidance = error ? getErrorGuidance(error) : null;

  return (
    <div className="space-y-8 pb-20">
      {/* Header */}
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2 tracking-tight">Create New Feed</h1>
          <p className="text-slate-500 font-medium">Transform topics or URLs into smart RSS feeds using advanced AI engines.</p>
        </div>
      </div>

      {/* Main Form */}
      <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-slate-200">
        <form onSubmit={handleGenerate} className="space-y-8">
          
          {/* Provider Selection */}
          <div className="flex flex-col sm:flex-row gap-5">
             <label 
               className={`flex-1 flex items-center p-5 border rounded-2xl cursor-pointer transition-all ${provider === 'gemini' ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500 shadow-sm' : 'border-slate-200 hover:border-slate-300'}`}
               onClick={() => setProvider('gemini')}
             >
                <div className="bg-white p-2.5 rounded-xl shadow-sm mr-4 text-blue-600">
                  <Zap size={22} fill="currentColor" />
                </div>
                <div className="flex-1">
                  <div className="font-bold text-slate-900">Google Gemini</div>
                  <div className="text-xs text-slate-500 font-medium">Search-first • Real-time data</div>
                </div>
                <input type="radio" checked={provider === 'gemini'} readOnly className="ml-auto w-5 h-5 accent-blue-600" />
             </label>

             <label 
               className={`flex-1 flex items-center p-5 border rounded-2xl cursor-pointer transition-all ${provider === 'openai' ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500 shadow-sm' : 'border-slate-200 hover:border-slate-300'}`}
               onClick={() => setProvider('openai')}
             >
                <div className="bg-white p-2.5 rounded-xl shadow-sm mr-4 text-emerald-600">
                  <Bot size={22} />
                </div>
                <div className="flex-1">
                  <div className="font-bold text-slate-900">OpenAI (GPT)</div>
                  <div className="text-xs text-slate-500 font-medium">Deep analysis • Precise scraping</div>
                </div>
                <input type="radio" checked={provider === 'openai'} readOnly className="ml-auto w-5 h-5 accent-emerald-600" />
             </label>
          </div>

          {/* API Key Input */}
          <div className="bg-slate-50/80 p-5 rounded-2xl border border-slate-200/60">
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-bold text-slate-700 flex items-center">
                <Key size={18} className="mr-2 text-slate-400" />
                {provider === 'gemini' ? 'Gemini API Settings' : 'OpenAI API Settings'}
              </label>
              <button 
                type="button" 
                onClick={() => setShowKeyInput(!showKeyInput)}
                className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 rounded-lg"
              >
                <Settings size={14} />
                {showKeyInput ? 'Hide Settings' : 'Update API Key'}
              </button>
            </div>
            
            {(showKeyInput || (provider === 'gemini' && !geminiKey) || (provider === 'openai' && !openaiKey)) && (
              <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
                <input
                  type="password"
                  value={provider === 'gemini' ? geminiKey : openaiKey}
                  onChange={(e) => handleKeyChange(e.target.value, provider === 'gemini' ? 'gemini' : 'openai')}
                  placeholder={`Paste your ${provider === 'gemini' ? 'Gemini' : 'OpenAI'} API Key...`}
                  className="block w-full rounded-xl border-slate-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-3.5 bg-white font-medium"
                />
                <div className="flex items-start gap-2 text-[11px] text-slate-500 bg-blue-50/50 p-2.5 rounded-lg border border-blue-100/50">
                  <Info size={14} className="text-blue-500 shrink-0 mt-0.5" />
                  <p>API keys are only stored in your browser's local storage for your convenience. They are never sent to our servers.</p>
                </div>
              </div>
            )}
            {!(showKeyInput || (provider === 'gemini' && !geminiKey) || (provider === 'openai' && !openaiKey)) && (
              <div className="text-xs text-emerald-600 font-bold flex items-center bg-emerald-50 px-3 py-2 rounded-lg border border-emerald-100">
                <div className="w-2 h-2 bg-emerald-500 rounded-full mr-2 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
                API Key for {provider.toUpperCase()} is active
              </div>
            )}
          </div>

          {/* Main Search Input */}
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative group">
                <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                  <Search className={`h-6 w-6 ${isLoading ? 'text-blue-500 animate-pulse' : 'text-slate-400'}`} />
                </div>
                <input
                  type="text"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder={provider === 'gemini' ? "Search topic (e.g. 'Space Exploration') or URL" : "e.g. 'https://techcrunch.com'"}
                  className="pl-14 pr-5 block w-full rounded-2xl border-slate-200 bg-slate-50 border focus:bg-white focus:border-blue-500 focus:ring-blue-500 sm:text-lg py-5 transition-all text-slate-900 font-bold placeholder:text-slate-400 placeholder:font-normal shadow-sm"
                />
              </div>
              <button
                type="submit"
                disabled={isLoading || !url}
                className={`inline-flex items-center justify-center px-10 py-5 border border-transparent text-lg font-black rounded-2xl shadow-xl shadow-slate-900/10 text-white focus:outline-none transition-all active:scale-95 disabled:opacity-50 disabled:active:scale-100 ${provider === 'gemini' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-emerald-600 hover:bg-emerald-700'}`}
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
              <div className="flex items-center text-sm text-blue-600 font-bold animate-pulse px-2">
                <RefreshCw size={14} className="animate-spin mr-2" />
                {status}
              </div>
            )}

            {/* History Tags */}
            {history.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-2 px-1">
                <div className="flex items-center text-[10px] font-black text-slate-400 uppercase tracking-widest mr-2">
                  <History size={14} className="mr-1.5" />
                  Recent Search
                </div>
                {history.map((item, idx) => (
                  <div 
                    key={idx}
                    onClick={() => setUrl(item)}
                    className="group flex items-center bg-white hover:bg-slate-100 text-slate-600 px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all border border-slate-200 shadow-sm hover:border-slate-300"
                  >
                    <span className="truncate max-w-[140px]">{item}</span>
                    <button 
                      onClick={(e) => clearHistoryItem(e, item)}
                      className="ml-2.5 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </form>
      </div>

      {/* Enhanced Error Display */}
      {error && guidance && (
        <div className="bg-white border-l-4 border-red-500 rounded-[2rem] p-6 shadow-xl shadow-red-900/5 animate-in fade-in slide-in-from-left-4 duration-500 border border-slate-200">
           <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
             <div className="p-4 bg-red-50 rounded-2xl text-red-600 flex-shrink-0">
                <AlertTriangle size={32} />
             </div>
             
             <div className="flex-1 space-y-1">
               <h3 className="font-black text-lg text-slate-900 leading-tight">{guidance.title}</h3>
               <p className="text-sm text-slate-600 font-medium leading-relaxed">{guidance.suggestion}</p>
               <div className="pt-2">
                 <details className="cursor-pointer group">
                   <summary className="text-[10px] font-bold text-slate-400 uppercase tracking-wider group-hover:text-slate-600 transition-colors list-none flex items-center gap-1">
                     Technical Error Details
                     <ArrowRight size={10} className="group-open:rotate-90 transition-transform" />
                   </summary>
                   <p className="text-[11px] font-mono text-red-500 mt-2 p-2 bg-red-50/50 rounded-lg break-all">{error}</p>
                 </details>
               </div>
             </div>
             
             <div className="flex gap-3 w-full md:w-auto">
               {guidance.action && (
                 <button 
                    onClick={guidance.action}
                    className="flex-1 md:flex-none inline-flex items-center justify-center px-5 py-2.5 bg-slate-900 text-white text-sm font-bold rounded-xl hover:bg-slate-800 transition-colors shadow-lg shadow-slate-900/10"
                 >
                   {guidance.actionLabel}
                 </button>
               )}
               <button 
                onClick={() => setError(null)}
                className="flex-1 md:flex-none inline-flex items-center justify-center px-5 py-2.5 bg-slate-100 text-slate-600 text-sm font-bold rounded-xl hover:bg-slate-200 transition-colors border border-slate-200"
               >
                 Dismiss
               </button>
             </div>
           </div>
        </div>
      )}

      {/* Results Section */}
      {generatedFeed && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-700">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 px-2">
            <div>
              <div className="flex items-center space-x-3 mb-1.5">
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">{generatedFeed.title}</h2>
                <div className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest ${provider === 'gemini' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'}`}>
                  {provider} engine
                </div>
              </div>
              <p className="text-slate-500 text-sm font-medium flex items-center">
                <Globe size={14} className="mr-2 text-slate-400" />
                {generatedFeed.items.length} news items extracted successfully
              </p>
            </div>
            <button
              onClick={handleSave}
              className="flex items-center space-x-2 px-8 py-3.5 bg-slate-900 text-white rounded-2xl hover:bg-slate-800 transition-all shadow-xl hover:-translate-y-1 active:translate-y-0 active:scale-95 font-bold"
            >
              <Save size={20} />
              <span>Save to Dashboard</span>
            </button>
          </div>

          <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200 overflow-hidden">
            <div className="border-b border-slate-200 flex bg-slate-50/50 p-2">
              <button
                onClick={() => setActiveTab('widget')}
                className={`flex-1 py-4 text-sm font-black rounded-2xl transition-all ${activeTab === 'widget' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
              >
                Widget Preview
              </button>
              <button
                onClick={() => setActiveTab('xml')}
                className={`flex-1 py-4 text-sm font-black rounded-2xl transition-all ${activeTab === 'xml' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
              >
                XML Output
              </button>
            </div>

            <div className="p-8">
              {activeTab === 'widget' ? (
                <WidgetPreview feed={generatedFeed} />
              ) : (
                <div className="relative group">
                   <div className="absolute right-6 top-6 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => {
                          navigator.clipboard.writeText(convertToXml(generatedFeed));
                          setStatus('Copied to clipboard!');
                          setTimeout(() => setStatus(''), 2000);
                        }}
                        className="flex items-center space-x-2 px-4 py-2.5 bg-slate-800 text-white rounded-xl text-xs font-bold hover:bg-slate-700 shadow-xl border border-slate-700"
                      >
                        <FileCode size={16} />
                        <span>Copy XML</span>
                      </button>
                   </div>
                  <pre className="bg-slate-900 text-blue-300 p-10 rounded-[2rem] overflow-x-auto text-sm font-mono custom-scrollbar max-h-[600px] border border-slate-800 shadow-inner">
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