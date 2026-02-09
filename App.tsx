import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Upload, Image as ImageIcon, RotateCw, Sparkles, X, Info, Play, Pause, Video, Square } from 'lucide-react';
import { Viewer } from './components/Viewer';
import { generateSceneDescription } from './services/geminiService';

export default function App() {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [rotationSpeed, setRotationSpeed] = useState(2.0);
  const [isRecording, setIsRecording] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setImageSrc(url);
      setAnalysisResult(null);
      setShowAnalysis(false);
      setAutoRotate(false);
    }
  };

  const triggerUpload = () => {
    fileInputRef.current?.click();
  };

  const handleAnalyze = useCallback(async () => {
    if (!imageSrc) return;
    
    setIsAnalyzing(true);
    setShowAnalysis(true);
    
    try {
      const response = await fetch(imageSrc);
      const blob = await response.blob();
      
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64data = reader.result as string;
        const base64Content = base64data.split(',')[1];
        const mimeType = base64data.split(';')[0].split(':')[1];

        try {
          const description = await generateSceneDescription(base64Content, mimeType);
          setAnalysisResult(description);
        } catch (error) {
          console.error("Gemini analysis failed:", error);
          setAnalysisResult("Failed to analyze the scene. Please check your API key and try again.");
        } finally {
          setIsAnalyzing(false);
        }
      };
      reader.readAsDataURL(blob);
    } catch (e) {
      console.error("Error preparing image for analysis", e);
      setIsAnalyzing(false);
      setAnalysisResult("Error processing image file.");
    }
  }, [imageSrc]);

  const startRecording = () => {
    if (!canvasRef.current) return;

    try {
      const stream = canvasRef.current.captureStream(60); // 60 FPS
      const mimeType = MediaRecorder.isTypeSupported('video/mp4') ? 'video/mp4' : 'video/webm;codecs=vp9';
      
      const recorder = new MediaRecorder(stream, { 
        mimeType,
        videoBitsPerSecond: 5000000 // 5Mbps for high quality
      });

      chunksRef.current = [];
      
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        // Use mp4 extension if supported, otherwise webm (though some users force .mp4 naming on webm blobs)
        a.download = `panosphere-recording-${Date.now()}.${mimeType.includes('mp4') ? 'mp4' : 'webm'}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setShowAnalysis(false); // Hide analysis panel if open
    } catch (error) {
      console.error("Error starting recording:", error);
      alert("Screen recording is not supported in this browser or context.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  // Keyboard listener to stop recording with Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isRecording) {
        stopRecording();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isRecording]);

  return (
    <div className="relative w-full h-full bg-black text-white font-sans">
      <input
        type="file"
        accept="image/*"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Main 3D View */}
      <div className="absolute inset-0 z-0">
        {imageSrc ? (
          <Viewer 
            imageSrc={imageSrc} 
            autoRotate={autoRotate}
            autoRotateSpeed={rotationSpeed}
            onCanvasRef={(canvas) => { canvasRef.current = canvas; }}
          />
        ) : (
          /* Empty State */
          <div className="flex flex-col items-center justify-center h-full bg-gray-900 text-gray-400 p-6 text-center">
             <div className="max-w-md w-full border-2 border-dashed border-gray-700 rounded-2xl p-12 flex flex-col items-center hover:border-blue-500 hover:bg-gray-800 transition-colors cursor-pointer group" onClick={triggerUpload}>
                <div className="w-20 h-20 bg-gray-800 rounded-full flex items-center justify-center mb-6 group-hover:bg-blue-900 group-hover:text-blue-300 transition-colors">
                  <Upload size={32} />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">Upload Panorama</h2>
                <p className="mb-6 text-sm">Select a 360° equirectangular image (JPG/PNG) to view in 3D.</p>
                <button className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded-full font-medium transition-colors">
                  Choose File
                </button>
             </div>
             
             <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-gray-500 max-w-2xl">
                <div className="flex flex-col items-center">
                  <RotateCw className="mb-2 text-gray-400" size={20} />
                  <span>Full 720° Interaction</span>
                </div>
                <div className="flex flex-col items-center">
                  <ImageIcon className="mb-2 text-gray-400" size={20} />
                  <span>Supports 4K+ Textures</span>
                </div>
                <div className="flex flex-col items-center">
                  <Sparkles className="mb-2 text-gray-400" size={20} />
                  <span>AI Scene Analysis</span>
                </div>
             </div>
          </div>
        )}
      </div>

      {/* Overlay UI (Only visible when image is loaded) */}
      {imageSrc && (
        <>
          {/* Recording Overlay - Click to Stop */}
          {isRecording && (
            <div 
              className="absolute inset-0 z-50 cursor-pointer flex items-start justify-end p-8 bg-transparent"
              onClick={stopRecording}
              title="Click anywhere to stop recording"
            >
              <div className="flex items-center gap-2 bg-red-600/90 text-white px-4 py-2 rounded-full shadow-lg backdrop-blur animate-pulse">
                <Square size={16} fill="currentColor" />
                <span className="text-sm font-bold">Recording... (Click to Stop)</span>
              </div>
            </div>
          )}

          {/* Unified Controls (Hidden when recording) */}
          {!isRecording && (
            <>
              {/* Top Title (Minimal) */}
              <div className="absolute top-0 left-0 p-4 pointer-events-none opacity-50">
                <h1 className="text-sm font-bold text-white px-2 shadow-black drop-shadow-md">PanoSphere 360</h1>
              </div>

              {/* Analysis Panel */}
              {showAnalysis && (
                <div className="absolute right-4 top-20 w-80 max-w-[calc(100vw-2rem)] bg-black/80 backdrop-blur-xl border border-white/10 rounded-xl shadow-2xl overflow-hidden flex flex-col pointer-events-auto transition-all animate-in slide-in-from-right-10 fade-in duration-300 z-20">
                  <div className="flex items-center justify-between p-4 border-b border-white/10 bg-white/5">
                    <h3 className="font-semibold flex items-center gap-2 text-indigo-400">
                      <Sparkles size={16} />
                      AI Analysis
                    </h3>
                    <button onClick={() => setShowAnalysis(false)} className="text-gray-400 hover:text-white transition-colors">
                      <X size={18} />
                    </button>
                  </div>
                  <div className="p-4 max-h-[60vh] overflow-y-auto custom-scrollbar">
                    {isAnalyzing ? (
                      <div className="flex flex-col items-center justify-center py-8 space-y-4">
                        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                        <p className="text-sm text-gray-400 animate-pulse">Gemini is studying the view...</p>
                      </div>
                    ) : analysisResult ? (
                      <div className="prose prose-invert prose-sm">
                        <p className="text-gray-200 leading-relaxed whitespace-pre-wrap">{analysisResult}</p>
                      </div>
                    ) : (
                      <div className="text-center text-gray-500 py-8">
                        <Info className="mx-auto mb-2 opacity-50" size={24} />
                        <p>Click "Analyze Scene" to get an AI-generated description of this environment.</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Unified Bottom Control Bar */}
              <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 w-auto max-w-[95vw]">
                <div className="bg-black/70 backdrop-blur-xl px-4 py-3 rounded-2xl border border-white/10 shadow-2xl flex items-center gap-4 transition-all hover:bg-black/80">
                  
                  {/* Left: Actions */}
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={triggerUpload}
                      className="p-2 hover:bg-white/10 rounded-lg text-white/80 hover:text-white transition-colors"
                      title="Upload New Image"
                    >
                      <Upload size={20} />
                    </button>
                    <button 
                      onClick={handleAnalyze}
                      disabled={isAnalyzing}
                      className={`p-2 hover:bg-white/10 rounded-lg transition-colors ${isAnalyzing ? 'text-indigo-400 animate-pulse' : 'text-white/80 hover:text-indigo-400'}`}
                      title="Analyze with AI"
                    >
                      <Sparkles size={20} />
                    </button>
                  </div>

                  <div className="h-8 w-px bg-white/10"></div>

                  {/* Center: Playback & Speed */}
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => setAutoRotate(!autoRotate)}
                      className={`flex items-center justify-center w-10 h-10 rounded-full transition-all shrink-0 ${autoRotate ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'bg-white/10 text-white hover:bg-white/20'}`}
                      title={autoRotate ? "Pause Rotation" : "Auto Rotate"}
                    >
                      {autoRotate ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="ml-0.5" />}
                    </button>
                    
                    <div className="flex flex-col gap-0.5 w-32">
                      <div className="flex justify-between text-[10px] text-gray-400 font-medium uppercase tracking-wider">
                        <span>Speed</span>
                        <span className={autoRotate ? "text-indigo-300" : "text-gray-500"}>{rotationSpeed.toFixed(1)}x</span>
                      </div>
                      <input
                        type="range"
                        min="-5"
                        max="5"
                        step="0.5"
                        value={rotationSpeed}
                        onChange={(e) => setRotationSpeed(parseFloat(e.target.value))}
                        className="w-full h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500 hover:accent-indigo-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="h-8 w-px bg-white/10"></div>

                  {/* Right: Record */}
                  <div className="flex items-center gap-2">
                     <button
                        onClick={startRecording}
                        className="flex items-center gap-2 px-3 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 rounded-lg transition-colors border border-red-500/20"
                        title="Record Video (MP4)"
                     >
                        <Video size={18} />
                        <span className="text-xs font-medium">REC</span>
                     </button>
                  </div>

                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}