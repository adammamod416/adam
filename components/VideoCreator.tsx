import React, { useState } from 'react';
import { GoogleGenAI } from "@google/genai";
import { Video, Upload, Play, Loader2, Key, Sparkles } from 'lucide-react';
import { fileToBase64 } from '../utils/audio';

const MAX_FREE_GENERATIONS = 3;

const VideoCreator: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string>('image/png');
  const [loading, setLoading] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<string>('');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [keyError, setKeyError] = useState(false);

  // State to track free usage
  const [usageCount, setUsageCount] = useState<number>(() => {
    const stored = localStorage.getItem('veo_usage_count');
    return stored ? parseInt(stored, 10) : 0;
  });

  const remainingFree = Math.max(0, MAX_FREE_GENERATIONS - usageCount);

  const checkKeyAndGenerate = async () => {
    setKeyError(false);
    setStatus('');
    
    // Allow if within free limit
    if (usageCount < MAX_FREE_GENERATIONS) {
        handleGenerate();
        return;
    }

    try {
      // Must check for paid API key first if limit reached
      const hasKey = await window.aistudio.hasSelectedApiKey();
      if (!hasKey) {
        setKeyError(true);
        return;
      }
      handleGenerate();
    } catch (e) {
      console.error("Error checking key", e);
      setKeyError(true);
    }
  };

  const openKeySelector = async () => {
    try {
      await window.aistudio.openSelectKey();
      // Assume success as per prompt instructions, remove error state
      setKeyError(false);
    } catch (e) {
      console.error("Error opening key selector", e);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const base64 = await fileToBase64(file);
      setSelectedImage(base64);
      setImageMime(file.type);
    }
  };

  const handleGenerate = async () => {
    setLoading(true);
    setVideoUrl(null);
    setStatus('بدء الاتصال بنموذج Veo...');

    try {
      // IMPORTANT: Create new instance here to pick up the selected key
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const config: any = {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: aspectRatio,
      };

      let operation;

      if (selectedImage) {
        setStatus('جاري رفع الصورة وتحليل المشهد...');
        operation = await ai.models.generateVideos({
          model: 'veo-3.1-fast-generate-preview',
          prompt: prompt || "Animate this image", 
          image: {
            imageBytes: selectedImage,
            mimeType: imageMime,
          },
          config,
        });
      } else {
        if (!prompt) {
          throw new Error("يجب كتابة وصف أو رفع صورة");
        }
        setStatus('جاري توليد الفيديو من النص...');
        operation = await ai.models.generateVideos({
          model: 'veo-3.1-fast-generate-preview',
          prompt: prompt,
          config,
        });
      }

      // If we successfully started an operation, increment usage count if it was a free run
      if (usageCount < MAX_FREE_GENERATIONS) {
         const newCount = usageCount + 1;
         setUsageCount(newCount);
         localStorage.setItem('veo_usage_count', newCount.toString());
      }

      setStatus('جاري المعالجة (قد يستغرق 1-2 دقيقة)...');
      
      while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        operation = await ai.operations.getVideosOperation({ operation: operation });
        setStatus('ما زال قيد المعالجة... يرجى الانتظار');
      }

      const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
      if (downloadLink) {
        setStatus('تحميل الفيديو النهائي...');
        const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        setVideoUrl(url);
        setStatus('تم الانتهاء!');
      } else {
        throw new Error("لم يتم استلام رابط الفيديو");
      }

    } catch (err: any) {
      console.error(err);
      if (err.message?.includes("Requested entity was not found")) {
         setKeyError(true);
         setStatus("فشل التحقق من مفتاح الفوترة.");
      } else {
         setStatus(`خطأ: ${err.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto p-6 flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-pink-500 flex items-center gap-2">
          <Video className="w-6 h-6" />
          صانع الفيديو (Veo)
        </h2>
        <div className="flex items-center gap-3">
            {remainingFree > 0 ? (
                <span className="text-xs bg-emerald-900/50 text-emerald-200 px-3 py-1 rounded-full border border-emerald-700 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    متبقي {remainingFree} محاولات مجانية
                </span>
            ) : (
                 <span className="text-xs bg-pink-900/50 text-pink-200 px-3 py-1 rounded-full border border-pink-700">
                    مطلوب مفتاح API
                </span>
            )}
            <span className="text-sm bg-pink-900/50 text-pink-200 px-3 py-1 rounded-full border border-pink-700">Veo 3.1 Fast</span>
        </div>
      </div>

      {keyError && (
        <div className="bg-yellow-900/40 border border-yellow-600 p-6 rounded-xl flex flex-col items-center text-center gap-4">
          <div className="w-12 h-12 bg-yellow-600 rounded-full flex items-center justify-center">
            <Key className="text-white w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-yellow-100">
            {usageCount >= MAX_FREE_GENERATIONS ? "انتهت المحاولات المجانية" : "مطلوب مفتاح مدفوع"}
          </h3>
          <p className="text-yellow-200 max-w-lg">
            {usageCount >= MAX_FREE_GENERATIONS 
                ? "لقد استهلكت رصيدك المجاني (3 فيديوهات). للاستمرار، يجب استخدام مفتاح API مدفوع."
                : "لاستخدام Veo، يجب اختيار مشروع Google Cloud مرتبط بحساب فوترة."}
          </p>
          <div className="flex gap-4">
             <button 
               onClick={openKeySelector}
               className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold py-2 px-6 rounded-lg transition-colors"
             >
               اختيار مفتاح API
             </button>
             <a 
               href="https://ai.google.dev/gemini-api/docs/billing" 
               target="_blank" 
               rel="noreferrer"
               className="text-yellow-400 underline py-2"
             >
               اقرأ عن الفوترة
             </a>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
            <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">
                <label className="block text-slate-300 font-semibold mb-3">نسبة العرض (Aspect Ratio)</label>
                <div className="flex gap-4">
                    <button 
                      onClick={() => setAspectRatio('16:9')}
                      className={`flex-1 py-3 px-4 rounded-lg border ${aspectRatio === '16:9' ? 'bg-pink-600 border-pink-500 text-white' : 'bg-slate-900 border-slate-600 text-slate-400'}`}
                    >
                        Landscape 16:9
                    </button>
                    <button 
                      onClick={() => setAspectRatio('9:16')}
                      className={`flex-1 py-3 px-4 rounded-lg border ${aspectRatio === '9:16' ? 'bg-pink-600 border-pink-500 text-white' : 'bg-slate-900 border-slate-600 text-slate-400'}`}
                    >
                        Portrait 9:16
                    </button>
                </div>
            </div>

            <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">
                <label className="block text-slate-300 font-semibold mb-3">صورة مرجعية (اختياري)</label>
                <div className="relative h-48 bg-slate-900 border-2 border-dashed border-slate-600 rounded-lg flex items-center justify-center overflow-hidden hover:border-pink-500 transition-colors">
                    {selectedImage ? (
                        <img src={`data:${imageMime};base64,${selectedImage}`} alt="Ref" className="h-full w-full object-contain" />
                    ) : (
                        <div className="text-center text-slate-500">
                            <Upload className="w-8 h-8 mx-auto mb-2" />
                            <span>رفع صورة للتحريك</span>
                        </div>
                    )}
                    <input type="file" accept="image/*" onChange={handleImageUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
                </div>
            </div>

            <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">
                <label className="block text-slate-300 font-semibold mb-3">وصف الفيديو (Prompt)</label>
                <textarea 
                  value={prompt} 
                  onChange={(e) => setPrompt(e.target.value)}
                  className="w-full h-32 bg-slate-900 border border-slate-700 rounded-lg p-3 text-white focus:ring-2 focus:ring-pink-500 outline-none resize-none"
                  placeholder="مثال: سيارة سباق مستقبلية تنطلق بسرعة في مدينة نيون..."
                />
            </div>

            <button
                onClick={checkKeyAndGenerate}
                disabled={loading}
                className="w-full bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-rose-900/20 flex items-center justify-center gap-2 transition-transform active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {loading ? <Loader2 className="animate-spin" /> : <Video />}
                {loading ? "جاري الإنشاء..." : "إنشاء الفيديو"}
            </button>
        </div>

        <div className="bg-slate-800 rounded-xl border border-slate-700 p-6 flex flex-col">
             <h3 className="text-lg font-semibold text-slate-300 mb-4">معاينة الفيديو</h3>
             <div className="flex-1 bg-black rounded-lg flex items-center justify-center overflow-hidden relative min-h-[400px]">
                {loading ? (
                    <div className="text-center p-6">
                        <Loader2 className="w-12 h-12 text-pink-500 animate-spin mx-auto mb-4" />
                        <p className="text-pink-400 text-lg font-medium animate-pulse">{status}</p>
                        <p className="text-slate-500 text-sm mt-2">عملية إنشاء الفيديو تأخذ بعض الوقت</p>
                    </div>
                ) : videoUrl ? (
                    <video controls autoPlay loop className="w-full h-full object-contain">
                        <source src={videoUrl} type="video/mp4" />
                        متصفحك لا يدعم الفيديو.
                    </video>
                ) : (
                    <div className="text-slate-600 flex flex-col items-center">
                        <Play className="w-16 h-16 opacity-20 mb-4" />
                        <p>النتيجة ستظهر هنا</p>
                    </div>
                )}
             </div>
        </div>
      </div>
    </div>
  );
};

export default VideoCreator;