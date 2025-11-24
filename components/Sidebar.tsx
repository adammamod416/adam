import React from 'react';
import { AppView } from '../types';
import { Sparkles, Image, Video, Mic, MessageSquareText, Search } from 'lucide-react';

interface SidebarProps {
  currentView: AppView;
  onChangeView: (view: AppView) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, onChangeView }) => {
  const menuItems = [
    { id: AppView.SMART_CHAT, label: 'المحادثة الذكية', icon: Search, color: 'text-sky-400' },
    { id: AppView.IMAGE_EDITOR, label: 'استوديو الصور', icon: Image, color: 'text-purple-400' },
    { id: AppView.VIDEO_CREATOR, label: 'صانع الفيديو', icon: Video, color: 'text-pink-400' },
    { id: AppView.LIVE_VOICE, label: 'محادثة صوتية', icon: Mic, color: 'text-emerald-400' },
    { id: AppView.TEXT_TO_SPEECH, label: 'قارئ النصوص', icon: MessageSquareText, color: 'text-orange-400' },
  ];

  return (
    <div className="w-20 lg:w-64 bg-slate-900 border-l border-slate-800 flex flex-col items-center lg:items-stretch py-6 shrink-0 z-20">
      <div className="mb-8 flex items-center justify-center gap-3 px-4">
        <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/30">
          <Sparkles className="text-white w-6 h-6" />
        </div>
        <h1 className="hidden lg:block text-xl font-bold text-white tracking-wider">Al-Mubdi'</h1>
      </div>

      <nav className="flex-1 space-y-2 px-3">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onChangeView(item.id)}
            className={`w-full flex items-center gap-4 p-3 rounded-xl transition-all duration-200 group relative
              ${currentView === item.id 
                ? 'bg-slate-800 text-white shadow-md border border-slate-700' 
                : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
              }`}
          >
            <item.icon className={`w-6 h-6 ${currentView === item.id ? item.color : 'text-slate-500 group-hover:text-slate-300'}`} />
            <span className="hidden lg:block font-medium">{item.label}</span>
            {currentView === item.id && (
              <div className={`absolute right-0 top-1/2 -translate-y-1/2 w-1 h-8 rounded-l-full ${item.color.replace('text', 'bg')}`}></div>
            )}
          </button>
        ))}
      </nav>

      <div className="mt-auto px-4 py-4 text-center hidden lg:block">
        <p className="text-xs text-slate-600">Powered by Gemini 2.5</p>
      </div>
    </div>
  );
};

export default Sidebar;