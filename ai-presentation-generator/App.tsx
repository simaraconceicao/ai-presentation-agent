
import React, { useState, useEffect } from 'react';
import { PresentationData } from './types';
import Presentation from './components/Presentation';
import { BotMessageSquareIcon } from './components/Icons';

export default function App(): React.ReactNode {
  const [presentation, setPresentation] = useState<PresentationData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [autoFullscreen, setAutoFullscreen] = useState(false);

  useEffect(() => {
    const fetchPresentation = async () => {
      const params = new URLSearchParams(window.location.search);
      const id = params.get('id');

      if (params.get('fullscreen') === 'true') {
        setAutoFullscreen(true);
      }

      if (!id) {
        setError('No presentation ID found in the URL.');
        setIsLoading(false);
        return;
      }

      try {
        const response = await fetch(`/api/presentation/${id}`);
        if (!response.ok) {
          throw new Error(`Presentation not found or failed to load (status: ${response.status}).`);
        }
        const data = await response.json();
        setPresentation(data.slides);

      } catch (err) {
        console.error(err);
        setError(err instanceof Error ? err.message : 'An unknown error occurred.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchPresentation();
  }, []);

  if (isLoading) {
    return <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-4">
        <BotMessageSquareIcon className="w-16 h-16 text-purple-400 animate-pulse" />
        <h2 className="mt-4 text-2xl font-bold text-purple-300">Loading Presentation...</h2>
    </div>;
  }

  if (error) {
    return (
        <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-4">
            <div className="text-center p-8 bg-red-900/20 border border-red-500 rounded-lg">
                <h2 className="text-2xl font-bold text-red-400">Failed to Load Presentation</h2>
                <p className="mt-2 text-red-300">{error}</p>
            </div>
      </div>
    );
  }

  if (presentation) {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-4 selection:bg-purple-500 selection:text-white">
        <Presentation slides={presentation} onStartOver={() => window.location.href = '/'} autoFullscreen={autoFullscreen} />
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-4 text-center">
        <h1 className="text-4xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-indigo-600">
          AI Presentation Viewer
        </h1>
        <p className="mt-4 text-lg text-gray-300 max-w-2xl mx-auto">
          Please provide a presentation ID in the URL to view a presentation.
        </p>
    </div>
  )
}
