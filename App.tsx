import React, { useState, useEffect } from 'react';
import Layout from './components/Layout';
import FeedGenerator from './components/FeedGenerator';
import Dashboard from './components/Dashboard';
import { AppView, FeedData } from './types';
import { Rss, ArrowLeft } from 'lucide-react';
import WidgetPreview from './components/WidgetPreview';
import { convertToXml } from './services/openaiService';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>(AppView.DASHBOARD);
  const [feeds, setFeeds] = useState<FeedData[]>([]);
  const [selectedFeed, setSelectedFeed] = useState<FeedData | null>(null);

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
    localStorage.setItem('rss_feeds', JSON.stringify(feeds));
  }, [feeds]);

  const handleSaveFeed = (feed: FeedData) => {
    setFeeds(prev => [feed, ...prev]);
    setCurrentView(AppView.DASHBOARD);
  };

  const handleDeleteFeed = (id: string) => {
    if (window.confirm("Are you sure you want to delete this feed?")) {
      setFeeds(prev => prev.filter(f => f.id !== id));
    }
  };

  const handleViewFeed = (feed: FeedData) => {
    setSelectedFeed(feed);
    setCurrentView(AppView.DETAILS);
  };

  const renderContent = () => {
    switch (currentView) {
      case AppView.GENERATOR:
        return <FeedGenerator onSave={handleSaveFeed} />;
      
      case AppView.DETAILS:
        if (!selectedFeed) return null;
        return (
          <div className="space-y-6">
            <button 
              onClick={() => setCurrentView(AppView.DASHBOARD)}
              className="flex items-center text-sm text-slate-500 hover:text-slate-800 transition-colors"
            >
              <ArrowLeft size={16} className="mr-1" />
              Back to Dashboard
            </button>
            
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
               <div className="flex justify-between items-start mb-6">
                 <div>
                    <h1 className="text-2xl font-bold text-slate-900">{selectedFeed.title}</h1>
                    <p className="text-slate-500 mt-1">{selectedFeed.description}</p>
                 </div>
                 <div className="text-right text-xs text-slate-400">
                   ID: {selectedFeed.id.slice(0, 8)}...
                 </div>
               </div>

               <div className="grid gap-8">
                  <WidgetPreview feed={selectedFeed} />
                  
                  <div>
                    <h3 className="font-semibold text-lg mb-2 text-slate-800">Raw XML</h3>
                    <pre className="bg-slate-900 text-slate-50 p-4 rounded-xl overflow-x-auto text-xs font-mono custom-scrollbar max-h-[300px]">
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
          />
        );
    }
  };

  return (
    <Layout currentView={currentView} onNavigate={(view) => {
      setCurrentView(view);
      setSelectedFeed(null);
    }}>
      {renderContent()}
    </Layout>
  );
};

export default App;