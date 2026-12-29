import { useRef, useState } from 'react';

export function DetectionOverlay({
  imageUrl,
  imageRef,
  detections = [],
  drawEnabled = false,
  onAddManualBox,
  onSelectBox,
  selectedId,
}) {
  const containerRef = useRef(null);
  const [draft, setDraft] = useState(null);

  const getRelativePoint = (e) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    return { x, y };
  };

  const handlePointerDown = (e) => {
    if (!drawEnabled) return;
    e.preventDefault();
    const pt = getRelativePoint(e);
    setDraft({ startX: pt.x, startY: pt.y, x: pt.x, y: pt.y, width: 0, height: 0 });
  };

  const handlePointerMove = (e) => {
    if (!drawEnabled || !draft) return;
    const pt = getRelativePoint(e);
    setDraft((prev) => ({
      ...prev,
      x: Math.min(prev.startX, pt.x),
      y: Math.min(prev.startY, pt.y),
      width: Math.abs(pt.x - prev.startX),
      height: Math.abs(pt.y - prev.startY),
    }));
  };

  const handlePointerUp = () => {
    if (!drawEnabled || !draft) return;
    if (draft.width > 0.03 && draft.height > 0.03) {
      onAddManualBox?.({
        x: Number(draft.x.toFixed(4)),
        y: Number(draft.y.toFixed(4)),
        width: Number(draft.width.toFixed(4)),
        height: Number(draft.height.toFixed(4)),
      });
    }
    setDraft(null);
  };

  return (
    <div className="space-y-2">
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={`relative overflow-hidden rounded-2xl border border-slate-200 bg-navy-950 select-none dark:border-navy-700 ${
          drawEnabled ? 'cursor-crosshair touch-none' : ''
        }`}
      >
        <img
          ref={imageRef}
          src={imageUrl}
          alt="Road damage analysis preview"
          crossOrigin="anonymous"
          draggable={false}
          className="block max-h-[480px] w-full object-contain"
        />

        {/* Render existing bounding boxes */}
        <div className="pointer-events-none absolute inset-0">
          {detections.map((det) => {
            const isRejected = det.status === 'rejected';
            const isConfirmed = det.status === 'confirmed';
            const isSelected = selectedId === det.id;

            const borderClass = isRejected
              ? 'border-red-400/70 border-dashed bg-red-500/10'
              : isConfirmed
              ? 'border-emerald-400 bg-emerald-500/15'
              : det.source === 'manual'
              ? 'border-orange-400 bg-orange-500/15'
              : 'border-electric-400 bg-electric-500/15';

            const badgeClass = isRejected
              ? 'bg-red-600 text-white'
              : isConfirmed
              ? 'bg-emerald-600 text-white'
              : det.source === 'manual'
              ? 'bg-orange-500 text-white'
              : 'bg-electric-600 text-white';

            return (
              <div
                key={det.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectBox?.(det.id);
                }}
                style={{
                  left: `${det.x * 100}%`,
                  top: `${det.y * 100}%`,
                  width: `${det.width * 100}%`,
                  height: `${det.height * 100}%`,
                }}
                className={`pointer-events-auto absolute rounded-md border-2 transition-all ${borderClass} ${
                  isSelected ? 'ring-2 ring-white/90' : ''
                }`}
              >
                <span
                  className={`absolute -top-6 left-0 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-bold shadow whitespace-nowrap ${badgeClass}`}
                >
                  {det.label}
                  {det.source === 'ai' && typeof det.score === 'number'
                    ? ` ${Math.round(det.score * 100)}%`
                    : ' (manual)'}
                </span>
              </div>
            );
          })}

          {draft && (
            <div
              style={{
                left: `${draft.x * 100}%`,
                top: `${draft.y * 100}%`,
                width: `${draft.width * 100}%`,
                height: `${draft.height * 100}%`,
              }}
              className="absolute rounded-md border-2 border-dashed border-orange-400 bg-orange-500/20"
            />
          )}
        </div>
      </div>

      {drawEnabled && (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Manual annotation active: click and drag directly on the photo to mark each pothole or damaged region.
        </p>
      )}
    </div>
  );
}
