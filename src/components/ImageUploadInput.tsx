import React, { useState, useRef } from 'react';
import { Upload, Image as ImageIcon, X, RefreshCw, Link as LinkIcon, Check, Eye } from 'lucide-react';
import { getDirectImageUrl } from '../lib/imageUrl';

interface ImageUploadInputProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  recommendedSize?: string;
  maxDimension?: number;
  quality?: number;
  className?: string;
}

/**
 * 壓縮與縮小圖片至適當大小的 Base64 Data URL
 * 避免超出 Firestore 單一文件限制，同時保持清晰畫質
 */
export function compressImage(
  file: File,
  maxDimension = 1000,
  quality = 0.82
): Promise<{ dataUrl: string; sizeKb: number; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    // 檢查是否為圖片格式
    if (!file.type.startsWith('image/')) {
      reject(new Error('請選擇圖片檔案 (JPG, PNG, WEBP, GIF 等)'));
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;

        // 計算縮放尺寸保持原比例
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('瀏覽器 Canvas 初始化失敗'));
          return;
        }

        // 繪製至 Canvas
        ctx.drawImage(img, 0, 0, width, height);

        // 如果原圖是 PNG 且可能有透明背景，保留 PNG 或 WEBP
        const isPng = file.type === 'image/png';
        let outputType = isPng ? 'image/png' : 'image/webp';

        try {
          let dataUrl = canvas.toDataURL(outputType, quality);

          // 如果 PNG 導出過大 (>500KB)，改用 webp (支援透明度且體積小) 或 jpeg
          if (isPng && dataUrl.length > 500000) {
            try {
              dataUrl = canvas.toDataURL('image/webp', quality);
            } catch {
              dataUrl = canvas.toDataURL('image/jpeg', quality);
            }
          }

          const sizeKb = Math.round((dataUrl.length * 3) / 4 / 1024);
          resolve({ dataUrl, sizeKb, width, height });
        } catch (err) {
          // 兜底降級
          const fallbackDataUrl = canvas.toDataURL('image/jpeg', 0.8);
          const sizeKb = Math.round((fallbackDataUrl.length * 3) / 4 / 1024);
          resolve({ dataUrl: fallbackDataUrl, sizeKb, width, height });
        }
      };
      img.onerror = () => reject(new Error('無法載入圖片檔案'));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error('讀取檔案失敗'));
    reader.readAsDataURL(file);
  });
}

