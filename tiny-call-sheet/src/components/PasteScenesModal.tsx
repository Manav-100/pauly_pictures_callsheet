import { useMemo, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import type { Scene } from '../types/callSheet';
import { parseScenesFromText } from '../utils/parseScenes';
import { formatTimeDisplay } from '../utils/timeline';

interface PasteScenesModalProps {
  onImportScenes: (scenes: Omit<Scene, 'id'>[]) => void;
  onClose: () => void;
}

const SAMPLE_TEXT = `08:30 - Sc 2A - EXT. COFFEE SHOP - Lead arrives on scooter (Camera, Sound, Cast)
Scene 4 | 10:45 AM | INT. OFFICE - Heated phone call | Camera, Lighting, Sound, Cast
14:00 - Sc 6B - EXT. MARKET LANE - Tracking shot through crowd (Camera, Grip & Electric)`;

export function PasteScenesModal({
  onImportScenes,
  onClose,
}: PasteScenesModalProps) {
  const [rawText, setRawText] = useState('');
  const parsed = useMemo(() => parseScenesFromText(rawText), [rawText]);

  function handleImport() {
    if (parsed.length === 0) return;
    onImportScenes(parsed);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-500" />
            <h2 className="text-lg font-bold text-slate-900">
              Smart Paste Scenes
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

        <div className="p-5 overflow-y-auto space-y-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-slate-600">
              Paste one scene per line (supports 12h/24h times, scene numbers, and department tags).
            </p>
            <button
              type="button"
              onClick={() => setRawText(SAMPLE_TEXT)}
              className="shrink-0 text-xs font-semibold text-sky-700 hover:underline cursor-pointer"
            >
              Insert Example
            </button>
          </div>

          <textarea
            rows={5}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={SAMPLE_TEXT}
            className="w-full rounded-xl border border-slate-300 p-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-slate-900"
          />

          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Detected Preview ({parsed.length})
            </h3>
            {parsed.length === 0 ? (
              <p className="text-xs text-slate-400 py-3">
                Start typing or paste a scene list above to preview parsed rows.
              </p>
            ) : (
              <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
                {parsed.map((scene, idx) => (
                  <div
                    key={`${scene.sceneNumber}-${idx}`}
                    className="px-3 py-2.5 flex items-start justify-between gap-3 text-sm bg-slate-50/70"
                  >
                    <div>
                      <span className="font-mono text-xs font-bold text-slate-700 mr-2">
                        {formatTimeDisplay(scene.time)}
                      </span>
                      <span className="font-semibold text-slate-900">
                        Scene {scene.sceneNumber}
                      </span>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {scene.description}
                      </p>
                    </div>
                    <span className="text-[11px] text-slate-500 shrink-0">
                      {scene.departments.length > 0
                        ? scene.departments.join(', ')
                        : 'All Depts'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 flex items-center justify-end gap-2 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={parsed.length === 0}
            onClick={handleImport}
            className="px-4 py-2 rounded-lg text-sm font-semibold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Add {parsed.length} {parsed.length === 1 ? 'Scene' : 'Scenes'}
          </button>
        </div>
      </div>
    </div>
  );
}
