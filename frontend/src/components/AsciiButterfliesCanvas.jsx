import { useEffect, useRef } from 'react';

const BUTTERFLY_PALETTES = [
  { wingOuter: '#38BDF8', wingInner: '#7DD3FC', accent: '#E0F2FE', body: '#CBD5E1' }, // Blue Morpho
  { wingOuter: '#60A5FA', wingInner: '#93C5FD', accent: '#DBEAFE', body: '#E2E8F0' }, // Azure Morpho
  { wingOuter: '#818CF8', wingInner: '#A5B4FC', accent: '#EDE9FE', body: '#E2E8F0' }, // Twilight Indigo
  { wingOuter: '#2DD4BF', wingInner: '#99F6E4', accent: '#CCFBF1', body: '#E2E8F0' }, // Seafoam Iridescent
  { wingOuter: '#EAB308', wingInner: '#FDE047', accent: '#FEF9C3', body: '#F8FAFC' }, // Atelier Gold
];

// Symmetric half-wing rows rendered mirrored left & right around thorax center
const HALF_WING_PATTERN = [
  { row: -2, chars: '~▓▒░' },
  { row: -1, chars: '░▒▓▓•' },
  { row: 0, chars: '▓▒░·' },
  { row: 1, chars: '▒▓▓·' },
  { row: 2, chars: '~░▒' },
];

function createButterfly(width, height, index) {
  const palette = BUTTERFLY_PALETTES[index % BUTTERFLY_PALETTES.length];
  const angle = Math.random() * Math.PI * 2;
  const baseSpeed = 0.45 + Math.random() * 0.55;

  return {
    x: Math.random() * Math.max(width, 640),
    y: Math.random() * Math.max(height, 480),
    vx: Math.cos(angle) * baseSpeed,
    vy: Math.sin(angle) * baseSpeed,
    baseSpeed,
    heading: angle,
    flapPhase: Math.random() * Math.PI * 2,
    flapRate: 0.12 + Math.random() * 0.06,
    startleEnergy: 0,
    wanderOffset: Math.random() * 1000,
    scale: 0.85 + Math.random() * 0.4,
    palette,
  };
}

