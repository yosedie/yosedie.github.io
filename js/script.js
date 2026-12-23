document.addEventListener('DOMContentLoaded', function () {
    // --- PROTECT ALL BUTTONS - Mark these early to prevent any 3D effects ---
    const PROTECTED_SELECTORS = 'button, .btn, [role="button"]';
    document.querySelectorAll(PROTECTED_SELECTORS).forEach(btn => {
        btn.dataset.noTransform = 'true';
    });

    // MutationObserver to prevent transform changes on protected buttons
    const transformGuardian = new MutationObserver((mutations) => {
        mutations.forEach(mutation => {
            const target = mutation.target;
            if (!target.dataset.noTransform) return;
            if (mutation.type === 'attributes' && mutation.attributeName === 'style') {
                if (target.style.transform) {
                    target.style.transform = '';
                }
            }
        });
    });

    // Observe all protected buttons
    document.querySelectorAll(PROTECTED_SELECTORS).forEach(btn => {
        transformGuardian.observe(btn, {
            attributes: true,
            attributeFilter: ['style']
        });
    });

    // --- Mobile Menu Toggle ---
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const mobileMenuIcon = document.getElementById('mobile-menu-icon');
    const sidebar = document.getElementById('sidebar') || document.querySelector('.sidebar');
    const overlay = document.createElement('div');

    overlay.className = 'fixed inset-0 bg-black/50 z-40 hidden md:hidden transition-opacity opacity-0';
    document.body.appendChild(overlay);

    const desktopMq = window.matchMedia('(min-width: 768px)');

    function syncSidebarInert() {
        if (!sidebar) return;
        const isDesktop = desktopMq.matches;
        const isOpen = !sidebar.classList.contains('-translate-x-full');
        sidebar.inert = !isDesktop && !isOpen;
    }

    function toggleMenu(forceOpen) {
        if (!sidebar) return;
        const currentlyOpen = !sidebar.classList.contains('-translate-x-full');
        const nextOpen = typeof forceOpen === 'boolean' ? forceOpen : !currentlyOpen;

        if (!nextOpen) {
            sidebar.classList.add('-translate-x-full');
            sidebar.classList.remove('open');
            overlay.classList.remove('opacity-100');
            setTimeout(() => {
                if (sidebar.classList.contains('-translate-x-full')) {
                    overlay.classList.add('hidden');
                }
            }, 300);
            if (mobileMenuBtn) mobileMenuBtn.setAttribute('aria-expanded', 'false');
            if (mobileMenuIcon) {
                mobileMenuIcon.classList.remove('ph-x');
                mobileMenuIcon.classList.add('ph-list');
            }
        } else {
            overlay.classList.remove('hidden');
            requestAnimationFrame(() => {
                if (!sidebar.classList.contains('-translate-x-full')) {
                    overlay.classList.add('opacity-100');
                }
            });
            sidebar.classList.remove('-translate-x-full');
            sidebar.classList.add('open');
            if (mobileMenuBtn) mobileMenuBtn.setAttribute('aria-expanded', 'true');
            if (mobileMenuIcon) {
                mobileMenuIcon.classList.remove('ph-list');
                mobileMenuIcon.classList.add('ph-x');
            }
        }
        syncSidebarInert();
    }

    if (mobileMenuBtn) {
        mobileMenuBtn.addEventListener('click', () => toggleMenu());
        overlay.addEventListener('click', () => toggleMenu(false));
    }
    syncSidebarInert();
    desktopMq.addEventListener('change', syncSidebarInert);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && sidebar && !desktopMq.matches && !sidebar.classList.contains('-translate-x-full')) {
            toggleMenu(false);
            if (mobileMenuBtn) mobileMenuBtn.focus();
        }
    });

    // --- Per-menu Section Router: nav clicks swap the visible section, URL stays clean ---
    const sections = document.querySelectorAll('main > section');
    const navLinks = document.querySelectorAll('.sidebar-nav-link');

    function showSection(id) {
        const target = document.getElementById(id);
        if (!target) return;

        if (id !== 'hero' && typeof window.ensureSecondarySections === 'function') {
            window.ensureSecondarySections();
        }

        const alreadyActive = target.classList.contains('active-section');
        if (!alreadyActive) {
            document.body.classList.add('section-switching');
            sections.forEach(s => s.classList.toggle('active-section', s === target));
            if (target.scrollTop) target.scrollTop = 0;
            if (window.scrollY) window.scrollTo(0, 0);

            navLinks.forEach(link => {
                const isMatch = link.dataset.section === id;
                link.classList.toggle('active', isMatch);
                if (isMatch) link.setAttribute('aria-current', 'page');
                else link.removeAttribute('aria-current');
            });

            if (typeof window.revealActiveSection === 'function') {
                window.revealActiveSection(target);
            }
            if (window.rainControls && typeof window.rainControls.updateObstacles === 'function') {
                setTimeout(() => window.rainControls.updateObstacles(), 80);
            }
        }

        // Build the skills chart lazily on first visit (a hidden canvas has no size)
        if (id === 'skills' && typeof window.initSkillsChart === 'function') {
            window.initSkillsChart();
        }
        // Lazy-load the client-side Tools & CV Generator module only when visiting #tools
        if (id === 'tools' && typeof window.initToolsHub === 'function') {
            window.initToolsHub();
        }
    }

    function goToSection(id) {
        if (sidebar && !sidebar.classList.contains('-translate-x-full') && !desktopMq.matches) {
            toggleMenu(false);
        }
        showSection(id);
    }

    // Delegated listener covers both static sidebar links and dynamically rendered hero CTAs
    document.addEventListener('click', (e) => {
        const el = e.target.closest('[data-section]');
        if (!el || el.closest('#ctx-menu')) return;
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        goToSection(el.dataset.section);
    });

    // --- Scroll Animations (Unified Section-Aware Reveal) ---
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sectionObservers = new WeakMap();

    function markRevealed(el) {
        el.classList.add('revealed');
        el.classList.add('opacity-100', 'translate-y-0');
        el.classList.remove('opacity-0', 'translate-y-10');
        el.style.opacity = '';
    }

    window.revealActiveSection = function (sectionEl) {
        if (!sectionEl) return;
        const targets = sectionEl.querySelectorAll('.animate-on-scroll, .reveal-up, .reveal-scale, .project-card, .certification-card, .feature-card');
        if (prefersReducedMotion) {
            targets.forEach(markRevealed);
            return;
        }

        let obs = sectionObservers.get(sectionEl);
        if (!obs) {
            obs = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        markRevealed(entry.target);
                        obs.unobserve(entry.target);
                    }
                });
            }, { root: sectionEl, threshold: 0.01, rootMargin: '120px 0px' });
            sectionObservers.set(sectionEl, obs);
        }

        requestAnimationFrame(() => {
            const viewH = sectionEl.clientHeight || window.innerHeight;
            const pending = [];
            targets.forEach((el) => {
                if (!el.classList.contains('revealed')) pending.push(el);
            });
            const rects = pending.map((el) => el.getBoundingClientRect());
            pending.forEach((el, i) => {
                const rect = rects[i];
                const isAlreadyVisible = rect.height > 0 && rect.top < viewH + 120 && rect.bottom > -40;
                if (isAlreadyVisible) {
                    el.style.transitionDelay = `${(i % 4) * 0.04}s`;
                    markRevealed(el);
                } else {
                    obs.observe(el);
                }
            });
        });

        // Safety sweep: ensure no card ever remains stuck hidden if IntersectionObserver misses an edge case
        clearTimeout(sectionEl._revealSafetyTimer);
        sectionEl._revealSafetyTimer = setTimeout(() => {
            sectionEl.querySelectorAll('.reveal-up:not(.revealed), .reveal-scale:not(.revealed), .animate-on-scroll.opacity-0').forEach(markRevealed);
        }, 550);
    };

    // Initial section will be activated once secondary section renderer is wired below

    // --- Skills Chart (Chart.js) — lazy-loaded script & built on first Skills visit ---
    let chartLoadPromise = null;
    function ensureChartJs() {
        if (typeof window.Chart === 'function') return Promise.resolve();
        if (chartLoadPromise) return chartLoadPromise;
        chartLoadPromise = new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = 'js/vendor/chart.umd.min.js?v=4.5.1';
            s.async = true;
            s.addEventListener('load', () => resolve(), { once: true });
            s.addEventListener('error', (err) => {
                chartLoadPromise = null;
                reject(err);
            }, { once: true });
            document.head.appendChild(s);
        });
        return chartLoadPromise;
    }

    // --- Tools Hub & CV Generator — lazy-loaded script & mounted on first #tools visit ---
    let toolsLoadPromise = null;
    function ensureToolsModule() {
        if (typeof window.__mountToolsApp === 'function') return Promise.resolve();
        if (toolsLoadPromise) return toolsLoadPromise;
        toolsLoadPromise = new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = 'js/cv-generator.min.js?v=10';
            s.async = true;
            s.addEventListener('load', () => resolve(), { once: true });
            s.addEventListener('error', (err) => {
                toolsLoadPromise = null;
                reject(err);
            }, { once: true });
            document.head.appendChild(s);
        });
        return toolsLoadPromise;
    }

    window.initToolsHub = async function () {
        if (document.body.dataset.toolsMounted || document.body.dataset.toolsLoading) return;
        const toolsRoot = document.getElementById('tools-root');
        if (!toolsRoot) return;
        document.body.dataset.toolsLoading = '1';
        try {
            await ensureToolsModule();
            if (typeof window.__mountToolsApp === 'function') {
                window.__mountToolsApp();
                document.body.dataset.toolsMounted = '1';
            }
        } catch (e) {
            /* preserve clean DOM on network failure */
        } finally {
            delete document.body.dataset.toolsLoading;
        }
    };

    window.initSkillsChart = async function () {
        if (document.body.dataset.skillsChartBuilt || document.body.dataset.skillsChartLoading) return;
        document.body.dataset.skillsChartLoading = '1';

        const ctx = document.getElementById('skillsChart');
        if (!ctx) {
            delete document.body.dataset.skillsChartLoading;
            return;
        }
        try {
            await ensureChartJs();
        } catch (e) {
            delete document.body.dataset.skillsChartLoading;
            return;
        }
        delete document.body.dataset.skillsChartLoading;
        if (document.body.dataset.skillsChartBuilt || typeof window.Chart !== 'function') return;
        document.body.dataset.skillsChartBuilt = '1';
        // Gradient for bars
        const gradient = ctx.getContext('2d').createLinearGradient(0, 0, 400, 0);
        gradient.addColorStop(0, 'rgba(79, 70, 229, 0.8)'); // Indigo
        gradient.addColorStop(1, 'rgba(236, 72, 153, 0.8)'); // Pink

        new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Languages', 'Frameworks', 'Databases', 'Tools', 'Cloud'],
                datasets: [{
                    label: 'Proficiency Level',
                    data: [90, 85, 80, 75, 70], // Hypothetical relative proficiency or count
                    backgroundColor: gradient,
                    borderRadius: 6,
                    barThickness: 20,
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(17, 24, 39, 0.9)',
                        padding: 12,
                        cornerRadius: 8,
                    }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { display: false },
                        max: 100
                    },
                    y: {
                        grid: { display: false },
                        ticks: {
                            font: { family: "'Inter', sans-serif", size: 12, weight: 500 },
                            color: '#4B5563'
                        }
                    }
                },
                animation: {
                    duration: 2000,
                    easing: 'easeOutQuart'
                }
            }
        });
    };


    // --- Dynamic Data Rendering ---
    if (typeof portfolioData !== 'undefined') {
        try {
            const p = portfolioData.profile;

            // ===== SIDEBAR HEADER =====
            const sidebarHeader = document.getElementById('sidebar-header');
            if (sidebarHeader && p) {
                sidebarHeader.innerHTML = `
                    <p class="brand-title text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-pink-500 font-heading tracking-tight">
                        ${p.name}<span class="text-indigo-600">.</span>
                    </p>
                    <p class="text-sm text-gray-500 mt-1 font-medium">${p.title}</p>
                `;
            }

            // ===== EMAIL CLIPBOARD & STATUS HELPERS =====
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
                statusEl.className = 'contact-status-msg mt-4 text-sm font-medium ' +
                    (isError ? 'text-red-700' : 'text-emerald-700');
                statusEl.setAttribute('data-visible', 'true');
                contactStatusTimer = setTimeout(() => {
                    statusEl.removeAttribute('data-visible');
                    statusEl.textContent = '';
                }, 6000);
            }

            // ===== SIDEBAR FOOTER =====
            const sidebarFooter = document.getElementById('sidebar-footer');
            if (sidebarFooter && p) {
                sidebarFooter.innerHTML = `
                    <div class="flex justify-center space-x-4">
                        <a href="${p.github}" target="_blank" rel="noopener noreferrer" aria-label="GitHub profile" class="p-1 text-gray-500 hover:text-gray-900 transition-colors transform hover:scale-110">
                            <i class="ph-fill ph-github-logo text-2xl" aria-hidden="true"></i>
                        </a>
                        <a href="${p.linkedin}" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn profile" class="p-1 text-gray-500 hover:text-blue-600 transition-colors transform hover:scale-110">
                            <i class="ph-fill ph-linkedin-logo text-2xl" aria-hidden="true"></i>
                        </a>
                        <span class="copy-wrap">
                            <a id="sidebar-email-link" href="mailto:${p.email}" aria-label="Send email to ${p.email}" title="Email ${p.email}" class="p-1 text-gray-500 hover:text-red-500 transition-colors transform hover:scale-110">
                                <i class="ph-fill ph-envelope text-2xl" aria-hidden="true"></i>
                            </a>
                            <span id="sidebar-email-tip" class="copy-tip" role="status"></span>
                        </span>
                    </div>
                    <p class="text-xs text-center text-gray-500 mt-4">&copy; ${new Date().getFullYear()} ${p.name}</p>
                `;
                const sidebarEmailLink = document.getElementById('sidebar-email-link');
                const sidebarEmailTip = document.getElementById('sidebar-email-tip');
                const showSidebarTip = createTipController(sidebarEmailTip, 2200);
                if (sidebarEmailLink) {
                    sidebarEmailLink.addEventListener('click', async () => {
                        const ok = await copyTextSafe(p.email);
                        showSidebarTip(null, ok, ok ? 'Copied email' : 'Copy failed');
                        showContactStatus(
                            ok
                                ? `Copied ${p.email} to clipboard — opening your mail app, or use Open in Gmail above.`
                                : `Opening mail app for ${p.email} — or use Open in Gmail above.`,
                            false
                        );
                    });
                }
            }

            // ===== HERO SECTION =====
            const heroContent = document.getElementById('hero-content');
            if (heroContent && p) {
                if (heroContent.dataset.ssr !== '1') {
                    const techStackHtml = (portfolioData.heroTechStack || []).map(tech =>
                        `<i role="img" class="${tech.iconClass} tech-stack-icon text-3xl md:text-4xl transition-colors" data-hover-color="${tech.hoverColor}" title="${tech.name}" aria-label="${tech.name}"></i>`
                    ).join('');

                    heroContent.innerHTML = `
                        <div class="inline-block p-1 rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 mb-4 animate-float">
                            <div class="bg-white rounded-full p-2">
                                <img id="hero-avatar-img" src="${p.avatar}" alt="${p.name}" width="160" height="160" fetchpriority="high"
                                    class="w-32 h-32 md:w-40 md:h-40 rounded-full object-cover border-4 border-white shadow-xl">
                            </div>
                        </div>

                        <p class="text-sm md:text-base tracking-[0.45em] text-indigo-600 font-semibold mb-3">ヨセディ</p>
                        <h1 class="text-4xl sm:text-5xl md:text-5xl lg:text-7xl font-extrabold tracking-tight text-gray-900 mb-4">
                            ${p.heroHeading}
                        </h1>

                        <p class="text-lg sm:text-xl md:text-2xl text-gray-600 max-w-2xl mx-auto leading-relaxed">
                            ${p.heroDescription}
                        </p>

                        <div class="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                            <a href="#projects" data-section="projects"
                                class="w-full sm:w-auto px-8 py-4 bg-indigo-600 text-white rounded-xl font-semibold shadow-lg shadow-indigo-500/30 hover:bg-indigo-700 hover:-translate-y-1 hover:shadow-xl transition-all flex items-center justify-center gap-2 group">
                                View Projects
                                <i class="ph-bold ph-arrow-right group-hover:translate-x-1 transition-transform" aria-hidden="true"></i>
                            </a>
                            <a href="#contact" data-section="contact"
                                class="w-full sm:w-auto px-8 py-4 bg-white text-gray-800 border border-gray-200 rounded-xl font-semibold shadow-sm hover:border-indigo-200 hover:bg-indigo-50 hover:-translate-y-1 transition-all flex items-center justify-center gap-2">
                                Contact Me
                                <i class="ph-bold ph-paper-plane-right" aria-hidden="true"></i>
                            </a>
                        </div>

                        <div class="pt-12 opacity-80 grayscale hover:grayscale-0 transition-all duration-500">
                            <p class="text-sm font-medium text-gray-500 mb-4 uppercase tracking-widest">Tech Stack</p>
                            <div class="flex flex-wrap justify-center gap-6 md:gap-10 items-center">
                                ${techStackHtml}
                            </div>
                        </div>
                    `;
                }

                const heroAvatarImg = document.getElementById('hero-avatar-img');
                if (heroAvatarImg) {
                    heroAvatarImg.addEventListener('error', () => {
                        const initial = (p.name || 'Y').charAt(0).toUpperCase();
                        const svgFallback = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><rect fill="#4F46E5" width="160" height="160"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-size="60" fill="white">${initial}</text></svg>`;
                        heroAvatarImg.src = 'data:image/svg+xml,' + encodeURIComponent(svgFallback);
                    }, { once: true });
                }
            }

            // ===== SECONDARY SECTIONS (deferred to idle / first navigation to keep Hero LCP & TBT crisp) =====
            let secondarySectionsRendered = false;
            window.ensureSecondarySections = function renderSecondarySections() {
                if (secondarySectionsRendered) return;
                secondarySectionsRendered = true;
                try {
            // ===== ABOUT SECTION =====
            const aboutContent = document.getElementById('about-content');
            if (aboutContent && portfolioData.about) {
                const a = portfolioData.about;
                const paragraphsHtml = a.paragraphs.map((para, i) =>
                    `<p class="${i === 0 ? 'text-lg text-gray-600 leading-relaxed' : 'text-gray-600'}">${para}</p>`
                ).join('');

                const highlightsHtml = a.highlights.map(h => `
                    <div class="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
                        <div class="p-2 ${h.iconColor} rounded-md">
                            <i class="${h.icon} text-xl" aria-hidden="true"></i>
                        </div>
                        <div>
                            <h3 class="font-bold text-gray-900">${h.title}</h3>
                            <p class="text-sm text-gray-500">${h.subtitle}</p>
                        </div>
                    </div>
                `).join('');

                const factsHtml = a.quickFacts.map(fact => `
                    <li class="flex items-center gap-3 text-gray-700">
                        <i class="ph-bold ph-check-circle text-green-500 shrink-0" aria-hidden="true"></i>
                        <span>${fact}</span>
                    </li>
                `).join('');

                aboutContent.innerHTML = `
                    <div class="space-y-6 animate-on-scroll">
                        <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-600 text-sm font-semibold mb-2">
                            <i class="ph-fill ph-user" aria-hidden="true"></i> About Me
                        </div>
                        <h2 class="text-4xl font-bold text-gray-900 leading-tight">${a.heading}</h2>
                        ${paragraphsHtml}
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
                            ${highlightsHtml}
                        </div>
                    </div>

                    <div class="relative animate-on-scroll delay-200">
                        <div class="absolute -inset-4 bg-gradient-to-r from-indigo-500 to-pink-500 rounded-2xl opacity-20 blur-lg transform rotate-2"></div>
                        <div class="relative bg-white p-8 rounded-2xl shadow-xl border border-gray-100">
                            <h3 class="text-xl font-bold mb-4 flex items-center gap-2">
                                <i class="ph-fill ph-sparkle text-yellow-500" aria-hidden="true"></i> Quick Facts
                            </h3>
                            <ul class="space-y-3">${factsHtml}</ul>
                            <div class="mt-8 pt-6 border-t border-gray-100 text-center">
                                <p class="text-sm text-gray-500 italic">${p.quote}</p>
                            </div>
                        </div>
                    </div>
                `;

                const heroAvatarImg = document.getElementById('hero-avatar-img');
                if (heroAvatarImg) {
                    heroAvatarImg.addEventListener('error', () => {
                        const initial = (p.name || 'Y').charAt(0).toUpperCase();
                        const svgFallback = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><rect fill="#4F46E5" width="160" height="160"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-size="60" fill="white">${initial}</text></svg>`;
                        heroAvatarImg.src = 'data:image/svg+xml,' + encodeURIComponent(svgFallback);
                    }, { once: true });
                }
            }

            // ===== GITHUB STATS =====
            const githubContainer = document.getElementById('github-stats-container');
            if (githubContainer && p && p.githubUsername) {
                const u = p.githubUsername;
                githubContainer.innerHTML = `
                    <div class="bg-white p-4 rounded-xl shadow-lg border border-gray-100 overflow-hidden flex items-center justify-center min-h-[180px]">
                        <img data-fallback-icon="ph-github-logo" data-fallback-text="Stats unavailable"
                            src="https://raw.githubusercontent.com/yosedie/yosedie/main/profile-summary-card-output/github/3-stats.svg"
                            alt="GitHub Stats" loading="lazy" decoding="async" class="max-w-full h-auto">
                    </div>
                    <div class="bg-white p-4 rounded-xl shadow-lg border border-gray-100 overflow-hidden flex items-center justify-center min-h-[180px]">
                        <img data-fallback-icon="ph-code" data-fallback-text="Languages unavailable"
                            src="https://raw.githubusercontent.com/yosedie/yosedie/main/profile-summary-card-output/github/1-repos-per-language.svg"
                            alt="Top Languages" loading="lazy" decoding="async" class="max-w-full h-auto">
                    </div>
                    <div class="md:col-span-2 bg-white p-4 rounded-xl shadow-lg border border-gray-100 overflow-hidden flex items-center justify-center min-h-[180px]">
                        <img data-fallback-icon="ph-fire" data-fallback-text="Streak unavailable"
                            src="https://streak-stats.demolab.com/?user=${u}&theme=transparent&fire=EC4899&ring=4F46E5&currStreakLabel=4F46E5&hide_border=true"
                            alt="GitHub Streak" loading="lazy" decoding="async" class="max-w-full h-auto">
                    </div>
                `;
                githubContainer.querySelectorAll('img[data-fallback-text]').forEach(img => {
                    img.addEventListener('error', () => {
                        const parent = img.parentElement;
                        if (!parent) return;
                        const wrap = document.createElement('div');
                        wrap.className = 'flex items-center justify-center h-full text-gray-400';
                        const icon = document.createElement('i');
                        icon.className = `ph ${img.dataset.fallbackIcon || 'ph-warning'} text-4xl`;
                        icon.setAttribute('aria-hidden', 'true');
                        const label = document.createElement('span');
                        label.className = 'ml-2';
                        label.textContent = img.dataset.fallbackText || 'Unavailable';
                        wrap.append(icon, label);
                        parent.replaceChildren(wrap);
                    }, { once: true });
                });
            }

            // ===== LEARNING SECTION =====
            const learningContainer = document.getElementById('learning-container');
            if (learningContainer && portfolioData.learning) {
                const learningAccentMap = {
                    indigo: 'hover:border-l-indigo-500',
                    pink: 'hover:border-l-pink-500',
                    amber: 'hover:border-l-amber-500'
                };
                learningContainer.innerHTML = '';
                portfolioData.learning.forEach(item => {
                    const div = document.createElement('div');
                    const accentHover = learningAccentMap[item.accentColor] || 'hover:border-l-indigo-500';
                    div.className = `bg-white p-6 rounded-xl border border-gray-100 border-l-4 border-l-transparent ${accentHover} shadow-sm transition-all`;
                    div.innerHTML = `
                        <h3 class="text-xl font-bold text-gray-800 mb-2">${item.title}</h3>
                        <p class="text-gray-600 text-sm">${item.description}</p>
                    `;
                    learningContainer.appendChild(div);
                });
            }

            // ===== CONTACT SECTION =====
            const contactContent = document.getElementById('contact-content');
            if (contactContent && p) {
                const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(p.email)}`;
                contactContent.innerHTML = `
                    <div class="inline-block p-4 rounded-full bg-indigo-50 text-indigo-600 mb-6">
                        <i class="ph-duotone ph-paper-plane-tilt text-4xl" aria-hidden="true"></i>
                    </div>
                    <h2 class="text-4xl md:text-5xl font-bold mb-6">Let's <span class="text-gradient">Collaborate</span></h2>
                    <p class="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
                        Have a project in mind or just want to chat about tech? I'm always open to new connections and opportunities.
                    </p>
                    <div class="mb-7 inline-flex flex-wrap items-center justify-center gap-3 px-4 py-2.5 rounded-2xl bg-gray-50 border border-gray-200 shadow-sm max-w-full">
                        <span class="text-xs font-semibold uppercase tracking-wider text-gray-500">Email</span>
                        <span id="contact-email-text" class="font-mono text-sm sm:text-base font-semibold text-gray-900 break-all">${p.email}</span>
                        <span class="copy-wrap">
                            <button type="button" id="copy-email-btn"
                                class="copy-button px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                                command="--copy" commandfor="contact-email-text"
                                aria-label="Copy email address ${p.email}">
                                <i class="ph-bold ph-copy icon-copy" aria-hidden="true"></i>
                                <i class="ph-bold ph-check icon-check" aria-hidden="true"></i>
                                <span>Copy</span>
                            </button>
                            <span id="copy-email-tip" class="copy-tip" role="status"></span>
                        </span>
                    </div>
                    <div class="flex flex-col sm:flex-row flex-wrap justify-center gap-3 sm:gap-4">
                        <a id="contact-mailto-link" href="mailto:${p.email}"
                            class="contact-action px-7 py-3.5 bg-gray-900 text-white rounded-xl font-semibold shadow-lg hover:bg-gray-800 hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2">
                            <i class="ph-bold ph-envelope-simple" aria-hidden="true"></i>
                            Send Email
                        </a>
                        <a id="contact-gmail-link" href="${gmailComposeUrl}" target="_blank" rel="noopener noreferrer"
                            class="contact-action px-7 py-3.5 bg-white text-gray-900 border border-gray-200 rounded-xl font-semibold shadow-md hover:border-indigo-300 hover:text-indigo-700 hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2">
                            <i class="ph-bold ph-paper-plane-tilt text-indigo-600" aria-hidden="true"></i>
                            Open in Gmail
                        </a>
                        <a href="${p.linkedin}" target="_blank" rel="noopener noreferrer"
                            class="contact-action px-7 py-3.5 bg-[#0077b5] text-white rounded-xl font-semibold shadow-lg hover:bg-[#006097] hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2">
                            <i class="ph-bold ph-linkedin-logo" aria-hidden="true"></i>
                            Connect on LinkedIn
                        </a>
                    </div>
                    <p id="contact-email-status" role="status" class="contact-status-msg mt-4 text-sm font-medium text-emerald-700"></p>
                `;

                const emailTextEl = document.getElementById('contact-email-text');
                const copyBtn = document.getElementById('copy-email-btn');
                const copyTipEl = document.getElementById('copy-email-tip');
                const mailtoLink = document.getElementById('contact-mailto-link');
                const showCopyTip = createTipController(copyTipEl, 2200);

                async function handleCopyEmail() {
                    const value = emailTextEl ? emailTextEl.textContent.trim() : p.email;
                    const ok = await copyTextSafe(value);
                    showCopyTip(copyBtn, ok, ok ? 'Copied' : 'Failed to copy');
                    if (ok) {
                        showContactStatus(`Copied ${value} to clipboard.`, false);
                    } else {
                        showContactStatus(`Copy failed — use Send Email or Open in Gmail for ${value}.`, true);
                    }
                }

                if ('CommandEvent' in window && emailTextEl) {
                    emailTextEl.addEventListener('command', (e) => {
                        if (e.command === '--copy') handleCopyEmail();
                    });
                } else if (copyBtn) {
                    copyBtn.addEventListener('click', handleCopyEmail);
                }

                if (mailtoLink) {
                    mailtoLink.addEventListener('click', async () => {
                        const ok = await copyTextSafe(p.email);
                        showCopyTip(copyBtn, ok, ok ? 'Copied' : 'Failed to copy');
                        showContactStatus(
                            ok
                                ? `Copied ${p.email} to clipboard — opening your mail app, or use Open in Gmail above.`
                                : `Opening mail app for ${p.email} — or use Open in Gmail above.`,
                            false
                        );
                    });
                }
            }

            // ===== LINKEDIN CTA =====
            const linkedinCta = document.getElementById('linkedin-cta');
            if (linkedinCta && p) {
                linkedinCta.innerHTML = `
                    <i class="ph-fill ph-linkedin-logo text-6xl text-white/90" aria-hidden="true"></i>
                    <div>
                        <h3 class="text-2xl md:text-3xl font-bold text-white mb-2">Connect on LinkedIn</h3>
                        <p class="text-blue-100 max-w-lg mx-auto">
                            View my full work history, endorsements, and professional network.
                        </p>
                    </div>
                    <a href="${p.linkedin}" target="_blank" rel="noopener noreferrer"
                        class="linkedin-cta-btn flex items-center gap-2 mt-4">
                        View Full Profile <i class="ph-bold ph-arrow-right" aria-hidden="true"></i>
                    </a>
                `;
            }

            const skillsContainer = document.getElementById('skills-container');
            const certsContainer = document.getElementById('certifications-container');

            // Set Projects GitHub link
            const projectsGithubLink = document.getElementById('projects-github-link');
            if (projectsGithubLink && p) {
                projectsGithubLink.href = p.github + '?tab=repositories';
            }

            // Render Skills
            if (skillsContainer && portfolioData.skills) {
                skillsContainer.innerHTML = ''; // Clear fallback
                Object.entries(portfolioData.skills).forEach(([category, skills]) => {
                    const categoryDiv = document.createElement('div');
                    categoryDiv.className = 'bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow';

                    const title = document.createElement('h3');
                    title.className = 'font-bold text-gray-800 mb-4 flex items-center gap-2';
                    // Simple icon mapping based on category name
                    let iconClass = 'ph-star';
                    let iconColor = 'text-indigo-500';
                    if (category.includes('Languages')) { iconClass = 'ph-code-block'; iconColor = 'text-indigo-500'; }
                    else if (category.includes('Frameworks')) { iconClass = 'ph-stack'; iconColor = 'text-pink-500'; }
                    else if (category.includes('Cloud') || category.includes('DevOps')) { iconClass = 'ph-cloud'; iconColor = 'text-blue-500'; }
                    else if (category.includes('Databases')) { iconClass = 'ph-database'; iconColor = 'text-amber-500'; }

                    title.innerHTML = `<i class="ph-fill ${iconClass} ${iconColor}"></i> ${category}`;

                    const skillList = document.createElement('div');
                    skillList.className = 'flex flex-wrap gap-4';

                    skills.forEach(skill => {
                        const img = document.createElement('img');
                        img.src = skill.icon;
                        img.alt = skill.name;
                        img.width = 40;
                        img.height = 40;
                        img.loading = 'lazy';
                        img.decoding = 'async';
                        img.className = 'w-10 h-10 hover:scale-110 transition-transform';
                        img.title = skill.name;
                        // Add error handling for missing icons
                        img.onerror = function () {
                            this.style.display = 'none';
                            const span = document.createElement('span');
                            span.textContent = skill.name;
                            span.className = 'px-3 py-1 bg-gray-100 rounded text-sm font-medium';
                            skillList.insertBefore(span, this);
                        };
                        skillList.appendChild(img);
                    });

                    categoryDiv.appendChild(title);
                    categoryDiv.appendChild(skillList);
                    skillsContainer.appendChild(categoryDiv);
                });
            }

            // Render Certifications
            if (certsContainer && portfolioData.certifications) {
                certsContainer.innerHTML = '';
                const initialShowCount = 6;
                let showingAll = false;
                let activeCertCategory = 'all';

                // Auto-categorize certificate based on name and issuer
                function getCertCategory(cert) {
                    if (cert.category) return cert.category;

                    const name = (cert.name || '').toLowerCase();
                    const issuer = (cert.issuer || '').toLowerCase();
                    const combined = name + ' ' + issuer;

                    // Security keywords first so "Gemini for Security Engineers" maps to security
                    if (combined.match(/\b(security|cybersecurity|cyber|threat|hacker|ethical hack|defense|endpoint|vulnerability|penetration|firewall)\b/)) {
                        return 'security';
                    }
                    // AI/ML / Data / Simulation keywords
                    if (combined.match(/\b(ai|artificial intelligence|machine learning|ml|deep learning|neural|nlp|generative|gemini|llm|transformer|data science|data analytics|tensorflow|pytorch|openusd|omniverse)\b/)) {
                        return 'ai-ml';
                    }
                    // Programming keywords
                    if (combined.match(/\b(python|javascript|java|c\+\+|programming|developer|coding|code|essentials|react|node|typescript)\b/)) {
                        return 'programming';
                    }
                    // Cloud & Infrastructure keywords
                    if (combined.match(/\b(cloud|gcp|aws|azure|google cloud|kubernetes|docker|devops|infrastructure|linux|red hat|network|networking|packet tracer|iot)\b/)) {
                        return 'cloud';
                    }

                    return 'cloud';
                }

                function hasValidVerifyLink(link) {
                    return link && link !== '#' && !link.endsWith('?id');
                }

                // Function to render certifications by category & expansion state
                function renderCertifications(showAll = showingAll, category = activeCertCategory) {
                    showingAll = showAll;
                    activeCertCategory = category;
                    certsContainer.innerHTML = '';

                    const matching = category === 'all'
                        ? portfolioData.certifications
                        : portfolioData.certifications.filter(cert => getCertCategory(cert) === category);

                    const certificationsToShow = (category === 'all' && !showAll)
                        ? matching.slice(0, initialShowCount)
                        : matching;

                    certificationsToShow.forEach((cert, index) => {
                        const card = document.createElement('div');
                        card.className = 'certification-card cert-card group';
                        card.dataset.category = getCertCategory(cert);

                        if (!prefersReducedMotion) {
                            card.style.animation = 'flipIn 0.45s cubic-bezier(0.16, 1, 0.3, 1) forwards';
                            card.style.animationDelay = `${Math.min(index, 11) * 0.03}s`;
                        }

                        const verifyHtml = hasValidVerifyLink(cert.link)
                            ? `<a href="${cert.link}" target="_blank" rel="noopener noreferrer" class="cert-link">Verify <i class="ph-bold ph-arrow-up-right" aria-hidden="true"></i></a>`
                            : `<span class="text-xs text-gray-400">Issued credential</span>`;

                        card.innerHTML = `
                            <div>
                                <div class="cert-issuer">
                                    <i class="ph-fill ph-certificate text-indigo-500" aria-hidden="true"></i>
                                    ${cert.issuer}
                                </div>
                                <h3 class="cert-name">${cert.name}</h3>
                            </div>
                            <div class="cert-meta">
                                <span>${cert.date}</span>
                                ${verifyHtml}
                            </div>
                        `;
                        certsContainer.appendChild(card);
                    });

                    // Update or add the show more/less button
                    let showMoreBtn = document.getElementById('show-more-certifications');
                    if (!showMoreBtn) {
                        showMoreBtn = document.createElement('button');
                        showMoreBtn.type = 'button';
                        showMoreBtn.id = 'show-more-certifications';
                        showMoreBtn.className = 'show-more-btn mx-auto mt-8 px-8 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-full shadow-lg hover:shadow-xl transition-all duration-300 flex items-center gap-2';
                        showMoreBtn.dataset.noTransform = 'true';
                        certsContainer.parentNode.insertBefore(showMoreBtn, certsContainer.nextSibling);

                        transformGuardian.observe(showMoreBtn, {
                            attributes: true,
                            attributeFilter: ['style', 'class'],
                            attributeOldValue: true
                        });
                    }

                    const remainingCount = portfolioData.certifications.length - initialShowCount;

                    if (category === 'all' && portfolioData.certifications.length > initialShowCount) {
                        showMoreBtn.style.display = 'flex';
                        if (showAll) {
                            showMoreBtn.innerHTML = `<i class="ph-bold ph-caret-up" aria-hidden="true"></i> Show Less`;
                        } else {
                            showMoreBtn.innerHTML = `<i class="ph-bold ph-caret-down" aria-hidden="true"></i> Show All (${remainingCount} more)`;
                        }

                        showMoreBtn.onclick = () => {
                            renderCertifications(!showingAll, 'all');
                            showMoreBtn.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'nearest' });
                        };
                    } else {
                        showMoreBtn.style.display = 'none';
                    }
                }

                window.filterCertifications = function (category) {
                    renderCertifications(showingAll, category || 'all');
                };

                // Initial render
                renderCertifications(false, 'all');
            }

            // Render Experience
            const expContainer = document.getElementById('experience-container');
            if (expContainer && portfolioData.experience) {
                expContainer.innerHTML = '';
                portfolioData.experience.forEach(exp => {
                    const item = document.createElement('div');
                    item.className = 'relative pl-8 pb-8 border-l border-gray-200 last:pb-0 last:border-l-0';

                    item.innerHTML = `
                <div class="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-indigo-600 ring-4 ring-indigo-50"></div>
                <div class="mb-1 text-sm text-indigo-600 font-semibold">${exp.period}</div>
                <h3 class="text-xl font-bold text-gray-900">${exp.role}</h3>
                <div class="text-gray-600 font-medium mb-2">${exp.company} · ${exp.location}</div>
                <p class="text-gray-600 text-sm leading-relaxed">${exp.description}</p>
            `;
                    expContainer.appendChild(item);
                });
            }

            // Render Education
            const eduContainer = document.getElementById('education-container');
            if (eduContainer && portfolioData.education) {
                eduContainer.innerHTML = '';
                portfolioData.education.forEach(edu => {
                    const item = document.createElement('div');
                    item.className = 'bg-white p-6 rounded-xl border border-gray-100 border-l-4 border-l-transparent hover:border-l-indigo-500 shadow-sm transition-all mb-4';

                    item.innerHTML = `
                <div class="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 mb-2">
                    <div class="min-w-0">
                         <h3 class="text-xl font-bold text-gray-800">${edu.school}</h3>
                         <p class="text-base font-semibold text-gray-700">${edu.degree}</p>
                    </div>
                    <span class="self-start text-sm font-medium text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full whitespace-nowrap shrink-0">${edu.period}</span>
                </div>
                <p class="text-gray-600 text-sm">${edu.description}</p>
            `;
                    eduContainer.appendChild(item);
                });
            }

            // Render Projects
            const projectsContainer = document.getElementById('projects-container');
            if (projectsContainer && portfolioData.projects) {
                projectsContainer.innerHTML = '';
                portfolioData.projects.forEach(project => {
                    const card = document.createElement('div');
                    card.className = 'project-card group animate-on-scroll';

                    // Tech Stack Tags
                    const techStackHtml = project.techStack.map(tech =>
                        `<span class="px-3 py-1 bg-gray-100 text-gray-700 rounded-md text-xs font-medium">${tech}</span>`
                    ).join('');

                    // Links
                    let linkHtml = '';
                    if (project.liveLink && project.liveLink !== '#') {
                        linkHtml += `<a href="${project.liveLink}" target="_blank" rel="noopener noreferrer" class="btn btn-outline text-sm text-indigo-600 border-indigo-200 hover:bg-indigo-50 mr-2">
                                     <i class="ph-bold ph-eye mr-2" aria-hidden="true"></i> ${project.liveLinkText || 'Live Demo'}
                                  </a>`;
                    } else if (project.liveLinkText) {
                        linkHtml += `<span class="text-xs text-gray-500 italic mr-2">${project.liveLinkText}</span>`;
                    }

                    if (project.repoLink && project.repoLink !== '#') {
                        linkHtml += `<a href="${project.repoLink}" target="_blank" rel="noopener noreferrer" class="btn btn-primary text-sm">
                                    <i class="ph-bold ph-github-logo mr-2" aria-hidden="true"></i> Code
                                 </a>`;
                    }

                    let imageHtml = '';
                    if (project.image) {
                        imageHtml = `<img src="${project.image}" alt="${project.title}" loading="lazy" decoding="async" class="w-full h-64 object-cover object-top hover:scale-105 transition-transform duration-500">`;
                    } else if (project.title.includes('GiziSehat')) {
                        // Mobile App UI for GiziSehat (Teal/Green Gradient)
                        imageHtml = `
                    <div class="bg-gradient-to-br from-teal-400 to-emerald-500 h-64 relative overflow-hidden group-hover:scale-105 transition-transform duration-500 flex items-center justify-center">
                        <!-- Abstract Phone Frame -->
                        <div class="w-32 h-56 bg-white rounded-[2rem] border-4 border-white shadow-xl transform rotate-[-5deg] translate-y-4 overflow-hidden flex flex-col relative">
                            <div class="absolute top-0 left-1/2 -translate-x-1/2 w-12 h-4 bg-white rounded-b-xl z-20"></div>
                            <div class="bg-teal-50 p-3 pt-6 flex items-center gap-2">
                                <div class="w-8 h-8 bg-teal-100 rounded-full flex items-center justify-center text-teal-600 text-xs"><i class="ph-bold ph-user"></i></div>
                                <div class="flex-1">
                                    <div class="h-2 w-12 bg-gray-200 rounded mb-1"></div>
                                    <div class="h-1.5 w-8 bg-gray-100 rounded"></div>
                                </div>
                            </div>
                            <div class="p-3 space-y-2 bg-white flex-1">
                                <div class="h-16 bg-teal-50 rounded-xl p-2 flex items-center gap-2">
                                     <div class="w-8 h-8 rounded-full bg-white flex items-center justify-center text-orange-400"><i class="ph-fill ph-carrot"></i></div>
                                     <div class="flex-1 space-y-1">
                                         <div class="h-2 w-10 bg-gray-200 rounded"></div>
                                         <div class="h-1.5 w-16 bg-gray-100 rounded"></div>
                                     </div>
                                </div>
                                <div class="h-16 bg-blue-50 rounded-xl p-2 flex items-center gap-2">
                                     <div class="w-8 h-8 rounded-full bg-white flex items-center justify-center text-blue-400"><i class="ph-fill ph-drop"></i></div>
                                     <div class="flex-1 space-y-1">
                                         <div class="h-2 w-10 bg-gray-200 rounded"></div>
                                         <div class="h-1.5 w-12 bg-gray-100 rounded"></div>
                                     </div>
                                </div>
                                <div class="h-20 bg-gray-50 rounded-xl mt-2 p-2 relative overflow-hidden">
                                     <div class="absolute bottom-0 left-0 right-0 h-8 bg-emerald-100/50"></div>
                                     <div class="flex items-end justify-between h-full px-1 pb-1 gap-1">
                                         <div class="w-1 bg-emerald-300 h-4 rounded-t"></div>
                                         <div class="w-1 bg-emerald-300 h-6 rounded-t"></div>
                                         <div class="w-1 bg-emerald-300 h-3 rounded-t"></div>
                                         <div class="w-1 bg-emerald-500 h-8 rounded-t"></div>
                                         <div class="w-1 bg-emerald-300 h-5 rounded-t"></div>
                                     </div>
                                </div>
                            </div>
                        </div>
                        <div class="absolute top-10 right-8 bg-white/90 backdrop-blur-md p-2 rounded-lg rounded-bl-none shadow-lg transform rotate-[5deg] animate-bounce-slow">
                            <div class="flex items-center gap-1.5 text-xs font-bold text-teal-600">
                                <i class="ph-fill ph-sparkle"></i> AI Analysis
                            </div>
                        </div>
                    </div>`;
                    } else if (project.title.includes('Exam Inventory')) {
                        // Dashboard UI for Exam Inventory
                        imageHtml = `
                    <div class="mock-browser transform group-hover:scale-105 transition-transform duration-500">
                        <div class="mock-browser-header">
                            <div class="mock-browser-dot red"></div>
                            <div class="mock-browser-dot yellow"></div>
                            <div class="mock-browser-dot green"></div>
                        </div>
                        <div class="mock-browser-content h-64 bg-slate-50 relative overflow-hidden flex">
                             <div class="w-1/4 h-full bg-white border-r border-gray-200 flex flex-col p-3 gap-3 z-10">
                                 <div class="flex items-center gap-2 mb-2">
                                     <div class="h-6 w-6 bg-pink-600 rounded flex items-center justify-center text-white text-[10px] font-bold">E</div>
                                     <div class="h-2 w-12 bg-gray-200 rounded"></div>
                                 </div>
                                 <div class="h-2 w-16 bg-pink-100 rounded"></div>
                                 <div class="h-2 w-14 bg-gray-100 rounded"></div>
                                 <div class="h-2 w-14 bg-gray-100 rounded"></div>
                                 <div class="h-2 w-12 bg-gray-100 rounded"></div>
                             </div>
                             <div class="flex-1 p-4 space-y-3 z-10">
                                 <div class="h-4 w-1/3 bg-gray-200 rounded mb-4"></div>
                                 <div class="grid grid-cols-3 gap-2">
                                      <div class="h-16 bg-white border border-gray-100 rounded p-2 flex flex-col justify-between">
                                          <div class="h-6 w-6 bg-blue-50 rounded-full text-blue-500 flex items-center justify-center"><i class="ph-bold ph-files"></i></div>
                                          <div class="h-2 w-8 bg-gray-100 rounded"></div>
                                      </div>
                                      <div class="h-16 bg-white border border-gray-100 rounded p-2 flex flex-col justify-between">
                                          <div class="h-6 w-6 bg-yellow-50 rounded-full text-yellow-500 flex items-center justify-center"><i class="ph-bold ph-download"></i></div>
                                          <div class="h-2 w-8 bg-gray-100 rounded"></div>
                                      </div>
                                      <div class="h-16 bg-white border border-gray-100 rounded p-2 flex flex-col justify-between">
                                           <div class="h-6 w-6 bg-red-50 rounded-full text-red-500 flex items-center justify-center"><i class="ph-bold ph-warning"></i></div>
                                          <div class="h-2 w-8 bg-gray-100 rounded"></div>
                                      </div>
                                 </div>
                                 <div class="h-24 bg-white border border-gray-100 rounded mt-2 p-2">
                                     <div class="flex gap-2 mb-2">
                                         <div class="h-8 w-8 bg-gray-50 rounded-full"></div>
                                         <div class="flex-1 space-y-1">
                                             <div class="h-2 w-full bg-gray-100 rounded"></div>
                                             <div class="h-2 w-2/3 bg-gray-100 rounded"></div>
                                         </div>
                                     </div>
                                 </div>
                             </div>
                        </div>
                    </div>`;
                    } else if (project.title.includes('Integrated Inventory')) {
                        // Dashboard UI for Integrated Inventory (Blue Theme)
                        imageHtml = `
                    <div class="mock-browser transform group-hover:scale-105 transition-transform duration-500">
                        <div class="mock-browser-header">
                            <div class="mock-browser-dot red"></div>
                            <div class="mock-browser-dot yellow"></div>
                            <div class="mock-browser-dot green"></div>
                        </div>
                        <div class="mock-browser-content h-64 bg-slate-50 relative overflow-hidden flex flex-col p-4">
                             <div class="flex gap-2 mb-4 w-full">
                                 <div class="flex-1 h-12 bg-blue-400 rounded-lg shadow-sm flex flex-col justify-center px-2">
                                     <div class="h-1 w-12 bg-blue-300 rounded mb-1"></div>
                                     <div class="h-3 w-8 bg-white rounded"></div>
                                 </div>
                                 <div class="flex-1 h-12 bg-blue-400 rounded-lg shadow-sm flex flex-col justify-center px-2">
                                     <div class="h-1 w-12 bg-blue-300 rounded mb-1"></div>
                                     <div class="h-3 w-8 bg-white rounded"></div>
                                 </div>
                                 <div class="flex-1 h-12 bg-blue-400 rounded-lg shadow-sm flex flex-col justify-center px-2">
                                     <div class="h-1 w-12 bg-blue-300 rounded mb-1"></div>
                                     <div class="h-3 w-8 bg-white rounded"></div>
                                 </div>
                             </div>
                             <div class="flex gap-4 flex-1 w-full">
                                 <div class="flex-1 bg-white rounded-lg shadow-sm border border-gray-100 p-2 relative">
                                     <div class="h-2 w-20 bg-gray-100 rounded mb-4"></div>
                                     <div class="flex items-end gap-1 h-20 justify-around px-2">
                                         <div class="w-2 bg-green-500 rounded-t" style="height: 30%"></div>
                                         <div class="w-2 bg-green-500 rounded-t" style="height: 80%"></div>
                                         <div class="w-2 bg-green-500 rounded-t" style="height: 40%"></div>
                                         <div class="w-2 bg-green-500 rounded-t" style="height: 60%"></div>
                                         <div class="w-2 bg-green-500 rounded-t" style="height: 20%"></div>
                                     </div>
                                 </div>
                                 <div class="w-1/3 bg-white rounded-lg shadow-sm border border-gray-100 p-2 flex flex-col items-center">
                                      <div class="h-2 w-16 bg-gray-100 rounded mb-2"></div>
                                      <div class="h-16 w-16 rounded-full border-4 border-blue-400 border-r-yellow-400 border-b-pink-400"></div>
                                 </div>
                             </div>
                        </div>
                    </div>`;
                    } else if (project.title.includes('Arknights') || project.title.includes('SNA')) {
                        // Network Graph UI for SNA Project
                        imageHtml = `
                    <div class="bg-slate-900 h-64 relative overflow-hidden group-hover:scale-105 transition-transform duration-500">
                        <div class="absolute inset-0 opacity-20">
                            <svg width="100%" height="100%">
                                <defs>
                                    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                                        <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" stroke-width="0.5"/>
                                    </pattern>
                                </defs>
                                <rect width="100%" height="100%" fill="url(#grid)" />
                                <line x1="50%" y1="50%" x2="20%" y2="30%" stroke="#60a5fa" stroke-width="1" />
                                <line x1="50%" y1="50%" x2="80%" y2="20%" stroke="#60a5fa" stroke-width="1" />
                                <line x1="50%" y1="50%" x2="30%" y2="70%" stroke="#60a5fa" stroke-width="1" />
                                <line x1="50%" y1="50%" x2="70%" y2="80%" stroke="#60a5fa" stroke-width="1" />
                                <line x1="20%" y1="30%" x2="30%" y2="10%" stroke="#60a5fa" stroke-width="0.5" />
                                <line x1="80%" y1="20%" x2="90%" y2="40%" stroke="#60a5fa" stroke-width="0.5" />
                            </svg>
                        </div>
                        <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 bg-blue-600/20 rounded-full blur-xl animate-pulse"></div>
                        <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 bg-blue-500 rounded-full ring-4 ring-blue-500/30 z-10 shadow-[0_0_20px_rgba(59,130,246,0.8)]"></div>
                        <div class="absolute top-[30%] left-[20%] w-4 h-4 bg-red-500 rounded-full shadow-lg shadow-red-500/50 z-10 animate-float"></div>
                        <div class="absolute top-[20%] left-[80%] w-3 h-3 bg-green-500 rounded-full shadow-lg shadow-green-500/50 z-10 animate-float animation-delay-1000"></div>
                        <div class="absolute top-[70%] left-[30%] w-5 h-5 bg-yellow-500 rounded-full shadow-lg shadow-yellow-500/50 z-10 animate-float animation-delay-2000"></div>
                        <div class="absolute top-[80%] left-[70%] w-3 h-3 bg-purple-500 rounded-full shadow-lg shadow-purple-500/50 z-10 animate-float animation-delay-1500"></div>
                        <div class="absolute top-[25%] left-[25%] text-[10px] text-red-300 font-mono opacity-80 backdrop-blur-sm bg-black/30 px-1.5 py-0.5 rounded border border-red-500/30">High Betweenness</div>
                        <div class="absolute bottom-[25%] right-[25%] text-[10px] text-purple-300 font-mono opacity-80 backdrop-blur-sm bg-black/30 px-1.5 py-0.5 rounded border border-purple-500/30">Community A</div>
                        <div class="absolute bottom-3 left-3 text-[11px] text-blue-200 font-mono bg-slate-950/80 backdrop-blur-sm px-2.5 py-1 rounded border border-blue-400/30 flex items-center gap-1.5 z-10">
                            <i class="ph-bold ph-graph" aria-hidden="true"></i> Metrics: Centrality, Modularity
                        </div>
                    </div>`;
                    } else if (project.title.includes('Skyrim')) {
                        // Tactical Utility AI HUD preview
                        imageHtml = `
                    <div class="bg-slate-900 h-64 relative overflow-hidden group-hover:scale-105 transition-transform duration-500 p-5 flex flex-col justify-between text-slate-200">
                        <div class="flex items-center justify-between text-[11px] font-mono text-amber-300">
                            <span class="flex items-center gap-1.5"><i class="ph-bold ph-crosshair" aria-hidden="true"></i> UTILITY_AI_KERNEL</span>
                            <span class="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/30">TICK: 0.50s</span>
                        </div>
                        <div class="space-y-2.5 my-auto font-mono text-xs">
                            <div>
                                <div class="flex justify-between text-[11px] mb-1"><span>TANK // SHIELD_ALLY</span><span class="text-emerald-400">0.91</span></div>
                                <div class="h-2 bg-slate-800 rounded-full overflow-hidden"><div class="h-full bg-emerald-400 rounded-full" style="width: 91%"></div></div>
                            </div>
                            <div>
                                <div class="flex justify-between text-[11px] mb-1"><span>ARCHER // FLANK_VANTAGE</span><span class="text-amber-300">0.78</span></div>
                                <div class="h-2 bg-slate-800 rounded-full overflow-hidden"><div class="h-full bg-amber-400 rounded-full" style="width: 78%"></div></div>
                            </div>
                            <div>
                                <div class="flex justify-between text-[11px] mb-1"><span>SKIRMISHER // RETREAT</span><span class="text-sky-300">0.64</span></div>
                                <div class="h-2 bg-slate-800 rounded-full overflow-hidden"><div class="h-full bg-sky-400 rounded-full" style="width: 64%"></div></div>
                            </div>
                        </div>
                        <div class="flex justify-between text-[10px] font-mono text-slate-400 border-t border-slate-800 pt-2">
                            <span>SQUAD_STATE: COORDINATED</span>
                            <span>PAPYRUS VM</span>
                        </div>
                    </div>`;
                    } else if (project.title.includes('Carpet Analysis')) {
                        // Computer Vision / Scanner UI
                        imageHtml = `
                    <div class="bg-indigo-900 h-64 relative overflow-hidden group-hover:scale-105 transition-transform duration-500">
                        <div class="absolute inset-0 opacity-20" style="background-image:linear-gradient(rgba(255,255,255,.18) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.18) 1px,transparent 1px);background-size:16px 16px;"></div>
                        <div class="absolute inset-4 border-2 border-indigo-500/30 rounded-lg flex items-center justify-center overflow-hidden">
                            <div class="w-full h-full bg-gradient-to-br from-indigo-800 to-purple-900 opacity-50"></div>
                            <div class="absolute text-indigo-300/20 text-7xl font-bold">CV</div>
                        </div>
                        <div class="absolute top-0 left-0 right-0 h-1 bg-cyan-400 shadow-[0_0_20px_rgba(34,211,238,1)] z-10 animate-scan"></div>
                        <div class="absolute top-[25%] left-[18%] w-20 h-14 border-2 border-green-400 rounded bg-green-400/10 z-10 flex items-start justify-end p-1">
                            <span class="bg-green-500 text-black text-[9px] font-bold px-1 rounded">PASS</span>
                        </div>
                        <div class="absolute bottom-[28%] right-[20%] w-24 h-16 border-2 border-red-500 rounded bg-red-500/10 z-10 flex items-start justify-start p-1">
                             <span class="bg-red-500 text-white text-[9px] font-bold px-1 rounded">DEFECT: 98%</span>
                        </div>
                        <div class="absolute bottom-3 left-4 right-4 flex justify-between text-[10px] font-mono text-cyan-300">
                             <div>PROCESSING_IMG_0492.JPG</div>
                             <div>CONFIDENCE: 0.98</div>
                        </div>
                    </div>`;
                    } else if (project.title.includes('NewNational') || project.isNew) {
                        // E-Commerce Microservices UI
                        imageHtml = `
                    <div class="mock-browser transform group-hover:scale-105 transition-transform duration-500">
                        <div class="mock-browser-header">
                            <div class="mock-browser-dot red"></div>
                            <div class="mock-browser-dot yellow"></div>
                            <div class="mock-browser-dot green"></div>
                        </div>
                        <div class="mock-browser-content h-64 bg-slate-50 relative overflow-hidden flex flex-col p-4 gap-3">
                             <div class="w-full bg-white rounded-lg border border-gray-100 px-3 py-2 flex items-center justify-between shadow-sm">
                                 <div class="flex items-center gap-2">
                                     <div class="w-6 h-6 rounded-md bg-indigo-600 text-white flex items-center justify-center"><i class="ph-bold ph-storefront text-xs"></i></div>
                                     <span class="text-xs font-bold text-gray-700">Diamond Storefront</span>
                                 </div>
                                 <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">99.9% API</span>
                             </div>
                             <div class="grid grid-cols-3 gap-2.5 w-full flex-1">
                                 <div class="bg-white rounded-lg border border-gray-100 p-2 flex flex-col justify-between shadow-sm">
                                     <div class="h-14 rounded bg-indigo-50 flex items-center justify-center text-indigo-500"><i class="ph-duotone ph-television text-2xl"></i></div>
                                     <div class="space-y-1"><div class="h-2 w-14 bg-gray-200 rounded"></div><div class="h-2 w-10 bg-indigo-200 rounded"></div></div>
                                 </div>
                                 <div class="bg-white rounded-lg border border-gray-100 p-2 flex flex-col justify-between shadow-sm">
                                     <div class="h-14 rounded bg-pink-50 flex items-center justify-center text-pink-500"><i class="ph-duotone ph-speaker-hifi text-2xl"></i></div>
                                     <div class="space-y-1"><div class="h-2 w-12 bg-gray-200 rounded"></div><div class="h-2 w-9 bg-pink-200 rounded"></div></div>
                                 </div>
                                 <div class="bg-white rounded-lg border border-gray-100 p-2 flex flex-col justify-between shadow-sm">
                                     <div class="h-14 rounded bg-cyan-50 flex items-center justify-center text-cyan-600"><i class="ph-duotone ph-fan text-2xl"></i></div>
                                     <div class="space-y-1"><div class="h-2 w-14 bg-gray-200 rounded"></div><div class="h-2 w-11 bg-cyan-200 rounded"></div></div>
                                 </div>
                             </div>
                        </div>
                    </div>`;
                    } else {
                        // Web Framework E-commerce / MERN Storefront UI
                        imageHtml = `
                    <div class="mock-browser transform group-hover:scale-105 transition-transform duration-500">
                        <div class="mock-browser-header">
                            <div class="mock-browser-dot red"></div>
                            <div class="mock-browser-dot yellow"></div>
                            <div class="mock-browser-dot green"></div>
                        </div>
                        <div class="mock-browser-content h-64 bg-slate-50 relative overflow-hidden flex flex-col p-4 gap-3">
                             <div class="w-full bg-white rounded-lg border border-gray-100 px-3 py-2 flex items-center justify-between shadow-sm">
                                 <span class="text-xs font-semibold text-gray-700 flex items-center gap-1.5"><i class="ph-bold ph-shopping-bag text-indigo-600"></i> Catalog &amp; Cart</span>
                                 <span class="text-[10px] font-mono text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">MERN Stack</span>
                             </div>
                             <div class="grid grid-cols-2 gap-2.5 w-full flex-1">
                                 <div class="bg-white rounded-lg border border-gray-100 p-2.5 flex flex-col justify-between shadow-sm">
                                     <div class="h-16 rounded bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center text-indigo-500"><i class="ph-duotone ph-package text-2xl"></i></div>
                                     <div class="flex justify-between items-center"><div class="h-2 w-14 bg-gray-200 rounded"></div><div class="h-5 w-10 bg-indigo-600 rounded text-[9px] text-white flex items-center justify-center font-semibold">Buy</div></div>
                                 </div>
                                 <div class="bg-white rounded-lg border border-gray-100 p-2.5 flex flex-col justify-between shadow-sm">
                                     <div class="h-16 rounded bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center text-blue-500"><i class="ph-duotone ph-credit-card text-2xl"></i></div>
                                     <div class="flex justify-between items-center"><div class="h-2 w-12 bg-gray-200 rounded"></div><div class="h-5 w-12 bg-emerald-500 rounded text-[9px] text-white flex items-center justify-center font-semibold">Paid</div></div>
                                 </div>
                             </div>
                        </div>
                    </div>`;
                    }

                    // Metrics display (always light theme pill styling)
                    const metricsHtml = project.metrics ? `
                        <div class="flex flex-wrap gap-2 mb-4">
                            ${project.metrics.map(metric => `
                                <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                    <i class="ph-fill ph-trend-up mr-1.5" aria-hidden="true"></i>${metric}
                                </span>
                            `).join('')}
                        </div>
                    ` : '';

                    card.innerHTML = `
                    <div class="project-image-wrapper relative overflow-hidden rounded-t-xl bg-gray-50 border-b border-gray-100">
                        ${imageHtml}
                        ${project.title.includes('Diamond') ? '<div class="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold text-indigo-600 shadow-sm z-20">Enterprise</div>' : ''}
                    </div>

                    <div class="p-8">
                        <h3 class="text-2xl font-bold text-gray-900 mb-3 group-hover:text-indigo-600 transition-colors">${project.title}</h3>
                        <p class="text-gray-600 mb-4 line-clamp-3">${project.description}</p>
                        
                        ${metricsHtml}

                        <div class="flex flex-wrap gap-2 mb-6">
                            ${techStackHtml}
                        </div>

                        <div class="flex items-center gap-4">
                            ${linkHtml}
                        </div>
                    </div>
                `;
                    projectsContainer.appendChild(card);
                });
            }
                } catch (e) {
                    // Silent error handling in production
                }
            };

            const initialHash = location.hash.slice(1);
            if (initialHash && initialHash !== 'hero') {
                window.ensureSecondarySections();
                showSection(initialHash);
                history.replaceState(null, '', location.pathname + location.search);
            } else {
                const deferSecondary = () => {
                    if ('requestIdleCallback' in window) {
                        window.requestIdleCallback(() => window.ensureSecondarySections(), { timeout: 1500 });
                    } else {
                        setTimeout(() => window.ensureSecondarySections(), 1200);
                    }
                };
                if (document.readyState === 'complete') {
                    setTimeout(deferSecondary, 1100);
                } else {
                    window.addEventListener('load', () => setTimeout(deferSecondary, 1100), { once: true });
                }
            }
        } catch (e) {
            // Silent error handling in production
        }
    } else {
        const fallbackHash = location.hash.slice(1);
        if (fallbackHash && fallbackHash !== 'hero') {
            showSection(fallbackHash);
            history.replaceState(null, '', location.pathname + location.search);
        }
    }

    // ==========================================
    //  LIGHTWEIGHT 3D EFFECTS ENGINE
    // ==========================================

    // --- 1. LIGHTWEIGHT CARD TILT (Applied to ALL cards EXCEPT protected) ---
    (function initCardTilt() {
        function applyTiltToCard(card) {
            // Skip if already initialized or protected
            if (card.dataset.tiltInit || card.closest('[data-no-transform]') || card.dataset.noTransform) return;
            card.dataset.tiltInit = 'true';
            card.style.transformStyle = 'preserve-3d';

            card.addEventListener('mousemove', (e) => {
                // Check if tilt is disabled
                if (document.body.classList.contains('disable-tilt')) return;
                if (card.closest('[data-no-transform]') || card.dataset.noTransform) return;
                
                const rect = card.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                const centerX = rect.width / 2;
                const centerY = rect.height / 2;

                const rotateX = ((y - centerY) / centerY) * -10;
                const rotateY = ((x - centerX) / centerX) * 10;

                card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(10px) scale(1.02)`;
            });

            card.addEventListener('mouseleave', () => {
                card.style.transform = '';
                card.style.transition = 'transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)';
            });

            card.addEventListener('mouseenter', () => {
                if (!document.body.classList.contains('disable-tilt')) {
                    card.style.transition = 'transform 0.1s ease-out';
                }
            });
        }

        // Apply to existing cards
        function initAllCards() {
            const cards = document.querySelectorAll('.project-card, .certification-card, .feature-card, .skill-item, .learning-card');
            cards.forEach(applyTiltToCard);
        }

        // Initial run after a delay to let dynamic content load
        setTimeout(initAllCards, 800);

        // Watch for new cards being added
        const observer = new MutationObserver((mutations) => {
            mutations.forEach(mutation => {
                mutation.addedNodes.forEach(node => {
                    if (node.nodeType === 1) {
                        if (node.matches && node.matches('.project-card, .certification-card, .feature-card, .skill-item, .learning-card')) {
                            applyTiltToCard(node);
                        }
                        // Also check children
                        const childCards = node.querySelectorAll && node.querySelectorAll('.project-card, .certification-card, .feature-card, .skill-item, .learning-card');
                        if (childCards) childCards.forEach(applyTiltToCard);
                    }
                });
            });
        });
        observer.observe(document.body, { childList: true, subtree: true });

        // Apply 3D to skill tags too
        const skillTags = document.querySelectorAll('.skill-tag, .tech-tag');
        skillTags.forEach(tag => {
            tag.addEventListener('mouseenter', () => {
                tag.style.transform = 'translateY(-3px) translateZ(15px) scale(1.05)';
                tag.style.boxShadow = '0 8px 20px rgba(79, 70, 229, 0.25)';
            });
            tag.addEventListener('mouseleave', () => {
                tag.style.transform = 'translateY(0) translateZ(0) scale(1)';
                tag.style.boxShadow = 'none';
            });
        });
    })();

    // --- 2. CURSOR GLOW FOLLOWER ---
    (function initCursorGlow() {
        const glow = document.getElementById('cursor-glow');
        if (!glow || !desktopMq.matches || prefersReducedMotion) return;

        let curX = -500, curY = -500;
        let tgtX = -500, tgtY = -500;
        let rafId = 0;

        function kick() {
            if (!rafId) rafId = requestAnimationFrame(smoothFollow);
        }

        document.addEventListener('mousemove', (e) => {
            tgtX = e.clientX;
            tgtY = e.clientY;
            if (curX < -400) {
                curX = tgtX;
                curY = tgtY;
            }
            kick();
        });

        function smoothFollow() {
            rafId = 0;
            curX += (tgtX - curX) * 0.12;
            curY += (tgtY - curY) * 0.12;
            glow.style.setProperty('--cx', curX.toFixed(1) + 'px');
            glow.style.setProperty('--cy', curY.toFixed(1) + 'px');
            if (Math.abs(tgtX - curX) > 0.4 || Math.abs(tgtY - curY) > 0.4) {
                rafId = requestAnimationFrame(smoothFollow);
            }
        }
    })();

    // --- 3. TYPING ANIMATION ON HERO ---
    (function initTypingAnimation() {
        if (prefersReducedMotion) return;
        const heroHeading = document.querySelector('#hero-content h1');
        if (!heroHeading) return;
        // Keep pre-rendered H1 intact for instant LCP & zero CLS; show subtle terminal cursor
        if (heroHeading.closest('#hero-content')?.dataset.ssr === '1') {
            if (!heroHeading.querySelector('.typing-cursor')) {
                const cursor = document.createElement('span');
                cursor.className = 'typing-cursor';
                cursor.setAttribute('aria-hidden', 'true');
                heroHeading.appendChild(cursor);
                setTimeout(() => {
                    cursor.style.animation = 'none';
                    cursor.style.opacity = '0';
                    cursor.style.transition = 'opacity 0.5s ease';
                }, 2200);
            }
            return;
        }
        setTimeout(() => {

            const fullText = heroHeading.innerHTML;
            heroHeading.innerHTML = '';
            heroHeading.style.visibility = 'visible';

            let i = 0;
            const cursor = document.createElement('span');
            cursor.className = 'typing-cursor';
            heroHeading.appendChild(cursor);

            function type() {
                if (i < fullText.length) {
                    if (fullText[i] === '<') {
                        let tag = '';
                        while (fullText[i] !== '>' && i < fullText.length) {
                            tag += fullText[i];
                            i++;
                        }
                        tag += '>';
                        i++;
                        heroHeading.insertBefore(
                            document.createRange().createContextualFragment(tag),
                            cursor
                        );
                    } else {
                        const textNode = document.createTextNode(fullText[i]);
                        heroHeading.insertBefore(textNode, cursor);
                        i++;
                    }
                    setTimeout(type, 30 + Math.random() * 40);
                } else {
                    setTimeout(() => {
                        cursor.style.animation = 'none';
                        cursor.style.opacity = '0';
                        cursor.style.transition = 'opacity 0.5s ease';
                    }, 2000);
                }
            }
            type();
        }, 300);
    })();

    // --- 5. RE-OBSERVE DYNAMICALLY ADDED CARDS ---
    (function initDynamicCardRevealObserver() {
        if (prefersReducedMotion) return;
        const cardObserver = new MutationObserver(() => {
            const activeSection = document.querySelector('main > section.active-section');
            if (activeSection && typeof window.revealActiveSection === 'function') {
                window.revealActiveSection(activeSection);
            }
        });
        const certsEl = document.getElementById('certifications-container');
        if (certsEl) cardObserver.observe(certsEl, { childList: true });
    })();

    // --- 6. PARALLAX BLOBS ON SCROLL ---
    (function initParallaxBlobs() {
        const blobs = document.querySelectorAll('.animate-blob');
        if (!blobs.length) return;

        let ticking = false;
        window.addEventListener('scroll', () => {
            if (!ticking) {
                requestAnimationFrame(() => {
                    const scrollY = window.scrollY;
                    blobs.forEach((blob, i) => {
                        const speed = 0.05 + (i * 0.02);
                        blob.style.transform = `translateY(${scrollY * speed}px)`;
                    });
                    ticking = false;
                });
                ticking = true;
            }
        });
    })();

    // --- 7. MAGNETIC BUTTON HOVER ---
    (function initMagneticButtons() {
        // Exclude problematic buttons from magnetic effect
        const magneticBtns = document.querySelectorAll(
            'a[data-section]:not(.sidebar-nav-link), \
             .linkedin-cta-btn:not(#mobile-menu-btn):not(#show-more-certifications)'
        );

        magneticBtns.forEach(btn => {
            // Skip if already initialized
            if (btn.dataset.magneticInit) return;
            btn.dataset.magneticInit = 'true';

            btn.addEventListener('mousemove', (e) => {
                // Skip if this is a protected button
                if (btn.id === 'mobile-menu-btn' || btn.id === 'show-more-certifications' || btn.classList.contains('cert-tab')) {
                    return;
                }
                const rect = btn.getBoundingClientRect();
                const x = e.clientX - rect.left - rect.width / 2;
                const y = e.clientY - rect.top - rect.height / 2;
                btn.style.transform = `translate(${x * 0.2}px, ${y * 0.2}px)`;
            });

            btn.addEventListener('mouseleave', () => {
                btn.style.transform = '';
                btn.style.transition = 'transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)';
            });

            btn.addEventListener('mouseenter', () => {
                btn.style.transition = 'transform 0.1s ease-out';
            });
        });
    })();

    // --- 8. RIPPLE CLICK EFFECT ---
    (function initRippleEffect() {
        document.addEventListener('click', (e) => {
            const target = e.target.closest('a, button');
            if (!target) return;
            // Skip protected buttons - no ripple for them
            if (target.dataset.noTransform || target.closest('[data-no-transform]')) return;

            const ripple = document.createElement('span');
            ripple.className = 'ripple';
            const rect = target.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            ripple.style.width = ripple.style.height = size + 'px';
            ripple.style.left = (e.clientX - rect.left - size / 2) + 'px';
            ripple.style.top = (e.clientY - rect.top - size / 2) + 'px';

            target.style.position = 'relative';
            target.style.overflow = 'hidden';
            target.appendChild(ripple);

            ripple.addEventListener('animationend', () => {
                ripple.remove();
            });
        });
    })();

    // --- 9. SMOOTH COUNTER ANIMATION ---
    (function initCounters() {
        const counterObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting && !entry.target.dataset.counted) {
                    entry.target.dataset.counted = 'true';
                    const target = parseInt(entry.target.dataset.count);
                    const duration = 2000;
                    const start = performance.now();

                    function update(currentTime) {
                        const elapsed = currentTime - start;
                        const progress = Math.min(elapsed / duration, 1);
                        // easeOutExpo
                        const eased = 1 - Math.pow(2, -10 * progress);
                        entry.target.textContent = Math.floor(target * eased);
                        if (progress < 1) {
                            requestAnimationFrame(update);
                        } else {
                            entry.target.textContent = target;
                        }
                    }
                    requestAnimationFrame(update);
                }
            });
        }, { threshold: 0.5 });

        // Observe elements with data-count attribute
        setTimeout(() => {
            document.querySelectorAll('[data-count]').forEach(el => {
                counterObserver.observe(el);
            });
        }, 500);
    })();

    // --- 10. SKILL TAG HOVER SCATTER MICRO-ANIMATION ---
    (function initTagAnimation() {
        const tagsObserver = new MutationObserver(() => {
            document.querySelectorAll('#skills-container span').forEach(tag => {
                if (!tag.dataset.animated) {
                    tag.dataset.animated = 'true';
                    tag.classList.add('floating-tag');
                    tag.addEventListener('mouseenter', () => {
                        tag.style.transform = `translateY(-3px) scale(1.05) rotate(${(Math.random() - 0.5) * 4}deg)`;
                    });
                    tag.addEventListener('mouseleave', () => {
                        tag.style.transform = 'translateY(0) scale(1) rotate(0)';
                    });
                }
            });
        });
        tagsObserver.observe(document.body, { childList: true, subtree: true });
    })();

    // --- 11. SMOOTH PAGE LOAD ---
    setTimeout(() => {
        document.body.classList.add('page-loaded');
    }, 100);

    // --- 12. TECH STACK ICON HOVER ---
    (function initTechStackHover() {
        const techIcons = document.querySelectorAll('#hero-content .tech-stack-icon');
        techIcons.forEach((icon) => {
            icon.style.transition = 'transform 0.3s ease, filter 0.3s ease, color 0.3s ease';
            icon.addEventListener('mouseenter', () => {
                const hoverColor = icon.dataset.hoverColor;
                if (hoverColor) icon.style.color = hoverColor;
                if (!prefersReducedMotion) {
                    icon.style.transform = 'translateY(-6px) scale(1.2) rotate(4deg)';
                    icon.style.filter = 'drop-shadow(0 4px 12px rgba(79, 70, 229, 0.35))';
                }
            });
            icon.addEventListener('mouseleave', () => {
                icon.style.color = '';
                icon.style.transform = '';
                icon.style.filter = '';
            });
        });
    })();

    // --- 14. GITHUB STATS IMAGES GLOW ON HOVER ---
    (function initGitHubGlow() {
        const observer = new MutationObserver(() => {
            document.querySelectorAll('#github-stats-container > div').forEach(card => {
                if (!card.dataset.glowInit) {
                    card.dataset.glowInit = 'true';
                    card.addEventListener('mouseenter', () => {
                        card.style.boxShadow = '0 0 30px rgba(79, 70, 229, 0.15), 0 0 60px rgba(79, 70, 229, 0.05)';
                        card.style.transform = 'translateY(-4px) scale(1.01)';
                        card.style.transition = 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)';
                    });
                    card.addEventListener('mouseleave', () => {
                        card.style.boxShadow = '';
                        card.style.transform = '';
                    });
                }
            });
        });
        observer.observe(document.body, { childList: true, subtree: true });
    })();

    // --- 15. HERO AVATAR SPINNING GLOW RING ---
    (function initAvatarGlowRing() {
        setTimeout(() => {
            const avatarWrapper = document.querySelector('#hero-content .animate-float');
            if (!avatarWrapper) return;

            // Create rotating conic gradient ring
            const ring = document.createElement('div');
            ring.style.cssText = `
                position: absolute;
                inset: -4px;
                border-radius: 50%;
                background: conic-gradient(from 0deg, #4F46E5, #EC4899, #8B5CF6, #06B6D4, #4F46E5);
                z-index: -1;
                animation: spinGlow 3s linear infinite;
                filter: blur(4px);
                opacity: 0.5;
            `;

            // Add keyframes dynamically
            if (!document.getElementById('spin-glow-style')) {
                const style = document.createElement('style');
                style.id = 'spin-glow-style';
                style.textContent = `@keyframes spinGlow { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`;
                document.head.appendChild(style);
            }

            avatarWrapper.style.position = 'relative';
            avatarWrapper.appendChild(ring);
        }, 400);
    })();

    // --- 16. CERTIFICATION TABS FILTERING ---
    (function initCertificationTabs() {
        const certTabs = document.querySelectorAll('.cert-tab');
        if (!certTabs.length) return;

        certTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                certTabs.forEach(t => {
                    t.classList.remove('active', 'bg-indigo-600', 'text-white', 'shadow-lg');
                    t.classList.add('bg-white', 'text-gray-700');
                    t.setAttribute('aria-pressed', 'false');
                });
                tab.classList.add('active', 'bg-indigo-600', 'text-white', 'shadow-lg');
                tab.classList.remove('bg-white', 'text-gray-700');
                tab.setAttribute('aria-pressed', 'true');

                if (typeof window.filterCertifications === 'function') {
                    window.filterCertifications(tab.dataset.category);
                }
            });
        });
    })();

    // ==========================================
    //  LIGHTWEIGHT CSS 3D EFFECTS
    // ==========================================

    // --- 17. HERO 3D EFFECTS ---
    (function initHero3D() {
        const heroContent = document.getElementById('hero-content');
        if (!heroContent || prefersReducedMotion) return;

        const heroElements = heroContent.querySelectorAll('.animate-float, .phosphor-icon');
        heroElements.forEach(el => {
            el.style.transformStyle = 'preserve-3d';
            el.addEventListener('mouseenter', () => {
                if (document.body.classList.contains('disable-tilt')) return;
                el.style.transform = 'translateZ(30px) scale(1.05)';
            });
            el.addEventListener('mouseleave', () => {
                el.style.transform = '';
            });
        });
    })();

    // --- 18. SIMPLE FLOATING ANIMATION FOR CARDS ---
    (function initFloatingCards() {
        const cards = document.querySelectorAll('.project-card, .certification-card, .learning-card');
        cards.forEach((card, i) => {
            card.style.animationDelay = `${i * 0.1}s`;
        });
    })();

    // --- 19. HEADING 3D TEXT EFFECT ---
    (function init3DText() {
        const headings = document.querySelectorAll('h2');
        headings.forEach(heading => {
            heading.classList.add('text-3d');
        });
    })();

    // --- 23. STAGGERED 3D FLOATING ANIMATION ---
    (function initStaggeredFloat() {
        if (prefersReducedMotion) return;
        setTimeout(() => {
            const allCards = document.querySelectorAll('.project-card, .certification-card, .skill-item, .learning-card');
            allCards.forEach((card, i) => {
                card.classList.add('float-animated');
                card.style.setProperty('--float-delay', `${(i % 6) * 0.15}s`);
            });
        }, 600);
    })();

    // --- 25. MAGNETIC 3D EFFECT FOR INTERACTIVE ELEMENTS ---
    (function initMagnetic3D() {
        if (prefersReducedMotion) return;
        const interactiveElements = document.querySelectorAll(
            'a:not(.cert-tab):not(.sidebar-nav-link):not(.project-card a):not(.certification-card a):not([data-section]):not(.linkedin-cta-btn):not(.contact-action):not(#sidebar-email-link)'
        );

        interactiveElements.forEach(el => {
            if (el.classList.contains('magnetic-initialized') || el.dataset.noTransform) return;
            el.classList.add('magnetic-initialized');

            el.addEventListener('mousemove', (e) => {
                if (el.dataset.noTransform || document.body.classList.contains('disable-tilt')) return;
                const rect = el.getBoundingClientRect();
                const x = e.clientX - rect.left - rect.width / 2;
                const y = e.clientY - rect.top - rect.height / 2;

                const rotateX = (y / rect.height) * -15;
                const rotateY = (x / rect.width) * 15;

                el.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(16px) scale(1.04)`;
            });

            el.addEventListener('mouseleave', () => {
                if (el.dataset.noTransform) return;
                el.style.transform = '';
                el.style.transition = 'transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)';
            });

            el.addEventListener('mouseenter', () => {
                if (el.dataset.noTransform) return;
                el.style.transition = 'transform 0.1s ease-out';
            });
        });
    })();

    // --- 26. 3D ICON ROTATIONS ---
    (function init3DIcons() {
        const icons = document.querySelectorAll('i[class*="ph-"], .devicon, .skill-icon');

        icons.forEach((icon, i) => {
            icon.style.transition = 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)';

            icon.addEventListener('mouseenter', () => {
                icon.style.transform = `rotateY(360deg) rotateX(360deg) scale(1.3)`;
                icon.style.filter = 'drop-shadow(0 10px 20px rgba(79, 70, 229, 0.4))';
            });

            icon.addEventListener('mouseleave', () => {
                icon.style.transform = 'rotateY(0deg) rotateX(0deg) scale(1)';
                icon.style.filter = 'none';
            });
        });
    })();

    // --- 28. AMBIENT FLOATING PARTICLES ---
    (function initAmbientParticles() {
        if (prefersReducedMotion) return;
        const container = document.createElement('div');
        container.className = 'ambient-particles';
        container.style.cssText = `
            position: fixed;
            inset: 0;
            pointer-events: none;
            z-index: 0;
            overflow: hidden;
        `;

        for (let i = 0; i < 20; i++) {
            const particle = document.createElement('div');
            const size = Math.random() * 8 + 4;
            const colors = ['#4F46E5', '#EC4899', '#8B5CF6', '#06B6D4'];
            const color = colors[Math.floor(Math.random() * colors.length)];

            particle.style.cssText = `
                position: absolute;
                width: ${size}px;
                height: ${size}px;
                background: ${color};
                border-radius: 50%;
                opacity: 0.3;
                left: ${Math.random() * 100}%;
                top: ${Math.random() * 100}%;
                animation: ambientFloat ${5 + Math.random() * 10}s ease-in-out infinite;
                animation-delay: ${Math.random() * 5}s;
                filter: blur(2px);
            `;
            container.appendChild(particle);
        }

        document.body.appendChild(container);

        const style = document.createElement('style');
        style.textContent = `
            @keyframes ambientFloat {
                0%, 100% { transform: translateY(0) translateX(0) scale(1); }
                33% { transform: translateY(-50px) translateX(20px) scale(1.2); }
                66% { transform: translateY(30px) translateX(-30px) scale(0.8); }
            }
        `;
        document.head.appendChild(style);
    })();

    // --- 31. EFFECTS CONFIG PANEL ---
    (function initEffectsConfigPanel() {
        const configBtn = document.getElementById('rain-config-btn');
        const configPanel = document.getElementById('rain-config-panel');
        const configClose = document.getElementById('rain-config-close');

        if (!configBtn || !configPanel) return;

        let isPanelOpen = false;
        let hidePanelTimer = 0;

        function setPanelOpen(open, returnFocus = false) {
            isPanelOpen = open;
            clearTimeout(hidePanelTimer);
            if (open) {
                configPanel.classList.remove('hidden');
                void configPanel.offsetWidth;
                configPanel.style.transform = 'translateX(0)';
            } else {
                configPanel.style.transform = 'translateX(120%)';
                if (!configPanel.classList.contains('hidden')) {
                    hidePanelTimer = setTimeout(() => {
                        if (!isPanelOpen) configPanel.classList.add('hidden');
                    }, 320);
                }
            }
            configPanel.inert = !open;
            configBtn.setAttribute('aria-expanded', String(open));
            const icon = configBtn.querySelector('i');
            if (icon) {
                icon.classList.toggle('ph-sliders', !open);
                icon.classList.toggle('ph-x', open);
            }
            if (!open && returnFocus) configBtn.focus();
        }

        // Start closed via display:none (.hidden) so deferred font swaps cannot shift an offscreen panel
        configPanel.classList.add('hidden');
        configPanel.style.transform = 'translateX(120%)';
        configPanel.inert = true;
        configBtn.setAttribute('aria-expanded', 'false');

        configBtn.addEventListener('click', () => setPanelOpen(!isPanelOpen));

        if (configClose) {
            configClose.addEventListener('click', () => setPanelOpen(false, true));
        }

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && isPanelOpen) setPanelOpen(false, true);
        });
        
        // --- MOTION EFFECT CONTROLS ---
        
        // 3D Card Tilt Toggle
        const tiltToggle = document.getElementById('tilt-toggle');
        if (tiltToggle) {
            tiltToggle.addEventListener('change', (e) => {
                document.body.classList.toggle('disable-tilt', !e.target.checked);
            });
        }
        
        // Floating Animations Toggle
        const floatToggle = document.getElementById('float-toggle');
        if (floatToggle) {
            floatToggle.addEventListener('change', (e) => {
                document.body.classList.toggle('disable-float', !e.target.checked);
            });
        }
        
        // Cursor Glow Toggle
        const glowToggle = document.getElementById('glow-toggle');
        const cursorGlow = document.getElementById('cursor-glow');
        if (glowToggle) {
            glowToggle.addEventListener('change', (e) => {
                if (cursorGlow) cursorGlow.style.display = e.target.checked ? 'block' : 'none';
            });
        }
        
        // Ambient Particles Toggle
        const particlesToggle = document.getElementById('particles-toggle');
        if (particlesToggle) {
            particlesToggle.addEventListener('change', (e) => {
                const particles = document.querySelector('.ambient-particles');
                if (particles) particles.style.display = e.target.checked ? 'block' : 'none';
            });
        }
        
        // All Effects On/Off Buttons
        const disableAllBtn = document.getElementById('disable-all-effects');
        const enableAllBtn = document.getElementById('enable-all-effects');
        
        if (disableAllBtn) {
            disableAllBtn.addEventListener('click', () => {
                // Disable all toggles
                if (tiltToggle) { tiltToggle.checked = false; tiltToggle.dispatchEvent(new Event('change')); }
                if (floatToggle) { floatToggle.checked = false; floatToggle.dispatchEvent(new Event('change')); }
                if (glowToggle) { glowToggle.checked = false; glowToggle.dispatchEvent(new Event('change')); }
                if (particlesToggle) { particlesToggle.checked = false; particlesToggle.dispatchEvent(new Event('change')); }
                const rainToggle = document.getElementById('rain-toggle');
                if (rainToggle && window.rainControls) {
                    rainToggle.checked = false;
                    window.rainControls.toggleRain(false);
                }
                const matrixToggle = document.getElementById('matrix-toggle');
                if (matrixToggle && matrixToggle.checked) {
                    matrixToggle.checked = false;
                    matrixToggle.dispatchEvent(new Event('change'));
                }
            });
        }
        
        if (enableAllBtn) {
            enableAllBtn.addEventListener('click', () => {
                // Enable all toggles
                if (tiltToggle) { tiltToggle.checked = true; tiltToggle.dispatchEvent(new Event('change')); }
                if (floatToggle) { floatToggle.checked = true; floatToggle.dispatchEvent(new Event('change')); }
                if (glowToggle) { glowToggle.checked = true; glowToggle.dispatchEvent(new Event('change')); }
                if (particlesToggle) { particlesToggle.checked = true; particlesToggle.dispatchEvent(new Event('change')); }
                const rainToggle = document.getElementById('rain-toggle');
                if (rainToggle && window.rainControls) {
                    rainToggle.checked = true;
                    window.rainControls.toggleRain(true);
                }
            });
        }
        
        // Wait for rain.js to initialize
        setTimeout(() => {
            if (!window.rainConfig || !window.rainControls) {
                return;
            }
            
            const config = window.rainConfig;
            const controls = window.rainControls;
            
            // Rain Toggle
            const rainToggle = document.getElementById('rain-toggle');
            if (rainToggle) {
                rainToggle.addEventListener('change', (e) => {
                    controls.toggleRain(e.target.checked);
                });
            }
            
            // Drop Count
            const dropCount = document.getElementById('drop-count');
            const dropCountValue = document.getElementById('drop-count-value');
            if (dropCount && dropCountValue) {
                dropCount.value = config.dropCount;
                dropCountValue.textContent = config.dropCount;
                dropCount.addEventListener('input', (e) => {
                    const value = parseInt(e.target.value);
                    dropCountValue.textContent = value;
                    controls.adjustDropCount(value);
                });
            }
            
            // Drop Speed
            const dropSpeed = document.getElementById('drop-speed');
            const dropSpeedValue = document.getElementById('drop-speed-value');
            if (dropSpeed && dropSpeedValue) {
                dropSpeed.value = config.dropSpeed;
                dropSpeedValue.textContent = config.dropSpeed;
                dropSpeed.addEventListener('input', (e) => {
                    const value = parseInt(e.target.value);
                    dropSpeedValue.textContent = value;
                    config.dropSpeed = value;
                });
            }
            
            // Wind
            const wind = document.getElementById('wind');
            const windValue = document.getElementById('wind-value');
            if (wind && windValue) {
                wind.value = config.wind;
                windValue.textContent = config.wind;
                wind.addEventListener('input', (e) => {
                    const value = parseInt(e.target.value);
                    windValue.textContent = value;
                    config.wind = value;
                });
            }
            
            // Cursor Repel
            const cursorRepel = document.getElementById('cursor-repel');
            const cursorRepelValue = document.getElementById('cursor-repel-value');
            if (cursorRepel && cursorRepelValue) {
                cursorRepel.value = config.cursorRepelStrength;
                cursorRepelValue.textContent = config.cursorRepelStrength;
                cursorRepel.addEventListener('input', (e) => {
                    const value = parseInt(e.target.value);
                    cursorRepelValue.textContent = value;
                    config.cursorRepelStrength = value;
                });
            }
            
            // Water Rise Speed
            const waterRise = document.getElementById('water-rise');
            const waterRiseValue = document.getElementById('water-rise-value');
            if (waterRise && waterRiseValue) {
                waterRise.value = config.waterRiseSpeed;
                waterRiseValue.textContent = config.waterRiseSpeed;
                waterRise.addEventListener('input', (e) => {
                    const value = parseFloat(e.target.value);
                    waterRiseValue.textContent = value.toFixed(2);
                    config.waterRiseSpeed = value;
                });
            }
            
            // Reset Water Button
            const resetWaterBtn = document.getElementById('reset-water-btn');
            if (resetWaterBtn) {
                resetWaterBtn.addEventListener('click', () => {
                    controls.resetWater();
                });
            }
            
        }, 500);
    })();

});


// --- 12. CUSTOM RIGHT-CLICK MENU ---
(function initContextMenu() {
    const menu = document.createElement('div');
    menu.id = 'ctx-menu';
    menu.setAttribute('role', 'menu');
    menu.inert = true;
    menu.innerHTML = `
        <div class="ctx-header"><span class="ctx-dot"></span>yosedie.dev</div>
        <button type="button" class="ctx-item" data-section="hero"><i class="ph ph-house" aria-hidden="true"></i>Home</button>
        <button type="button" class="ctx-item" data-section="about"><i class="ph ph-user" aria-hidden="true"></i>About Me</button>
        <button type="button" class="ctx-item" data-section="skills"><i class="ph ph-code" aria-hidden="true"></i>Skills</button>
        <button type="button" class="ctx-item" data-section="projects"><i class="ph ph-rocket-launch" aria-hidden="true"></i>Projects</button>
        <button type="button" class="ctx-item" data-section="tools"><i class="ph ph-wrench" aria-hidden="true"></i>Tools</button>
        <button type="button" class="ctx-item" data-section="contact"><i class="ph ph-envelope" aria-hidden="true"></i>Contact</button>
        <div class="ctx-sep"></div>
        <a class="ctx-item" href="https://github.com/yosedie" target="_blank" rel="noopener noreferrer"><i class="ph ph-github-logo" aria-hidden="true"></i>GitHub Profile</a>
        <a class="ctx-item" href="https://www.linkedin.com/in/yosedie" target="_blank" rel="noopener noreferrer"><i class="ph ph-linkedin-logo" aria-hidden="true"></i>LinkedIn</a>
        <div class="ctx-sep"></div>
        <div class="ctx-footer"><span id="ctx-clock">SYS --:--:-- UTC</span> &middot; custom-built</div>
    `;
    document.body.appendChild(menu);

    window.__ctxOpen = function (e) {
        menu.inert = false;
        menu.classList.add('ctx-open');
        const w = menu.offsetWidth, h = menu.offsetHeight;
        const x = Math.min(e.clientX, window.innerWidth - w - 12);
        const y = Math.min(e.clientY, window.innerHeight - h - 12);
        menu.style.left = Math.max(8, x) + 'px';
        menu.style.top = Math.max(8, y) + 'px';
    };

    function close() {
        menu.classList.remove('ctx-open');
        menu.inert = true;
    }

    menu.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-section]');
        close();
        if (btn) {
            const nav = document.querySelector('.sidebar-nav-link[data-section="' + btn.dataset.section + '"]');
            if (nav) nav.click(); // reuse the existing section router
        }
    });
    document.addEventListener('click', (e) => { if (!menu.contains(e.target)) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    window.addEventListener('blur', close);
    window.addEventListener('resize', close);
})();

// --- 13. SECURITY CONSOLE + LIVE POSTURE AUDIT + SYSTEM CLOCK ---
(function initSysConsole() {
    const clock = document.getElementById('ctx-clock');
    if (clock) {
        const tick = () => { clock.textContent = 'SYS ' + new Date().toISOString().slice(11, 19) + ' UTC'; };
        tick();
        setInterval(tick, 1000);
    }

    function collectAuditMetrics() {
        const cspMeta = document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute('content') || '';
        const referrerMeta = document.querySelector('meta[name="referrer"]')?.getAttribute('content') || 'unset';
        const inlineScripts = Array.from(document.scripts).filter(
            (s) => !s.src && (!s.type || s.type.includes('javascript'))
        ).length;
        const externalScripts = Array.from(document.scripts).filter(
            (s) => s.src && new URL(s.src, window.location.href).origin !== window.location.origin
        ).length;
        const externalStyles = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).filter(
            (l) => l.href && new URL(l.href, window.location.href).origin !== window.location.origin
        ).length;
        const secState = window.__secState || {};

        return {
            origin: window.location.origin,
            secureContext: window.isSecureContext,
            cspScriptSelf: cspMeta.includes("script-src 'self'") && inlineScripts === 0,
            inlineExecutableScripts: inlineScripts,
            externalThirdPartyScripts: externalScripts,
            externalThirdPartyStylesheets: externalStyles,
            selfHostedIconCss: Boolean(document.querySelector('link[href*="icons.min.css"]')),
            referrerPolicy: referrerMeta,
            contextMenuLocked: Boolean(secState.contextMenuLocked),
            selectionLocked: Boolean(secState.selectionLocked),
            clickjackingGuard: Boolean(secState.frameGuardActive),
            securityTxt: '/.well-known/security.txt',
            postureManifest: '/.well-known/security-posture.json'
        };
    }

    window.__secAudit = collectAuditMetrics;

    // Fetch same-origin posture manifest so DevTools Network -> Fetch/XHR surfaces verified controls
    if (typeof window.fetch === 'function') {
        window.fetch('.well-known/security-posture.json', { credentials: 'same-origin' })
            .then((res) => (res.ok ? res.json() : null))
            .then((posture) => {
                if (posture) window.__secPosture = Object.freeze(posture);
            })
            .catch(() => null);
    }

    try {
        const m = collectAuditMetrics();
        console.log('%cYOSEDIE // SECURE PORTFOLIO', 'font:900 18px monospace;color:#6366f1;text-shadow:0 0 12px rgba(99,102,241,.55)');
        console.log(
            '%c\u250C\u2500[SECURITY AUDIT]\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2510\n' +
            `\u2502 CSP (script-src self) ..... ${m.cspScriptSelf ? 'ENFORCED' : 'WARN'}\n` +
            `\u2502 Inline / 3P JS ............ ${m.inlineExecutableScripts} / ${m.externalThirdPartyScripts}\n` +
            `\u2502 Self-hosted UI CSS ........ ${m.selfHostedIconCss ? 'OK' : 'WARN'} (${m.externalThirdPartyStylesheets} ext fonts)\n` +
            `\u2502 Context & select lock ..... ${m.contextMenuLocked ? 'LOCKED' : 'OPEN'}\n` +
            `\u2502 Clickjacking guard ........ ${m.clickjackingGuard ? 'ON' : 'OFF'}\n` +
            '\u2514\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2518',
            'color:#a5b4fc;font-family:monospace'
        );
        console.log(
            '%c\u26A0 curious? check Network -> Fetch/XHR (security-posture.json), type "hack", or run __secAudit()',
            'color:#f9a8d4;font-family:monospace'
        );
    } catch (e) { /* console unavailable */ }
})();
