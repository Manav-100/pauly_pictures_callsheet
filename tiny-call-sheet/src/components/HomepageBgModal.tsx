import { useState } from 'react';
import { Image, RotateCcw, Upload, X } from 'lucide-react';

interface HomepageBgModalProps {
  projectTitle: string;
  currentBackground?: string;
  onSaveSettings: (title: string, background: string) => void;
  onClose: () => void;
}

function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const maxDim = 1400;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function HomepageBgModal({
  projectTitle,
  currentBackground = '',
  onSaveSettings,
  onClose,
}: HomepageBgModalProps) {
  const [titleInput, setTitleInput] = useState(projectTitle);
  const [urlInput, setUrlInput] = useState(
    currentBackground.startsWith('data:') ? '' : currentBackground
  );
  const [preview, setPreview] = useState(currentBackground);
  const [error, setError] = useState('');

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const compressed = await compressImageFile(file);
      setPreview(compressed);
      setUrlInput('');
    } catch {
      setError('Could not process that image. Please try a JPG or PNG.');
    }
  }

  function handleUrlChange(val: string) {
    setUrlInput(val);
    setPreview(val.trim());
    setError('');
  }

  function handleSave() {
    const cleanTitle = titleInput.trim() || projectTitle;
    onSaveSettings(cleanTitle, preview.trim());
    onClose();
  }

  function handleResetBg() {
    setPreview('');
    setUrlInput('');
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Image className="w-5 h-5 text-slate-700" />
            <h2 className="text-lg font-bold text-slate-900">
              Project &amp; Homepage Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Live Preview */}
          <div
            className="relative h-40 rounded-xl border border-slate-200 bg-white bg-cover bg-center flex flex-col items-center justify-center p-4 overflow-hidden"
            style={preview ? { backgroundImage: `url("${preview}")` } : undefined}
          >
            {preview && <div className="absolute inset-0 bg-white/75" />}
            <div className="relative z-10 text-center space-y-3">
              <p className="text-sm font-bold text-black px-2">
                {titleInput.trim() || projectTitle}
              </p>
              <div className="flex items-center justify-center gap-2">
                <span className="rounded-full bg-black text-white text-xs font-medium px-4 py-1.5">
                  Crew
                </span>
                <span className="rounded-full bg-black text-white text-xs font-medium px-4 py-1.5">
                  Manager
                </span>
              </div>
            </div>
          </div>

          {error && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Project / Production Name
            </label>
            <input
              type="text"
              placeholder="e.g. Pauly Junior Pictures Production No. 10"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Homepage Background URL (included in shared links)
            </label>
            <input
              type="url"
              placeholder="https://example.com/poster-still.jpg"
              value={urlInput}
              onChange={(e) => handleUrlChange(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-800 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Photo from Device</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
            <span className="text-[11px] text-slate-500">
              Saved locally in browser
            </span>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <button
            type="button"
            onClick={handleResetBg}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear Background
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-slate-900 hover:bg-slate-800 text-white cursor-pointer"
            >
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
