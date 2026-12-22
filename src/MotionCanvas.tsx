import React, { useEffect, useRef } from "react";

export function MotionCanvas({ mode }: { mode: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let w = (canvas.width = canvas.offsetWidth || window.innerWidth);
    let h = (canvas.height = canvas.offsetHeight || window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      w = canvas.width = canvas.offsetWidth || window.innerWidth;
      h = canvas.height = canvas.offsetHeight || window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    // Fine condensation mist on glass
    const mist = Array.from({ length: 420 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.5 + Math.random() * 1.1,
      a: 0.08 + Math.random() * 0.16,
    }));

    // Long, sleek falling rain streaks
    const rainStreaks = Array.from({ length: 130 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      len: 45 + Math.random() * 75,
      speed: 9 + Math.random() * 9,
      alpha: 0.16 + Math.random() * 0.28,
      width: 0.8 + Math.random() * 0.8,
    }));

    // Long vertical water rivulets sliding down glass
    const glassRivulets = Array.from({ length: 45 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      tail: 80 + Math.random() * 140,
      speed: 0.8 + Math.random() * 1.6,
      r: 1.1 + Math.random() * 1.1,
    }));

    // Clouds & Stars & Waves particles
    const clouds = Array.from({ length: 8 }, (_, i) => ({
      x: (i / 8) * w,
      y: h * (0.15 + Math.random() * 0.65),
      r: 160 + Math.random() * 180,
      s: 0.25 + Math.random() * 0.35,
    }));

    const stars = Array.from({ length: 140 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1 + Math.random() * 2,
      s: 0.2 + Math.random() * 0.3,
      p: Math.random() * Math.PI * 2,
    }));

    let tick = 0;

    const render = () => {
      tick += 0.015;

      if (mode === "rain") {
        const bg = ctx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, "#1E3A5F");
        bg.addColorStop(0.5, "#2E5278");
        bg.addColorStop(1, "#14263D");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Soft glass mist
        mist.forEach((m) => {
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(224, 242, 254, ${m.a})`;
          ctx.fill();
        });

        // Long falling rain streaks with tapered gradient tails
        rainStreaks.forEach((st) => {
          const tailX = st.x + st.len * 0.08;
          const tailY = st.y - st.len;
          const grad = ctx.createLinearGradient(tailX, tailY, st.x, st.y);
          grad.addColorStop(0, "rgba(224, 242, 254, 0)");
          grad.addColorStop(1, `rgba(224, 242, 254, ${st.alpha})`);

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

        // Long straight water rivulets trickling down the window pane
        glassRivulets.forEach((rv) => {
          const topY = rv.y - rv.tail;
          const trailGrad = ctx.createLinearGradient(rv.x, topY, rv.x, rv.y);
          trailGrad.addColorStop(0, "rgba(186, 230, 253, 0)");
          trailGrad.addColorStop(1, "rgba(186, 230, 253, 0.26)");

          ctx.beginPath();
          ctx.moveTo(rv.x, topY);
          ctx.lineTo(rv.x, rv.y);
          ctx.strokeStyle = trailGrad;
          ctx.lineWidth = rv.r * 1.1;
          ctx.stroke();

          // Tiny subtle water bead at tip
          ctx.beginPath();
          ctx.ellipse(rv.x, rv.y, rv.r * 0.85, rv.r * 1.25, 0, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(224, 242, 254, 0.42)";
          ctx.fill();

          rv.y += rv.speed;
          if (topY > h) {
            rv.y = -10;
            rv.x = Math.random() * w;
          }
        });
      } else if (mode === "stars") {
        const sg = ctx.createRadialGradient(
          w * 0.5,
          h * 0.2,
          10,
          w * 0.5,
          h * 0.5,
          w
        );
        sg.addColorStop(0, "#0F172A");
        sg.addColorStop(1, "#020617");
        ctx.fillStyle = sg;
        ctx.fillRect(0, 0, w, h);

        stars.forEach((s) => {
          const tw = 0.35 + 0.65 * Math.abs(Math.sin(tick + s.p));
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(248, 250, 252, ${tw})`;
          ctx.fill();
          s.y -= s.s * 0.4;
          if (s.y < 0) s.y = h;
        });
      } else if (mode === "clouds") {
        const cg = ctx.createLinearGradient(0, 0, w, h);
        cg.addColorStop(0, "#0F172A");
        cg.addColorStop(0.5, "#1E3A8A");
        cg.addColorStop(1, "#172554");
        ctx.fillStyle = cg;
        ctx.fillRect(0, 0, w, h);

        clouds.forEach((cl) => {
          const rg = ctx.createRadialGradient(cl.x, cl.y, 10, cl.x, cl.y, cl.r);
          rg.addColorStop(0, "rgba(147, 197, 253, 0.16)");
          rg.addColorStop(1, "rgba(147, 197, 253, 0)");
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(cl.x, cl.y, cl.r, 0, Math.PI * 2);
          ctx.fill();
          cl.x += cl.s;
          if (cl.x - cl.r > w) cl.x = -cl.r;
        });
      } else {
        const wg = ctx.createLinearGradient(0, 0, 0, h);
        wg.addColorStop(0, "#082F49");
        wg.addColorStop(1, "#020617");
        ctx.fillStyle = wg;
        ctx.fillRect(0, 0, w, h);

        for (let k = 0; k < 4; k++) {
          ctx.beginPath();
          ctx.moveTo(0, h);
          for (let x = 0; x <= w; x += 25) {
            ctx.lineTo(
              x,
              h * (0.55 + k * 0.1) + Math.sin(x * 0.004 + tick + k) * 24
            );
          }
          ctx.lineTo(w, h);
          ctx.fillStyle = `rgba(56, 189, 248, ${0.06 + k * 0.03})`;
          ctx.fill();
        }
      }

      animId = requestAnimationFrame(render);
    };

    render();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
    };
  }, [mode]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        display: "block",
        pointerEvents: "none",
      }}
    />
  );
}
