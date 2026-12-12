interface LandingViewProps {
  projectTitle: string;
  homepageBackground?: string;
  onSelectRole: (role: 'crew' | 'manager') => void;
}

export function LandingView({
  projectTitle,
  homepageBackground,
  onSelectRole,
}: LandingViewProps) {
  const hasBackground = Boolean(homepageBackground?.trim());

  return (
    <div
      className="relative min-h-screen bg-white text-black flex items-center justify-center px-6 py-12 overflow-hidden bg-cover bg-center"
      style={
        hasBackground
          ? { backgroundImage: `url("${homepageBackground}")` }
          : undefined
      }
    >
      {/* Subtle studio paper depth on white, or soft light veil over custom background */}
      {hasBackground ? (
        <div className="absolute inset-0 bg-black/25 backdrop-blur-[1px]" />
      ) : (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, #ffffff 0%, #f8f8f7 100%)',
          }}
        />
      )}

      {/* Minimalist cinema viewfinder framing */}
      <div
        className={`pointer-events-none absolute inset-4 sm:inset-8 border transition-colors ${
          hasBackground ? 'border-white/35' : 'border-neutral-200/90'
        }`}
      >
        <span
          className={`absolute -top-px -left-px w-4 h-4 border-t-2 border-l-2 ${
            hasBackground ? 'border-white/80' : 'border-neutral-900'
          }`}
        />
        <span
          className={`absolute -top-px -right-px w-4 h-4 border-t-2 border-r-2 ${
            hasBackground ? 'border-white/80' : 'border-neutral-900'
          }`}
        />
        <span
          className={`absolute -bottom-px -left-px w-4 h-4 border-b-2 border-l-2 ${
            hasBackground ? 'border-white/80' : 'border-neutral-900'
          }`}
        />
        <span
          className={`absolute -bottom-px -right-px w-4 h-4 border-b-2 border-r-2 ${
            hasBackground ? 'border-white/80' : 'border-neutral-900'
          }`}
        />
      </div>

      {/* Main Content */}
      <div
        className={`relative z-10 w-full max-w-2xl flex flex-col items-center text-center transition-all ${
          hasBackground
            ? 'rounded-2xl bg-white/90 backdrop-blur-md border border-white/70 shadow-2xl px-8 py-14 sm:px-14 sm:py-16'
            : 'px-4 py-8'
        }`}
      >
        <h1 className="text-3xl sm:text-5xl font-semibold tracking-[-0.03em] leading-[1.12] text-neutral-950 max-w-xl text-balance">
          {projectTitle}
        </h1>

        <div className="w-12 h-px bg-neutral-300 my-9" />

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 w-full max-w-sm">
          <button
            type="button"
            onClick={() => onSelectRole('crew')}
            className="w-full sm:flex-1 rounded-full bg-black text-white text-[15px] font-medium tracking-wide px-9 py-4 shadow-[0_10px_24px_-10px_rgba(0,0,0,0.45)] hover:bg-neutral-800 hover:-translate-y-0.5 hover:shadow-[0_16px_30px_-10px_rgba(0,0,0,0.5)] active:translate-y-0 active:scale-[0.985] focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 transition-all duration-200 cursor-pointer"
          >
            Crew
          </button>

          <button
            type="button"
            onClick={() => onSelectRole('manager')}
            className="w-full sm:flex-1 rounded-full bg-black text-white text-[15px] font-medium tracking-wide px-9 py-4 shadow-[0_10px_24px_-10px_rgba(0,0,0,0.45)] hover:bg-neutral-800 hover:-translate-y-0.5 hover:shadow-[0_16px_30px_-10px_rgba(0,0,0,0.5)] active:translate-y-0 active:scale-[0.985] focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 transition-all duration-200 cursor-pointer"
          >
            Manager
          </button>
        </div>
      </div>
    </div>
  );
}
