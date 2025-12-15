import React, { useState, useEffect } from 'react';
import { FeedData, WidgetConfig } from '../types';
import { Copy, Check } from 'lucide-react';

interface WidgetPreviewProps {
  feed: FeedData;
}

const WidgetPreview: React.FC<WidgetPreviewProps> = ({ feed }) => {
  const [config, setConfig] = useState<WidgetConfig>({
    theme: 'light',
    height: 400,
    showImage: true,
    showDate: true,
    accentColor: '#2563eb'
  });

  const [copied, setCopied] = useState(false);

  const handleCopyCode = () => {
    const code = `<iframe src="https://rssflow.app/embed/${feed.id}" width="100%" height="${config.height}" frameborder="0"></iframe>`;
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* Configuration Panel */}
      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-slate-800 mb-4">Widget Customization</h3>
          <p className="text-sm text-slate-500 mb-6">Customize how the feed appears on your website.</p>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Theme</label>
              <div className="flex space-x-4">
                <button
                  onClick={() => setConfig({ ...config, theme: 'light' })}
                  className={`px-4 py-2 rounded-md border text-sm ${config.theme === 'light' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-600'}`}
                >
                  Light
                </button>
                <button
                  onClick={() => setConfig({ ...config, theme: 'dark' })}
                  className={`px-4 py-2 rounded-md border text-sm ${config.theme === 'dark' ? 'border-blue-500 bg-slate-800 text-white' : 'border-slate-200 text-slate-600'}`}
                >
                  Dark
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Height (px)</label>
              <input 
                type="range" 
                min="300" 
                max="800" 
                value={config.height} 
                onChange={(e) => setConfig({...config, height: parseInt(e.target.value)})}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
              />
              <div className="text-xs text-slate-500 mt-1 text-right">{config.height}px</div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Accent Color</label>
              <input 
                type="color" 
                value={config.accentColor}
                onChange={(e) => setConfig({...config, accentColor: e.target.value})}
                className="h-10 w-full rounded border border-slate-200 cursor-pointer"
              />
            </div>

            <div className="flex items-center space-x-4">
              <label className="flex items-center space-x-2 text-sm text-slate-700">
                <input 
                  type="checkbox" 
                  checked={config.showImage}
                  onChange={(e) => setConfig({...config, showImage: e.target.checked})}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Show Images</span>
              </label>
              <label className="flex items-center space-x-2 text-sm text-slate-700">
                <input 
                  type="checkbox" 
                  checked={config.showDate}
                  onChange={(e) => setConfig({...config, showDate: e.target.checked})}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Show Dates</span>
              </label>
            </div>
          </div>
        </div>

        <div className="bg-slate-900 rounded-lg p-4">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-mono text-slate-400">Embed Code</span>
            <button 
              onClick={handleCopyCode}
              className="text-xs flex items-center space-x-1 text-blue-400 hover:text-blue-300 transition-colors"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <code className="block font-mono text-xs text-green-400 break-all">
            &lt;iframe src="https://rssflow.app/embed/{feed.id}" width="100%" height="{config.height}" frameborder="0"&gt;&lt;/iframe&gt;
          </code>
        </div>
      </div>

      {/* Live Preview */}
      <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm bg-white">
        <div className="bg-slate-100 px-4 py-2 border-b border-slate-200 flex items-center space-x-2">
          <div className="w-2 h-2 rounded-full bg-red-400"></div>
          <div className="w-2 h-2 rounded-full bg-yellow-400"></div>
          <div className="w-2 h-2 rounded-full bg-green-400"></div>
          <span className="ml-2 text-xs text-slate-500">Live Preview</span>
        </div>
        
        <div 
          className={`p-6 overflow-y-auto custom-scrollbar transition-colors duration-300 ${config.theme === 'dark' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}`}
          style={{ height: `${config.height}px` }}
        >
          <h2 className="font-bold text-xl mb-4" style={{ color: config.accentColor }}>{feed.title}</h2>
          <div className="space-y-6">
            {feed.items.map((item, idx) => (
              <div key={idx} className={`pb-4 border-b ${config.theme === 'dark' ? 'border-slate-800' : 'border-slate-100'} last:border-0`}>
                <a href="#" className="hover:underline block group">
                  <h3 className={`font-semibold text-base mb-1 group-hover:text-[${config.accentColor}]`}>{item.title}</h3>
                </a>
                {config.showDate && (
                  <p className={`text-xs mb-2 ${config.theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>
                    {new Date(item.pubDate).toLocaleDateString()}
                  </p>
                )}
                <p className={`text-sm leading-relaxed ${config.theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                  {item.description}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-4 text-center">
             <span className="text-[10px] text-slate-400 uppercase tracking-widest">Powered by RSS Flow</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WidgetPreview;