import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { Mic, MicOff, Radio, Volume2 } from 'lucide-react';
import { decode, decodeAudioData, createPcmBlob } from '../utils/audio';

const LiveVoice: React.FC = () => {
  const [isActive, setIsActive] = useState(false);
  const [status, setStatus] = useState("جاهز للاتصال");
  const [volume, setVolume] = useState(0); // For visualization
  
  // Refs for audio handling to persist across renders
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const outputContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sessionRef = useRef<any>(null); // To hold the active session promise chain
  
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopSession();
    };
  }, []);

  const stopSession = () => {
    // Close audio contexts
    if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
    }
    if (outputContextRef.current) {
        outputContextRef.current.close();
        outputContextRef.current = null;
    }
    // Stop tracks
    if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(track => track.stop());
        mediaStreamRef.current = null;
    }
    // Stop audio sources
    sourcesRef.current.forEach(source => {
        try { source.stop(); } catch(e) {}
    });
    sourcesRef.current.clear();
    
    // Attempt to close session if possible (SDK specific)
    if (sessionRef.current) {
        // No explicit close method on the promise itself, but we stop sending data
        sessionRef.current = null; 
    }

    setIsActive(false);
    setStatus("تم إنهاء الاتصال");
    setVolume(0);
  };

  const startSession = async () => {
    try {
      setStatus("جاري تهيئة الصوت...");
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      // Input Context (16kHz)
      const inputCtx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
      audioContextRef.current = inputCtx;
      
      // Output Context (24kHz)
      const outputCtx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
      outputContextRef.current = outputCtx;
      nextStartTimeRef.current = outputCtx.currentTime; // Sync start time

      setStatus("جاري الاتصال بـ Gemini Live...");
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
            },
            systemInstruction: 'You are a helpful assistant who speaks Arabic and English fluently. Answer concisely.',
        },
        callbacks: {
            onopen: () => {
                setStatus("متصل! تحدث الآن...");
                setIsActive(true);

                // Setup Audio Processing Pipeline
                const source = inputCtx.createMediaStreamSource(stream);
                const processor = inputCtx.createScriptProcessor(4096, 1, 1);
                
                processor.onaudioprocess = (e) => {
                    const inputData = e.inputBuffer.getChannelData(0);
                    // Simple volume visualization
                    let sum = 0;
                    for(let i=0; i<inputData.length; i++) sum += inputData[i] * inputData[i];
                    setVolume(Math.sqrt(sum / inputData.length) * 100);

                    const pcmBlob = createPcmBlob(inputData);
                    
                    // Send to model
                    sessionPromise.then(session => {
                        session.sendRealtimeInput({ media: pcmBlob });
                    });
                };

                source.connect(processor);
                processor.connect(inputCtx.destination);
                
                sourceRef.current = source;
                processorRef.current = processor;
            },
            onmessage: async (message: LiveServerMessage) => {
                const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                if (base64Audio && outputCtx) {
                    try {
                        const audioBuffer = await decodeAudioData(
                            decode(base64Audio),
                            outputCtx,
                            24000,
                            1
                        );
                        
                        // Schedule playback
                        const source = outputCtx.createBufferSource();
                        source.buffer = audioBuffer;
                        source.connect(outputCtx.destination);
                        
                        // Ensure smooth playback without gaps
                        const startTime = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
                        source.start(startTime);
                        nextStartTimeRef.current = startTime + audioBuffer.duration;
                        
                        sourcesRef.current.add(source);
                        source.onended = () => {
                            sourcesRef.current.delete(source);
                        };
                    } catch (e) {
                        console.error("Audio decode error", e);
                    }
                }

                // Handle interruption
                if (message.serverContent?.interrupted) {
                    sourcesRef.current.forEach(src => {
                        try { src.stop(); } catch(e) {}
                    });
                    sourcesRef.current.clear();
                    nextStartTimeRef.current = outputCtx?.currentTime || 0;
                }
            },
            onclose: () => {
                setStatus("انقطع الاتصال");
                setIsActive(false);
            },
            onerror: (err) => {
                console.error("Live API Error", err);
                setStatus("حدث خطأ في الاتصال");
                setIsActive(false);
            }
        }
      });
      
      sessionRef.current = sessionPromise;

    } catch (e: any) {
        console.error(e);
        setStatus("فشل الوصول للميكروفون أو الشبكة");
    }
  };

  return (
    <div className="h-full flex flex-col items-center justify-center bg-slate-900 text-white p-6 relative overflow-hidden">
      {/* Background Pulse Effect */}
      {isActive && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className={`w-64 h-64 bg-emerald-500 rounded-full blur-[100px] opacity-20 transition-transform duration-100 ease-out`} 
                 style={{ transform: `scale(${1 + volume / 10})` }}></div>
        </div>
      )}

      <div className="z-10 flex flex-col items-center gap-8 max-w-md w-full">
        <div className={`w-32 h-32 rounded-full border-4 flex items-center justify-center transition-all duration-500 ${
            isActive ? 'border-emerald-500 shadow-[0_0_30px_rgba(16,185,129,0.5)]' : 'border-slate-700'
        }`}>
            {isActive ? (
                <Radio className="w-16 h-16 text-emerald-500 animate-pulse" />
            ) : (
                <MicOff className="w-12 h-12 text-slate-600" />
            )}
        </div>

        <div className="text-center space-y-2">
            <h2 className="text-3xl font-bold font-['Cairo']">محادثة صوتية مباشرة</h2>
            <p className="text-slate-400 text-lg flex items-center justify-center gap-2">
                {status}
            </p>
        </div>

        <div className="flex gap-4 w-full">
            {!isActive ? (
                <button 
                    onClick={startSession}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-900/20"
                >
                    <Mic className="w-6 h-6" />
                    بدء المحادثة
                </button>
            ) : (
                <button 
                    onClick={stopSession}
                    className="flex-1 bg-red-600 hover:bg-red-500 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-red-900/20"
                >
                    <MicOff className="w-6 h-6" />
                    إنهاء
                </button>
            )}
        </div>
        
        {isActive && (
            <div className="bg-slate-800/50 p-4 rounded-lg flex items-center gap-3 text-sm text-slate-300 w-full justify-center border border-slate-700">
                <Volume2 className="w-4 h-4 text-emerald-400" />
                <span>تحدث بحرية، يمكنني سماعك ومقاطعتي</span>
            </div>
        )}
      </div>
    </div>
  );
};

export default LiveVoice;