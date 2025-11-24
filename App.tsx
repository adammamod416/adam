import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import SmartChat from './components/SmartChat';
import ImageEditor from './components/ImageEditor';
import VideoCreator from './components/VideoCreator';
import LiveVoice from './components/LiveVoice';
import TextToSpeech from './components/TextToSpeech';
import { AppView } from './types';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>(AppView.SMART_CHAT);

  const renderView = () => {
    switch (currentView) {
      case AppView.SMART_CHAT:
        return <SmartChat />;
      case AppView.IMAGE_EDITOR:
        return <ImageEditor />;
      case AppView.VIDEO_CREATOR:
        return <VideoCreator />;
      case AppView.LIVE_VOICE:
        return <LiveVoice />;
      case AppView.TEXT_TO_SPEECH:
        return <TextToSpeech />;
      default:
        return <SmartChat />;
    }
  };

  return (
    <div className="flex h-screen w-full bg-slate-950 text-slate-200 overflow-hidden font-['Cairo']">
      <Sidebar currentView={currentView} onChangeView={setCurrentView} />
      <main className="flex-1 relative overflow-hidden flex flex-col p-4 lg:p-6">
        <div className="flex-1 bg-slate-900/50 rounded-3xl border border-slate-800/50 backdrop-blur-sm overflow-hidden shadow-2xl relative">
            {/* Ambient Background Gradient */}
            <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 -z-10"></div>
            <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-500/5 rounded-full blur-[120px] pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-purple-500/5 rounded-full blur-[120px] pointer-events-none"></div>
            
            {renderView()}
        </div>
      </main>
    </div>
  );
};

export default App;