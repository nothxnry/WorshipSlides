import React, { useEffect, useRef } from 'react';

export function MotionCanvas({ mode }: { mode: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let w = (canvas.width = canvas.parentElement?.clientWidth || window.innerWidth);
    let h = (canvas.height = canvas.parentElement?.clientHeight || window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      w = canvas.width = canvas.parentElement?.clientWidth || window.innerWidth;
      h = canvas.height = canvas.parentElement?.clientHeight || window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    // 1. Raindrops on Glass
    const rainStreaks = Array.from({ length: 130 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      len: 45 + Math.random() * 75,
      speed: 9 + Math.random() * 9,
      alpha: 0.16 + Math.random() * 0.28,
      width: 0.8 + Math.random() * 0.8,
    }));
    const glassRivulets = Array.from({ length: 45 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      tail: 80 + Math.random() * 140,
      speed: 0.8 + Math.random() * 1.6,
      r: 1.1 + Math.random() * 1.1,
    }));

    // 2. Drifting Clouds
    const clouds = Array.from({ length: 8 }, (_, i) => ({
      x: (i / 8) * w,
      y: h * (0.15 + Math.random() * 0.65),
      r: 160 + Math.random() * 180,
      s: 0.25 + Math.random() * 0.35,
    }));

    // 3. Slow Starry Sky
    const stars = Array.from({ length: 140 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1 + Math.random() * 2,
      s: 0.2 + Math.random() * 0.3,
      p: Math.random() * 6.28,
    }));

    // 5. Warm Worship Bokeh
    const bokehOrbs = Array.from({ length: 28 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 35 + Math.random() * 75,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -0.15 - Math.random() * 0.35,
      p: Math.random() * 6.28,
      hue: Math.random() > 0.4 ? '245, 158, 11' : '251, 191, 36',
    }));

    // 7. Floating Embers
    const embers = Array.from({ length: 75 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1.2 + Math.random() * 2.6,
      vy: 0.6 + Math.random() * 1.4,
      sway: Math.random() * 6.28,
      alpha: 0.35 + Math.random() * 0.55,
    }));

    // 8. Golden Dust Motes
    const dustMotes = Array.from({ length: 90 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1 + Math.random() * 2.2,
      vx: (Math.random() - 0.5) * 0.28,
      vy: (Math.random() - 0.5) * 0.28,
      p: Math.random() * 6.28,
    }));

    let tick = 0;

    function loop() {
      if (!ctx) return;
      tick += 0.015;

      if (mode === 'rain') {
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#1E3A5F');
        g.addColorStop(0.5, '#2E5278');
        g.addColorStop(1, '#14263D');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);

        rainStreaks.forEach((st) => {
          const tailX = st.x + st.len * 0.08;
          const tailY = st.y - st.len;
          const grad = ctx.createLinearGradient(tailX, tailY, st.x, st.y);
          grad.addColorStop(0, 'rgba(224,242,254,0)');
          grad.addColorStop(1, `rgba(224,242,254,${st.alpha})`);
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(st.x, st.y);
          ctx.strokeStyle = grad;
          ctx.lineWidth = st.width;
          ctx.stroke();
          st.y += st.speed;
          st.x -= st.speed * 0.08;
          if (st.y - st.len > h) {
            st.y = -10;
            st.x = Math.random() * (w + 100);
          }
        });

        glassRivulets.forEach((rv) => {
          const topY = rv.y - rv.tail;
          const trailGrad = ctx.createLinearGradient(rv.x, topY, rv.x, rv.y);
          trailGrad.addColorStop(0, 'rgba(186,230,253,0)');
          trailGrad.addColorStop(1, 'rgba(186,230,253,0.26)');
          ctx.beginPath();
          ctx.moveTo(rv.x, topY);
          ctx.lineTo(rv.x, rv.y);
          ctx.strokeStyle = trailGrad;
          ctx.lineWidth = rv.r * 1.1;
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(rv.x, rv.y, rv.r * 0.85, rv.r * 1.25, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(224,242,254,0.42)';
          ctx.fill();
          rv.y += rv.speed;
          if (topY > h) {
            rv.y = -10;
            rv.x = Math.random() * w;
          }
        });
      } else if (mode === 'stars') {
        const sg = ctx.createRadialGradient(w * 0.5, h * 0.2, 10, w * 0.5, h * 0.5, w);
        sg.addColorStop(0, '#0F172A');
        sg.addColorStop(1, '#020617');
        ctx.fillStyle = sg;
        ctx.fillRect(0, 0, w, h);

        stars.forEach((s) => {
          const tw = 0.35 + 0.65 * Math.abs(Math.sin(tick + s.p));
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(248,250,252,${tw})`;
          ctx.fill();
          s.y -= s.s * 0.4;
          if (s.y < 0) s.y = h;
        });
      } else if (mode === 'clouds') {
        const cg = ctx.createLinearGradient(0, 0, w, h);
        cg.addColorStop(0, '#0F172A');
        cg.addColorStop(0.5, '#1E3A8A');
        cg.addColorStop(1, '#172554');
        ctx.fillStyle = cg;
        ctx.fillRect(0, 0, w, h);

        clouds.forEach((cl) => {
          const rg = ctx.createRadialGradient(cl.x, cl.y, 10, cl.x, cl.y, cl.r);
          rg.addColorStop(0, 'rgba(147,197,253,0.16)');
          rg.addColorStop(1, 'rgba(147,197,253,0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(cl.x, cl.y, cl.r, 0, Math.PI * 2);
          ctx.fill();
          cl.x += cl.s;
          if (cl.x - cl.r > w) cl.x = -cl.r;
        });
      } else if (mode === 'bokeh') {
        const bg = ctx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, '#1C1008');
        bg.addColorStop(0.5, '#2E1A0B');
        bg.addColorStop(1, '#0F0905');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        bokehOrbs.forEach((orb) => {
          const pulse = 0.08 + 0.12 * Math.abs(Math.sin(tick * 0.8 + orb.p));
          const rg = ctx.createRadialGradient(orb.x, orb.y, 4, orb.x, orb.y, orb.r);
          rg.addColorStop(0, `rgba(${orb.hue}, ${pulse * 1.4})`);
          rg.addColorStop(0.7, `rgba(${orb.hue}, ${pulse})`);
          rg.addColorStop(1, `rgba(${orb.hue}, 0)`);
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
          ctx.fill();

          orb.x += orb.vx;
          orb.y += orb.vy;
          if (orb.y + orb.r < 0) {
            orb.y = h + orb.r;
            orb.x = Math.random() * w;
          }
          if (orb.x < -orb.r) orb.x = w + orb.r;
          if (orb.x > w + orb.r) orb.x = -orb.r;
        });
      } else if (mode === 'aurora') {
        const ag = ctx.createLinearGradient(0, 0, 0, h);
        ag.addColorStop(0, '#020617');
        ag.addColorStop(0.5, '#06202A');
        ag.addColorStop(1, '#09111E');
        ctx.fillStyle = ag;
        ctx.fillRect(0, 0, w, h);

        const ribbons = [
          { color: '16, 185, 129', yBase: 0.35, amp: 55, speed: 0.8 },
          { color: '56, 189, 248', yBase: 0.45, amp: 45, speed: 1.1 },
          { color: '139, 92, 246', yBase: 0.3, amp: 65, speed: 0.6 },
        ];
        ribbons.forEach((rb, idx) => {
          ctx.beginPath();
          ctx.moveTo(0, h);
          for (let x = 0; x <= w; x += 20) {
            const y =
              h * rb.yBase +
              Math.sin(x * 0.003 + tick * rb.speed + idx) * rb.amp +
              Math.cos(x * 0.007 - tick * 0.5) * 20;
            ctx.lineTo(x, y);
          }
          ctx.lineTo(w, h);
          const grad = ctx.createLinearGradient(0, h * 0.15, 0, h * 0.85);
          grad.addColorStop(0, `rgba(${rb.color}, 0)`);
          grad.addColorStop(0.4, `rgba(${rb.color}, 0.18)`);
          grad.addColorStop(1, `rgba(${rb.color}, 0)`);
          ctx.fillStyle = grad;
          ctx.fill();
        });
      } else if (mode === 'embers') {
        const eg = ctx.createLinearGradient(0, 0, 0, h);
        eg.addColorStop(0, '#09090B');
        eg.addColorStop(0.6, '#1F110A');
        eg.addColorStop(1, '#3B1708');
        ctx.fillStyle = eg;
        ctx.fillRect(0, 0, w, h);

        embers.forEach((em) => {
          em.sway += 0.03;
          em.y -= em.vy;
          em.x += Math.sin(em.sway) * 0.6;
          if (em.y < -10) {
            em.y = h + 10;
            em.x = Math.random() * w;
          }
          const glow = ctx.createRadialGradient(em.x, em.y, 0, em.x, em.y, em.r * 3.5);
          glow.addColorStop(0, `rgba(251, 146, 60, ${em.alpha})`);
          glow.addColorStop(1, 'rgba(234, 88, 12, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(em.x, em.y, em.r * 3.5, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (mode === 'dust') {
        const dg = ctx.createRadialGradient(w * 0.5, h * 0.3, 20, w * 0.5, h * 0.5, w);
        dg.addColorStop(0, '#1E293B');
        dg.addColorStop(1, '#090D16');
        ctx.fillStyle = dg;
        ctx.fillRect(0, 0, w, h);

        dustMotes.forEach((dm) => {
          const alpha = 0.2 + 0.45 * Math.abs(Math.sin(tick + dm.p));
          ctx.beginPath();
          ctx.arc(dm.x, dm.y, dm.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(253, 224, 71, ${alpha})`;
          ctx.fill();
          dm.x += dm.vx;
          dm.y += dm.vy;
          if (dm.x < 0) dm.x = w;
          if (dm.x > w) dm.x = 0;
          if (dm.y < 0) dm.y = h;
          if (dm.y > h) dm.y = 0;
        });
      } else {
        // Default: Calm Ocean Waves
        const wg = ctx.createLinearGradient(0, 0, 0, h);
        wg.addColorStop(0, '#082F49');
        wg.addColorStop(1, '#020617');
        ctx.fillStyle = wg;
        ctx.fillRect(0, 0, w, h);

        for (let k = 0; k < 4; k++) {
          ctx.beginPath();
          ctx.moveTo(0, h);
          for (let x = 0; x <= w; x += 25) {
            ctx.lineTo(x, h * (0.55 + k * 0.1) + Math.sin(x * 0.004 + tick + k) * 24);
          }
          ctx.lineTo(w, h);
          ctx.fillStyle = `rgba(56,189,248,${0.06 + k * 0.03})`;
          ctx.fill();
        }
      }

      animId = requestAnimationFrame(loop);
    }

    loop();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, [mode]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        display: 'block',
        zIndex: 0,
      }}
    />
  );
}
