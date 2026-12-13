import type { PlotSpec, Room, TemplateId } from '../types/blueprint';

interface BlueprintThumbnailProps {
  rooms?: Room[];
  plot?: PlotSpec;
  templateId?: TemplateId;
}

/**
 * Renders crisp architectural white-on-blue SVG miniature floorplans
 * for Homepage project cards and Add New Project template tiles.
 */
export function BlueprintThumbnail({ rooms, plot, templateId }: BlueprintThumbnailProps) {
  if (rooms && plot) {
    const floorRooms = rooms.filter((r) => r.floor === 0);
    const pad = 1.5;
    const vw = plot.widthM + pad * 2;
    const vh = plot.lengthM + pad * 2;

    return (
      <svg
        viewBox={`0 0 ${vw} ${vh}`}
        width="100%"
        height="100%"
        style={{ display: 'block' }}
        aria-hidden="true"
      >
        {/* Subtle plot boundary */}
        <rect
          x={pad}
          y={pad}
          width={plot.widthM}
          height={plot.lengthM}
          fill="rgba(11, 51, 82, 0.55)"
          stroke="rgba(197, 226, 246, 0.32)"
          strokeWidth="0.3"
          strokeDasharray="0.8 0.6"
        />
        {floorRooms.map((rm) => (
          <g key={rm.id}>
            <rect
              x={pad + rm.x}
              y={pad + rm.y}
              width={rm.width}
              height={rm.height}
              fill="rgba(26, 98, 150, 0.45)"
              stroke="#eef8ff"
              strokeWidth="0.42"
            />
            {/* Minimal door swing hint */}
            <path
              d={`M ${pad + rm.x + rm.width * 0.35} ${pad + rm.y + rm.height} A 1.1 1.1 0 0 1 ${pad + rm.x + rm.width * 0.35 + 1.1} ${pad + rm.y + rm.height - 1.1}`}
              fill="none"
              stroke="rgba(197, 226, 246, 0.7)"
              strokeWidth="0.22"
            />
          </g>
        ))}
      </svg>
    );
  }

  // Stylized architectural SVG thumbnails for each template card
  return (
    <svg viewBox="0 0 100 62" width="100%" height="100%" aria-hidden="true">
      <rect x="4" y="4" width="92" height="54" fill="none" stroke="#e8f5fe" strokeWidth="1.8" />
      {templateId === 'house' && (
        <>
          <line x1="42" y1="4" x2="42" y2="58" stroke="#e8f5fe" strokeWidth="1.4" />
          <line x1="4" y1="30" x2="96" y2="30" stroke="#e8f5fe" strokeWidth="1.4" />
          <line x1="70" y1="30" x2="70" y2="58" stroke="#e8f5fe" strokeWidth="1.4" />
          <path d="M 42 48 A 9 9 0 0 1 51 39" fill="none" stroke="#9fd3f6" strokeWidth="1" />
        </>
      )}
      {templateId === 'villa' && (
        <>
          <line x1="36" y1="4" x2="36" y2="58" stroke="#e8f5fe" strokeWidth="1.4" />
          <line x1="68" y1="4" x2="68" y2="58" stroke="#e8f5fe" strokeWidth="1.4" />
          <line x1="4" y1="32" x2="96" y2="32" stroke="#e8f5fe" strokeWidth="1.4" />
          <rect x="12" y="12" width="16" height="12" fill="none" stroke="#9fd3f6" strokeWidth="1" />
          <rect x="44" y="39" width="16" height="12" fill="none" stroke="#9fd3f6" strokeWidth="1" />
        </>
      )}
      {templateId === 'retail-shop' && (
        <>
          <line x1="35" y1="22" x2="35" y2="58" stroke="#e8f5fe" strokeWidth="1.5" />
          <line x1="66" y1="22" x2="66" y2="58" stroke="#e8f5fe" strokeWidth="1.5" />
          <line x1="4" y1="22" x2="96" y2="22" stroke="#e8f5fe" strokeWidth="1.4" />
          <line x1="12" y1="58" x2="26" y2="58" stroke="#6ec4ff" strokeWidth="3" />
          <line x1="44" y1="58" x2="58" y2="58" stroke="#6ec4ff" strokeWidth="3" />
          <line x1="74" y1="58" x2="88" y2="58" stroke="#6ec4ff" strokeWidth="3" />
        </>
      )}
      {templateId === 'office' && (
        <>
          <line x1="56" y1="4" x2="56" y2="58" stroke="#e8f5fe" strokeWidth="1.4" />
          <rect x="14" y="14" width="14" height="8" fill="none" stroke="#9fd3f6" strokeWidth="1.1" />
          <rect x="14" y="32" width="14" height="8" fill="none" stroke="#9fd3f6" strokeWidth="1.1" />
          <rect x="34" y="14" width="14" height="8" fill="none" stroke="#9fd3f6" strokeWidth="1.1" />
          <ellipse cx="76" cy="31" rx="11" ry="15" fill="none" stroke="#9fd3f6" strokeWidth="1.2" />
        </>
      )}
      {templateId === 'living-room' && (
        <>
          <rect x="18" y="14" width="38" height="11" rx="2" fill="none" stroke="#9fd3f6" strokeWidth="1.2" />
          <rect x="26" y="32" width="22" height="10" fill="none" stroke="#9fd3f6" strokeWidth="1.1" />
          <rect x="70" y="14" width="14" height="34" fill="none" stroke="#9fd3f6" strokeWidth="1.2" />
        </>
      )}
      {templateId === 'room' && (
        <>
          <rect x="14" y="14" width="32" height="30" rx="2" fill="none" stroke="#9fd3f6" strokeWidth="1.2" />
          <line x1="14" y1="22" x2="46" y2="22" stroke="#9fd3f6" strokeWidth="1" />
          <rect x="66" y="10" width="22" height="14" fill="none" stroke="#9fd3f6" strokeWidth="1.1" />
          <path d="M 62 58 A 12 12 0 0 1 74 46" fill="none" stroke="#9fd3f6" strokeWidth="1.1" />
        </>
      )}
      {templateId === 'kitchen' && (
        <>
          <path d="M 4 18 L 78 18 L 78 58" fill="none" stroke="#9fd3f6" strokeWidth="1.3" />
          <rect x="18" y="30" width="38" height="14" fill="none" stroke="#9fd3f6" strokeWidth="1.2" />
          <circle cx="87" cy="28" r="3" fill="none" stroke="#9fd3f6" strokeWidth="1.1" />
          <circle cx="87" cy="40" r="3" fill="none" stroke="#9fd3f6" strokeWidth="1.1" />
        </>
      )}
      {templateId === 'bathroom' && (
        <>
          <rect x="10" y="10" width="44" height="18" rx="6" fill="none" stroke="#9fd3f6" strokeWidth="1.3" />
          <circle cx="76" cy="20" r="7" fill="none" stroke="#9fd3f6" strokeWidth="1.2" />
          <rect x="64" y="38" width="22" height="12" rx="3" fill="none" stroke="#9fd3f6" strokeWidth="1.2" />
        </>
      )}
    </svg>
  );
}
