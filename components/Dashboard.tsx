
import React, { useState, useEffect, useCallback } from 'react';
import { FeedData } from '../types';
import { Trash2, ExternalLink, Calendar, Rss, ArrowRight, RefreshCw, Clock, CheckCircle2, AlertCircle } from 'lucide-react';

interface DashboardProps {
  feeds: FeedData[];
  onDelete: (id: string) => void;
  onViewFeed: (feed: FeedData) => void;
  onCreateNew: () => void;
  onRefreshFeed: (feed: FeedData) => Promise<void>;
}

const Dashboard: React.FC<DashboardProps> = ({ feeds, onDelete, onViewFeed, onCreateNew, onRefreshFeed }) => {
  const [refreshingIds, setRefreshingIds] = useState<Set<string>>(new Set());
  const [lastSync, setLastSync] = useState<Date>(new Date());
  const [nextSyncIn, setNextSyncIn] = useState<number>(300); // 5 minutes in seconds

  const handleManualRefresh = async (feed: FeedData) => {
    if (refreshingIds.has(feed.id)) return;
    
    setRefreshingIds(prev => new Set(prev).add(feed.id));
    try {
      await onRefreshFeed(feed);
    } catch (err) {
      console.error("Manual refresh failed", err);
    } finally {
      setRefreshingIds(prev => {
        const next = new Set(prev);
        next.delete(feed.id);
        return next;
      });
    }
  };

  const refreshAllFeeds = useCallback(async () => {
    if (feeds.length === 0) return;
    
    const idsToRefresh = feeds.map(f => f.id);
    setRefreshingIds(prev => new Set([...Array.from(prev), ...idsToRefresh]));
    
    // Refresh sequentially to avoid rate limits
    for (const feed of feeds) {
      try {
        await onRefreshFeed(feed);
      } catch (err) {
        console.error(`Auto-refresh failed for ${feed.title}`, err);
      } finally {
        setRefreshingIds(prev => {
          const next = new Set(prev);
          next.delete(feed.id);
          return next;
        });
      }
    }
    setLastSync(new Date());
    setNextSyncIn(300);
  }, [feeds, onRefreshFeed]);

  // Auto-refresh Timer Logic
  useEffect(() => {
    if (feeds.length === 0) return;

    const timer = setInterval(() => {
      setNextSyncIn(prev => {
        if (prev <= 1) {
          refreshAllFeeds();
          return 300;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [feeds.length, refreshAllFeeds]);

  if (feeds.length === 0) {
    return (
      <div className="text-center py-24 bg-white rounded-[2.5rem] shadow-sm border border-slate-200 animate-in fade-in zoom-in duration-500">
        <div className="bg-blue-50 w-24 h-24 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-inner">
          <Rss className="w-12 h-12 text-blue-500" />
        </div>
        <h2 className="text-3xl font-black text-slate-900 mb-3 tracking-tight">No feeds generated yet</h2>
        <p className="text-slate-500 mb-10 max-w-sm mx-auto font-medium">Empower your content strategy by creating your first AI-powered RSS stream today.</p>
        <button
          onClick={onCreateNew}
          className="inline-flex items-center px-8 py-4 border border-transparent text-lg font-bold rounded-2xl text-white bg-slate-900 hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10 active:scale-95"
        >
          Create First Feed
          <ArrowRight className="ml-2 h-5 w-5" />
        </button>
      </div>
    );
  }

  const formatCountdown = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="space-y-8 pb-20">
      {/* Dashboard Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">Your Dashboard</h1>
            <div className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center shadow-sm">
              <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full mr-2 animate-pulse"></div>
              Live Sync
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-slate-500">
            <div className="flex items-center">
              <Clock size={14} className="mr-2" />
              Next Auto-Refresh in <span className="text-blue-600 font-bold ml-1.5">{formatCountdown(nextSyncIn)}</span>
            </div>
            <div className="flex items-center">
              <CheckCircle2 size={14} className="mr-2 text-emerald-500" />
              Last sync: {lastSync.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto">
          <button
            onClick={refreshAllFeeds}
            disabled={refreshingIds.size > 0}
            className="flex-1 md:flex-none inline-flex items-center justify-center px-5 py-3 border border-slate-200 text-sm font-bold rounded-xl text-slate-700 bg-white hover:bg-slate-50 transition-all shadow-sm disabled:opacity-50"
          >
            <RefreshCw size={16} className={`mr-2 ${refreshingIds.size > 0 ? 'animate-spin' : ''}`} />
            Refresh All
          </button>
          <button
            onClick={onCreateNew}
            className="flex-1 md:flex-none inline-flex items-center justify-center px-6 py-3 border border-transparent text-sm font-bold rounded-xl text-white bg-blue-600 hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 shadow-blue-600/20 active:scale-95"
          >
            <PlusCircle className="mr-2 h-4 w-4" />
            New Feed
          </button>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {[
          { label: 'Total Feeds', value: feeds.length, icon: Rss, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Total Articles', value: feeds.reduce((acc, f) => acc + f.items.length, 0), icon: Calendar, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Sync Status', value: 'Healthy', icon: CheckCircle2, color: 'text-purple-600', bg: 'bg-purple-50' },
        ].map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-4">
             <div className={`${stat.bg} ${stat.color} p-3 rounded-2xl`}>
                <stat.icon size={24} />
             </div>
             <div>
                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{stat.label}</div>
                <div className="text-xl font-black text-slate-900">{stat.value}</div>
             </div>
          </div>
        ))}
      </div>

      {/* Feed Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {feeds.map((feed) => {
          const isRefreshing = refreshingIds.has(feed.id);
          
          return (
            <div 
              key={feed.id} 
              className="group bg-white rounded-[2rem] shadow-sm border border-slate-200 hover:border-blue-300 hover:shadow-xl hover:shadow-blue-900/5 transition-all duration-500 flex flex-col h-full overflow-hidden"
            >
              <div className="p-7 flex-1 relative">
                {isRefreshing && (
                  <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] z-10 flex flex-col items-center justify-center animate-in fade-in duration-300">
                    <RefreshCw size={32} className="text-blue-600 animate-spin mb-2" />
                    <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Refreshing...</span>
                  </div>
                )}

                <div className="flex justify-between items-start mb-5">
                  <div className="bg-slate-100 text-slate-600 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border border-slate-200">
                    {feed.items.length} Items
                  </div>
                  <div className="flex items-center gap-1">
                    <button 
                      onClick={() => handleManualRefresh(feed)}
                      className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all"
                      title="Refresh Feed"
                    >
                      <RefreshCw size={18} />
                    </button>
                    <button 
                      onClick={() => onDelete(feed.id)}
                      className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                      title="Delete Feed"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
                
                <h3 className="text-xl font-black text-slate-900 mb-3 line-clamp-2 leading-tight tracking-tight">
                  {feed.title}
                </h3>
                <p className="text-sm text-slate-500 mb-6 line-clamp-3 font-medium leading-relaxed">
                  {feed.description}
                </p>
                
                <div className="flex items-center text-[11px] font-bold text-slate-400 space-x-4 mt-auto">
                  <div className="flex items-center">
                    <Calendar size={12} className="mr-1.5" />
                    <span>Updated {new Date(feed.lastBuildDate).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 p-5 bg-slate-50/40 flex justify-between items-center group-hover:bg-slate-50 transition-colors">
                <div className="text-[11px] font-mono text-slate-400 truncate max-w-[120px]" title={feed.originalUrl}>
                  {feed.originalUrl.replace(/^https?:\/\//, '')}
                </div>
                <button 
                  onClick={() => onViewFeed(feed)}
                  className="text-xs font-black text-blue-600 hover:text-blue-700 flex items-center bg-white px-4 py-2 rounded-xl shadow-sm border border-slate-200 transition-all hover:scale-105"
                >
                  View & Embed
                  <ExternalLink size={14} className="ml-1.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// Import necessary icons locally if not in scope (for development robustness)
import { PlusCircle } from 'lucide-react';

export default Dashboard;
