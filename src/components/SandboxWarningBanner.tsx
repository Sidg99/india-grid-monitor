export function SandboxWarningBanner() {
  return (
    <div className="border-b border-red-500/30 bg-red-950/40">
      <div className="max-w-screen-2xl mx-auto px-4 py-2 text-xs text-red-200">
        Electricity Maps sandbox mode detected. Values are intentionally inaccurate and should not be used as real grid data.
      </div>
    </div>
  );
}
