
import React, { useState, useEffect, useCallback } from 'react';
import Layout from './components/Layout';
import FeedGenerator from './components/FeedGenerator';
import Dashboard from './components/Dashboard';
import Login from './components/Login';
import { AppView, FeedData } from './types';
import { Rss, ArrowLeft } from 'lucide-react';
import WidgetPreview from './components/WidgetPreview';
import { convertToXml, generateFeedFromUrl as generateOpenAI } from './services/openaiService';
import { generateFeedFromGemini } from './services/geminiService';

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [currentView, setCurrentView] = useState<AppView>(AppView.DASHBOARD);
  const [feeds, setFeeds] = useState<FeedData[]>([]);
  const [selectedFeed, setSelectedFeed] = useState<FeedData | null>(null);

  // Check auth on mount
  useEffect(() => {
    const auth = localStorage.getItem('rssflow_auth');
    if (auth === 'true') {
      setIsAuthenticated(true);
    }
  }, []);

  // Load feeds from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('rss_feeds');
    if (saved) {
      try {
        setFeeds(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse saved feeds", e);
      }
    }
  }, []);

  // Save feeds to localStorage whenever they change
  useEffect(() => {
    if (feeds.length > 0) {
      localStorage.setItem('rss_feeds', JSON.stringify(feeds));
    }
  }, [feeds]);

  const handleSaveFeed = (feed: FeedData) => {
    setFeeds(prev => {
      // Avoid duplicate feeds with same original URL if possible, or just add
      const exists = prev.find(f => f.id === feed.id);
      if (exists) return prev;
      return [feed, ...prev];
    });
    setCurrentView(AppView.DASHBOARD);
  };

  const handleDeleteFeed = (id: string) => {
    if (window.confirm("Apakah Anda yakin ingin menghapus feed ini?")) {
      const updatedFeeds = feeds.filter(f => f.id !== id);
      setFeeds(updatedFeeds);
      localStorage.setItem('rss_feeds', JSON.stringify(updatedFeeds));
    }
  };

  const handleViewFeed = (feed: FeedData) => {
    setSelectedFeed(feed);
    setCurrentView(AppView.DETAILS);
  };

  const handleRefreshFeed = useCallback(async (oldFeed: FeedData) => {
    const geminiKey = localStorage.getItem('gemini_api_key') || "";
    const openaiKey = localStorage.getItem('openai_api_key') || "";

    try {
      let updatedFeed: FeedData;
      
      // Heuristic to decide which provider to use for refresh if not stored
      // Default to Gemini as it's typically faster for search-based refreshes
      // In a real app, we'd store the provider in the feed metadata
      const useOpenAI = openaiKey && !geminiKey; 

      if (useOpenAI) {
        updatedFeed = await generateOpenAI(oldFeed.originalUrl, openaiKey);
      } else {
        updatedFeed = await generateFeedFromGemini(oldFeed.originalUrl, geminiKey);
      }

      // Maintain ID and other metadata
      const finalized = {
        ...updatedFeed,
        id: oldFeed.id, // Keep the same ID
        title: oldFeed.title, // User might prefer their title if we allowed editing
      };

      setFeeds(prev => prev.map(f => f.id === oldFeed.id ? finalized : f));
    } catch (err) {
      console.error(`Refresh failed for ${oldFeed.id}:`, err);
      throw err;
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('rssflow_auth');
    setIsAuthenticated(false);
    setCurrentView(AppView.DASHBOARD); // Reset view for next login
  };

  if (!isAuthenticated) {
    return <Login onLogin={setIsAuthenticated} />;
  }

  const renderContent = () => {
    switch (currentView) {
      case AppView.GENERATOR:
        return <FeedGenerator onSave={handleSaveFeed} />;
      
      case AppView.DETAILS:
        if (!selectedFeed) return null;
        return (
          <div className="space-y-8 pb-10">
            <button 
              onClick={() => setCurrentView(AppView.DASHBOARD)}
              className="group inline-flex items-center px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-500 hover:text-slate-900 hover:border-slate-300 transition-all shadow-sm"
            >
              <ArrowLeft size={16} className="mr-2 group-hover:-translate-x-1 transition-transform" />
              Kembali ke Dashboard
            </button>
            
            <div className="bg-white p-8 md:p-10 rounded-[2.5rem] border border-slate-200 shadow-xl shadow-slate-200/40">
               <div className="flex flex-col md:flex-row justify-between items-start mb-10 gap-4">
                 <div>
                    <h1 className="text-3xl font-black text-slate-900 tracking-tight">{selectedFeed.title}</h1>
                    <p className="text-slate-500 mt-2 font-medium max-w-2xl">{selectedFeed.description}</p>
                 </div>
                 <div className="px-4 py-2 bg-slate-50 rounded-full border border-slate-100 font-mono text-[10px] text-slate-400">
                   FEED_ID: {selectedFeed.id.slice(0, 12)}
                 </div>
               </div>

               <div className="grid gap-12">
                  <WidgetPreview feed={selectedFeed} />
                  
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-black text-xl text-slate-900 tracking-tight">Struktur Raw XML</h3>
                      <button 
                        onClick={() => {
                          navigator.clipboard.writeText(convertToXml(selectedFeed));
                          alert("XML disalin ke clipboard!");
                        }}
                        className="text-xs font-bold text-blue-600 hover:underline"
                      >
                        Salin XML Cepat
                      </button>
                    </div>
                    <pre className="bg-slate-900 text-blue-300 p-8 rounded-3xl overflow-x-auto text-xs font-mono custom-scrollbar max-h-[400px] border border-slate-800 shadow-inner">
                      {convertToXml(selectedFeed)}
                    </pre>
                  </div>
               </div>
            </div>
          </div>
        );

      case AppView.DASHBOARD:
      default:
        return (
          <Dashboard 
            feeds={feeds} 
            onDelete={handleDeleteFeed} 
            onViewFeed={handleViewFeed}
            onCreateNew={() => setCurrentView(AppView.GENERATOR)}
            onRefreshFeed={handleRefreshFeed}
          />
        );
    }
  };

  return (
    <Layout 
      currentView={currentView} 
      onNavigate={(view) => {
        setCurrentView(view);
        setSelectedFeed(null);
      }}
      onLogout={handleLogout}
    >
      {renderContent()}
    </Layout>
  );
};

export default App;
