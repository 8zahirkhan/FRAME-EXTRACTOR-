
import React, { useState, useRef, useMemo } from 'react';
import { 
  Upload, 
  Video, 
  Image as ImageIcon, 
  Download, 
  Play, 
  Loader2, 
  Trash2, 
  Settings2,
  Cpu,
  Maximize2,
  CheckCircle2,
  Square,
  CheckSquare,
  FileArchive
} from 'lucide-react';
import JSZip from 'jszip';
import { extractFrames } from './services/videoService';
import { analyzeFrame } from './services/geminiService';
import { VideoFrame, ProcessingStatus, ExtractionOptions } from './types';

const App: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [frames, setFrames] = useState<VideoFrame[]>([]);
  const [status, setStatus] = useState<ProcessingStatus>(ProcessingStatus.IDLE);
  const [progress, setProgress] = useState(0);
  const [options, setOptions] = useState<ExtractionOptions>({ mode: 'interval', fps: 1 });
  const [selectedFrame, setSelectedFrame] = useState<VideoFrame | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedFrameIds, setSelectedFrameIds] = useState<Set<string>>(new Set());
  const [isZipping, setIsZipping] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setFrames([]);
      setSelectedFrameIds(new Set());
      setStatus(ProcessingStatus.IDLE);
    }
  };

  const startExtraction = async () => {
    if (!file) return;

    setStatus(ProcessingStatus.PROCESSING);
    setProgress(0);
    setSelectedFrameIds(new Set());

    try {
      const extractedFrames = await extractFrames(file, options, (p) => setProgress(p));
      setFrames(extractedFrames);
      setStatus(ProcessingStatus.COMPLETED);
    } catch (err) {
      console.error(err);
      setStatus(ProcessingStatus.ERROR);
    }
  };

  const handleAnalyze = async (frame: VideoFrame) => {
    if (isAnalyzing) return;
    setIsAnalyzing(true);
    try {
      const result = await analyzeFrame(frame.dataUrl);
      setFrames(prev => prev.map(f => f.id === frame.id ? { ...f, analysis: result } : f));
      if (selectedFrame?.id === frame.id) {
        setSelectedFrame(prev => prev ? { ...prev, analysis: result } : null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const downloadFrame = (frame: VideoFrame) => {
    const link = document.createElement('a');
    link.href = frame.dataUrl;
    link.download = `frame-${frame.timestamp.toFixed(2)}.png`;
    link.click();
  };

  const downloadArchive = async (framesToZip: VideoFrame[]) => {
    if (framesToZip.length === 0) return;
    setIsZipping(true);
    try {
      const zip = new JSZip();
      const folder = zip.folder("extracted_frames");
      
      framesToZip.forEach((frame, index) => {
        const base64Data = frame.dataUrl.split(',')[1];
        folder?.file(`frame_${index + 1}_${frame.timestamp.toFixed(2)}s.png`, base64Data, { base64: true });
      });

      const content = await zip.generateAsync({ type: "blob" });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(content);
      link.download = "HD_Frames_Archive.zip";
      link.click();
    } catch (error) {
      console.error("Zipping failed:", error);
    } finally {
      setIsZipping(false);
    }
  };

  const toggleFrameSelection = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedFrameIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedFrameIds.size === frames.length) {
      setSelectedFrameIds(new Set());
    } else {
      setSelectedFrameIds(new Set(frames.map(f => f.id)));
    }
  };

  const reset = () => {
    setFile(null);
    setFrames([]);
    setSelectedFrameIds(new Set());
    setStatus(ProcessingStatus.IDLE);
    setSelectedFrame(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const selectedFramesList = useMemo(() => 
    frames.filter(f => selectedFrameIds.has(f.id)), 
  [frames, selectedFrameIds]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 lg:py-12">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-blue-600 rounded-2xl shadow-lg shadow-blue-500/20">
            <Video className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
              HD Frame Extractor Pro
            </h1>
            <p className="text-slate-400 text-sm font-medium">Extract 100% original quality frames with AI analysis</p>
          </div>
        </div>

        {file && (
          <button 
            onClick={reset}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-red-900/40 text-slate-300 hover:text-red-400 transition-all rounded-xl border border-slate-700"
          >
            <Trash2 className="w-4 h-4" />
            <span>Reset Project</span>
          </button>
        )}
      </header>

      {/* Main Content Area */}
      {!file ? (
        <div 
          onClick={() => fileInputRef.current?.click()}
          className="group relative h-[400px] flex flex-col items-center justify-center border-2 border-dashed border-slate-700 hover:border-blue-500 rounded-3xl cursor-pointer transition-all duration-300 bg-slate-900/50 hover:bg-slate-900 overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-blue-600/5 to-purple-600/5 opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="relative z-10 flex flex-col items-center gap-4">
            <div className="p-6 bg-slate-800 rounded-full group-hover:scale-110 transition-transform duration-300 border border-slate-700">
              <Upload className="w-12 h-12 text-blue-400" />
            </div>
            <div className="text-center">
              <h3 className="text-xl font-semibold mb-2">Drop your video here</h3>
              <p className="text-slate-400">Supports MP4, WebM, MOV and more</p>
            </div>
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="video/*" 
              onChange={handleFileChange} 
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Controls Sidebar */}
          <div className="lg:col-span-4 space-y-6">
            <div className="glass rounded-3xl p-6 space-y-6">
              <div className="flex items-center gap-2 text-blue-400 mb-2">
                <Settings2 className="w-5 h-5" />
                <h2 className="font-semibold">Extraction Settings</h2>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-400">Extraction Mode</label>
                  <select 
                    value={options.mode}
                    onChange={(e) => setOptions({ ...options, mode: e.target.value as any })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="interval">Specific Interval (FPS)</option>
                    <option value="custom">Fixed Number of Frames</option>
                    <option value="all">High-Density Extract (~10 FPS)</option>
                  </select>
                </div>

                {options.mode === 'interval' && (
                  <div className="space-y-2 animate-in slide-in-from-top duration-300">
                    <label className="text-sm font-medium text-slate-400">Frames Per Second</label>
                    <input 
                      type="number" 
                      min="0.1" 
                      max="60" 
                      step="0.1"
                      value={options.fps}
                      onChange={(e) => setOptions({ ...options, fps: parseFloat(e.target.value) })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm focus:outline-none"
                    />
                  </div>
                )}

                {options.mode === 'custom' && (
                  <div className="space-y-2 animate-in slide-in-from-top duration-300">
                    <label className="text-sm font-medium text-slate-400">Total Frames to Extract</label>
                    <input 
                      type="number" 
                      min="1" 
                      max="1000"
                      value={options.customCount}
                      onChange={(e) => setOptions({ ...options, customCount: parseInt(e.target.value) })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm focus:outline-none"
                    />
                  </div>
                )}

                {status === ProcessingStatus.IDLE && (
                  <button 
                    onClick={startExtraction}
                    className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-xl shadow-blue-900/20 active:scale-[0.98]"
                  >
                    <Play className="w-5 h-5" />
                    Start Extraction
                  </button>
                )}

                {status === ProcessingStatus.PROCESSING && (
                  <div className="space-y-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-400">Processing...</span>
                      <span className="text-blue-400 font-bold">{progress.toFixed(0)}%</span>
                    </div>
                    <div className="h-3 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                      <div 
                        className="h-full bg-blue-500 transition-all duration-300" 
                        style={{ width: `${progress}%` }} 
                      />
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 justify-center">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      Saving frames as lossless PNG
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Video Preview Small */}
            <div className="glass rounded-3xl p-4 overflow-hidden">
               <div className="flex items-center gap-2 text-slate-400 mb-3 px-2">
                <Video className="w-4 h-4" />
                <span className="text-xs font-semibold uppercase tracking-wider">File Details</span>
              </div>
              <div className="space-y-1 px-2 mb-4">
                <p className="text-sm font-medium truncate">{file.name}</p>
                <p className="text-xs text-slate-500">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
              </div>
              <video 
                src={URL.createObjectURL(file)} 
                className="w-full rounded-2xl border border-slate-700 aspect-video object-cover" 
                controls
              />
            </div>
          </div>

          {/* Results Area */}
          <div className="lg:col-span-8">
            {status === ProcessingStatus.IDLE && (
              <div className="h-full flex flex-col items-center justify-center text-center p-12 border-2 border-dashed border-slate-800 rounded-3xl opacity-50">
                <ImageIcon className="w-16 h-16 text-slate-700 mb-4" />
                <h3 className="text-xl font-medium text-slate-600">Extracted frames will appear here</h3>
              </div>
            )}

            {frames.length > 0 && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass p-4 rounded-3xl">
                  <div className="flex items-center gap-4">
                    <h2 className="text-xl font-bold flex items-center gap-2">
                      <ImageIcon className="text-blue-500 w-5 h-5" />
                      Gallery
                    </h2>
                    <span className="bg-slate-800 text-slate-400 px-3 py-1 rounded-full text-xs font-medium">
                      {frames.length} Total
                    </span>
                    {selectedFrameIds.size > 0 && (
                      <span className="bg-blue-600/20 text-blue-400 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-2">
                        <CheckCircle2 className="w-3 h-3" />
                        {selectedFrameIds.size} Selected
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button 
                      onClick={toggleSelectAll}
                      className="flex items-center gap-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition-all"
                    >
                      {selectedFrameIds.size === frames.length ? <Square className="w-3.5 h-3.5" /> : <CheckSquare className="w-3.5 h-3.5" />}
                      <span>{selectedFrameIds.size === frames.length ? 'Deselect All' : 'Select All'}</span>
                    </button>
                    
                    <button 
                      onClick={() => downloadArchive(selectedFrameIds.size > 0 ? selectedFramesList : frames)}
                      disabled={isZipping}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-blue-500/20 disabled:opacity-50"
                    >
                      {isZipping ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileArchive className="w-3.5 h-3.5" />}
                      <span>{selectedFrameIds.size > 0 ? `Download Selected (${selectedFrameIds.size})` : 'Download All'}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
                  {frames.map((frame) => {
                    const isSelected = selectedFrameIds.has(frame.id);
                    return (
                      <div 
                        key={frame.id}
                        className={`group relative glass rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 ${isSelected ? 'ring-4 ring-blue-500 scale-[0.98]' : 'hover:ring-2 hover:ring-slate-500'}`}
                        onClick={() => setSelectedFrame(frame)}
                      >
                        <img 
                          src={frame.dataUrl} 
                          alt={`Frame at ${frame.timestamp}`} 
                          className="w-full aspect-video object-cover"
                        />
                        
                        {/* Checkbox Overlay */}
                        <div 
                          onClick={(e) => toggleFrameSelection(frame.id, e)}
                          className={`absolute top-2 left-2 z-10 p-1 rounded-lg transition-all ${isSelected ? 'bg-blue-500 text-white shadow-lg' : 'bg-black/40 text-slate-300 opacity-0 group-hover:opacity-100'}`}
                        >
                          {isSelected ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5" />}
                        </div>

                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2">
                          <Maximize2 className="w-8 h-8 text-white mb-2" />
                          <span className="text-xs text-slate-300 font-medium">{frame.timestamp.toFixed(2)}s</span>
                        </div>
                        
                        <div className="absolute bottom-2 left-2 right-2 flex justify-between items-end pointer-events-none">
                           <div className="bg-black/40 backdrop-blur-md px-2 py-0.5 rounded-lg text-[10px] text-white">
                            {frame.width}x{frame.height}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Frame Detail Modal */}
      {selectedFrame && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 lg:p-8 bg-black/95 backdrop-blur-md animate-in fade-in duration-300">
          <div className="relative glass w-full max-w-6xl rounded-[40px] overflow-hidden flex flex-col lg:flex-row shadow-2xl border border-white/10">
            <button 
              onClick={() => setSelectedFrame(null)}
              className="absolute top-6 right-6 z-10 p-2 bg-black/40 hover:bg-red-500/80 rounded-full transition-all text-white border border-white/10"
            >
              <Trash2 className="w-6 h-6 transform rotate-45" />
            </button>

            {/* Left: Image */}
            <div className="lg:w-2/3 bg-black flex items-center justify-center p-4 lg:p-12">
              <img 
                src={selectedFrame.dataUrl} 
                className="max-w-full max-h-[85vh] object-contain shadow-2xl rounded-2xl"
              />
            </div>

            {/* Right: Info & AI */}
            <div className="lg:w-1/3 p-8 bg-slate-900 overflow-y-auto max-h-[85vh] lg:max-h-none border-l border-slate-800">
              <div className="space-y-8">
                <div>
                  <h3 className="text-xs font-bold text-blue-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <Maximize2 className="w-3 h-3" />
                    Frame metadata
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700">
                      <p className="text-slate-500 text-[10px] uppercase font-bold mb-1">Timestamp</p>
                      <p className="text-xl font-semibold">{selectedFrame.timestamp.toFixed(3)}s</p>
                    </div>
                    <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700">
                      <p className="text-slate-500 text-[10px] uppercase font-bold mb-1">Resolution</p>
                      <p className="text-xl font-semibold">{selectedFrame.width}x{selectedFrame.height}</p>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xs font-bold text-purple-400 uppercase tracking-widest flex items-center gap-2">
                      <Cpu className="w-3 h-3" />
                      AI Analysis
                    </h3>
                    {!selectedFrame.analysis && (
                      <button 
                        onClick={() => handleAnalyze(selectedFrame)}
                        disabled={isAnalyzing}
                        className="text-xs bg-purple-600 hover:bg-purple-500 text-white px-3 py-1.5 rounded-lg font-bold transition-all disabled:opacity-50 shadow-lg shadow-purple-500/20"
                      >
                        {isAnalyzing ? 'Analyzing...' : 'Generate Analysis'}
                      </button>
                    )}
                  </div>
                  
                  {isAnalyzing ? (
                    <div className="space-y-3 animate-pulse">
                      <div className="h-4 bg-slate-800 rounded w-full"></div>
                      <div className="h-4 bg-slate-800 rounded w-5/6"></div>
                      <div className="h-4 bg-slate-800 rounded w-4/6"></div>
                    </div>
                  ) : selectedFrame.analysis ? (
                    <div className="prose prose-invert prose-sm">
                      <p className="text-slate-300 leading-relaxed italic bg-slate-800/30 p-4 rounded-2xl border border-purple-500/20 shadow-inner">
                        "{selectedFrame.analysis}"
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500 italic">No analysis generated yet. Click above to analyze this frame with Gemini AI.</p>
                  )}
                </div>

                <div className="pt-4 space-y-3">
                  <div className="flex gap-2">
                    <button 
                      onClick={() => downloadFrame(selectedFrame)}
                      className="flex-1 py-4 bg-white text-slate-900 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-slate-100 transition-all shadow-xl shadow-white/5 active:scale-95"
                    >
                      <Download className="w-5 h-5" />
                      Save Image
                    </button>
                    <button 
                      onClick={(e) => {
                        toggleFrameSelection(selectedFrame.id, e);
                        setSelectedFrame(null);
                      }}
                      className={`px-4 py-4 rounded-2xl transition-all border ${selectedFrameIds.has(selectedFrame.id) ? 'bg-blue-600 border-blue-500' : 'bg-slate-800 border-slate-700 hover:bg-slate-700'}`}
                    >
                       {selectedFrameIds.has(selectedFrame.id) ? <CheckSquare className="w-6 h-6" /> : <Square className="w-6 h-6" />}
                    </button>
                  </div>
                  <p className="text-[10px] text-center text-slate-600 uppercase tracking-widest font-bold">
                    100% Original HD • Lossless PNG
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer Info */}
      <footer className="mt-24 pt-12 border-t border-slate-900 text-center space-y-4">
        <div className="flex flex-wrap items-center justify-center gap-8 opacity-40">
           <div className="flex items-center gap-2">
            <ImageIcon className="w-5 h-5" />
            <span className="text-xs font-bold tracking-widest uppercase">Lossless PNG</span>
           </div>
           <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5" />
            <span className="text-xs font-bold tracking-widest uppercase">Gemini Powered</span>
           </div>
           <div className="flex items-center gap-2">
            <FileArchive className="w-5 h-5" />
            <span className="text-xs font-bold tracking-widest uppercase">Batch Export</span>
           </div>
        </div>
        <p className="text-slate-600 text-xs font-medium uppercase tracking-widest">Built for professionals requiring pixel-perfect video frames.</p>
      </footer>
    </div>
  );
};

export default App;
