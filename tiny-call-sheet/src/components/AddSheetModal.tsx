import { useState } from 'react';
import { Calendar, Plus, X } from 'lucide-react';
import type { ShootDay } from '../types/callSheet';
import { formatDateLocal, sortDaysByDate } from '../utils/timeline';

interface AddSheetModalProps {
  existingDays: ShootDay[];
  onCreateDay: (day: Omit<ShootDay, 'id' | 'scenes' | 'castCalls'>) => void;
  onClose: () => void;
}

function getSuggestedDate(existingDays: ShootDay[]): string {
  const sorted = sortDaysByDate(existingDays);
  if (sorted.length === 0) return formatDateLocal(new Date());
  const last = sorted[sorted.length - 1].date;
  const parts = last.split('-').map(Number);
  if (parts.length !== 3) return formatDateLocal(new Date());
  const next = new Date(parts[0], parts[1] - 1, parts[2] + 1);
  return formatDateLocal(next);
}

export function AddSheetModal({
  existingDays,
  onCreateDay,
  onClose,
}: AddSheetModalProps) {
  const [title, setTitle] = useState(`Day ${existingDays.length + 1} — Shoot`);
  const [summary, setSummary] = useState('');
  const [date, setDate] = useState(() => getSuggestedDate(existingDays));
  const [location, setLocation] = useState('');
  const [generalCallTime, setGeneralCallTime] = useState('07:30');
  const [wrapTime, setWrapTime] = useState('18:30');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!date || !generalCallTime) return;
    onCreateDay({
      title: title.trim() || `Day ${existingDays.length + 1}`,
      summary: summary.trim() || undefined,
      date,
      location: location.trim() || 'Location TBD',
      generalCallTime,
      wrapTime: wrapTime.trim() || undefined,
    });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-slate-700" />
            <h2 className="text-lg font-bold text-slate-900">Add Shoot Sheet</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Sheet Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Brief Day Summary
            </label>
            <input
              type="text"
              placeholder="e.g. Exterior cafe, market chase & rooftop night dialogue"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Shoot Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                General Call
              </label>
              <input
                type="time"
                required
                value={generalCallTime}
                onChange={(e) => setGeneralCallTime(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Default Basecamp / Location
            </label>
            <input
              type="text"
              placeholder="e.g. Marine Drive Walkway, Kochi"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Wrap Time (optional — defaults to 1 hr after last item)
            </label>
            <input
              type="time"
              value={wrapTime}
              onChange={(e) => setWrapTime(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Sheet</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
