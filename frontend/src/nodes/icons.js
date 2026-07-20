// nodes/icons.js
//
// One glyph per node type, n8n-style, so the canvas card and palette both
// read at a glance instead of relying on 2-3 letter text abbreviations.
// Hand-authored inline SVGs rather than an icon-library dependency, kept
// deliberately tiny (14x14, single stroke) so a new node type can add one
// in a few lines without pulling in a package.

const base = {
  viewBox: '0 0 14 14',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.3,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

// --- shared across every node's canvas card / lock badge / context menu ---

export const IconLock = ({ className }) => (
  <svg className={className} {...base}>
    <rect x="3" y="6.5" width="8" height="6" rx="1" />
    <path d="M4.5 6.5V4.5a2.5 2.5 0 0 1 5 0v2" />
  </svg>
);

export const IconTrash = ({ className }) => (
  <svg className={className} {...base}>
    <path d="M2.5 3.5h9" />
    <path d="M5 3.5V2.5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1" />
    <path d="M3.5 3.5l.6 8a1 1 0 0 0 1 .9h3.8a1 1 0 0 0 1-.9l.6-8" />
    <path d="M6 6.2v4M8 6.2v4" />
  </svg>
);

// --- source / sink -----------------------------------------------------

export const IconFileSource = ({ className }) => (
  <svg className={className} {...base}>
    <path d="M4 1.5h4l2.5 2.5V12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V2.5a1 1 0 0 1 1-1z" />
    <path d="M8 1.5V4h2.5" />
  </svg>
);

export const IconUrl = ({ className }) => (
  <svg className={className} {...base}>
    <path d="M5 9L2 6l3-3M9 3l3 3-3 3" />
    <path d="M8.5 3.5l-3 7" />
  </svg>
);

export const IconDownload = ({ className }) => (
  <svg className={className} {...base}>
    <path d="M7 1.5v7.5M4 6.5L7 9.5l3-3" />
    <path d="M2 12h10" />
  </svg>
);

// --- pdf -----------------------------------------------------------------

export const IconPdfMerge = ({ className }) => (
  <svg className={className} {...base}>
    <rect x="1.5" y="2" width="6" height="7.5" rx="1" />
    <rect x="6.5" y="4.5" width="6" height="7.5" rx="1" />
  </svg>
);

export const IconPdfSplit = ({ className }) => (
  <svg className={className} {...base}>
    <rect x="1" y="3" width="5.5" height="8" rx="1" />
    <rect x="7.5" y="3" width="5.5" height="8" rx="1" />
    <path d="M7 1v12" strokeDasharray="1.5 1.5" />
  </svg>
);

export const IconPdfRemove = ({ className }) => (
  <svg className={className} {...base}>
    <rect x="3" y="1.5" width="8" height="11" rx="1" />
    <path d="M5.5 6.5l3 3M8.5 6.5l-3 3" />
  </svg>
);

export const IconPdfExtract = ({ className }) => (
  <svg className={className} {...base}>
    <rect x="1.5" y="1.5" width="7" height="9.5" rx="1" />
    <path d="M9.5 5.5H13M11.2 3.2L13 5.5l-1.8 2.3" />
  </svg>
);

export const IconRotate = ({ className }) => (
  <svg className={className} {...base}>
    <path d="M11 7a4 4 0 1 1-1.5-3.1" />
    <path d="M11 1.5V4H8.5" />
  </svg>
);

export const IconPageNumbers = ({ className }) => (
  <svg className={className} {...base}>
    <rect x="2.5" y="1.5" width="9" height="11" rx="1" />
    <path d="M5 10.5h4" />
    <circle cx="7" cy="10.5" r="0.6" fill="currentColor" stroke="none" />
  </svg>
);

export const IconWatermark = ({ className }) => (
  <svg className={className} {...base}>
    <rect x="2" y="1.5" width="10" height="11" rx="1" />
    <path d="M4.5 9.5C4.5 6.5 7 6.5 7 4s2.5 2.5 2.5 5.5a2.5 2.5 0 0 1-5 0z" opacity="0.55" />
  </svg>
);

export const IconCrop = ({ className }) => (
  <svg className={className} {...base}>
    <path d="M3 1v8a2 2 0 0 0 2 2h8" />
    <path d="M1 3h8a2 2 0 0 1 2 2v8" />
  </svg>
);

export const IconCompress = ({ className }) => (
  <svg className={className} {...base}>
    <path d="M2 2l3.5 3.5M2 2v3M2 2h3" />
    <path d="M12 12l-3.5-3.5M12 12v-3M12 12h-3" />
    <path d="M2 12l3.5-3.5M12 2L8.5 5.5" />
  </svg>
);

export const IconJpgToPdf = ({ className }) => (
  <svg className={className} {...base}>
    <rect x="1" y="2.5" width="6" height="6" rx="1" />
    <circle cx="2.8" cy="4.3" r="0.7" />
    <path d="M1.5 7.3l1.6-1.8 2.4 2.3" />
    <path d="M8.5 4h4.5M8.5 7h4.5M8.5 10h3" />
  </svg>
);

// --- image -----------------------------------------------------------------

export const IconImageResize = ({ className }) => (
  <svg className={className} {...base}>
    <rect x="1.5" y="1.5" width="7" height="7" rx="1" />
    <path d="M9 12.5h3.5V9M9 9l3.5 3.5" />
  </svg>
);

export const IconImageCompress = ({ className }) => (
  <svg className={className} {...base}>
    <rect x="1.5" y="2" width="11" height="10" rx="1" />
    <path d="M5 5L2.5 2.5M5 5V2.5M5 5H2.5" />
    <path d="M9 9l2.5 2.5M9 9v2.5M9 9h2.5" />
  </svg>
);

export const IconImageCrop = ({ className }) => (
  <svg className={className} {...base}>
    <path d="M3 1v8a2 2 0 0 0 2 2h8" />
    <path d="M1 3h8a2 2 0 0 1 2 2v8" />
  </svg>
);

export const IconImageConvert = ({ className }) => (
  <svg className={className} {...base}>
    <rect x="1" y="3.5" width="6" height="6" rx="1" />
    <circle cx="7" cy="7" r="5.5" opacity="0" />
    <path d="M9 3.5h3.5v3.5M12.5 3.5L9.5 6.5" />
    <path d="M9 10.5h3.5v-3" opacity="0" />
    <path d="M5 10.5H1.5V7M1.5 10.5l3-3" />
  </svg>
);

export const IconFlip = ({ className }) => (
  <svg className={className} {...base}>
    <path d="M7 1v12" strokeDasharray="1.5 1.5" />
    <path d="M2 4l2-2M2 7l3-3M2 10l4-4M9 10l3-3M9 7l3-3M9 4l2-2" opacity="0" />
    <path d="M4 4L2 6M5 5L2 8M5 8L3 10" />
    <path d="M10 4l2 2M9 5l3 3M9 8l2 2" />
  </svg>
);

export const IconImageWatermark = ({ className }) => (
  <svg className={className} {...base}>
    <rect x="1" y="2" width="12" height="10" rx="1" />
    <circle cx="4.5" cy="5.5" r="1.3" />
    <path d="M1.8 10.5l3-3 2 2 2.7-3.2 2.7 3.2" />
  </svg>
);

export const IconFilterFx = ({ className }) => (
  <svg className={className} {...base}>
    <circle cx="5" cy="7" r="4" opacity="0.6" />
    <circle cx="9" cy="7" r="4" />
  </svg>
);
