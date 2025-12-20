
import React, { useState } from 'react';
import { Rss, LayoutDashboard, PlusCircle, Menu, X, Settings, ExternalLink, LogOut } from 'lucide-react';
import { AppView } from '../types';

interface LayoutProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ currentView, onNavigate, onLogout, children }) => {
  const [isSidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { id: AppView.DASHBOARD, label: 'Dashboard', icon: LayoutDashboard },
    { id: AppView.GENERATOR, label: 'New Feed', icon: PlusCircle },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row font-sans">
      {/* Mobile Header */}
      <div className="md:hidden bg-white border-b border-slate-200 p-4 flex justify-between items-center sticky top-0 z-20">
        <div className="flex items-center space-x-2 text-blue-600">
          <Rss size={24} />
          <span className="font-bold text-lg">RSS Flow</span>
        </div>
        <button onClick={() => setSidebarOpen(!isSidebarOpen)} className="p-1 hover:bg-slate-100 rounded-lg">
          {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-30 w-72 bg-white border-r border-slate-200 transform transition-transform duration-300 ease-in-out
        md:relative md:translate-x-0
        ${isSidebarOpen ? 'translate-x-0 shadow-2xl shadow-blue-900/20' : '-translate-x-full'}
      `}>
        <div className="h-full flex flex-col">
          <div className="p-8 hidden md:flex items-center space-x-3 text-blue-600">
            <div className="bg-blue-600 text-white p-2 rounded-xl shadow-lg shadow-blue-500/30">
              <Rss size={24} />
            </div>
            <span className="font-black text-2xl tracking-tight text-slate-900">RSS Flow</span>
          </div>

          <div className="px-4 py-2">
            <div className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] mb-4 ml-4">Main Navigation</div>
            <nav className="space-y-1.5">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    onNavigate(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center space-x-3 px-4 py-3.5 rounded-2xl transition-all duration-200 text-sm font-bold
                    ${currentView === item.id 
                      ? 'bg-slate-900 text-white shadow-lg shadow-slate-900/10 scale-[1.02]' 
                      : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}
                  `}
                >
                  <item.icon size={20} className={currentView === item.id ? 'text-blue-400' : ''} />
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>
          </div>

          <div className="mt-auto p-4 space-y-4">
            <div className="bg-blue-50/50 rounded-2xl p-5 border border-blue-100/50">
              <p className="font-bold text-sm text-blue-900 mb-1">Butuh Bantuan?</p>
              <p className="text-xs text-blue-700/70 mb-3 leading-relaxed">Pelajari cara mengintegrasikan widget ke situs Anda.</p>
              <button className="flex items-center space-x-2 text-blue-600 font-bold text-xs hover:underline">
                <span>Buka Dokumentasi</span>
                <ExternalLink size={12} />
              </button>
            </div>

            <button 
              onClick={onLogout}
              className="w-full flex items-center space-x-3 px-4 py-3.5 rounded-2xl text-slate-500 hover:bg-red-50 hover:text-red-600 transition-all duration-200 text-sm font-bold border border-transparent hover:border-red-100"
            >
              <LogOut size={20} />
              <span>Keluar Sesi</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-12 overflow-y-auto bg-[#FBFDFF]">
        <div className="max-w-5xl mx-auto animate-in fade-in duration-700">
          {children}
        </div>
      </main>

      {/* Overlay for mobile sidebar */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-20 md:hidden animate-in fade-in"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
};

export default Layout;
