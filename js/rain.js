// Cozy Pixel Drizzle Toy — Opt-in canvas weather gently colliding with ink cards.
// Starts disabled by default so text clarity comes first; toggle via #rain-toggle-btn.
document.addEventListener('DOMContentLoaded', () => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const toggleBtn = document.getElementById('rain-toggle-btn');
    if (!toggleBtn) return;

    if (prefersReducedMotion) {
        toggleBtn.disabled = true;
        toggleBtn.title = 'Rain toy disabled when reduced motion is preferred';
        return;
    }

    const canvas = document.createElement('canvas');
    canvas.id = 'rain-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.position = 'fixed';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '5';
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let enabled = false;
    let rafId = 0;
    let width = 0;
    let height = 0;
    let obstacles = [];
    const drops = [];
    const splashes = [];
    const MAX_DROPS = 42;

    function resize() {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
        refreshObstacles();
    }

    function refreshObstacles() {
        obstacles = [];
        document.querySelectorAll('.ink-card, .hero-pet-card').forEach((el) => {
            const r = el.getBoundingClientRect();
            if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < height) {
                obstacles.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
            }
        });
    }

    function createDrop(startAtTop) {
        return {
            x: Math.random() * (width || 1200),
            y: startAtTop ? -Math.random() * 140 : Math.random() * (height || 800),
            vx: -0.6,
            vy: 4.5 + Math.random() * 3,
            len: 8 + Math.random() * 6
        };
    }

    function spawnSplash(x, y) {
        for (let i = 0; i < 2; i++) {
            splashes.push({
                x,
                y,
                vx: (Math.random() - 0.5) * 2.4,
                vy: -(1.4 + Math.random() * 1.6),
                life: 1
            });
        }
    }

    function step() {
        if (!enabled) {
            rafId = 0;
            return;
        }

        ctx.clearRect(0, 0, width, height);
        ctx.strokeStyle = 'rgba(37, 99, 235, 0.35)';
        ctx.lineWidth = 2;

        for (let i = 0; i < drops.length; i++) {
            const d = drops[i];
            const prevY = d.y;
            d.x += d.vx;
            d.y += d.vy;

            let hit = false;
            for (let j = 0; j < obstacles.length; j++) {
                const o = obstacles[j];
                if (d.x >= o.left && d.x <= o.right && prevY <= o.top && d.y >= o.top) {
                    spawnSplash(d.x, o.top);
                    drops[i] = createDrop(true);
                    hit = true;
                    break;
                }
            }
            if (hit) continue;

            if (d.y > height) {
                spawnSplash(d.x, height - 2);
                drops[i] = createDrop(true);
                continue;
            }

            ctx.beginPath();
            ctx.moveTo(Math.round(d.x), Math.round(d.y));
            ctx.lineTo(Math.round(d.x + d.vx * 2), Math.round(d.y + d.len));
            ctx.stroke();
        }

        ctx.fillStyle = 'rgba(37, 99, 235, 0.45)';
        for (let i = splashes.length - 1; i >= 0; i--) {
            const s = splashes[i];
            s.x += s.vx;
            s.y += s.vy;
            s.vy += 0.14;
            s.life -= 0.05;
            if (s.life <= 0) {
                splashes.splice(i, 1);
                continue;
            }
            ctx.globalAlpha = s.life;
            ctx.fillRect(Math.round(s.x), Math.round(s.y), 3, 3);
        }
        ctx.globalAlpha = 1;

        rafId = requestAnimationFrame(step);
    }

    function setEnabled(next) {
        enabled = next;
        toggleBtn.setAttribute('aria-pressed', String(enabled));
        if (enabled) {
            resize();
            if (drops.length === 0) {
                for (let i = 0; i < MAX_DROPS; i++) drops.push(createDrop(false));
            }
            if (!rafId) rafId = requestAnimationFrame(step);
        } else {
            if (rafId) cancelAnimationFrame(rafId);
            rafId = 0;
            ctx.clearRect(0, 0, width, height);
        }
    }

    window.addEventListener('resize', () => {
        if (enabled) resize();
    }, { passive: true });
    window.addEventListener('scroll', () => {
        if (enabled) refreshObstacles();
    }, { passive: true });

    toggleBtn.addEventListener('click', () => {
        setEnabled(!enabled);
        if (window.__yosediePlaySfx) window.__yosediePlaySfx(enabled ? 'toggleOn' : 'toggleOff');
    });
});
