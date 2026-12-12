import { useState } from 'react';
import { Phone, Plus, Trash2, Users, X } from 'lucide-react';
import {
  DEPARTMENTS,
  type CrewMember,
  type Department,
} from '../types/callSheet';
import { normalizePhone } from '../utils/timeline';

interface ManageCrewModalProps {
  crew: CrewMember[];
  onAddCrew: (member: Omit<CrewMember, 'id'>) => void;
  onRemoveCrew: (id: string) => void;
  onClose: () => void;
}

export function ManageCrewModal({
  crew,
  onAddCrew,
  onRemoveCrew,
  onClose,
}: ManageCrewModalProps) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState<Department>('Camera');
  const [character, setCharacter] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanRole = role.trim();
    const cleanPhone = phone.trim();
    const normalized = normalizePhone(cleanPhone);

    if (!cleanName || !cleanRole || !normalized) {
      setError('Name, role, and a valid phone number are required.');
      return;
    }

    const exists = crew.some((c) => normalizePhone(c.phone) === normalized);
    if (exists) {
      setError('A crew member with this phone number is already registered.');
      return;
    }

    onAddCrew({
      name: cleanName,
      role: cleanRole,
      phone: cleanPhone,
      department,
      character: department === 'Cast' ? character.trim() || undefined : undefined,
    });

    setName('');
    setRole('');
    setPhone('');
    setCharacter('');
    setError('');
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-slate-700" />
            <h2 className="text-lg font-bold text-slate-900">Manage Crew</h2>
            <span className="text-xs font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
              {crew.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-6">
          <form
            onSubmit={handleSubmit}
            className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3"
          >
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Register Crew / Cast Member
            </h3>

            {error && (
              <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Full Name *"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              <input
                type="text"
                placeholder="Role (e.g. Gaffer, 1st AC, Actor) *"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              <input
                type="tel"
                placeholder="Phone Number (Unique ID) *"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value as Department)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            {department === 'Cast' && (
              <input
                type="text"
                placeholder="Character Name (e.g. Detective Maya)"
                value={character}
                onChange={(e) => setCharacter(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            )}

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium px-4 py-2 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add to Crew Directory</span>
            </button>
          </form>

          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Registered Production Roster
            </h3>
            {crew.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">
                No crew members registered yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {crew.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 bg-white"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-slate-900">
                          {member.name}
                        </span>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                          {member.department}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {member.role}
                        {member.character ? ` · Character: ${member.character}` : ''}
                      </p>
                      <a
                        href={`tel:${normalizePhone(member.phone)}`}
                        className="inline-flex items-center gap-1 text-xs text-sky-700 hover:underline mt-0.5"
                      >
                        <Phone className="w-3 h-3" />
                        {member.phone}
                      </a>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveCrew(member.id)}
                      title="Remove crew member"
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
