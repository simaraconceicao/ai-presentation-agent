import React from 'react';
import { SlideData } from '../types';

interface SlideProps {
  slideData: SlideData;
  isActive: boolean;
}

export default function Slide({ slideData, isActive }: SlideProps): React.ReactNode {
  const { title, content, imageUrl } = slideData;

  const hasImage = imageUrl && imageUrl.trim() !== '';

  return (
    <div
      className={`absolute inset-0 w-full h-full transition-opacity duration-700 ease-in-out ${isActive ? 'opacity-100' : 'opacity-0'}`}
    >
      {hasImage ? (
        <>
          <div
            className="absolute inset-0 bg-cover bg-center transition-transform duration-1000 ease-in-out"
            style={{ 
              backgroundImage: `url(${imageUrl})`,
              transform: isActive ? 'scale(1)' : 'scale(1.1)',
            }}
          />
          <div className="absolute inset-0 bg-black/60" />
        </>
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-gray-800 via-gray-900 to-purple-900/50" />
      )}
      
      <div className="relative w-full h-full flex flex-col justify-end p-8 md:p-12 text-white">
        <div className={`transition-all duration-700 ease-in-out ${isActive ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <h2 className="text-3xl md:text-5xl font-black tracking-tight drop-shadow-lg">
            {title}
          </h2>
          <ul className="mt-4 space-y-2 text-lg md:text-xl list-disc list-inside drop-shadow-md">
            {content.split('\n').filter(point => point.trim()).map((point, index) => (
              <li key={index}>{point.replace(/^- /, '')}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}