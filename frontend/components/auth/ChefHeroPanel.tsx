'use client'

import React, { useRef, useState } from 'react'

// ══════════════════════════════════════════════════════════════
// ChefHeroPanel — full-panel video that blends into background
// Video: /public/Convert_the_uploaded_reference.mp4
// Uses object-contain so full frame is always visible.
// Radial + edge vignettes fade the video into the dark panel
// so there is no visible border or box around the footage.
// ══════════════════════════════════════════════════════════════

const BG = '#000000'   // must match the aside bg in layout.tsx

export function ChefHeroPanel() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [videoReady, setVideoReady] = useState(false)

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: BG }}>

      {/* ── Video — object-contain keeps full frame; BG fills bars ── */}
      <video
        ref={videoRef}
        src="/Convert_the_uploaded_reference.mp4"
        autoPlay
        loop
        muted
        playsInline
        disablePictureInPicture
        onCanPlay={() => setVideoReady(true)}
        onError={() => setVideoReady(false)}
        className="absolute object-contain"
        style={{
          width: '100%',
          height: '100%',
          left: '50%',
          top: '38%',
          transform: 'translate(-50%, -50%)',
          opacity: videoReady ? 1 : 0,
          transition: 'opacity 1s ease',
        }}
      />

      {/* ── Vignette layer 1: radial — darkens all four edges equally ── */}
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(
            ellipse 70% 65% at 50% 50%,
            transparent            30%,
            rgba(5,14,6,0.35)      60%,
            rgba(5,14,6,0.75)      80%,
           rgba(0,0,0,0.65) 100%
          )`,
        }}
      />

      {/* ── Vignette layer 2: top fade — logo sits above this ── */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 pointer-events-none"
        style={{
          height: '28%',
          background: `linear-gradient(to bottom, rgba(5,14,6,0.85) 0%, transparent 100%)`,
        }}
      />

      {/* ── Vignette layer 3: bottom fade — text sits above this ── */}
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 pointer-events-none"
        style={{
          height: '52%',
          background: `linear-gradient(to top, rgba(5,14,6,1) 0%, rgba(5,14,6,0.92) 30%, rgba(5,14,6,0.5) 65%, transparent 100%)`,
        }}
      />

      {/* ── Vignette layer 4: left & right edge fades ── */}
      <div
        aria-hidden
        className="absolute inset-y-0 left-0 pointer-events-none"
        style={{
          width: '18%',
          background: `linear-gradient(to right, rgba(0, 0, 0, 0.9) 0%, transparent 100%)`,
        }}
      />
      <div
        aria-hidden
        className="absolute inset-y-0 right-0 pointer-events-none"
        style={{
          width: '18%',
          background: `linear-gradient(to left, rgba(5,14,6,0.90) 0%, transparent 100%)`,
        }}
      />
    </div>
  )
}