function AsciiButterfliesCanvas({ startleSignal, pointerPos }) {
  const canvasRef = useRef(null);
  const reducedMotionRef = useRef(false);
  const stateRef = useRef({
    butterflies: [],
    ripples: [],
    motes: [],
    width: 0,
    height: 0,
    pointer: { x: -9999, y: -9999, active: false },
  });

  // React to outside-card clicks passed down from Login/Register container
  useEffect(() => {
    if (!startleSignal || reducedMotionRef.current) return;
    const { x, y } = startleSignal;
    const sim = stateRef.current;

    // Cap active ripples & motes so rapid clicking stays lightweight
    if (sim.ripples.length < 6) {
      sim.ripples.push({
        x,
        y,
        radius: 8,
        maxRadius: 165,
        alpha: 0.8,
      });
    }

    const moteGlyphs = ['·', '*', '✦', '+', '°'];
    if (sim.motes.length < 64) {
      for (let i = 0; i < 12; i += 1) {
        const a = (Math.PI * 2 * i) / 12 + Math.random() * 0.3;
        const spd = 1.4 + Math.random() * 2.3;
        sim.motes.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 0.3,
          life: 1,
          glyph: moteGlyphs[i % moteGlyphs.length],
          color: BUTTERFLY_PALETTES[i % BUTTERFLY_PALETTES.length].wingInner,
        });
      }
    }

    // Gentle startle flutter away from outside-card click spot
    sim.butterflies.forEach((b) => {
      const dx = b.x - x;
      const dy = b.y - y;
      const dist = Math.hypot(dx, dy) || 1;
      const influence = dist < 480 ? 1 - dist / 520 : 0.25;

      const awayAngle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.5;
      const burstSpeed = 3.1 + influence * 3.6;

      b.vx = Math.cos(awayAngle) * burstSpeed;
      b.vy = Math.sin(awayAngle) * burstSpeed;
      b.startleEnergy = Math.max(b.startleEnergy, 0.55 + influence * 0.5);

      if (dist < 240 && sim.motes.length < 80) {
        for (let k = 0; k < 3; k += 1) {
          sim.motes.push({
            x: b.x + (Math.random() - 0.5) * 16,
            y: b.y + (Math.random() - 0.5) * 16,
            vx: (Math.random() - 0.5) * 1.2,
            vy: -0.4 - Math.random() * 0.8,
            life: 0.85,
            glyph: '·',
            color: b.palette.accent,
          });
        }
      }
    });
  }, [startleSignal]);

  useEffect(() => {
    if (!pointerPos || reducedMotionRef.current) return;
    stateRef.current.pointer = pointerPos;
  }, [pointerPos]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = motionQuery.matches;

    let animationFrameId = null;
    let isVisible = !document.hidden;

    const drawAsciiButterfly = (b) => {
      const wingSpread = 0.28 + Math.abs(Math.cos(b.flapPhase)) * 0.72;
      const charStepX = 7.4 * wingSpread;
      const rowStepY = 8.8;

      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.heading + Math.PI / 2);
      ctx.scale(b.scale, b.scale);

      ctx.font = '600 11px "JetBrains Mono", "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.shadowColor = b.palette.wingOuter;
      ctx.shadowBlur = b.startleEnergy > 0.2 ? 12 : 6;

      ctx.fillStyle = b.palette.accent;
      if (wingSpread > 0.45) {
        ctx.fillText('\\', -4, -22);
        ctx.fillText('/', 4, -22);
      } else {
        ctx.fillText('|', -2, -22);
        ctx.fillText('|', 2, -22);
      }

      ctx.fillStyle = b.palette.body;
      ctx.fillText('o', 0, -13);
      ctx.fillText('|', 0, -4);
      ctx.fillText(':', 0, 5);
      ctx.fillText('.', 0, 14);

      HALF_WING_PATTERN.forEach(({ row, chars }) => {
        const yPos = row * rowStepY;
        const len = chars.length;

        for (let i = 0; i < len; i += 1) {
          const ch = chars[i];
          const offsetX = (i + 1.15) * charStepX;

          if (i === 0) {
            ctx.fillStyle = b.palette.wingInner;
          } else if (i === len - 1) {
            ctx.fillStyle = b.palette.accent;
          } else {
            ctx.fillStyle = b.palette.wingOuter;
          }

          ctx.fillText(ch, offsetX, yPos);
          const leftChar = ch === '(' ? ')' : ch === ')' ? '(' : ch;
          ctx.fillText(leftChar, -offsetX, yPos);
        }
      });

      ctx.restore();
    };

    const renderFrame = (time = 0) => {
      const sim = stateRef.current;
      const { width, height, butterflies, ripples, motes, pointer } = sim;
      const reduced = reducedMotionRef.current;

      ctx.clearRect(0, 0, width, height);

      // Subtle atmospheric grid dots in background
      ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
      for (let gx = 40; gx < width; gx += 72) {
        for (let gy = 40; gy < height; gy += 72) {
          ctx.fillRect(gx, gy, 1.5, 1.5);
        }
      }

      if (!reduced) {
        // Expanding ASCII Click Ripples
        for (let i = ripples.length - 1; i >= 0; i -= 1) {
          const r = ripples[i];
          r.radius += 3.8;
          r.alpha *= 0.94;

          ctx.save();
          ctx.strokeStyle = `rgba(125, 211, 252, ${r.alpha})`;
          ctx.lineWidth = 1.25;
          ctx.setLineDash([4, 6]);
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          if (r.radius >= r.maxRadius || r.alpha < 0.03) {
            ripples.splice(i, 1);
          }
        }

        // Shimmer ASCII Motes
        ctx.font = '600 12px "JetBrains Mono", "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let i = motes.length - 1; i >= 0; i -= 1) {
          const m = motes[i];
          m.x += m.vx;
          m.y += m.vy;
          m.vx *= 0.96;
          m.vy *= 0.96;
          m.life -= 0.026;

          if (m.life <= 0) {
            motes.splice(i, 1);
            continue;
          }

          ctx.save();
          ctx.globalAlpha = m.life;
          ctx.fillStyle = m.color;
          ctx.fillText(m.glyph, m.x, m.y);
          ctx.restore();
        }
      }

      butterflies.forEach((b) => {
        if (!reduced) {
          const wander = Math.sin(time * 0.0012 + b.wanderOffset) * 0.028;
          const currentAngle = Math.atan2(b.vy, b.vx) + wander;
          let speed = Math.hypot(b.vx, b.vy);

          const targetSpeed = b.baseSpeed + b.startleEnergy * 3.2;
          speed += (targetSpeed - speed) * 0.06;

          b.vx = Math.cos(currentAngle) * speed;
          b.vy = Math.sin(currentAngle) * speed;

          // Gentle flutter & shy deflection when cursor hovers outside the auth card
          if (pointer.active) {
            const pdx = b.x - pointer.x;
            const pdy = b.y - pointer.y;
            const pDist = Math.hypot(pdx, pdy);
            if (pDist > 1 && pDist < 120) {
              const push = ((120 - pDist) / 120) * 0.22;
              b.vx += (pdx / pDist) * push;
              b.vy += (pdy / pDist) * push;
              b.startleEnergy = Math.max(b.startleEnergy, 0.22);
            }
          }

          b.x += b.vx;
          b.y += b.vy;
          b.startleEnergy *= 0.965;

          const desiredHeading = Math.atan2(b.vy, b.vx);
          let diff = desiredHeading - b.heading;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          b.heading += diff * 0.14;

          b.flapPhase += b.flapRate + b.startleEnergy * 0.3;

          const pad = 60;
          if (b.x < -pad) b.x = width + pad;
          if (b.x > width + pad) b.x = -pad;
          if (b.y < -pad) b.y = height + pad;
          if (b.y > height + pad) b.y = -pad;
        }

        drawAsciiButterfly(b);
      });

      if (!reduced && isVisible) {
        animationFrameId = window.requestAnimationFrame(renderFrame);
      } else {
        animationFrameId = null;
      }
    };

    const setupSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      stateRef.current.width = width;
      stateRef.current.height = height;

      const targetCount = width < 768 ? 8 : 14;
      if (!stateRef.current.butterflies.length) {
        stateRef.current.butterflies = Array.from({ length: targetCount }, (_, idx) =>
          createButterfly(width, height, idx)
        );
      }

      if (reducedMotionRef.current) {
        renderFrame(0);
      }
    };

    const handleVisibilityChange = () => {
      isVisible = !document.hidden;
      if (!isVisible && animationFrameId) {
        window.cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      } else if (isVisible && !reducedMotionRef.current && !animationFrameId) {
        animationFrameId = window.requestAnimationFrame(renderFrame);
      }
    };

    const handleMotionPreferenceChange = (event) => {
      reducedMotionRef.current = event.matches;
      stateRef.current.ripples = [];
      stateRef.current.motes = [];
      if (event.matches) {
        if (animationFrameId) {
          window.cancelAnimationFrame(animationFrameId);
          animationFrameId = null;
        }
        renderFrame(0);
      } else if (isVisible && !animationFrameId) {
        animationFrameId = window.requestAnimationFrame(renderFrame);
      }
    };

    setupSize();
    window.addEventListener('resize', setupSize);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    if (motionQuery.addEventListener) {
      motionQuery.addEventListener('change', handleMotionPreferenceChange);
    }

    if (reducedMotionRef.current) {
      renderFrame(0);
    } else if (isVisible) {
      animationFrameId = window.requestAnimationFrame(renderFrame);
    }

    return () => {
      if (animationFrameId) window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', setupSize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (motionQuery.removeEventListener) {
        motionQuery.removeEventListener('change', handleMotionPreferenceChange);
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="ascii-butterflies-canvas"
      aria-hidden="true"
    />
  );
}

export default AsciiButterfliesCanvas;
