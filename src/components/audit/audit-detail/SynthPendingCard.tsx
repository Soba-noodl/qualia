import { Loader2 } from "lucide-react";

/** Progress card shown on the synth tab while Synth User Research runs in the background. */
export default function SynthPendingCard() {
  return (
    <div className="glass rounded-xl overflow-hidden">
      <div className="h-1 w-full bg-surface-1 overflow-hidden">
        <div className="h-full w-2/3 bg-primary animate-pulse rounded-full" />
      </div>
      <div role="status" aria-live="polite" aria-busy="true" className="px-6 py-8 flex flex-col items-center gap-4 text-center">
        <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
          <Loader2 className="h-6 w-6 text-primary animate-spin" aria-hidden="true" />
        </div>
        <div>
          <p className="text-sm font-medium text-foreground mb-1">Simulating user archetypes…</p>
          <p className="text-xs text-muted-foreground">Synth User Research is being generated in the background. This usually takes 20–40 seconds.</p>
        </div>
      </div>
    </div>
  );
}
