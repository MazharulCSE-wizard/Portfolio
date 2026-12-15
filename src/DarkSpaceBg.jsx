import { useEffect, useRef } from "react";

export default function DarkSpaceBg() {
  const ref = useRef(null);
  
  useEffect(() => {
    const cl = [];
    const add = (t, f) => { 
      window.addEventListener(t, f); 
      cl.push(() => window.removeEventListener(t, f)); 
    };
    let raf;
    
    const cv = ref.current;
    const cx = cv.getContext("2d");
    let W, H, stars = [], particles = [], ripples = [];
    
    const rnd = (a, b) => a + Math.random() * (b - a);
    
    function init() {
      const d = Math.min(devicePixelRatio || 1, 1.5);
      W = innerWidth;
      H = innerHeight;
      cv.width = W * d;
      cv.height = H * d;
      cx.setTransform(d, 0, 0, d, 0, 0);
      
      // Create stars (all white, no red)
      stars = Array.from({ length: 200 }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        r: Math.random() * 2 + 0.8,  // Size: 0.8 to 2.8px (bigger)
        s: Math.random() * 6,
        c: "#ffffff"  // All white stars
      }));
      
      // Create floating particles
      particles = Array.from({ length: 30 }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: rnd(-0.3, 0.3),
        vy: rnd(-0.3, 0.3),
        r: rnd(1, 3),
        alpha: rnd(0.1, 0.4)
      }));
    }
    
    add("resize", init);
    init();
    
    // Track current mouse position for liquid effect
    let mouseX = -999;
    let mouseY = -999;
    
    // Water ripple effect on mouse move
    let lastMouse = { x: -999, y: -999, time: 0 };
    
    add("mousemove", (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      
      const now = Date.now();
      const dist = Math.hypot(e.clientX - lastMouse.x, e.clientY - lastMouse.y);
      
      // Create ripple if mouse moved enough and enough time passed
      if (dist > 15 && now - lastMouse.time > 50) {
        ripples.push({
          x: e.clientX,
          y: e.clientY,
          radius: 0,
          maxRadius: rnd(80, 150),
          speed: rnd(2, 4),
          alpha: 1,
          color: `rgba(255, ${Math.random() < 0.3 ? 50 : 0}, 0, `
        });
        
        lastMouse = { x: e.clientX, y: e.clientY, time: now };
        
        // Limit ripples to prevent performance issues
        if (ripples.length > 20) {
          ripples.shift();
        }
      }
    });
    
    // Create ripple on click
    add("click", (e) => {
      // Create multiple concentric ripples on click
      for (let i = 0; i < 3; i++) {
        setTimeout(() => {
          ripples.push({
            x: e.clientX,
            y: e.clientY,
            radius: 0,
            maxRadius: rnd(100, 200),
            speed: rnd(2.5, 4),
            alpha: 1,
            color: `rgba(255, 50, 50, `
          });
        }, i * 100);
      }
    });
    
    function draw(t) {
      // Deep black background
      cx.fillStyle = "#000000";
      cx.fillRect(0, 0, W, H);
      
      // Draw subtle red gradient vignette
      const gradient = cx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.8);
      gradient.addColorStop(0, "rgba(20, 0, 0, 0)");
      gradient.addColorStop(0.6, "rgba(40, 0, 0, 0.15)");
      gradient.addColorStop(1, "rgba(80, 0, 0, 0.3)");
      cx.fillStyle = gradient;
      cx.fillRect(0, 0, W, H);
      
      // Draw stars with twinkle effect and liquid distortion
      stars.forEach(s => {
        const brightness = 0.4 + 0.6 * Math.abs(Math.sin(t / 1000 + s.s));
        cx.globalAlpha = brightness;
        cx.fillStyle = s.c;
        
        // Liquid distortion effect near mouse
        let drawX = s.x;
        let drawY = s.y;
        
        if (mouseX > -999 && mouseY > -999) {
          const dx = s.x - mouseX;
          const dy = s.y - mouseY;
          const distance = Math.sqrt(dx * dx + dy * dy);
          const maxDistance = 150; // Distortion radius
          
          if (distance < maxDistance) {
            // Create liquid push effect
            const force = (1 - distance / maxDistance) * 20;
            const angle = Math.atan2(dy, dx);
            drawX += Math.cos(angle) * force;
            drawY += Math.sin(angle) * force;
          }
        }
        
        // Add subtle glow to all stars
        cx.shadowBlur = s.r * 3;
        cx.shadowColor = s.c;
        
        cx.beginPath();
        cx.arc(drawX, drawY, s.r, 0, Math.PI * 2);
        cx.fill();
        
        cx.shadowBlur = 0;
      });
      
      cx.globalAlpha = 1;
      
      // Update and draw particles with liquid distortion
      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        
        // Wrap around screen
        if (p.x < 0) p.x = W;
        if (p.x > W) p.x = 0;
        if (p.y < 0) p.y = H;
        if (p.y > H) p.y = 0;
        
        // Liquid distortion effect near mouse
        let drawX = p.x;
        let drawY = p.y;
        
        if (mouseX > -999 && mouseY > -999) {
          const dx = p.x - mouseX;
          const dy = p.y - mouseY;
          const distance = Math.sqrt(dx * dx + dy * dy);
          const maxDistance = 150;
          
          if (distance < maxDistance) {
            const force = (1 - distance / maxDistance) * 15;
            const angle = Math.atan2(dy, dx);
            drawX += Math.cos(angle) * force;
            drawY += Math.sin(angle) * force;
          }
        }
        
        cx.globalAlpha = p.alpha;
        cx.fillStyle = "#ff2222";
        cx.beginPath();
        cx.arc(drawX, drawY, p.r, 0, Math.PI * 2);
        cx.fill();
      });
      
      cx.globalAlpha = 1;
      
      // Draw and update water ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const ripple = ripples[i];
        
        // Update ripple
        ripple.radius += ripple.speed;
        ripple.alpha = 1 - (ripple.radius / ripple.maxRadius);
        
        // Remove if fully expanded
        if (ripple.radius >= ripple.maxRadius) {
          ripples.splice(i, 1);
          continue;
        }
        
        // Draw outer ring
        cx.strokeStyle = ripple.color + (ripple.alpha * 0.6) + ')';
        cx.lineWidth = 2.5;
        cx.beginPath();
        cx.arc(ripple.x, ripple.y, ripple.radius, 0, Math.PI * 2);
        cx.stroke();
        
        // Draw inner highlight ring
        cx.strokeStyle = ripple.color + (ripple.alpha * 0.3) + ')';
        cx.lineWidth = 1;
        cx.beginPath();
        cx.arc(ripple.x, ripple.y, ripple.radius - 3, 0, Math.PI * 2);
        cx.stroke();
        
        // Draw outer fade ring
        cx.strokeStyle = ripple.color + (ripple.alpha * 0.2) + ')';
        cx.lineWidth = 1.5;
        cx.beginPath();
        cx.arc(ripple.x, ripple.y, ripple.radius + 5, 0, Math.PI * 2);
        cx.stroke();
      }
      
      if (!matchMedia("(prefers-reduced-motion:reduce)").matches || t < 50) {
        raf = requestAnimationFrame(draw);
      }
    }
    
    raf = requestAnimationFrame(draw);
    
    return () => { 
      cancelAnimationFrame(raf); 
      cl.forEach((f) => f()); 
    };
  }, []);
  
  return <canvas id="bg" ref={ref} style={{ cursor: 'none' }} />;
}
