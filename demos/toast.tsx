"use client";
import { useEffect, useState } from "react";
import { Button } from "@/registry/captain/ui/material-button";
import { Toaster, toast } from "@/registry/captain/ui/toast";

function FauxApp({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none grid grid-cols-1 gap-6 overflow-hidden bg-ground p-5 sm:grid-cols-[132px_1fr] sm:px-6 ${className}`}>
      <div className="hidden content-start gap-2.5 sm:grid">
        {[70, 55, 62, 48, 66, 52].map((w, i) => (
          <i key={i} className="block h-2 rounded-[2px] bg-rim" style={{ width: `${w}%` }} />
        ))}
      </div>
      <div className="grid content-start gap-3">
        <i className="block h-3 w-2/5 rounded-[2px] bg-rim" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="grid gap-2 rounded-[8px] border border-rim-soft p-3">
            <i className="block h-2 w-1/2 rounded-[2px] bg-rim" />
            <i className="block h-2 w-5/6 rounded-[2px] bg-rim" />
          </div>
        ))}
      </div>
    </div>
  );
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const merge = () => toast.promise(wait(1800), { loading: "Merging #482 into main", success: "Merged #482 into main", description: "14 files, +412 −96", error: "Merge failed" });
const archive = () => toast("Archived run 1187", { description: "Fix invoice rounding", action: { label: "Undo", onClick: () => toast("Run 1187 restored") } });
const deploy = () => toast.error("Deploy to staging failed", { description: "Health check timed out", duration: Infinity });

export default function ToastDemo() {
  const [wide, setWide] = useState(true);
  useEffect(() => {
    const q = matchMedia("(min-width: 640px)");
    const set = () => setWide(q.matches);
    set();
    q.addEventListener("change", set);
    // A deck to look at on load, newest in front. The merge is a promise, so it lands as done with the time it took.
    const timers = [
      setTimeout(() => toast.error("Deploy to staging failed", { description: "Health check timed out", duration: Infinity }), 40),
      setTimeout(() => toast("Archived run 1187", { description: "Fix invoice rounding", duration: Infinity, action: { label: "Undo", onClick: () => toast("Run 1187 restored") } }), 120),
      setTimeout(() => toast.promise(wait(450), { loading: "Merging #482 into main", success: "Merged #482 into main", description: "14 files, +412 −96", error: "Merge failed" }), 200),
    ];
    return () => {
      q.removeEventListener("change", set);
      timers.forEach(clearTimeout);
      toast.dismiss();
    };
  }, []);
  return (
    <div data-stage="" className="relative mx-auto h-[440px] w-full max-w-[640px] overflow-hidden rounded-[12px] border border-rim-soft">
      <FauxApp className="absolute inset-0 pt-16!" />
      <div className="absolute inset-x-0 top-0 z-10 flex items-center gap-2 border-b border-rim-soft bg-surface px-4 py-2.5">
        <Button size="sm" material="ink" colour="graphite" onClick={merge}>Merge #482</Button>
        <Button size="sm" material="ink" colour="paper" onClick={archive}>Archive run</Button>
        <Button size="sm" material="ink" colour="paper" onClick={deploy}>Deploy</Button>
      </div>
      <Toaster inline position={wide ? "bottom-right" : "bottom-center"} width={340} duration={10000} />
    </div>
  );
}
