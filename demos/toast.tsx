"use client";
import { useEffect } from "react";
import { Toaster, toast } from "@/registry/captain/ui/toast";

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function merge() {
  toast.promise(wait(1800), {
    loading: "Merging #482 into main",
    success: "Merged #482 into main",
    description: "14 files, +412 −96",
    error: "Merge failed",
  });
}
function archive() {
  toast("Archived run 1187", { description: "Fix invoice rounding, $0.84", action: { label: "Undo", onClick: () => toast("Run 1187 restored") } });
}
function deploy() {
  toast.error("Deploy to staging failed", { description: "Health check timed out after 30s on step 4 of 6." });
}

export default function ToastDemo() {
  useEffect(() => {
    // A deck to look at on load. The merge is a promise, so it lands as done with the time it took.
    const timers = [
      setTimeout(
        () =>
          toast.promise(wait(450), {
            loading: "Merging #482 into main",
            success: "Merged #482 into main",
            description: "14 files, +412 −96",
            error: "Merge failed",
          }),
        40,
      ),
      setTimeout(() => toast("Archived run 1187", { description: "Fix invoice rounding, $0.84", duration: Infinity, action: { label: "Undo", onClick: () => toast("Run 1187 restored") } }), 120),
      setTimeout(() => toast.error("Deploy to staging failed", { description: "Health check timed out after 30s on step 4 of 6.", duration: Infinity }), 200),
    ];
    return () => {
      timers.forEach(clearTimeout);
      toast.dismiss();
    };
  }, []);
  return (
    <div className="relative mx-auto h-[420px] w-full max-w-[720px] sm:h-[360px]">
      <div className="flex flex-wrap items-center justify-center gap-1">
        <button type="button" onClick={merge} className="pressable h-10 rounded-inner bg-primary px-4 text-[14.5px] font-medium text-primary-ink focus-visible:shadow-[inset_0_0_0_40px_var(--captain-accent-tint)]">
          Merge #482
        </button>
        <button type="button" onClick={archive} className="pressable h-10 rounded-inner px-3.5 text-[14.5px] font-medium text-ink-2 transition-colors hover:bg-hover hover:text-ink focus-visible:bg-hover">
          Archive run
        </button>
        <button type="button" onClick={deploy} className="pressable h-10 rounded-inner px-3.5 text-[14.5px] font-medium text-ink-2 transition-colors hover:bg-hover hover:text-ink focus-visible:bg-hover">
          Deploy to staging
        </button>
      </div>
      <Toaster inline expand position="bottom-center" width={480} duration={10000} />
    </div>
  );
}
