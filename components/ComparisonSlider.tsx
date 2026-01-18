
import React, { useState, useRef, useEffect } from 'react';

interface ComparisonSliderProps {
  before: string;
  after: string;
}

export const ComparisonSlider: React.FC<ComparisonSliderProps> = ({ before, after }) => {
  const [sliderPos, setSliderPos] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMove = (clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 100;
    setSliderPos(Math.min(Math.max(x, 0), 100));
  };

  const onMouseMove = (e: React.MouseEvent) => handleMove(e.clientX);
  const onTouchMove = (e: React.TouchEvent) => handleMove(e.touches[0].clientX);

  return (
    <div 
      ref={containerRef}
      className="relative w-full aspect-video md:aspect-auto md:h-[500px] overflow-hidden rounded-2xl cursor-col-resize select-none border border-slate-700"
      onMouseMove={onMouseMove}
      onTouchMove={onTouchMove}
    >
      {/* Before Image (Background) */}
      <img src={before} alt="Before" className="absolute top-0 left-0 w-full h-full object-contain bg-slate-900" />
      
      {/* After Image (Foreground with Clip) */}
      <div 
        className="absolute top-0 left-0 w-full h-full overflow-hidden transition-all duration-75 ease-out"
        style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
      >
        <img src={after} alt="After" className="absolute top-0 left-0 w-full h-full object-contain bg-slate-900" />
      </div>

      {/* Slider Line */}
      <div 
        className="absolute top-0 bottom-0 w-1 bg-white shadow-[0_0_10px_rgba(0,0,0,0.5)] z-10 pointer-events-none"
        style={{ left: `${sliderPos}%` }}
      >
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-lg border-2 border-indigo-600">
          <i className="fa-solid fa-arrows-left-right text-indigo-600 text-sm"></i>
        </div>
      </div>

      {/* Labels */}
      <div className="absolute bottom-4 left-4 z-20 px-3 py-1 bg-black/60 backdrop-blur-sm rounded-md text-xs font-bold uppercase tracking-widest text-white/80">
        После
      </div>
      <div className="absolute bottom-4 right-4 z-20 px-3 py-1 bg-black/60 backdrop-blur-sm rounded-md text-xs font-bold uppercase tracking-widest text-white/80">
        До
      </div>
    </div>
  );
};
