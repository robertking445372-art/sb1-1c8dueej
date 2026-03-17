import { useState, useEffect, useRef } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import { supabase, Annotation } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Highlighter,
  Type,
  Pencil,
  X,
  Save
} from 'lucide-react';

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface PDFViewerProps {
  pdfId: string;
  pdfUrl: string;
  onClose: () => void;
}

type ToolType = 'highlight' | 'text' | 'drawing' | null;

export function PDFViewer({ pdfId, pdfUrl, onClose }: PDFViewerProps) {
  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1.5);
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [activeTool, setActiveTool] = useState<ToolType>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentAnnotation, setCurrentAnnotation] = useState<Partial<Annotation> | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { user } = useAuth();

  useEffect(() => {
    loadAnnotations();
  }, [pdfId, pageNumber]);

  const loadAnnotations = async () => {
    const { data } = await supabase
      .from('annotations')
      .select('*')
      .eq('pdf_id', pdfId)
      .eq('page_number', pageNumber);

    if (data) setAnnotations(data as Annotation[]);
  };

  const onDocumentLoadSuccess = ({ numPages }: { numPages: number }) => {
    setNumPages(numPages);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!activeTool || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (activeTool === 'highlight') {
      setCurrentAnnotation({
        pdf_id: pdfId,
        user_id: user?.id,
        page_number: pageNumber,
        type: 'highlight',
        content: { x, y, width: 0, height: 30, color: '#FFEB3B' },
      });
      setIsDrawing(true);
    } else if (activeTool === 'text') {
      const text = prompt('Enter text:');
      if (text) {
        saveAnnotation({
          pdf_id: pdfId,
          user_id: user?.id,
          page_number: pageNumber,
          type: 'text',
          content: { x, y, text, color: '#000000' },
        });
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !currentAnnotation || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const width = x - (currentAnnotation.content?.x || 0);

    setCurrentAnnotation({
      ...currentAnnotation,
      content: { ...currentAnnotation.content, width },
    });
  };

  const handleMouseUp = () => {
    if (isDrawing && currentAnnotation) {
      saveAnnotation(currentAnnotation);
      setIsDrawing(false);
      setCurrentAnnotation(null);
    }
  };

  const saveAnnotation = async (annotation: Partial<Annotation>) => {
    const { error } = await supabase
      .from('annotations')
      .insert([annotation]);

    if (!error) {
      loadAnnotations();
      setActiveTool(null);
    }
  };

  const deleteAnnotation = async (id: string) => {
    const { error } = await supabase
      .from('annotations')
      .delete()
      .eq('id', id);

    if (!error) {
      loadAnnotations();
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900 z-50 flex flex-col">
      <div className="bg-slate-800 border-b border-slate-700 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-white" />
          </button>

          <div className="flex items-center gap-2 border-l border-slate-700 pl-4">
            <button
              onClick={() => setScale(s => Math.max(0.5, s - 0.25))}
              className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
            >
              <ZoomOut className="w-5 h-5 text-white" />
            </button>
            <span className="text-white text-sm font-medium min-w-[60px] text-center">
              {Math.round(scale * 100)}%
            </span>
            <button
              onClick={() => setScale(s => Math.min(3, s + 0.25))}
              className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
            >
              <ZoomIn className="w-5 h-5 text-white" />
            </button>
          </div>

          <div className="flex items-center gap-2 border-l border-slate-700 pl-4">
            <button
              onClick={() => setActiveTool(activeTool === 'highlight' ? null : 'highlight')}
              className={`p-2 rounded-lg transition-colors ${
                activeTool === 'highlight' ? 'bg-blue-600' : 'hover:bg-slate-700'
              }`}
            >
              <Highlighter className="w-5 h-5 text-white" />
            </button>
            <button
              onClick={() => setActiveTool(activeTool === 'text' ? null : 'text')}
              className={`p-2 rounded-lg transition-colors ${
                activeTool === 'text' ? 'bg-blue-600' : 'hover:bg-slate-700'
              }`}
            >
              <Type className="w-5 h-5 text-white" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={() => setPageNumber(p => Math.max(1, p - 1))}
            disabled={pageNumber <= 1}
            className="p-2 hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-5 h-5 text-white" />
          </button>
          <span className="text-white text-sm">
            Page {pageNumber} of {numPages}
          </span>
          <button
            onClick={() => setPageNumber(p => Math.min(numPages, p + 1))}
            disabled={pageNumber >= numPages}
            className="p-2 hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-5 h-5 text-white" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto bg-slate-800 flex items-center justify-center p-8">
        <div className="relative">
          <Document file={pdfUrl} onLoadSuccess={onDocumentLoadSuccess}>
            <Page
              pageNumber={pageNumber}
              scale={scale}
              renderTextLayer={true}
              renderAnnotationLayer={true}
            />
          </Document>

          <canvas
            ref={canvasRef}
            className="absolute top-0 left-0 cursor-crosshair"
            style={{
              width: '100%',
              height: '100%',
              pointerEvents: activeTool ? 'auto' : 'none',
            }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          />

          {annotations.map((annotation) => (
            <div
              key={annotation.id}
              className="absolute group"
              style={{
                left: annotation.content.x,
                top: annotation.content.y,
                width: annotation.content.width,
                height: annotation.content.height,
              }}
            >
              {annotation.type === 'highlight' && (
                <div
                  className="w-full h-full opacity-40"
                  style={{ backgroundColor: annotation.content.color }}
                />
              )}
              {annotation.type === 'text' && (
                <div
                  className="text-sm font-medium whitespace-nowrap"
                  style={{ color: annotation.content.color }}
                >
                  {annotation.content.text}
                </div>
              )}
              <button
                onClick={() => deleteAnnotation(annotation.id)}
                className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}

          {currentAnnotation && (
            <div
              className="absolute opacity-40"
              style={{
                left: currentAnnotation.content?.x,
                top: currentAnnotation.content?.y,
                width: currentAnnotation.content?.width,
                height: currentAnnotation.content?.height,
                backgroundColor: currentAnnotation.content?.color,
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
