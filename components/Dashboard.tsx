import React from 'react';
import { FeedData } from '../types';
import { Trash2, ExternalLink, Calendar, Rss, ArrowRight } from 'lucide-react';

interface DashboardProps {
  feeds: FeedData[];
  onDelete: (id: string) => void;
  onViewFeed: (feed: FeedData) => void;
  onCreateNew: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ feeds, onDelete, onViewFeed, onCreateNew }) => {
  if (feeds.length === 0) {
    return (
      <div className="text-center py-20 bg-white rounded-2xl shadow-sm border border-slate-200">
        <div className="bg-blue-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
          <Rss className="w-10 h-10 text-blue-500" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">No feeds generated yet</h2>
        <p className="text-slate-500 mb-8 max-w-md mx-auto">Get started by creating your first AI-powered RSS feed from any website or topic.</p>
        <button
          onClick={onCreateNew}
          className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 transition-colors"
        >
          Create First Feed
          <ArrowRight className="ml-2 h-5 w-5" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Your Feeds</h1>
          <p className="text-slate-500">Manage and monitor your generated RSS streams.</p>
        </div>
        <button
          onClick={onCreateNew}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 transition-colors"
        >
          <Rss className="mr-2 h-4 w-4" />
          New Feed
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {feeds.map((feed) => (
          <div key={feed.id} className="group bg-white rounded-xl shadow-sm border border-slate-200 hover:border-blue-300 hover:shadow-md transition-all duration-200 flex flex-col h-full">
            <div className="p-5 flex-1">
              <div className="flex justify-between items-start mb-4">
                <div className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs font-semibold uppercase tracking-wide">
                  Active
                </div>
                <button 
                  onClick={() => onDelete(feed.id)}
                  className="text-slate-400 hover:text-red-500 transition-colors"
                  title="Delete Feed"
                >
                  <Trash2 size={18} />
                </button>
              </div>
              
              <h3 className="text-lg font-bold text-slate-900 mb-2 line-clamp-2 leading-tight">
                {feed.title}
              </h3>
              <p className="text-sm text-slate-500 mb-4 line-clamp-3">
                {feed.description}
              </p>
              
              <div className="flex items-center text-xs text-slate-400 space-x-4">
                <div className="flex items-center">
                   <Calendar size={12} className="mr-1" />
                   <span>{new Date(feed.lastBuildDate).toLocaleDateString()}</span>
                </div>
                <div>
                  {feed.items.length} Articles
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 p-4 bg-slate-50/50 rounded-b-xl flex justify-between items-center">
              <div className="text-xs text-slate-500 truncate max-w-[150px]">
                {feed.originalUrl}
              </div>
              <button 
                onClick={() => onViewFeed(feed)}
                className="text-sm font-medium text-blue-600 hover:text-blue-700 flex items-center"
              >
                View & Embed
                <ExternalLink size={14} className="ml-1" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Dashboard;