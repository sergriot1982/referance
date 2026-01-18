
import React, { useRef } from 'react';
import { ImageAdjustments } from '../types';

interface ImageUploaderProps {
  label: string;
  image: string | null;
  adjustments: ImageAdjustments;
  onImageUpload: (base64: string, mimeType: string, url: string) => void;
  onAdjustmentsChange: (adjustments: ImageAdjustments) => void;
  icon: string;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({ 
  label, 
  image, 
  adjustments, 
  onImageUpload, 
  onAdjustmentsChange,
  icon 
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        onImageUpload(base64String, file.type, reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const updateAdjust = (key: keyof ImageAdjustments, value: number) => {
    onAdjustmentsChange({ ...adjustments, [key]: value });
  };

  const filterStyle = {
    filter: `brightness(${adjustments.brightness}%) contrast(${adjustments.contrast}%) saturate(${adjustments.saturation}%)`
  };

  return (
    <div className="space-y-4">
      <div 
        onClick={() => !image && fileInputRef.current?.click()}
        className={`relative h-64 md:h-80 w-full border-2 border-dashed rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all duration-300 group overflow-hidden ${
          image ? 'border-indigo-500 bg-indigo-500/5' : 'border-slate-700 hover:border-indigo-400 bg-slate-800/50 hover:bg-slate-800'
        }`}
      >
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileChange} 
          accept="image/*" 
          className="hidden" 
        />
        
        {image ? (
          <img 
            src={image} 
            alt={label} 
            style={filterStyle}
            className="h-full w-full object-contain rounded-xl p-2 transition-all duration-200" 
          />
        ) : (
          <div className="text-center p-6">
            <i className={`${icon} text-4xl mb-4 text-slate-500 group-hover:text-indigo-400 transition-colors`}></i>
            <p className="text-lg font-medium text-slate-300">{label}</p>
            <p className="text-sm text-slate-500 mt-2">Кликните, чтобы загрузить</p>
          </div>
        )}
        
        {image && (
          <button 
            onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
            className="absolute top-3 right-3 bg-black/50 backdrop-blur-md hover:bg-black/70 px-3 py-1 rounded-full text-xs font-semibold text-white transition-colors"
          >
            Изменить
          </button>
        )}
      </div>

      {image && (
        <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Коррекция</span>
            <button 
              onClick={() => onAdjustmentsChange({ brightness: 100, contrast: 100, saturation: 100 })}
              className="text-[10px] text-indigo-400 hover:text-indigo-300 transition-colors"
            >
              Сбросить
            </button>
          </div>
          
          <div className="space-y-3">
            <AdjustmentSlider 
              label="Яркость" 
              value={adjustments.brightness} 
              onChange={(v) => updateAdjust('brightness', v)} 
              icon="fa-sun"
            />
            <AdjustmentSlider 
              label="Контраст" 
              value={adjustments.contrast} 
              onChange={(v) => updateAdjust('contrast', v)} 
              icon="fa-circle-half-stroke"
            />
            <AdjustmentSlider 
              label="Цвет" 
              value={adjustments.saturation} 
              onChange={(v) => updateAdjust('saturation', v)} 
              icon="fa-droplet"
            />
          </div>
        </div>
      )}
    </div>
  );
};

const AdjustmentSlider: React.FC<{ label: string, value: number, onChange: (v: number) => void, icon: string }> = ({ label, value, onChange, icon }) => (
  <div className="flex items-center gap-3">
    <i className={`fa-solid ${icon} text-slate-500 w-4 text-center text-xs`}></i>
    <div className="flex-1 group">
      <div className="flex justify-between text-[10px] text-slate-400 mb-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <span>{label}</span>
        <span>{value}%</span>
      </div>
      <input 
        type="range" 
        min="50" 
        max="150" 
        value={value} 
        onChange={(e) => onChange(parseInt(e.target.value))}
        className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
      />
    </div>
  </div>
);
