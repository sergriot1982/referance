
import React, { useState } from 'react';
import { ImageUploader } from './components/ImageUploader';
import { ComparisonSlider } from './components/ComparisonSlider';
import { retouchImage } from './services/geminiService';
import { ImageState, ProcessingState, RetouchMode, ImageAdjustments } from './types';

const INITIAL_ADJUSTMENTS: ImageAdjustments = { brightness: 100, contrast: 100, saturation: 100 };

const App: React.FC = () => {
  const [source, setSource] = useState<ImageState>({ 
    url: null, base64: null, mimeType: null, adjustments: { ...INITIAL_ADJUSTMENTS } 
  });
  const [reference, setReference] = useState<ImageState>({ 
    url: null, base64: null, mimeType: null, adjustments: { ...INITIAL_ADJUSTMENTS } 
  });
  const [background, setBackground] = useState<ImageState>({ 
    url: null, base64: null, mimeType: null, adjustments: { ...INITIAL_ADJUSTMENTS } 
  });
  const [selectedModes, setSelectedModes] = useState<RetouchMode[]>(['general']);
  const [processing, setProcessing] = useState<ProcessingState & { currentStepLabel?: string, totalSteps?: number, currentStepIndex?: number }>({ 
    isLoading: false, error: null, resultUrl: null 
  });

  const modes: { id: RetouchMode; label: string; icon: string; color: string }[] = [
    { id: 'general', label: 'Общая ретушь', icon: 'fa-magic', color: 'indigo' },
    { id: 'color_palette', label: 'Цветовая гамма', icon: 'fa-palette', color: 'blue' },
    { id: 'makeup', label: 'Макияж', icon: 'fa-wand-magic', color: 'pink' },
    { id: 'hair', label: 'Прическа', icon: 'fa-scissors', color: 'amber' },
    { id: 'teeth', label: 'Отбеливание зубов', icon: 'fa-tooth', color: 'cyan' },
    { id: 'pose', label: 'Копирование позы', icon: 'fa-person-running', color: 'orange' },
    { id: 'background', label: 'Замена фона', icon: 'fa-mountain-sun', color: 'emerald' },
  ];

  const isBackgroundModeActive = selectedModes.includes('background');

  const toggleMode = (modeId: RetouchMode) => {
    setSelectedModes(prev => 
      prev.includes(modeId) 
        ? (prev.length > 1 ? prev.filter(m => m !== modeId) : prev) 
        : [...prev, modeId]
    );
  };

  const getProcessedBase64 = async (imageState: ImageState): Promise<string> => {
    if (!imageState.url) return '';
    const { brightness, contrast, saturation } = imageState.adjustments;
    if (brightness === 100 && contrast === 100 && saturation === 100) return imageState.base64 || '';

    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
          ctx.drawImage(img, 0, 0);
          resolve(canvas.toDataURL(imageState.mimeType || 'image/jpeg').split(',')[1]);
        } else {
          resolve(imageState.base64 || '');
        }
      };
      img.src = imageState.url!;
    });
  };

  const handleRetouch = async () => {
    if (!source.url || !reference.url) {
      setProcessing(prev => ({ ...prev, error: "Пожалуйста, загрузите оригинал и референс." }));
      return;
    }

    setProcessing({ 
      isLoading: true, 
      error: null, 
      resultUrl: null, 
      currentStepLabel: "Подготовка...",
      totalSteps: selectedModes.length,
      currentStepIndex: 0
    });

    try {
      const initialBase64 = await getProcessedBase64(source);
      const bakedRef = await getProcessedBase64(reference);
      const bakedBg = isBackgroundModeActive && background.url ? await getProcessedBase64(background) : null;

      let currentBase64 = initialBase64;
      let currentMime = source.mimeType!;

      // Последовательная обработка каждого выбранного режима
      for (let i = 0; i < selectedModes.length; i++) {
        const modeId = selectedModes[i];
        const modeInfo = modes.find(m => m.id === modeId);
        
        setProcessing(prev => ({ 
          ...prev, 
          currentStepLabel: modeInfo?.label || "Обработка...",
          currentStepIndex: i + 1
        }));

        const resultDataUrl = await retouchImage(
          currentBase64, 
          currentMime, 
          bakedRef, 
          reference.mimeType!,
          modeId,
          modeId === 'background' ? bakedBg : null,
          background.mimeType
        );

        // Извлекаем base64 и mime для следующего шага
        const [header, base64] = resultDataUrl.split(',');
        currentBase64 = base64;
        currentMime = header.split(':')[1].split(';')[0];
      }

      setProcessing({ 
        isLoading: false, 
        error: null, 
        resultUrl: `data:${currentMime};base64,${currentBase64}` 
      });
    } catch (err) {
      console.error(err);
      setProcessing({ 
        isLoading: false, 
        error: "Произошла ошибка при последовательной обработке. Попробуйте уменьшить количество режимов или сменить фото.", 
        resultUrl: null 
      });
    }
  };

  const handleDownload = () => {
    if (!processing.resultUrl) return;
    const link = document.createElement('a');
    link.href = processing.resultUrl;
    link.download = `retouched-${selectedModes.join('-')}-${Date.now()}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-slate-950 pb-20">
      <header className="bg-slate-900/50 backdrop-blur-xl border-b border-slate-800 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <i className="fa-solid fa-wand-magic-sparkles text-white text-xl"></i>
            </div>
            <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
              Реферанс
            </h1>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-slate-400 text-sm font-medium">
            <span className="px-3 py-1 bg-slate-800 rounded-full border border-slate-700">AI Ретушер</span>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 mt-12 space-y-12">
        <section>
          <div className={`grid grid-cols-1 ${isBackgroundModeActive ? 'md:grid-cols-3' : 'md:grid-cols-2'} gap-8 transition-all duration-500`}>
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <i className="fa-solid fa-image text-indigo-500"></i> Оригинал
              </h2>
              <ImageUploader 
                label="Фото для ретуши" 
                image={source.url} 
                adjustments={source.adjustments}
                icon="fa-solid fa-cloud-arrow-up"
                onImageUpload={(base64, mimeType, url) => setSource(prev => ({ ...prev, base64, mimeType, url }))}
                onAdjustmentsChange={(adj) => setSource(prev => ({ ...prev, adjustments: adj }))}
              />
            </div>
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <i className="fa-solid fa-palette text-pink-500"></i> Референс
              </h2>
              <ImageUploader 
                label="Фото референс" 
                image={reference.url} 
                adjustments={reference.adjustments}
                icon="fa-solid fa-bolt"
                onImageUpload={(base64, mimeType, url) => setReference(prev => ({ ...prev, base64, mimeType, url }))}
                onAdjustmentsChange={(adj) => setReference(prev => ({ ...prev, adjustments: adj }))}
              />
            </div>
            {isBackgroundModeActive && (
              <div className="space-y-4 animate-in fade-in zoom-in duration-300">
                <h2 className="text-sm font-semibold text-emerald-400 uppercase tracking-widest flex items-center gap-2">
                  <i className="fa-solid fa-mountain-sun"></i> Новый фон
                </h2>
                <ImageUploader 
                  label="Загрузить фон" 
                  image={background.url} 
                  adjustments={background.adjustments}
                  icon="fa-solid fa-upload"
                  onImageUpload={(base64, mimeType, url) => setBackground(prev => ({ ...prev, base64, mimeType, url }))}
                  onAdjustmentsChange={(adj) => setBackground(prev => ({ ...prev, adjustments: adj }))}
                />
              </div>
            )}
          </div>

          <div className="mt-12 space-y-6">
            <div className="text-center">
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-[0.2em] mb-4">Настройки обработки</h3>
              <div className="flex flex-wrap justify-center gap-3">
                {modes.map((m) => {
                  const isActive = selectedModes.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      onClick={() => toggleMode(m.id)}
                      className={`flex items-center gap-2 px-6 py-2.5 rounded-full border transition-all duration-300 font-medium ${
                        isActive
                          ? `bg-indigo-600 border-indigo-500 text-white shadow-[0_0_20px_rgba(99,102,241,0.3)]`
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <i className={`fa-solid ${m.icon} ${isActive ? 'text-white' : ''}`}></i>
                      {m.label}
                      {isActive && <i className="fa-solid fa-circle-check text-[10px] ml-1"></i>}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center mt-10">
            <button
              onClick={handleRetouch}
              disabled={!source.url || !reference.url || processing.isLoading}
              className={`px-12 py-5 rounded-full font-bold text-lg shadow-xl transition-all duration-300 transform hover:scale-105 active:scale-95 flex items-center gap-3 ${
                !source.url || !reference.url || processing.isLoading
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                  : 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:shadow-indigo-500/40 shadow-indigo-500/20'
              }`}
            >
              {processing.isLoading ? (
                <>
                  <i className="fa-solid fa-circle-notch fa-spin"></i>
                  Шаг {processing.currentStepIndex} из {processing.totalSteps}: {processing.currentStepLabel}
                </>
              ) : (
                <>
                  <i className="fa-solid fa-wand-magic-sparkles"></i>
                  Ретушировать
                </>
              )}
            </button>
            {processing.error && (
              <p className="mt-4 text-rose-400 text-sm font-medium bg-rose-400/10 px-4 py-2 rounded-lg border border-rose-400/20 max-w-md text-center">
                {processing.error}
              </p>
            )}
          </div>
        </section>

        {processing.resultUrl && (
          <section className="animate-in fade-in slide-in-from-bottom-8 duration-700 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
                  <i className="fa-solid fa-check text-emerald-500 text-sm"></i>
                </span>
                Результат готов
              </h2>
            </div>
            
            <ComparisonSlider 
              before={source.url!} 
              after={processing.resultUrl} 
            />

            <div className="flex justify-center pt-6">
              <button
                onClick={handleDownload}
                className="px-10 py-4 bg-white text-slate-950 rounded-2xl font-bold flex items-center gap-3 hover:bg-slate-200 transition-all shadow-xl hover:shadow-white/10"
              >
                <i className="fa-solid fa-download"></i>
                Скачать результат в JPG
              </button>
            </div>
          </section>
        )}

        {processing.isLoading && !processing.resultUrl && (
          <div className="h-[450px] bg-slate-900/40 rounded-3xl flex flex-col items-center justify-center border border-slate-800 border-dashed animate-pulse relative overflow-hidden">
             <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/5 to-transparent"></div>
             <i className="fa-solid fa-atom text-6xl text-indigo-500 mb-8 opacity-50 animate-spin-slow"></i>
             <div className="text-center space-y-3 z-10 px-6">
               <p className="text-xl font-bold text-slate-200 uppercase tracking-widest">Обработка слоев...</p>
               <div className="flex flex-col items-center gap-2">
                 <p className="text-indigo-400 font-medium">Текущий этап: {processing.currentStepLabel}</p>
                 <div className="w-64 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-indigo-500 transition-all duration-500" 
                      style={{ width: `${((processing.currentStepIndex || 0) / (processing.totalSteps || 1)) * 100}%` }}
                    ></div>
                 </div>
                 <p className="text-slate-500 text-xs mt-1">Шаг {processing.currentStepIndex} из {processing.totalSteps}</p>
               </div>
             </div>
          </div>
        )}
      </main>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-spin-slow {
          animation: spin-slow 8s linear infinite;
        }
      ` }} />

      <footer className="mt-20 px-6 text-center text-slate-600 text-sm border-t border-slate-900 pt-10">
        <p>© 2024 Реферанс — Последовательная AI Ретушь</p>
      </footer>
    </div>
  );
};

export default App;
