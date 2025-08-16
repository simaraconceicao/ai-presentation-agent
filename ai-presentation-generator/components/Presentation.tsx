
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { PresentationData } from '../types';
import Slide from './Slide';
import { ArrowLeftIcon, ArrowRightIcon, ExpandIcon, MinimizeIcon } from './Icons';

interface PresentationProps {
  slides: PresentationData;
  autoFullscreen?: boolean;
}

export default function Presentation({ slides, autoFullscreen = false }: PresentationProps): React.ReactNode {
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const presentationRef = useRef<HTMLDivElement>(null);

  const goToNextSlide = useCallback(() => {
    setCurrentSlideIndex((prevIndex) => (prevIndex + 1) % slides.length);
  }, [slides.length]);

  const goToPrevSlide = useCallback(() => {
    setCurrentSlideIndex((prevIndex) => (prevIndex - 1 + slides.length) % slides.length);
  }, [slides.length]);

  const onFullscreenChange = useCallback(() => {
    setIsFullscreen(!!document.fullscreenElement);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!presentationRef.current) return;
    if (!document.fullscreenElement) {
      presentationRef.current.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable full-screen mode: ${err.message} (${err.name})`);
      });
    } else {
      document.exitFullscreen();
    }
  }, []);

  useEffect(() => {
    if (autoFullscreen) {
      const timer = setTimeout(() => {
        if (presentationRef.current && !document.fullscreenElement) {
           presentationRef.current.requestFullscreen().catch(err => {
              console.error(`Error attempting to enable full-screen mode on load: ${err.message} (${err.name})`);
           });
        }
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [autoFullscreen]);

  useEffect(() => {
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, [onFullscreenChange]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') {
        goToNextSlide();
      } else if (event.key === 'ArrowLeft') {
        goToPrevSlide();
      } else if (event.key === 'f') {
        event.preventDefault();
        toggleFullscreen();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [goToNextSlide, goToPrevSlide, toggleFullscreen]);

  return (
    <div 
      id="presentation-container"
      ref={presentationRef} 
      className="w-full max-w-4xl mx-auto flex flex-col gap-4 bg-gray-900 transition-all duration-300 ease-in-out fullscreen:p-4 fullscreen:h-screen fullscreen:justify-center"
    >
       <div className="relative aspect-video w-full rounded-xl overflow-hidden shadow-2xl shadow-purple-900/40 bg-gray-800">
        {slides.map((slide, index) => (
          <Slide
            key={index}
            slideData={slide}
            isActive={index === currentSlideIndex}
          />
        ))}
      </div>

      <div className="flex justify-between items-center p-2">
        <div className="flex items-center gap-4">
          <button
            onClick={goToPrevSlide}
            className="p-3 bg-gray-700/50 rounded-full hover:bg-purple-500 transition-all duration-200"
            aria-label="Previous Slide"
          >
            <ArrowLeftIcon />
          </button>
          <span className="text-lg font-medium text-gray-300">
            {currentSlideIndex + 1} / {slides.length}
          </span>
          <button
            onClick={goToNextSlide}
            className="p-3 bg-gray-700/50 rounded-full hover:bg-purple-500 transition-all duration-200"
            aria-label="Next Slide"
          >
            <ArrowRightIcon />
          </button>
          <button
            onClick={toggleFullscreen}
            className="p-3 bg-gray-700/50 rounded-full hover:bg-purple-500 transition-all duration-200"
            aria-label={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
          >
            {isFullscreen ? <MinimizeIcon /> : <ExpandIcon />}
          </button>
        </div>
      </div>
    </div>
  );
}
