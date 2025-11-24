import React, { useState } from 'react';
import { GoogleGenAI, Modality } from "@google/genai";
import { Speaker, Play, Loader2, Mic2, Gauge, Activity, RotateCcw } from 'lucide-react';
import { decode, decodeAudioData } from '../utils/audio';

const VOICES = [
  { id: 'Kore', name: 'Kore (أنثى - هادئ)' },
  { id: 'Zephyr', name: 'Zephyr (أنثى - متوازن)' },
  { id: 'Puck', name: 'Puck (ذكر - مرح)' },
  { id: 'Charon', name: 'Charon (ذكر - عميق)' },
  { id: 'Fenrir', name: 'Fenrir (ذكر - قوي)' },
];

const TextToSpeech: React.FC = () => {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  
  // Audio Settings
  const [selectedVoice, setSelectedVoice] = useState('Kore');
  const [speed, setSpeed] = useState(1);
  const [pitch, setPitch] = useState(0);

  const resetSettings = () => {
    setSpeed(1);
    setPitch(0);
    setSelectedVoice('Kore');
  };

  const handleGenerate = async () => {
    if (!text) return;
    setLoading(true);
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: { parts: [{ text }] },
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: selectedVoice },
                },
            },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        await playAudio(base64Audio);
      }
    } catch (e) {
        console.error(e);
        alert("حدث خطأ أثناء تحويل النص");
    } finally {
        setLoading(false);
    }
  };

  const playAudio = async (base64: string) => {
    setIsPlaying(true);
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
    try {
        const buffer = await decodeAudioData(decode(base64), audioCtx, 24000, 1);
        const source = audioCtx.createBufferSource();
        source.buffer = buffer;
        
        // Apply effects
        source.playbackRate.value = speed;
        source.detune.value = pitch * 100; // Convert semitones to cents

        source.connect(audioCtx.destination);
        source.onended = () => {
            setIsPlaying(false);
            audioCtx.close();
        };
        source.start(0);
    } catch(e) {
        console.error(e);
        setIsPlaying(false);
    }
  };

  return (
    <div className="h-full p-6 flex flex-col gap-6 overflow-y-auto">
       <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-orange-400 flex items-center gap-2">
          <Speaker className="w-6 h-6" />
          تحويل النص إلى صوت (TTS)
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1">
        {/* Settings Panel */}
        <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700 shadow-xl h-fit">
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-slate-300">إعدادات الصوت</h3>
                <button onClick={resetSettings} className="p-2 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition-colors" title="إعادة تعيين">
                    <RotateCcw className="w-4 h-4" />
                </button>
            </div>

            <div className="space-y-6">
                {/* Voice Selection */}
                <div className="space-y-2">
                    <label className="flex items-center gap-2 text-slate-400 text-sm">
                        <Mic2 className="w-4 h-4" />
                        اختيار المعلق
                    </label>
                    <div className="grid grid-cols-1 gap-2">
                        {VOICES.map((voice) => (
                            <button
                                key={voice.id}
                                onClick={() => setSelectedVoice(voice.id)}
                                className={`w-full text-right px-4 py-3 rounded-xl border transition-all flex items-center justify-between
                                    ${selectedVoice === voice.id 
                                        ? 'bg-orange-600/20 border-orange-500 text-orange-100' 
                                        : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-600'
                                    }`}
                            >
                                <span>{voice.name}</span>
                                {selectedVoice === voice.id && <div className="w-2 h-2 rounded-full bg-orange-500"></div>}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="h-px bg-slate-700 my-4"></div>

                {/* Speed Control */}
                <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                        <label className="flex items-center gap-2 text-slate-400">
                            <Gauge className="w-4 h-4" />
                            السرعة
                        </label>
                        <span className="text-orange-400 font-mono">{speed}x</span>
                    </div>
                    <input 
                        type="range" 
                        min="0.5" 
                        max="2.0" 
                        step="0.1" 
                        value={speed} 
                        onChange={(e) => setSpeed(parseFloat(e.target.value))}
                        className="w-full accent-orange-500 h-2 bg-slate-900 rounded-lg appearance-none cursor-pointer"
                    />
                </div>

                {/* Pitch Control */}
                <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                        <label className="flex items-center gap-2 text-slate-400">
                            <Activity className="w-4 h-4" />
                            طبقة الصوت
                        </label>
                        <span className="text-orange-400 font-mono">{pitch > 0 ? `+${pitch}` : pitch}</span>
                    </div>
                    <input 
                        type="range" 
                        min="-12" 
                        max="12" 
                        step="1" 
                        value={pitch} 
                        onChange={(e) => setPitch(parseInt(e.target.value))}
                        className="w-full accent-orange-500 h-2 bg-slate-900 rounded-lg appearance-none cursor-pointer"
                    />
                    <div className="flex justify-between text-xs text-slate-500 px-1">
                        <span>عميق</span>
                        <span>حاد</span>
                    </div>
                </div>
            </div>
        </div>

        {/* Input Area */}
        <div className="lg:col-span-2 bg-slate-800 rounded-2xl p-6 border border-slate-700 shadow-xl flex flex-col gap-4">
            <label className="text-slate-300 font-semibold">أدخل النص هنا:</label>
            <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="اكتب النص الذي تريد سماعه... (يدعم العربية والإنجليزية)"
                className="flex-1 w-full bg-slate-900 border border-slate-700 rounded-xl p-4 text-white focus:ring-2 focus:ring-orange-500 outline-none resize-none text-lg leading-relaxed"
                dir="auto"
            />
            
            <div className="flex justify-between items-center pt-2">
                <div className="text-slate-500 text-sm">
                    {text.length} حرف
                </div>
                <button
                    onClick={handleGenerate}
                    disabled={loading || !text || isPlaying}
                    className="bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-bold py-4 px-8 rounded-xl flex items-center gap-3 transition-all disabled:opacity-50 shadow-lg shadow-orange-900/20 min-w-[200px] justify-center"
                >
                    {loading ? <Loader2 className="animate-spin" /> : (isPlaying ? <Speaker className="animate-pulse" /> : <Play />)}
                    {loading ? "جاري التحويل..." : (isPlaying ? "جاري التشغيل..." : "استمع للنص")}
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};

export default TextToSpeech;