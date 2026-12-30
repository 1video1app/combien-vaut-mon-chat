import { useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import CombienVautMonChat from './CombienVautMonChat';
import { isMuted, setMuted } from './sfx';

export default function App() {
  const [muted, setMutedState] = useState(() => isMuted());

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    setMutedState(next);
  };

  return (
    <div className="bg-studio-grid min-h-screen text-[#F8FAFC]">
      <header className="sticky top-0 z-40 h-14 w-full border-b border-white/10 bg-[#07080F]/90 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-lg items-center justify-between gap-2 px-4">
          <span className="truncate font-mono text-xs font-bold tracking-wide text-[#F8FAFC]">
            <span className="text-[#22D3EE]">#01</span> · Combien vaut mon chat ?
          </span>
          <button
            type="button"
            onClick={handleToggleMute}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-200 transition hover:border-[#22D3EE]/50 hover:bg-[#22D3EE]/10"
            aria-label={muted ? 'Activer le son' : 'Couper le son'}
            title={muted ? 'Activer le son' : 'Couper le son'}
          >
            {muted ? (
              <VolumeX className="h-4 w-4 text-[#FF2E7E]" />
            ) : (
              <Volume2 className="h-4 w-4 text-[#22D3EE]" />
            )}
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-lg flex-col gap-3 px-4 py-4 sm:py-6">
        <CombienVautMonChat />
      </main>
    </div>
  );
}
