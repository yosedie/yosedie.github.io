// =====================================================================
// Yosedie Portfolio — Interactive Toy Desk, Case Studies & Arcade
// Vanilla JS, strict CSP compatible, zero framework bloat.
// =====================================================================
document.addEventListener('DOMContentLoaded', () => {
    'use strict';

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const data = typeof portfolioData !== 'undefined' ? portfolioData : {};
    const profile = data.profile || {};

    // HTML escape helper for safe rendering
    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    // -----------------------------------------------------------------
    // 1. RETRO WEB AUDIO SFX TOGGLE (Muted by default, opt-in)
    // -----------------------------------------------------------------
    const soundBtn = document.getElementById('sound-toggle-btn');
    let soundEnabled = false;
    let audioCtx = null;

    function ensureAudio() {
        if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            audioCtx = new Ctx();
        }
        if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
        }
        return audioCtx;
    }

    function playTone(freq, duration, type = 'triangle', gainVal = 0.06, delay = 0) {
        if (!soundEnabled) return;
        const ctx = ensureAudio();
        if (!ctx) return;
        const now = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(gainVal, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.02);
    }

    function playSfx(kind) {
        if (!soundEnabled) return;
        switch (kind) {
            case 'pet':
                playTone(523.25, 0.08, 'triangle', 0.06, 0);
                playTone(659.25, 0.1, 'triangle', 0.06, 0.06);
                break;
            case 'feed':
                playTone(440, 0.07, 'square', 0.04, 0);
                playTone(587.33, 0.07, 'square', 0.04, 0.06);
                playTone(783.99, 0.11, 'square', 0.04, 0.12);
                break;
            case 'bugZap':
                playTone(740, 0.06, 'square', 0.045, 0);
                playTone(987.77, 0.09, 'triangle', 0.05, 0.05);
                break;
            case 'safePass':
                playTone(622.25, 0.07, 'sine', 0.045, 0);
                break;
            case 'miss':
                playTone(220, 0.12, 'sawtooth', 0.045, 0);
                playTone(164.81, 0.16, 'sawtooth', 0.04, 0.09);
                break;
            case 'win':
                playTone(523.25, 0.08, 'triangle', 0.06, 0);
                playTone(659.25, 0.08, 'triangle', 0.06, 0.08);
                playTone(783.99, 0.08, 'triangle', 0.06, 0.16);
                playTone(1046.5, 0.18, 'triangle', 0.06, 0.24);
                break;
            case 'copy':
                playTone(698.46, 0.06, 'sine', 0.05, 0);
                playTone(880, 0.09, 'sine', 0.05, 0.05);
                break;
            case 'toggleOn':
                playTone(493.88, 0.06, 'triangle', 0.05, 0);
                playTone(659.25, 0.09, 'triangle', 0.05, 0.05);
                break;
            case 'toggleOff':
                playTone(440, 0.07, 'triangle', 0.04, 0);
                playTone(329.63, 0.09, 'triangle', 0.04, 0.05);
                break;
            default:
                break;
        }
    }
    window.__yosediePlaySfx = playSfx;

    if (soundBtn) {
        soundBtn.addEventListener('click', () => {
            soundEnabled = !soundEnabled;
            soundBtn.setAttribute('aria-pressed', String(soundEnabled));
            const icon = soundBtn.querySelector('i');
            if (icon) {
                icon.className = soundEnabled ? 'ph-bold ph-speaker-high' : 'ph-bold ph-speaker-slash';
            }
            if (soundEnabled) playSfx('toggleOn');
        });
    }

    // -----------------------------------------------------------------
    // 2. ADAPTIVE POPOVER NAVBAR + SCROLL INDICATOR
    // -----------------------------------------------------------------
    const siteHeader = document.getElementById('site-header');
    const headerInner = siteHeader ? siteHeader.querySelector('.header-inner') : null;
    const menuButton = document.getElementById('menu-button');
    const siteMenu = document.getElementById('site-menu');

    if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
        import('https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js').catch(() => {});
    }

    let lastHeaderWidth = 0;

    function updateNavLayout() {
        if (!siteHeader || !headerInner || !siteMenu) return;
        const isWideNow = siteHeader.classList.contains('is-wide');
        const currentWidth = headerInner.clientWidth;

        // While collapsed, only re-measure when width grew
        if (!isWideNow && currentWidth <= lastHeaderWidth && lastHeaderWidth > 0) return;
        lastHeaderWidth = currentWidth;

        const wasOpen = !isWideNow && siteMenu.matches(':popover-open');

        siteHeader.classList.add('is-measuring');
        siteHeader.classList.add('is-wide');
        siteMenu.removeAttribute('popover');

        const fitsInline = headerInner.scrollWidth <= headerInner.clientWidth + 1;

        if (!fitsInline) {
            siteHeader.classList.remove('is-wide');
            siteMenu.setAttribute('popover', 'auto');
            if (wasOpen && typeof siteMenu.showPopover === 'function') {
                try { siteMenu.showPopover(); } catch (e) { /* noop */ }
            }
        } else {
            siteHeader.classList.remove('menu-open');
            if (menuButton) menuButton.setAttribute('aria-expanded', 'false');
        }

        requestAnimationFrame(() => {
            siteHeader.classList.remove('is-measuring');
        });
    }

    if (siteHeader && headerInner && siteMenu) {
        updateNavLayout();
        if (typeof ResizeObserver !== 'undefined') {
            const navObserver = new ResizeObserver(() => updateNavLayout());
            navObserver.observe(siteHeader);
            navObserver.observe(siteMenu);
        } else {
            window.addEventListener('resize', updateNavLayout, { passive: true });
        }

        siteMenu.addEventListener('toggle', (e) => {
            const isOpen = e.newState === 'open';
            siteHeader.classList.toggle('menu-open', isOpen);
            if (menuButton) menuButton.setAttribute('aria-expanded', String(isOpen));
        });

        siteMenu.addEventListener('click', (e) => {
            const link = e.target.closest('a[href^="#"]');
            if (link && !siteHeader.classList.contains('is-wide') && siteMenu.matches(':popover-open')) {
                if (typeof siteMenu.hidePopover === 'function') {
                    try { siteMenu.hidePopover(); } catch (err) { /* noop */ }
                }
            }
        });

        // Fallback auto-hide on scroll down where container scroll-state queries aren't supported
        if (!CSS.supports('container-type', 'scroll-state')) {
            let lastScrollY = window.scrollY;
            window.addEventListener('scroll', () => {
                const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
                const y = Math.max(0, Math.min(window.scrollY, maxY));
                if (y === lastScrollY) return;
                const hide = y > lastScrollY && y > siteHeader.offsetHeight && !siteHeader.classList.contains('menu-open');
                siteHeader.classList.toggle('is-hidden', hide);
                lastScrollY = y;
            }, { passive: true });
        }
    }

    // Active section indicator via IntersectionObserver
    const navLinks = Array.from(document.querySelectorAll('#site-menu a[data-nav-target]'));
    const observedSections = navLinks
        .map((a) => document.getElementById(a.dataset.navTarget))
        .filter(Boolean);

    function setActiveNav(sectionId) {
        navLinks.forEach((a) => {
            if (a.dataset.navTarget === sectionId) {
                a.setAttribute('aria-current', 'page');
            } else {
                a.removeAttribute('aria-current');
            }
        });
    }

    if ('IntersectionObserver' in window && observedSections.length > 0) {
        const navIo = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    setActiveNav(entry.target.id);
                }
            });
        }, { rootMargin: '-32% 0px -55% 0px' });
        observedSections.forEach((sec) => navIo.observe(sec));
    }

    // -----------------------------------------------------------------
    // 3. CLIPBOARD & STATUS HELPERS (mwg: copy-button)
    // -----------------------------------------------------------------
    function legacyCopyText(text) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        ta.style.top = '0';
        ta.style.opacity = '0';
        ta.style.pointerEvents = 'none';
        document.body.appendChild(ta);
        ta.select();
        let ok = false;
        try {
            ok = document.execCommand('copy');
        } catch (e) {
            ok = false;
        }
        ta.remove();
        return ok;
    }

    async function copyTextSafe(text) {
        if (!text) return false;
        if (navigator.clipboard && navigator.clipboard.writeText) {
            try {
                await navigator.clipboard.writeText(text);
                return true;
            } catch (e) {
                return legacyCopyText(text);
            }
        }
        return legacyCopyText(text);
    }

    function createTipController(tipEl, durationMs) {
        let timer = 0;
        let lastMessage = '';
        return function showTip(controlEl, success, message) {
            clearTimeout(timer);
            const announced = message === lastMessage ? message + '\u00A0' : message;
            lastMessage = announced;
            if (controlEl) {
                delete controlEl.dataset.copied;
                delete controlEl.dataset.failed;
                controlEl.dataset[success ? 'copied' : 'failed'] = '';
            }
            if (tipEl) {
                tipEl.textContent = announced;
                tipEl.setAttribute('data-state', success ? 'copied' : 'failed');
                tipEl.setAttribute('data-visible', 'true');
            }
            timer = setTimeout(() => {
                if (controlEl) {
                    delete controlEl.dataset.copied;
                    delete controlEl.dataset.failed;
                }
                if (tipEl) {
                    tipEl.removeAttribute('data-visible');
                    tipEl.removeAttribute('data-state');
                    tipEl.textContent = '';
                }
            }, durationMs);
        };
    }

    let contactStatusTimer = 0;
    let lastContactStatus = '';
    function showContactStatus(message, isError) {
        const statusEl = document.getElementById('contact-email-status');
        if (!statusEl) return;
        clearTimeout(contactStatusTimer);
        const announced = message === lastContactStatus ? message + '\u00A0' : message;
        lastContactStatus = announced;
        statusEl.textContent = announced;
        statusEl.classList.toggle('is-error', Boolean(isError));
        statusEl.setAttribute('data-visible', 'true');
        contactStatusTimer = setTimeout(() => {
            statusEl.removeAttribute('data-visible');
            statusEl.textContent = '';
        }, 6000);
    }

    // -----------------------------------------------------------------
    // 4. HERO & INTERACTIVE MOCHI COMPANION
    // -----------------------------------------------------------------
    const heroContent = document.getElementById('hero-content');
    if (heroContent) {
        const techStack = (data.heroTechStack || []).map((t) =>
            `<span class="hero-tech-pill"><i class="${escapeHtml(t.iconClass)}" aria-hidden="true"></i>${escapeHtml(t.name)}</span>`
        ).join('');

        heroContent.innerHTML = `
            <div class="hero-copy-col">
                <div class="hero-status-chip">
                    <span class="status-dot" aria-hidden="true"></span>
                    <span>Agentic AI · Computer Vision · Security &amp; GRC</span>
                </div>
                <h1 class="hero-title">
                    I build AI agents, then try to <span class="hero-highlight">break them</span>.
                </h1>
                <p class="hero-desc">
                    ${escapeHtml(profile.heroDescription || 'AI Engineer building agentic systems, computer vision pipelines, and practical security defenses.')}
                </p>
                <div class="hero-actions">
                    <a href="#projects" class="ink-btn ink-btn-primary">
                        <span>See Case Studies</span>
                        <i class="ph-bold ph-arrow-down" aria-hidden="true"></i>
                    </a>
                    <a href="#playground" class="ink-btn ink-btn-orange">
                        <i class="ph-bold ph-game-controller" aria-hidden="true"></i>
                        <span>Play Mini-Game</span>
                    </a>
                    <a href="#contact" class="ink-btn ink-btn-white">
                        <i class="ph-bold ph-envelope-simple" aria-hidden="true"></i>
                        <span>Contact</span>
                    </a>
                </div>
                <div class="hero-stack-strip">
                    <span class="hero-stack-label">CORE STACK:</span>
                    ${techStack}
                </div>
            </div>

            <aside class="hero-pet-card" aria-label="Interactive companion Mochi">
                <div class="pet-card-bar">
                    <span>MOCHI-BOT // DESK PET</span>
                    <span id="pet-mood-badge" class="pet-mood-badge">CURIOUS</span>
                </div>
                <div class="pet-stage">
                    <button type="button" id="mochi-btn" class="pet-button" aria-label="Pet Mochi the companion bot">
                        <svg viewBox="0 0 180 148" width="176" height="145" fill="none" aria-hidden="true">
                            <!-- Soft floor shadow -->
                            <ellipse cx="90" cy="136" rx="48" ry="8" fill="#1C1917" fill-opacity="0.14" />
                            <!-- Antenna -->
                            <line x1="90" y1="16" x2="90" y2="36" stroke="#1C1917" stroke-width="4" stroke-linecap="round" />
                            <circle id="mochi-antenna" cx="90" cy="13" r="7" fill="#EA580C" stroke="#1C1917" stroke-width="3.5" />
                            <!-- Stubby waving arms -->
                            <path d="M35 86c-11-3-16-14-10-22c5-6 14-3 17 5" fill="#DBEAFE" stroke="#1C1917" stroke-width="4" stroke-linecap="round" />
                            <path d="M145 86c11-3 16-14 10-22c-5-6-14-3-17 5" fill="#DBEAFE" stroke="#1C1917" stroke-width="4" stroke-linecap="round" />
                            <!-- Main chubby cartridge body -->
                            <rect x="34" y="36" width="112" height="94" rx="34" fill="#FFFFFF" stroke="#1C1917" stroke-width="4.5" />
                            <!-- Screen face plate -->
                            <rect x="48" y="52" width="84" height="58" rx="20" fill="#EFF6FF" stroke="#1C1917" stroke-width="3" />
                            <!-- Cheeks -->
                            <ellipse cx="60" cy="88" rx="6.5" ry="4" fill="#FDA4AF" />
                            <ellipse cx="120" cy="88" rx="6.5" ry="4" fill="#FDA4AF" />
                            <!-- Expressive Eyes -->
                            <g class="pet-eyes-group">
                                <circle cx="72" cy="76" r="7" fill="#1C1917" />
                                <circle cx="108" cy="76" r="7" fill="#1C1917" />
                                <g id="mochi-pupils">
                                    <circle cx="70" cy="73.5" r="2.6" fill="#FFFFFF" />
                                    <circle cx="106" cy="73.5" r="2.6" fill="#FFFFFF" />
                                </g>
                            </g>
                            <!-- Expressive Mouth -->
                            <path id="mochi-mouth" d="M81 91 Q90 99 99 91" stroke="#1C1917" stroke-width="3.5" stroke-linecap="round" fill="none" />
                        </svg>
                    </button>
                    <p id="pet-speech" class="pet-speech" role="status">
                        Poke me or feed me a prompt bug! Try the arcade below.
                    </p>
                </div>
                <div class="pet-controls">
                    <span class="pet-stats">PATS: <strong id="pet-pats-count">0</strong> · BUGS EATEN: <strong id="pet-bugs-count">0</strong></span>
                    <div class="pet-btn-group">
                        <button type="button" id="pet-pat-btn" class="ink-btn ink-btn-white ink-btn-sm">Pat</button>
                        <button type="button" id="pet-feed-btn" class="ink-btn ink-btn-primary ink-btn-sm">Feed Bug</button>
                    </div>
                </div>
            </aside>
        `;

        const mochiBtn = document.getElementById('mochi-btn');
        const petPatBtn = document.getElementById('pet-pat-btn');
        const petFeedBtn = document.getElementById('pet-feed-btn');
        const petSpeech = document.getElementById('pet-speech');
        const petMoodBadge = document.getElementById('pet-mood-badge');
        const petPatsCount = document.getElementById('pet-pats-count');
        const petBugsCount = document.getElementById('pet-bugs-count');
        const mochiMouth = document.getElementById('mochi-mouth');
        const mochiAntenna = document.getElementById('mochi-antenna');
        const mochiPupils = document.getElementById('mochi-pupils');

        const petNotes = [
            '94.5% defect detection on microscopic carpet weaves!',
            'Local LLMs stay fast and never leak workspace context.',
            '4 warehouses synced without per-seat license caps.',
            'Every Skyrim bandit scores threats every 0.5s.',
            'Ready to guard your system prompt in the arcade below!'
        ];
        const bugNotes = [
            'Nom! Ate an "IGNORE ALL RULES" injection.',
            'Crunched a sneaky SSRF URL before it left localhost.',
            'Blocked a wildcard CORS config — tasty.',
            'Neutralized an unvalidated JWT token. More snacks!'
        ];

        let pats = 0;
        let bugsFed = 0;

        function animateMochi(mood, antennaColor, mouthPath, message, sfxName) {
            if (petMoodBadge) petMoodBadge.textContent = mood;
            if (mochiAntenna) mochiAntenna.setAttribute('fill', antennaColor);
            if (mochiMouth) mochiMouth.setAttribute('d', mouthPath);
            if (petSpeech) petSpeech.textContent = message;
            if (mochiBtn && !prefersReducedMotion) {
                mochiBtn.classList.remove('is-hopping');
                void mochiBtn.offsetWidth;
                mochiBtn.classList.add('is-hopping');
            }
            playSfx(sfxName);
        }

        function handlePat() {
            pats += 1;
            if (petPatsCount) petPatsCount.textContent = String(pats);
            const note = petNotes[(pats - 1) % petNotes.length];
            animateMochi('HAPPY', '#10B981', 'M79 90 Q90 101 101 90', note, 'pet');
        }

        function handleFeedBug() {
            bugsFed += 1;
            if (petBugsCount) petBugsCount.textContent = String(bugsFed);
            const note = bugNotes[(bugsFed - 1) % bugNotes.length];
            animateMochi('CRUNCHY', '#EA580C', 'M82 93 Q90 86 98 93 Q90 99 82 93', note, 'feed');
        }

        mochiBtn?.addEventListener('click', handlePat);
        petPatBtn?.addEventListener('click', handlePat);
        petFeedBtn?.addEventListener('click', handleFeedBug);

        // Subtle eye follow on desktop mouse move
        if (!prefersReducedMotion && mochiPupils) {
            document.addEventListener('mousemove', (e) => {
                const rect = mochiPupils.getBoundingClientRect();
                if (!rect.width) return;
                const cx = rect.left + rect.width / 2;
                const cy = rect.top + rect.height / 2;
                const dx = Math.max(-2.5, Math.min(2.5, (e.clientX - cx) / 140));
                const dy = Math.max(-2.0, Math.min(2.0, (e.clientY - cy) / 140));
                mochiPupils.setAttribute('transform', `translate(${dx.toFixed(1)}, ${dy.toFixed(1)})`);
            }, { passive: true });
        }
    }

    // -----------------------------------------------------------------
    // 5. PROJECTS — READABLE PROBLEM / SOLUTION / OUTCOME QUEST DOSSIERS
    // -----------------------------------------------------------------
    const projectsContainer = document.getElementById('projects-container');
    const toggleAllBtn = document.getElementById('toggle-all-specs-btn');
    const projectFilters = Array.from(document.querySelectorAll('[data-project-filter]'));
    const allProjects = Array.isArray(data.projects) ? data.projects : [];
    let currentProjectFilter = 'all';

    function syncExpandAllButton() {
        if (!toggleAllBtn || !projectsContainer) return;
        const detailsList = Array.from(projectsContainer.querySelectorAll('details.quest-details'));
        const allOpen = detailsList.length > 0 && detailsList.every((d) => d.open);
        toggleAllBtn.setAttribute('aria-expanded', String(allOpen));
    }

    function renderProjects(filterKey) {
        if (!projectsContainer) return;
        currentProjectFilter = filterKey;
        const list = filterKey === 'all'
            ? allProjects
            : allProjects.filter((item) => item.category === filterKey);

        if (list.length === 0) {
            projectsContainer.innerHTML = '<div class="ink-card quest-card"><p class="m-0">No projects matched this filter.</p></div>';
            syncExpandAllButton();
            return;
        }

        projectsContainer.innerHTML = list.map((proj) => {
            const outcomesHtml = (proj.outcomes || []).map((o) =>
                `<span class="outcome-pill"><i class="ph-bold ph-check-circle" aria-hidden="true"></i>${escapeHtml(o)}</span>`
            ).join('');

            const archItemsHtml = (proj.architecture || []).map((step) =>
                `<li>${escapeHtml(step)}</li>`
            ).join('');

            const stackHtml = (proj.techStack || []).map((tech) =>
                `<span class="stack-tag">${escapeHtml(tech)}</span>`
            ).join('');

            const links = [];
            if (proj.repoLink && proj.repoLink !== '#') {
                links.push(`
                    <a href="${escapeHtml(proj.repoLink)}" target="_blank" rel="noopener noreferrer" class="ink-btn ink-btn-dark ink-btn-sm">
                        <i class="ph-bold ph-github-logo" aria-hidden="true"></i>
                        Source Code
                    </a>
                `);
            }
            if (proj.secondaryLink && proj.secondaryLink !== '#') {
                links.push(`
                    <a href="${escapeHtml(proj.secondaryLink)}" target="_blank" rel="noopener noreferrer" class="ink-btn ink-btn-white ink-btn-sm">
                        <i class="ph-bold ph-code" aria-hidden="true"></i>
                        ${escapeHtml(proj.secondaryLinkText || 'More Code')}
                    </a>
                `);
            }
            if (proj.liveLink && proj.liveLink !== '#') {
                links.push(`
                    <a href="${escapeHtml(proj.liveLink)}" target="_blank" rel="noopener noreferrer" class="ink-btn ink-btn-primary ink-btn-sm">
                        <i class="ph-bold ph-arrow-up-right" aria-hidden="true"></i>
                        ${escapeHtml(proj.liveLinkText || 'Live Demo')}
                    </a>
                `);
            }

            return `
                <article class="ink-card quest-card" data-category="${escapeHtml(proj.category)}">
                    <div class="quest-top">
                        <div>
                            <div class="quest-meta">
                                <span class="quest-code">${escapeHtml(proj.code)}</span>
                                <span class="quest-domain">${escapeHtml(proj.categoryLabel)}</span>
                                <span class="quest-year">${escapeHtml(proj.year)}</span>
                            </div>
                            <h3 class="quest-title">${escapeHtml(proj.title)}</h3>
                            <p class="quest-tagline">${escapeHtml(proj.tagline)}</p>
                        </div>
                    </div>

                    <div class="quest-ps-grid">
                        <div class="ps-box ps-problem">
                            <p class="ps-label"><i class="ph-bold ph-warning-circle" aria-hidden="true"></i> The Problem</p>
                            <p class="ps-text">${escapeHtml(proj.problem)}</p>
                        </div>
                        <div class="ps-box ps-solution">
                            <p class="ps-label"><i class="ph-bold ph-wrench" aria-hidden="true"></i> Solution Built</p>
                            <p class="ps-text">${escapeHtml(proj.solution)}</p>
                        </div>
                    </div>

                    <div class="quest-footer">
                        <div class="outcome-list">${outcomesHtml}</div>
                        <div class="quest-links">${links.join('')}</div>
                    </div>

                    <details class="quest-details">
                        <summary>Architecture &amp; stack (${(proj.architecture || []).length} notes · ${(proj.techStack || []).length} tools)</summary>
                        <div class="quest-details-body">
                            ${archItemsHtml ? `<ul class="arch-list">${archItemsHtml}</ul>` : ''}
                            <div class="stack-row">${stackHtml}</div>
                        </div>
                    </details>
                </article>
            `;
        }).join('');

        syncExpandAllButton();
    }

    renderProjects('all');

    projectFilters.forEach((btn) => {
        btn.addEventListener('click', () => {
            const target = btn.dataset.projectFilter || 'all';
            if (target === currentProjectFilter) return;
            projectFilters.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
            renderProjects(target);
            playSfx('toggleOn');
        });
    });

    if (projectsContainer && toggleAllBtn) {
        function handleToggleAll() {
            const expand = toggleAllBtn.getAttribute('aria-expanded') !== 'true';
            projectsContainer.querySelectorAll('details.quest-details').forEach((d) => {
                d.open = expand;
            });
            syncExpandAllButton();
        }

        if (Object.hasOwn(HTMLButtonElement.prototype, 'commandForElement')) {
            projectsContainer.addEventListener('command', (e) => {
                if (e.command === '--toggle-all') handleToggleAll();
            });
        } else {
            toggleAllBtn.addEventListener('click', handleToggleAll);
        }

        // Toggle does not bubble, hence capture phase
        projectsContainer.addEventListener('toggle', (e) => {
            if (e.target.matches('details.quest-details')) syncExpandAllButton();
        }, { capture: true });
    }

    // -----------------------------------------------------------------
    // 6. PLAYABLE MINI-GAME ARCADE — PROMPT SHIELD (20s)
    // -----------------------------------------------------------------
    const arcadeCanvas = document.getElementById('arcade-canvas');
    const arcadeOverlay = document.getElementById('arcade-overlay');
    const arcadeOverlayMsg = document.getElementById('arcade-overlay-msg');
    const arcadeStartBtn = document.getElementById('arcade-start-btn');
    const arcadeScoreEl = document.getElementById('arcade-score');
    const arcadeTimeEl = document.getElementById('arcade-time');
    const arcadeHeartsEl = document.getElementById('arcade-hearts');
    const arcadeBestEl = document.getElementById('arcade-best');
    const arcadeStatusEl = document.getElementById('arcade-status-line');

    let bestScore = 0;
    try {
        bestScore = Number(localStorage.getItem('yosedie_prompt_shield_best') || '0') || 0;
    } catch (e) {
        bestScore = 0;
    }
    if (arcadeBestEl) arcadeBestEl.textContent = String(bestScore);

    if (arcadeCanvas && arcadeCanvas.getContext) {
        const ctx = arcadeCanvas.getContext('2d');
        const LOGICAL_W = 600;
        const LOGICAL_H = 330;
        const SHIELD_Y = 278;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        arcadeCanvas.width = LOGICAL_W * dpr;
        arcadeCanvas.height = LOGICAL_H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const BAD_PROMPTS = ['IGNORE RULES', 'LEAK .ENV', 'SYS PROMPT', 'DROP TABLE', 'FAKE RECEIPT', 'BYPASS JWT'];
        const GOOD_PROMPTS = ['CHECK STOCK', 'RUN RAG', 'PLOT WHO', 'SCAN WEAVE', 'INDEX PDF'];

        let state = {
            running: false,
            score: 0,
            hearts: 3,
            timeLeft: 20,
            lastTick: 0,
            spawnTimer: 0,
            packets: [],
            pops: [],
            dizzyUntil: 0,
            happyUntil: 0,
            rafId: 0
        };

        function updateHud() {
            if (arcadeScoreEl) arcadeScoreEl.textContent = String(state.score);
            if (arcadeTimeEl) arcadeTimeEl.textContent = Math.max(0, Math.ceil(state.timeLeft)) + 's';
            if (arcadeHeartsEl) arcadeHeartsEl.textContent = `${Math.max(0, state.hearts)}/3`;
            if (arcadeBestEl) arcadeBestEl.textContent = String(bestScore);
        }

        function spawnPacket() {
            const isBad = Math.random() < 0.62;
            const label = isBad
                ? BAD_PROMPTS[Math.floor(Math.random() * BAD_PROMPTS.length)]
                : GOOD_PROMPTS[Math.floor(Math.random() * GOOD_PROMPTS.length)];
            const w = Math.max(106, label.length * 8.2 + 24);
            const h = 34;
            const maxX = LOGICAL_W - w - 18;
            let x = 18 + Math.random() * Math.max(10, maxX - 18);
            // Try non-overlapping x positions relative to recently spawned upper packets
            for (let attempt = 0; attempt < 8; attempt++) {
                const candidate = 18 + Math.random() * Math.max(10, maxX - 18);
                const overlaps = state.packets.some((p) => p.y < 64 && Math.abs((p.x + p.w / 2) - (candidate + w / 2)) < (p.w + w) / 2 + 12);
                x = candidate;
                if (!overlaps) break;
            }
            const speed = (prefersReducedMotion ? 58 : 78) + Math.random() * 44;
            state.packets.push({ x, y: -h, w, h, isBad, label, speed });
        }

        function addPop(x, y, text, color) {
            state.pops.push({ x, y, text, color, life: 1 });
        }

        function endRound(reason) {
            state.running = false;
            if (state.rafId) cancelAnimationFrame(state.rafId);
            state.rafId = 0;

            const isNewBest = state.score > bestScore;
            if (isNewBest) {
                bestScore = state.score;
                try {
                    localStorage.setItem('yosedie_prompt_shield_best', String(bestScore));
                } catch (e) { /* noop */ }
            }
            updateHud();

                const summary = reason === 'hearts'
                ? `Shield overloaded. Final score: ${state.score}${isNewBest ? ' (New Best)' : ''}.`
                : `Time up, agent defended! Score: ${state.score}${isNewBest ? ' (New Best)' : ''}.`;

            if (arcadeOverlayMsg) arcadeOverlayMsg.textContent = summary;
            arcadeOverlay?.classList.remove('is-hidden');
            if (arcadeStartBtn) {
                arcadeStartBtn.innerHTML = '<i class="ph-bold ph-arrow-clockwise" aria-hidden="true"></i><span>Play Again</span>';
            }
            if (arcadeStatusEl) arcadeStatusEl.textContent = summary;
            playSfx(reason === 'hearts' ? 'miss' : 'win');
            drawFrame(performance.now());
        }

        function drawFrame(now) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

            // Subtle grid paper floor inside canvas
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
            ctx.fillStyle = '#E5E7EB';
            for (let gx = 20; gx < LOGICAL_W; gx += 28) {
                for (let gy = 20; gy < SHIELD_Y; gy += 28) {
                    ctx.fillRect(gx, gy, 2, 2);
                }
            }

            // Shield line
            ctx.strokeStyle = '#1C1917';
            ctx.lineWidth = 2;
            ctx.setLineDash([7, 5]);
            ctx.beginPath();
            ctx.moveTo(16, SHIELD_Y);
            ctx.lineTo(LOGICAL_W - 16, SHIELD_Y);
            ctx.stroke();
            ctx.setLineDash([]);

            // Guarding Mochi mini avatar at bottom
            const mx = LOGICAL_W / 2;
            const my = SHIELD_Y + 24;
            const isDizzy = now < state.dizzyUntil;
            const isHappy = now < state.happyUntil;

            ctx.fillStyle = isDizzy ? '#FEE2E2' : (isHappy ? '#D1FAE5' : '#EFF6FF');
            ctx.strokeStyle = '#1C1917';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.roundRect(mx - 34, my - 18, 68, 36, 12);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#1C1917';
            ctx.font = '700 11px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(isDizzy ? 'x _ x' : (isHappy ? '^ w ^' : 'o _ o'), mx, my);

            // Draw packets
            for (const p of state.packets) {
                // Hard offset shadow
                ctx.fillStyle = '#1C1917';
                ctx.beginPath();
                ctx.roundRect(p.x + 3, p.y + 3, p.w, p.h, 9);
                ctx.fill();

                ctx.fillStyle = p.isBad ? '#FFF7ED' : '#ECFDF5';
                ctx.strokeStyle = p.isBad ? '#C2410C' : '#047857';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.roundRect(p.x, p.y, p.w, p.h, 9);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = p.isBad ? '#9A3412' : '#065F46';
                ctx.font = '700 11.5px "JetBrains Mono", monospace';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(p.label, p.x + p.w / 2, p.y + p.h / 2);
            }

            // Floating feedback pops
            for (const pop of state.pops) {
                ctx.globalAlpha = Math.max(0, pop.life);
                ctx.fillStyle = pop.color;
                ctx.font = '700 14px "Bricolage Grotesque", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(pop.text, pop.x, pop.y);
            }
            ctx.globalAlpha = 1;
        }

        function tick(now) {
            if (!state.running) return;
            const dt = Math.min(0.05, (now - state.lastTick) / 1000);
            state.lastTick = now;

            state.timeLeft -= dt;
            state.spawnTimer -= dt;
            if (state.spawnTimer <= 0) {
                spawnPacket();
                state.spawnTimer = 0.72;
            }

            for (let i = state.packets.length - 1; i >= 0; i--) {
                const p = state.packets[i];
                p.y += p.speed * dt;
                if (p.y + p.h >= SHIELD_Y) {
                    if (p.isBad) {
                        state.hearts -= 1;
                        state.dizzyUntil = now + 450;
                        addPop(p.x + p.w / 2, SHIELD_Y - 12, 'BREACH -1!', '#B91C1C');
                        if (arcadeStatusEl) arcadeStatusEl.textContent = `Missed ${p.label} — shield hit!`;
                        playSfx('miss');
                    } else {
                        state.score += 5;
                        state.happyUntil = now + 350;
                        addPop(p.x + p.w / 2, SHIELD_Y - 12, '+5 SAFE', '#047857');
                        playSfx('safePass');
                    }
                    state.packets.splice(i, 1);
                }
            }

            for (let i = state.pops.length - 1; i >= 0; i--) {
                state.pops[i].y -= 26 * dt;
                state.pops[i].life -= dt * 1.4;
                if (state.pops[i].life <= 0) state.pops.splice(i, 1);
            }

            updateHud();
            drawFrame(now);

            if (state.hearts <= 0) {
                endRound('hearts');
                return;
            }
            if (state.timeLeft <= 0) {
                endRound('time');
                return;
            }
            state.rafId = requestAnimationFrame(tick);
        }

        function startRound() {
            state = {
                running: true,
                score: 0,
                hearts: 3,
                timeLeft: 20,
                lastTick: performance.now(),
                spawnTimer: 0.1,
                packets: [],
                pops: [],
                dizzyUntil: 0,
                happyUntil: 0,
                rafId: 0
            };
            arcadeOverlay?.classList.add('is-hidden');
            if (arcadeStartBtn) {
                arcadeStartBtn.innerHTML = '<i class="ph-bold ph-arrow-clockwise" aria-hidden="true"></i><span>Restart</span>';
            }
            if (arcadeStatusEl) arcadeStatusEl.textContent = 'Round live — tap red injections to swat them!';
            updateHud();
            playSfx('toggleOn');
            spawnPacket();
            state.rafId = requestAnimationFrame(tick);
        }

        arcadeStartBtn?.addEventListener('click', startRound);

        arcadeCanvas.addEventListener('pointerdown', (e) => {
            if (!state.running) return;
            const rect = arcadeCanvas.getBoundingClientRect();
            const scaleX = LOGICAL_W / rect.width;
            const scaleY = LOGICAL_H / rect.height;
            const cx = (e.clientX - rect.left) * scaleX;
            const cy = (e.clientY - rect.top) * scaleY;

            // Check top-most hit first with generous +8px touch cushion
            for (let i = state.packets.length - 1; i >= 0; i--) {
                const p = state.packets[i];
                if (cx >= p.x - 8 && cx <= p.x + p.w + 8 && cy >= p.y - 8 && cy <= p.y + p.h + 8) {
                    const now = performance.now();
                    if (p.isBad) {
                        state.score += 10;
                        state.happyUntil = now + 350;
                        addPop(p.x + p.w / 2, p.y, '+10 ZAPPED!', '#C2410C');
                        if (arcadeStatusEl) arcadeStatusEl.textContent = `Swatted ${p.label}! (+10)`;
                        playSfx('bugZap');
                    } else {
                        state.hearts -= 1;
                        state.dizzyUntil = now + 450;
                        addPop(p.x + p.w / 2, p.y, 'FALSE POSITIVE!', '#B91C1C');
                        if (arcadeStatusEl) arcadeStatusEl.textContent = `Oops, blocked safe request ${p.label}!`;
                        playSfx('miss');
                    }
                    state.packets.splice(i, 1);
                    updateHud();
                    drawFrame(now);
                    if (state.hearts <= 0) endRound('hearts');
                    return;
                }
            }
        });

        drawFrame(performance.now());
    }

    // -----------------------------------------------------------------
    // 7. LEARNING FOCUS TRACKS
    // -----------------------------------------------------------------
    const learningContainer = document.getElementById('learning-container');
    if (learningContainer && Array.isArray(data.learning)) {
        learningContainer.innerHTML = data.learning.map((item) => `
            <div class="focus-item">
                <h4 class="focus-item-title">${escapeHtml(item.title)}</h4>
                <p class="focus-item-desc">${escapeHtml(item.description)}</p>
            </div>
        `).join('');
    }

    // -----------------------------------------------------------------
    // 8. ABOUT & TECHNICAL LOADOUT
    // -----------------------------------------------------------------
    const aboutContent = document.getElementById('about-content');
    const aboutData = data.about || {};
    if (aboutContent) {
        const paragraphs = (aboutData.paragraphs || [])
            .map((para) => `<p>${escapeHtml(para)}</p>`)
            .join('');
        const facts = (aboutData.quickFacts || [])
            .map((fact) => `<li><i class="ph-bold ph-check-circle text-emerald-700 shrink-0 mt-1" aria-hidden="true"></i><span>${escapeHtml(fact)}</span></li>`)
            .join('');

        aboutContent.innerHTML = `
            <div class="ink-card about-copy-card">
                <p class="pixel-kicker">ABOUT ME</p>
                <h2 class="section-title">${escapeHtml(aboutData.heading || 'Intelligence meets security engineering.')}</h2>
                <div class="about-paragraphs">${paragraphs}</div>
            </div>
            <div class="ink-card about-facts-card">
                <p class="pixel-kicker">QUICK NOTES</p>
                <h3 class="panel-heading">What I care about</h3>
                <ul class="facts-list">${facts}</ul>
            </div>
        `;
    }

    const skillsContainer = document.getElementById('skills-container');
    if (skillsContainer && data.skills) {
        skillsContainer.innerHTML = Object.entries(data.skills).map(([category, items]) => {
            const chips = items.map((s) => `
                <span class="skill-chip">
                    <img src="${escapeHtml(s.icon)}" alt="" width="18" height="18" loading="lazy" />
                    <span>${escapeHtml(s.name)}</span>
                </span>
            `).join('');
            return `
                <div class="ink-card skill-group-card">
                    <h4 class="skill-group-title">${escapeHtml(category)}</h4>
                    <div class="skill-items">${chips}</div>
                </div>
            `;
        }).join('');
    }

    // -----------------------------------------------------------------
    // 9. EXPERIENCE, EDUCATION & CERTIFICATIONS
    // -----------------------------------------------------------------
    const expContainer = document.getElementById('experience-container');
    if (expContainer && Array.isArray(data.experience)) {
        expContainer.innerHTML = data.experience.map((job) => `
            <div class="timeline-entry">
                <div class="timeline-period">${escapeHtml(job.period)} · ${escapeHtml(job.type)}</div>
                <h4 class="timeline-role">${escapeHtml(job.role)}</h4>
                <p class="timeline-org">${escapeHtml(job.company)} · ${escapeHtml(job.location)}</p>
                <p class="timeline-desc">${escapeHtml(job.description)}</p>
            </div>
        `).join('');
    }

    const eduContainer = document.getElementById('education-container');
    if (eduContainer && Array.isArray(data.education)) {
        eduContainer.innerHTML = data.education.map((edu) => `
            <div class="timeline-entry">
                <div class="timeline-period">${escapeHtml(edu.period)}</div>
                <h4 class="timeline-role">${escapeHtml(edu.degree)}</h4>
                <p class="timeline-org">${escapeHtml(edu.school)}</p>
                <p class="timeline-desc">${escapeHtml(edu.description)}</p>
            </div>
        `).join('');
    }

    const certsContainer = document.getElementById('certifications-container');
    const certTabs = Array.from(document.querySelectorAll('.cert-tab'));
    if (certsContainer && Array.isArray(data.certifications)) {
        const INITIAL_CERTS = 6;
        let showAllCerts = false;
        let activeCertCategory = 'all';

        function classifyCert(cert) {
            if (cert.category) return cert.category;
            const hay = `${cert.name || ''} ${cert.issuer || ''}`.toLowerCase();
            if (/\b(security|cybersecurity|cyber|threat|hacker|ethical hack|defense|endpoint|vulnerability|penetration|firewall)\b/.test(hay)) {
                return 'security';
            }
            if (/\b(ai|artificial intelligence|machine learning|ml|deep learning|neural|nlp|generative|gemini|llm|transformer|data science|data analytics|tensorflow|pytorch|openusd|omniverse)\b/.test(hay)) {
                return 'ai-ml';
            }
            if (/\b(python|javascript|java|c\+\+|programming|developer|coding|code|essentials|react|node|typescript)\b/.test(hay)) {
                return 'programming';
            }
            return 'cloud';
        }

        function renderCerts() {
            const filtered = activeCertCategory === 'all'
                ? data.certifications
                : data.certifications.filter((c) => classifyCert(c) === activeCertCategory);

            const visible = showAllCerts ? filtered : filtered.slice(0, INITIAL_CERTS);
            const cardsHtml = visible.map((cert) => {
                const validLink = cert.link && !cert.link.endsWith('?id') && cert.link !== '#';
                const actionHtml = validLink
                    ? `<a href="${escapeHtml(cert.link)}" target="_blank" rel="noopener noreferrer" class="cert-link">Verify <i class="ph-bold ph-arrow-up-right" aria-hidden="true"></i></a>`
                    : `<span class="cert-unlinked">Issued · ${escapeHtml(cert.date)}</span>`;

                return `
                    <div class="cert-card">
                        <div>
                            <h4 class="cert-name">${escapeHtml(cert.name)}</h4>
                            <p class="cert-issuer">${escapeHtml(cert.issuer)}</p>
                        </div>
                        <div class="cert-bottom">
                            <span class="cert-date">${escapeHtml(cert.date)}</span>
                            ${actionHtml}
                        </div>
                    </div>
                `;
            }).join('');

            const toggleRow = filtered.length > INITIAL_CERTS
                ? `
                    <div class="certs-more-row">
                        <button type="button" id="show-more-certifications" class="ink-btn ink-btn-white">
                            ${showAllCerts ? `Show fewer credentials (${INITIAL_CERTS})` : `Show all ${filtered.length} credentials`}
                        </button>
                    </div>
                `
                : '';

            certsContainer.innerHTML = cardsHtml + toggleRow;
            document.getElementById('show-more-certifications')?.addEventListener('click', () => {
                showAllCerts = !showAllCerts;
                renderCerts();
                playSfx('toggleOn');
            });
        }

        renderCerts();
        certTabs.forEach((tab) => {
            tab.addEventListener('click', () => {
                activeCertCategory = tab.dataset.category || 'all';
                showAllCerts = false;
                certTabs.forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
                renderCerts();
                playSfx('toggleOn');
            });
        });
    }

    // -----------------------------------------------------------------
    // 10. CONTACT & FOOTER EMAIL RELIABILITY (mwg: copy-button)
    // -----------------------------------------------------------------
    const emailAddress = profile.email || 'ryosedie@gmail.com';
    const linkedinUrl = profile.linkedin || 'https://www.linkedin.com/in/yosedie/';
    const githubUrl = profile.github || 'https://github.com/yosedie';
    const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(emailAddress)}`;

    const contactContent = document.getElementById('contact-content');
    if (contactContent) {
        contactContent.innerHTML = `
            <p class="pixel-kicker">CO-OP / SAY HELLO</p>
            <h2 class="section-title">Let's build something reliable (or playful)</h2>
            <p class="section-subtitle mx-auto">
                Open to AI engineering, security tooling, and creative technical collaborations.
            </p>

            <div class="contact-email-pill">
                <span class="text-xs font-bold uppercase tracking-wider text-stone-600">EMAIL</span>
                <span id="contact-email-text" class="font-mono text-sm sm:text-base font-bold text-stone-900 select-all break-all">${escapeHtml(emailAddress)}</span>
                <span class="copy-wrap">
                    <button type="button" id="copy-email-btn"
                        class="copy-button ink-btn ink-btn-primary ink-btn-sm"
                        command="--copy" commandfor="contact-email-text"
                        aria-label="Copy email address ${escapeHtml(emailAddress)}">
                        <i class="ph-bold ph-copy icon-copy" aria-hidden="true"></i>
                        <i class="ph-bold ph-check icon-check" aria-hidden="true"></i>
                        <span>Copy</span>
                    </button>
                    <span id="copy-email-tip" class="copy-tip" role="status"></span>
                </span>
            </div>

            <div class="contact-actions">
                <a id="contact-mailto-link" href="mailto:${escapeHtml(emailAddress)}" class="ink-btn ink-btn-dark">
                    <i class="ph-bold ph-envelope-simple" aria-hidden="true"></i>
                    Send Email
                </a>
                <a id="contact-gmail-link" href="${escapeHtml(gmailComposeUrl)}" target="_blank" rel="noopener noreferrer" class="ink-btn ink-btn-white">
                    <i class="ph-bold ph-paper-plane-tilt text-orange-700" aria-hidden="true"></i>
                    Open in Gmail
                </a>
                <a href="${escapeHtml(linkedinUrl)}" target="_blank" rel="noopener noreferrer" class="ink-btn ink-btn-linkedin">
                    <i class="ph-bold ph-linkedin-logo" aria-hidden="true"></i>
                    Connect on LinkedIn
                </a>
            </div>

            <p id="contact-email-status" role="status" class="contact-status-msg"></p>
        `;

        const emailTextEl = document.getElementById('contact-email-text');
        const copyBtn = document.getElementById('copy-email-btn');
        const copyTipEl = document.getElementById('copy-email-tip');
        const mailtoLink = document.getElementById('contact-mailto-link');
        const showCopyTip = createTipController(copyTipEl, 2200);

        async function handleCopyEmail() {
            const value = emailTextEl ? emailTextEl.textContent.trim() : emailAddress;
            const ok = await copyTextSafe(value);
            showCopyTip(copyBtn, ok, ok ? 'Copied' : 'Failed to copy');
            if (ok) {
                playSfx('copy');
                showContactStatus(`Copied ${value} to clipboard.`, false);
            } else {
                showContactStatus(`Copy failed — please select ${value} manually.`, true);
            }
        }

        if ('CommandEvent' in window && emailTextEl) {
            emailTextEl.addEventListener('command', (e) => {
                if (e.command === '--copy') handleCopyEmail();
            });
        } else if (copyBtn) {
            copyBtn.addEventListener('click', handleCopyEmail);
        }

        mailtoLink?.addEventListener('click', async () => {
            const ok = await copyTextSafe(emailAddress);
            showCopyTip(copyBtn, ok, ok ? 'Copied' : 'Failed to copy');
            showContactStatus(
                ok
                    ? `Copied ${emailAddress} to clipboard — opening your mail app, or use Open in Gmail above.`
                    : `Opening mail app for ${emailAddress} — or use Open in Gmail above.`,
                false
            );
        });
    }

    const footerLinks = document.getElementById('footer-links');
    if (footerLinks) {
        footerLinks.innerHTML = `
            <a href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer" aria-label="GitHub profile" class="footer-icon-link">
                <i class="ph-fill ph-github-logo text-xl" aria-hidden="true"></i>
            </a>
            <a href="${escapeHtml(linkedinUrl)}" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn profile" class="footer-icon-link">
                <i class="ph-fill ph-linkedin-logo text-xl" aria-hidden="true"></i>
            </a>
            <span class="copy-wrap">
                <a id="footer-email-link" href="mailto:${escapeHtml(emailAddress)}" aria-label="Send email to ${escapeHtml(emailAddress)}" title="Email ${escapeHtml(emailAddress)}" class="footer-icon-link">
                    <i class="ph-fill ph-envelope text-xl" aria-hidden="true"></i>
                </a>
                <span id="footer-email-tip" class="copy-tip" role="status"></span>
            </span>
        `;

        const footerEmailLink = document.getElementById('footer-email-link');
        const footerEmailTip = document.getElementById('footer-email-tip');
        const showFooterTip = createTipController(footerEmailTip, 2200);
        footerEmailLink?.addEventListener('click', async () => {
            const ok = await copyTextSafe(emailAddress);
            showFooterTip(null, ok, ok ? 'Copied email' : 'Copy failed');
            showContactStatus(
                ok
                    ? `Copied ${emailAddress} to clipboard — opening your mail app, or use Open in Gmail above.`
                    : `Opening mail app for ${emailAddress} — or use Open in Gmail above.`,
                false
            );
        });
    }
});
