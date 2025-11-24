import React, { useState } from 'react';
import { GoogleGenAI } from "@google/genai";
import { Image as ImageIcon, Wand2, Upload, Download, Loader2, AlertCircle } from 'lucide-react';
import { fileToBase64 } from '../utils/audio';

const ImageEditor: React.FC = () => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/png');
  const [prompt, setPrompt] = useState('');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const base64 = await fileToBase64(file);
        setSelectedImage(base64);
        setMimeType(file.type);
        setGeneratedImage(null);
        setError(null);
      } catch (err) {
        setError("فشل في قراءة الصورة");
      }
    }
  };

  const handleGenerate = async () => {
    if (!selectedImage || !prompt) return;
    setLoading(true);
    setError(null);
    setGeneratedImage(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      // Using gemini-2.5-flash-image for editing/generation
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              inlineData: {
                data: selectedImage,
                mimeType: mimeType,
              },
            },
            {
              text: prompt,
            },
          ],
        },
      });

      let foundImage = false;
      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            const base64 = part.inlineData.data;
            const newImage = `data:image/png;base64,${base64}`;
            setGeneratedImage(newImage);
            foundImage = true;
            break; 
          }
        }
      }
      
      if (!foundImage) {
        setError("لم يتم إرجاع صورة من النموذج. حاول تعديل الطلب.");
      }

    } catch (err: any) {
      console.error(err);
      setError(err.message || "حدث خطأ أثناء المعالجة");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full flex flex-col gap-6 p-6 overflow-y-auto">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-purple-400 flex items-center gap-2">
          <Wand2 className="w-6 h-6" />
          استوديو تعديل الصور الذكي
        </h2>
        <span className="text-sm bg-purple-900/50 text-purple-200 px-3 py-1 rounded-full border border-purple-700">Gemini 2.5 Flash Image</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1">
        {/* Input Section */}
        <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700 shadow-xl flex flex-col gap-4">
          <h3 className="text-lg font-semibold text-slate-300">1. اختر الصورة</h3>
          
          <div className="relative group w-full h-64 bg-slate-900 border-2 border-dashed border-slate-600 rounded-xl flex items-center justify-center overflow-hidden transition-colors hover:border-purple-500 hover:bg-slate-800/50">
            {selectedImage ? (
              <img src={`data:${mimeType};base64,${selectedImage}`} alt="Original" className="w-full h-full object-contain" />
            ) : (
              <div className="flex flex-col items-center text-slate-500">
                <Upload className="w-10 h-10 mb-2" />
                <span>اضغط لرفع صورة</span>
              </div>
            )}
            <input type="file" accept="image/*" onChange={handleImageUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
          </div>

          <h3 className="text-lg font-semibold text-slate-300 mt-4">2. وصف التعديل</h3>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="مثال: اجعل الصورة بأسلوب كرتوني، أضف نظارات شمسية..."
            className="w-full h-32 bg-slate-900 border border-slate-700 rounded-xl p-4 text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
          />

          <button
            onClick={handleGenerate}
            disabled={loading || !selectedImage || !prompt}
            className="mt-auto w-full bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed text-white py-4 rounded-xl font-bold text-lg shadow-lg shadow-purple-900/20 transition-all flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="animate-spin" /> : <Wand2 />}
            {loading ? "جاري المعالجة..." : "تنفيذ التعديل"}
          </button>
          
          {error && (
            <div className="p-3 bg-red-900/30 border border-red-800 text-red-200 rounded-lg flex items-center gap-2 text-sm">
              <AlertCircle className="w-4 h-4" />
              {error}
            </div>
          )}
        </div>

        {/* Output Section */}
        <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700 shadow-xl flex flex-col">
          <h3 className="text-lg font-semibold text-slate-300 mb-4">النتيجة</h3>
          <div className="flex-1 bg-slate-900 rounded-xl border border-slate-700 flex items-center justify-center relative overflow-hidden">
            {loading ? (
              <div className="text-center">
                 <div className="relative w-20 h-20 mx-auto mb-4">
                    <div className="absolute inset-0 border-4 border-slate-700 rounded-full"></div>
                    <div className="absolute inset-0 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
                 </div>
                 <p className="text-purple-400 animate-pulse">الذكاء الاصطناعي يعمل الآن...</p>
              </div>
            ) : generatedImage ? (
              <img src={generatedImage} alt="Generated" className="w-full h-full object-contain" />
            ) : (
              <div className="text-slate-600 flex flex-col items-center">
                <ImageIcon className="w-16 h-16 mb-2 opacity-20" />
                <p>ستظهر النتيجة هنا</p>
              </div>
            )}
          </div>
          
          {generatedImage && (
            <a 
              href={generatedImage} 
              download="ai-edited-image.png"
              className="mt-4 w-full bg-slate-700 hover:bg-slate-600 text-white py-3 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              تحميل الصورة
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

export default ImageEditor;