export const ImageUploadInput: React.FC<ImageUploadInputProps> = ({
  value,
  onChange,
  label,
  placeholder = '點擊上傳或拖曳圖片至此...',
  recommendedSize,
  maxDimension = 1000,
  quality = 0.82,
  className = ''
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<string | null>(null);
  const [showFullPreview, setShowFullPreview] = useState(false);

  const displayUrl = getDirectImageUrl(value);
  const isBase64 = value?.startsWith('data:image/');

  const handleFile = async (file: File) => {
    setErrorMsg(null);
    setProcessing(true);
    setSuccessInfo(null);

    try {
      const { dataUrl, sizeKb, width, height } = await compressImage(file, maxDimension, quality);
      onChange(dataUrl);
      setSuccessInfo(`上傳成功！已壓縮至 ${sizeKb} KB (${width}x${height}px)`);
      setTimeout(() => setSuccessInfo(null), 4000);
    } catch (err: any) {
      setErrorMsg(err.message || '圖片處理失敗，請重試');
      setTimeout(() => setErrorMsg(null), 5000);
    } finally {
      setProcessing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Label and Actions */}
      <div className="flex items-center justify-between">
        {label && (
          <label className="block text-[10px] text-white/40 uppercase font-bold tracking-wider">
            {label}
          </label>
        )}
        <div className="flex items-center gap-2">
          {recommendedSize && (
            <span className="text-[9px] text-white/30 hidden sm:inline-block">
              {recommendedSize}
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowUrlInput(!showUrlInput)}
            className="text-[9px] text-cyan-400/80 hover:text-cyan-300 flex items-center gap-1 transition-colors cursor-pointer"
            title="手動輸入或檢視圖片網址"
          >
            <LinkIcon size={10} />
            {showUrlInput ? '收起網址列' : '輸入網址'}
          </button>
        </div>
      </div>

      {/* Manual URL Input Bar (collapsible) */}
      {showUrlInput && (
        <div className="relative animate-in fade-in slide-in-from-top-1 duration-200">
          <input
            type="text"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder="貼上外部圖片網址 (https://... 或 data:...)"
            className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-cyan-300 outline-none focus:border-cyan-400/50"
          />
          {value && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="absolute right-2.5 top-2.5 text-white/30 hover:text-red-400 cursor-pointer"
              title="清除網址"
            >
              <X size={12} />
            </button>
          )}
        </div>
      )}

      {/* Main Upload / Preview Area */}
      {value ? (
        // Preview State with Actions
        <div className="relative glass rounded-xl border border-white/10 p-2.5 flex items-center gap-3 group">
          {/* Thumbnail preview */}
          <div
            onClick={() => setShowFullPreview(true)}
            className="relative w-14 h-14 rounded-lg overflow-hidden bg-black/50 shrink-0 border border-white/10 cursor-pointer group-hover:border-cyan-400/50 transition-colors"
            title="點擊查看大圖"
          >
            <img
              src={displayUrl}
              alt="預覽"
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src = 'https://placehold.co/100x100?text=Invalid+Image';
              }}
            />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
              <Eye size={14} className="text-white" />
            </div>
          </div>

          {/* Details */}
          <div className="flex-1 min-w-0 pr-2">
            <div className="flex items-center gap-2">
              <span className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider ${
                isBase64 
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' 
                  : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
              }`}>
                {isBase64 ? '本地直接上傳' : '外部網址'}
              </span>
              {isBase64 && (
                <span className="text-[9px] text-white/40">
                  約 {Math.round((value.length * 3) / 4 / 1024)} KB
                </span>
              )}
            </div>
            <p className="text-[10px] text-white/50 truncate font-mono mt-1">
              {isBase64 ? '已內嵌至資料庫 (免外部空間)' : value}
            </p>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={processing}
              className="px-2.5 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-[10px] font-bold text-white/80 hover:text-white flex items-center gap-1 transition-all cursor-pointer"
              title="更換新圖片"
            >
              <RefreshCw size={11} className={processing ? 'animate-spin' : ''} />
              {processing ? '處理中' : '更換'}
            </button>
            <button
              type="button"
              onClick={() => onChange('')}
              className="p-1.5 text-white/30 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer"
              title="清除圖片"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      ) : (
        // Empty State: Drag & Drop / Click Upload Button
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => !processing && fileInputRef.current?.click()}
          className={`relative border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center gap-2 ${
            isDragging
              ? 'border-cyan-400 bg-cyan-400/10 scale-[1.01]'
              : 'border-white/10 hover:border-cyan-400/40 hover:bg-white/5'
          } ${processing ? 'opacity-60 pointer-events-none' : ''}`}
        >
          <div className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center text-cyan-400 group-hover:scale-110 transition-transform">
            {processing ? (
              <RefreshCw size={18} className="animate-spin text-cyan-400" />
            ) : (
              <Upload size={18} />
            )}
          </div>
          <div>
            <p className="text-xs font-bold text-white/80">
              {processing ? '圖片壓縮中，請稍候...' : placeholder}
            </p>
            <p className="text-[9px] text-white/30 mt-0.5">
              支援 JPG、PNG、WEBP，自動最佳化壓縮直接寫入
            </p>
          </div>
        </div>
      )}

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files[0]) {
            handleFile(e.target.files[0]);
          }
        }}
      />

      {/* Messages */}
      {successInfo && (
        <p className="text-[10px] text-emerald-400 flex items-center gap-1 animate-in fade-in">
          <Check size={11} /> {successInfo}
        </p>
      )}
      {errorMsg && (
        <p className="text-[10px] text-red-400 flex items-center gap-1 animate-in fade-in">
          <X size={11} /> {errorMsg}
        </p>
      )}

      {/* Full Preview Modal */}
      {showFullPreview && value && (
        <div
          className="fixed inset-0 z-[999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setShowFullPreview(false)}
        >
          <div className="relative max-w-2xl max-h-[85vh] bg-[#111122] rounded-2xl p-3 border border-white/10 overflow-hidden shadow-2xl flex flex-col items-center">
            <button
              onClick={() => setShowFullPreview(false)}
              className="absolute top-3 right-3 p-1.5 bg-black/60 hover:bg-black text-white rounded-full transition-colors z-10"
            >
              <X size={16} />
            </button>
            <img
              src={displayUrl}
              alt="大圖預覽"
              className="max-h-[70vh] w-auto object-contain rounded-lg"
            />
            <div className="mt-3 text-center">
              <p className="text-xs text-white/70 font-mono">
                {isBase64 ? '直接上傳圖片 (Base64 資料)' : value}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
