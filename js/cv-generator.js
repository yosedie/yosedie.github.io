/* Client-side Creator Tools Hub: Media Downloader (default) & ATS CV Generator */
(function () {
    'use strict';

    const STORAGE_KEY = 'yosedie_tools_cv_draft_v1';
    const LOCAL_DL_ORIGIN = 'http://127.0.0.1:8765';

    const ACCENT_PRESETS = [
        { id: 'indigo', label: 'Indigo', hex: '#4f46e5' },
        { id: 'slate', label: 'Slate', hex: '#0f172a' },
        { id: 'teal', label: 'Teal', hex: '#0d9488' },
        { id: 'rose', label: 'Rose', hex: '#e11d48' }
    ];

    const TOOLS_REGISTRY = [
        {
            id: 'media-toolkit',
            title: 'YouTube & Media Downloader',
            badge: 'Default',
            icon: 'ph-television',
            description: 'One-click MP4/MP3/M4A download via local media-dl engine (127.0.0.1:8765) plus high-res thumbnail extraction.',
            active: true
        },
        {
            id: 'cv-generator',
            title: 'ATS CV Generator',
            badge: 'Live',
            icon: 'ph-file-text',
            description: 'Build an ATS-friendly resume with live A4 preview, JSON save/load, and PDF print — 100% browser-side.',
            active: true
        }
    ];

    function escapeHtml(val) {
        return String(val == null ? '' : val)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function createEmptyDraft() {
        return {
            template: 'modern',
            accent: '#4f46e5',
            density: 'standard',
            basics: {
                fullName: '',
                role: '',
                email: '',
                phone: '',
                location: '',
                website: '',
                linkedin: ''
            },
            summary: '',
            experience: [],
            education: [],
            projects: [],
            skills: {
                languages: '',
                frameworks: '',
                cloud: ''
            },
            certifications: ''
        };
    }

    function createDummySample() {
        return {
            template: 'modern',
            accent: '#4f46e5',
            density: 'standard',
            basics: {
                fullName: 'Alex Rivera',
                role: 'Senior Machine Learning & Cloud Engineer',
                email: 'alex.rivera@example.com',
                phone: '+1 (555) 014-8920',
                location: 'Seattle, WA',
                website: 'github.com/alexrivera-demo',
                linkedin: 'linkedin.com/in/alexrivera-demo'
            },
            summary: 'Systems-minded ML engineer with 5+ years of experience designing low-latency inference services, retrieval pipelines, and hardened Kubernetes workloads across hybrid cloud environments.',
            experience: [
                {
                    role: 'Lead ML Platform Engineer',
                    company: 'Northstar Telemetry',
                    period: 'Jan 2024 - Present',
                    location: 'Remote',
                    bullets: 'Architected quantized LLM serving clusters cutting p95 latency by 42% across 18M daily requests.\nBuilt automated prompt-injection regression suites blocking unsafe tool calls in CI.'
                },
                {
                    role: 'Software & Data Engineer',
                    company: 'Cascadia Cloud Labs',
                    period: 'Jun 2021 - Dec 2023',
                    location: 'Seattle, WA',
                    bullets: 'Designed streaming anomaly pipelines in Python and Kafka processing 1.2 TB/day of sensor metrics.\nLed zero-downtime migration from monolith APIs to containerized microservices on GKE.'
                }
            ],
            education: [
                {
                    degree: 'M.S. in Computer Science (AI Systems)',
                    institution: 'Pacific Northwest Institute of Technology',
                    period: '2019 - 2021',
                    details: 'Thesis on robust multi-modal representation learning under adversarial noise.'
                }
            ],
            projects: [
                {
                    name: 'Aegis Guardrail Proxy',
                    stack: 'Python, FastAPI, ONNX Runtime, OpenTelemetry',
                    impact: 'Open-source policy gateway filtering PII leaks and jailbreak patterns with < 8 ms overhead.'
                },
                {
                    name: 'EdgePulse Router',
                    stack: 'TypeScript, Go, Redis, Docker',
                    impact: 'Adaptive request router balancing GPU inference pools across three edge regions.'
                }
            ],
            skills: {
                languages: 'Python, TypeScript, Go, SQL, C++',
                frameworks: 'PyTorch, FastAPI, React, Next.js, LangGraph',
                cloud: 'Kubernetes, Docker, Terraform, GCP, Linux'
            },
            certifications: 'Certified Kubernetes Security Specialist (CKS) — 2025\nGoogle Cloud Professional Machine Learning Engineer — 2024'
        };
    }

    function normalizeDraft(raw) {
        const base = createEmptyDraft();
        if (!raw || typeof raw !== 'object') return base;
        const allowedThemes = new Set(['modern', 'classic', 'mono']);
        base.template = allowedThemes.has(raw.template) ? raw.template : 'modern';
        base.accent = /^#[0-9a-fA-F]{6}$/.test(raw.accent || '') ? raw.accent : '#4f46e5';
        base.density = raw.density === 'compact' ? 'compact' : 'standard';

        if (raw.basics && typeof raw.basics === 'object') {
            Object.keys(base.basics).forEach((k) => {
                if (typeof raw.basics[k] === 'string') base.basics[k] = raw.basics[k].slice(0, 200);
            });
        }
        if (typeof raw.summary === 'string') base.summary = raw.summary.slice(0, 2000);

        const normList = (arr, keys) => {
            if (!Array.isArray(arr)) return [];
            return arr.slice(0, 20).map((item) => {
                const out = {};
                keys.forEach((k) => {
                    out[k] = item && typeof item[k] === 'string' ? item[k].slice(0, 1500) : '';
                });
                return out;
            });
        };

        base.experience = normList(raw.experience, ['role', 'company', 'period', 'location', 'bullets']);
        base.education = normList(raw.education, ['degree', 'institution', 'period', 'details']);
        base.projects = normList(raw.projects, ['name', 'stack', 'impact']);

        if (raw.skills && typeof raw.skills === 'object') {
            Object.keys(base.skills).forEach((k) => {
                if (typeof raw.skills[k] === 'string') base.skills[k] = raw.skills[k].slice(0, 600);
            });
        }
        if (typeof raw.certifications === 'string') base.certifications = raw.certifications.slice(0, 2500);
        return base;
    }

    function loadDraft() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            return raw ? normalizeDraft(JSON.parse(raw)) : createEmptyDraft();
        } catch (e) {
            return createEmptyDraft();
        }
    }

    function saveDraft(draft) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
        } catch (e) { /* storage disabled or quota full */ }
    }

    function hasAnyContent(d) {
        const b = d.basics || {};
        return Boolean(
            b.fullName.trim() || b.role.trim() || b.email.trim() || b.phone.trim() ||
            b.location.trim() || b.website.trim() || b.linkedin.trim() ||
            d.summary.trim() || d.experience.length || d.education.length || d.projects.length ||
            d.skills.languages.trim() || d.skills.frameworks.trim() || d.skills.cloud.trim() ||
            d.certifications.trim()
        );
    }

    function sanitizeHref(url) {
        const trimmed = (url || '').trim();
        if (!trimmed) return '';
        if (/^mailto:/i.test(trimmed)) return trimmed;
        if (/^https?:\/\//i.test(trimmed)) return trimmed;
        return 'https://' + trimmed;
    }

    function renderPreviewHtml(d) {
        if (!hasAnyContent(d)) {
            return `
                <div class="cv-empty-state">
                    <div class="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-3">
                        <i class="ph-bold ph-file-text text-2xl" aria-hidden="true"></i>
                    </div>
                    <h4 class="text-base font-bold text-gray-800 mb-1">Your ATS Resume Preview</h4>
                    <p class="text-xs text-gray-500 max-w-xs mx-auto leading-relaxed">
                        This generator starts empty with zero personal data. Type in the editor or click
                        <strong>Load Sample (Dummy)</strong> to test the A4 layout.
                    </p>
                </div>
            `;
        }

        const b = d.basics;
        const contactParts = [];
        if (b.email.trim()) {
            contactParts.push(`<a href="mailto:${escapeHtml(b.email.trim())}" class="cv-contact-chip"><i class="ph ph-envelope" aria-hidden="true"></i>${escapeHtml(b.email.trim())}</a>`);
        }
        if (b.phone.trim()) {
            contactParts.push(`<span class="cv-contact-chip"><i class="ph ph-phone" aria-hidden="true"></i>${escapeHtml(b.phone.trim())}</span>`);
        }
        if (b.location.trim()) {
            contactParts.push(`<span class="cv-contact-chip"><i class="ph ph-map-pin" aria-hidden="true"></i>${escapeHtml(b.location.trim())}</span>`);
        }
        if (b.website.trim()) {
            const href = sanitizeHref(b.website);
            contactParts.push(`<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" class="cv-contact-chip"><i class="ph ph-github-logo" aria-hidden="true"></i>${escapeHtml(b.website.trim())}</a>`);
        }
        if (b.linkedin.trim()) {
            const href = sanitizeHref(b.linkedin);
            contactParts.push(`<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" class="cv-contact-chip"><i class="ph ph-linkedin-logo" aria-hidden="true"></i>${escapeHtml(b.linkedin.trim())}</a>`);
        }

        const expHtml = d.experience.filter(x => x.role || x.company || x.bullets).map(item => {
            const bullets = (item.bullets || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
            return `
                <article class="cv-item">
                    <div class="cv-item-top">
                        <div>
                            <h4 class="cv-item-title">${escapeHtml(item.role || 'Role')}</h4>
                            <div class="cv-item-sub">${escapeHtml(item.company)}${item.location ? ` · ${escapeHtml(item.location)}` : ''}</div>
                        </div>
                        ${item.period ? `<span class="cv-item-date">${escapeHtml(item.period)}</span>` : ''}
                    </div>
                    ${bullets.length ? `<ul class="cv-bullets">${bullets.map(line => `<li>${escapeHtml(line.replace(/^[•\-*]\s*/, ''))}</li>`).join('')}</ul>` : ''}
                </article>
            `;
        }).join('');

        const projHtml = d.projects.filter(p => p.name || p.impact || p.stack).map(item => `
            <article class="cv-item">
                <div class="cv-item-top">
                    <h4 class="cv-item-title">${escapeHtml(item.name || 'Project')}</h4>
                    ${item.stack ? `<span class="cv-item-stack">${escapeHtml(item.stack)}</span>` : ''}
                </div>
                ${item.impact ? `<p class="cv-body-copy">${escapeHtml(item.impact)}</p>` : ''}
            </article>
        `).join('');

        const eduHtml = d.education.filter(e => e.degree || e.institution).map(item => `
            <article class="cv-item">
                <div class="cv-item-top">
                    <div>
                        <h4 class="cv-item-title">${escapeHtml(item.degree || 'Degree')}</h4>
                        <div class="cv-item-sub">${escapeHtml(item.institution)}</div>
                    </div>
                    ${item.period ? `<span class="cv-item-date">${escapeHtml(item.period)}</span>` : ''}
                </div>
                ${item.details ? `<p class="cv-body-copy">${escapeHtml(item.details)}</p>` : ''}
            </article>
        `).join('');

        const skillRows = [
            ['Languages', d.skills.languages],
            ['Frameworks & AI', d.skills.frameworks],
            ['Cloud & Security', d.skills.cloud]
        ].filter(([, val]) => (val || '').trim());

        const certLines = (d.certifications || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);

        return `
            <header class="cv-doc-header">
                <h3 class="cv-doc-name">${escapeHtml(b.fullName.trim() || 'Your Name')}</h3>
                ${b.role.trim() ? `<p class="cv-doc-role">${escapeHtml(b.role.trim())}</p>` : ''}
                ${contactParts.length ? `<div class="cv-contact-row">${contactParts.join('')}</div>` : ''}
            </header>

            ${d.summary.trim() ? `
                <section class="cv-doc-section">
                    <h4 class="cv-sec-heading">Professional Summary</h4>
                    <p class="cv-body-copy">${escapeHtml(d.summary.trim())}</p>
                </section>
            ` : ''}

            ${expHtml ? `
                <section class="cv-doc-section">
                    <h4 class="cv-sec-heading">Experience</h4>
                    ${expHtml}
                </section>
            ` : ''}

            ${projHtml ? `
                <section class="cv-doc-section">
                    <h4 class="cv-sec-heading">Selected Projects</h4>
                    ${projHtml}
                </section>
            ` : ''}

            ${eduHtml ? `
                <section class="cv-doc-section">
                    <h4 class="cv-sec-heading">Education</h4>
                    ${eduHtml}
                </section>
            ` : ''}

            ${skillRows.length ? `
                <section class="cv-doc-section">
                    <h4 class="cv-sec-heading">Technical Skills</h4>
                    <div class="cv-skills-rows">
                        ${skillRows.map(([lbl, val]) => `<div><strong>${escapeHtml(lbl)}:</strong> <span>${escapeHtml(val.trim())}</span></div>`).join('')}
                    </div>
                </section>
            ` : ''}

            ${certLines.length ? `
                <section class="cv-doc-section">
                    <h4 class="cv-sec-heading">Certifications</h4>
                    <ul class="cv-bullets">${certLines.map(c => `<li>${escapeHtml(c.replace(/^[•\-*]\s*/, ''))}</li>`).join('')}</ul>
                </section>
            ` : ''}
        `;
    }

    function buildInputField(id, label, value, placeholder, attrs = '') {
        return `
            <div>
                <label for="${id}" class="block text-xs font-semibold text-gray-600 mb-1">${label}</label>
                <input id="${id}" type="text" value="${escapeHtml(value)}" placeholder="${escapeHtml(placeholder)}" ${attrs}
                    class="w-full px-3 py-2 text-sm bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 text-gray-800">
            </div>
        `;
    }

    function parseYouTubeId(input) {
        const raw = (input || '').trim();
        if (!raw) return '';
        if (/^[A-Za-z0-9_-]{11}$/.test(raw)) return raw;
        try {
            const url = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw);
            const host = url.hostname.replace(/^www\./, '').toLowerCase();
            if (host === 'youtu.be') {
                const seg = url.pathname.split('/').filter(Boolean)[0] || '';
                return /^[A-Za-z0-9_-]{11}$/.test(seg) ? seg : '';
            }
            if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
                const v = url.searchParams.get('v') || '';
                if (/^[A-Za-z0-9_-]{11}$/.test(v)) return v;
                const parts = url.pathname.split('/').filter(Boolean);
                if (parts.length >= 2 && ['shorts', 'embed', 'live', 'v'].includes(parts[0])) {
                    return /^[A-Za-z0-9_-]{11}$/.test(parts[1]) ? parts[1] : '';
                }
            }
        } catch (e) { /* invalid URL */ }
        return '';
    }

    function buildMediaCommands(videoId, mode, quality, opts) {
        const targetUrl = videoId
            ? `https://www.youtube.com/watch?v=${videoId}`
            : 'https://youtu.be/jNQXAC9IVRw?si=0xYN3qudRUCKjzNW';
        const qSuffix = quality && quality !== 'best' ? `[height<=${quality}]` : '';
        const parts = ['yt-dlp'];
        if (opts.noPlaylist) parts.push('--no-playlist');

        if (mode === 'mp4-best') {
            parts.push(`-f "bv*${qSuffix}[ext=mp4]+ba[ext=m4a]/bv*${qSuffix}+ba/b${qSuffix}"`, '--merge-output-format mp4');
        } else if (mode === 'mp4-h264') {
            parts.push(`-S "vcodec:h264,acodec:aac${quality && quality !== 'best' ? `,res:${quality}` : ''}"`, '--merge-output-format mp4');
        } else if (mode === 'mp3') {
            parts.push('-x', '--audio-format mp3', '--audio-quality 0');
        } else if (mode === 'm4a') {
            parts.push('-x', '--audio-format m4a', '--audio-quality 0');
        }

        if (opts.embedMeta) parts.push('--embed-metadata', '--embed-thumbnail');
        if (opts.subs) parts.push('--write-auto-subs', '--sub-langs "en.*,id.*"');
        parts.push('-o "%(title).120B [%(id)s].%(ext)s"', `"${targetUrl}"`);

        const localFmt = (mode === 'mp3' || mode === 'm4a') ? mode : 'mp4';
        const localQ = localFmt === 'mp4' && quality && quality !== 'best' ? ` -q ${quality}` : '';
        const localCmd = `uv run python media_dl.py "${targetUrl}" -f ${localFmt}${localQ}`;
        return { ytDlpCmd: parts.join(' '), localCmd, watchUrl: targetUrl };
    }

    function initMediaToolkit(workspaceEl) {
        if (!workspaceEl || workspaceEl.dataset.mounted === '1') return;
        workspaceEl.dataset.mounted = '1';

        const state = {
            input: '',
            mode: 'mp4-best',
            quality: 'best',
            noPlaylist: true,
            embedMeta: false,
            subs: false
        };

        workspaceEl.innerHTML = `
            <div class="px-4 sm:px-6 py-4 border-b border-gray-200 bg-gray-50/80 flex flex-wrap items-center justify-between gap-3">
                <div class="flex items-center gap-2 text-xs text-gray-600 font-medium">
                    <i class="ph-bold ph-shield-check text-emerald-600 text-base" aria-hidden="true"></i>
                    <span>In-page direct download via local engine (127.0.0.1:8765) · Stays on this page, zero redirects</span>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    <button type="button" id="mt-sample-btn"
                        class="px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition-colors inline-flex items-center gap-1.5">
                        <i class="ph-bold ph-sparkle" aria-hidden="true"></i> Load Example
                    </button>
                    <button type="button" id="mt-clear-btn"
                        class="px-3 py-1.5 text-xs font-semibold rounded-lg bg-white text-gray-700 border border-gray-200 hover:bg-gray-100 transition-colors inline-flex items-center gap-1.5">
                        <i class="ph-bold ph-arrow-counter-clockwise" aria-hidden="true"></i> Clear
                    </button>
                </div>
            </div>

            <div class="p-4 sm:p-6 space-y-6 bg-white">
                <!-- URL Input & Parsed Status -->
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
                    <div class="lg:col-span-6">
                        <label for="mt-url-input" class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                            Paste YouTube, Shorts, or Share URL
                        </label>
                        <input id="mt-url-input" type="text"
                            placeholder="https://youtu.be/jNQXAC9IVRw?si=0xYN3qudRUCKjzNW or https://youtube.com/..."
                            class="w-full px-3.5 py-2.5 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-400 text-gray-800">
                    </div>
                    <div class="lg:col-span-3">
                        <label for="mt-quality-select" class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                            MP4 Max Quality
                        </label>
                        <select id="mt-quality-select"
                            class="w-full px-3 py-2.5 text-sm font-medium bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-400 text-gray-800">
                            <option value="best">Best Available</option>
                            <option value="2160">2160p (4K)</option>
                            <option value="1440">1440p (2K)</option>
                            <option value="1080">1080p (Full HD)</option>
                            <option value="720">720p (HD)</option>
                            <option value="480">480p (SD)</option>
                        </select>
                    </div>
                    <div class="lg:col-span-3">
                        <div class="p-2.5 rounded-xl bg-gray-50 border border-gray-200/80 flex items-center justify-between gap-2 min-h-[44px]">
                            <div class="min-w-0">
                                <span class="block text-[10px] font-semibold uppercase tracking-wider text-gray-500">Video ID</span>
                                <code id="mt-parsed-id" class="font-mono text-xs sm:text-sm font-bold text-gray-500">—</code>
                            </div>
                            <button type="button" id="mt-copy-watch" disabled
                                class="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-white border border-gray-200 text-gray-700 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-40 transition-colors inline-flex items-center gap-1 shrink-0">
                                <i class="ph-bold ph-copy" aria-hidden="true"></i> Copy URL
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Primary One-Click In-Page Download Buttons -->
                <div class="p-4 sm:p-5 rounded-2xl bg-indigo-50/70 border border-indigo-200/70 space-y-3">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <h3 class="text-sm font-bold text-gray-900 flex items-center gap-2">
                            <i class="ph-bold ph-download text-indigo-600" aria-hidden="true"></i>
                            Direct Download (In-Page)
                        </h3>
                        <span class="text-xs text-gray-600">Works with desktop app (<code>launch-app.vbs</code>) or background engine (<code>dl-bg.vbs</code>)</span>
                    </div>

                    <div class="flex flex-wrap gap-3">
                        <button type="button" id="mt-dl-mp4" disabled aria-disabled="true" data-dl-fmt="mp4"
                            class="px-5 py-3 text-sm font-bold rounded-xl bg-indigo-600 text-white shadow-md hover:bg-indigo-700 transition-all inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
                            <i class="ph-bold ph-download" aria-hidden="true"></i>
                            Download MP4 (Video + Audio)
                        </button>
                        <button type="button" id="mt-dl-mp3" disabled aria-disabled="true" data-dl-fmt="mp3"
                            class="px-5 py-3 text-sm font-bold rounded-xl bg-white text-gray-800 border border-gray-200 shadow-sm hover:border-indigo-300 hover:bg-indigo-50 transition-all inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
                            <i class="ph-bold ph-music-notes text-pink-600" aria-hidden="true"></i>
                            Download MP3 (Audio)
                        </button>
                        <button type="button" id="mt-dl-m4a" disabled aria-disabled="true" data-dl-fmt="m4a"
                            class="px-5 py-3 text-sm font-bold rounded-xl bg-white text-gray-800 border border-gray-200 shadow-sm hover:border-indigo-300 hover:bg-indigo-50 transition-all inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
                            <i class="ph-bold ph-music-notes text-indigo-600" aria-hidden="true"></i>
                            Download M4A (Audio)
                        </button>
                    </div>
                    <p id="mt-status-msg" role="status" aria-live="polite" class="text-xs font-medium text-indigo-700 min-h-[1rem]"></p>
                    <div id="mt-dl-feedback" class="hidden rounded-xl p-3.5 text-xs border"></div>
                </div>

                <!-- Thumbnails Grid -->
                <div>
                    <div class="flex items-center justify-between mb-3">
                        <h3 class="text-sm font-bold text-gray-900 flex items-center gap-2">
                            <i class="ph-bold ph-eye text-indigo-600" aria-hidden="true"></i>
                            Official Thumbnails Preview
                        </h3>
                        <span class="text-xs text-gray-500">Served read-only from i.ytimg.com</span>
                    </div>
                    <div id="mt-thumbs-grid" class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div class="md:col-span-2 p-8 rounded-xl border border-dashed border-gray-300 text-center text-xs text-gray-500">
                            Paste a YouTube or Shorts URL above — or click <strong>Load Example</strong> — to enable Download buttons and inspect thumbnails.
                        </div>
                    </div>
                </div>

                <!-- Collapsible CLI / Advanced Command Builder -->
                <details class="rounded-2xl bg-slate-900 text-slate-100 p-4 shadow-inner">
                    <summary class="cursor-pointer text-xs sm:text-sm font-bold flex items-center justify-between gap-2 text-white select-none">
                        <span class="inline-flex items-center gap-2">
                            <i class="ph-bold ph-terminal-window text-indigo-400" aria-hidden="true"></i>
                            CLI Fallback &amp; Advanced yt-dlp Options
                        </span>
                        <span class="text-[11px] font-mono text-slate-400">Expand</span>
                    </summary>

                    <div class="pt-4 mt-3 border-t border-slate-800 space-y-4">
                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                            <div>
                                <label for="mt-mode-select" class="block text-[11px] font-semibold text-slate-300 mb-1">CLI Format</label>
                                <select id="mt-mode-select" class="w-full px-3 py-2 text-xs font-medium bg-slate-800 text-white border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400">
                                    <option value="mp4-best">MP4 Best Quality</option>
                                    <option value="mp4-h264">MP4 H.264 + AAC</option>
                                    <option value="mp3">Audio Only (MP3)</option>
                                    <option value="m4a">Audio Only (M4A)</option>
                                </select>
                            </div>
                            <div class="sm:col-span-2 flex flex-wrap items-center gap-4 pt-2 sm:pt-4">
                                <label for="mt-opt-noplaylist" class="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                                    <input id="mt-opt-noplaylist" type="checkbox" checked class="rounded border-slate-600 text-indigo-500">
                                    <span>Single video only</span>
                                </label>
                                <label for="mt-opt-meta" class="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                                    <input id="mt-opt-meta" type="checkbox" class="rounded border-slate-600 text-indigo-500">
                                    <span>Embed cover &amp; tags</span>
                                </label>
                                <label for="mt-opt-subs" class="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                                    <input id="mt-opt-subs" type="checkbox" class="rounded border-slate-600 text-indigo-500">
                                    <span>Subtitles (en/id)</span>
                                </label>
                            </div>
                        </div>

                        <div class="space-y-2.5">
                            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-950/90 border border-slate-800 rounded-xl p-3">
                                <div class="min-w-0 flex-1">
                                    <span class="block text-[10px] font-mono uppercase tracking-wider text-indigo-400 mb-1">yt-dlp Command</span>
                                    <pre id="mt-cmd-ytdlp" class="font-mono text-xs text-emerald-300 whitespace-pre-wrap break-all select-all m-0"></pre>
                                </div>
                                <button type="button" id="mt-copy-ytdlp"
                                    class="px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shrink-0 inline-flex items-center gap-1.5">
                                    <i class="ph-bold ph-copy" aria-hidden="true"></i> Copy yt-dlp
                                </button>
                            </div>

                            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-950/60 border border-slate-800 rounded-xl p-3">
                                <div class="min-w-0 flex-1">
                                    <span class="block text-[10px] font-mono uppercase tracking-wider text-pink-400 mb-1">Local Python CLI (media-dl)</span>
                                    <pre id="mt-cmd-local" class="font-mono text-xs text-slate-200 whitespace-pre-wrap break-all select-all m-0"></pre>
                                </div>
                                <button type="button" id="mt-copy-local"
                                    class="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 shrink-0 inline-flex items-center gap-1.5">
                                    <i class="ph-bold ph-copy" aria-hidden="true"></i> Copy CLI
                                </button>
                            </div>
                        </div>
                    </div>
                </details>
            </div>
        `;

        const urlInput = document.getElementById('mt-url-input');
        const parsedIdEl = document.getElementById('mt-parsed-id');
        const copyWatchBtn = document.getElementById('mt-copy-watch');
        const dlButtons = [
            document.getElementById('mt-dl-mp4'),
            document.getElementById('mt-dl-mp3'),
            document.getElementById('mt-dl-m4a')
        ];
        const modeSelect = document.getElementById('mt-mode-select');
        const qualitySelect = document.getElementById('mt-quality-select');
        const optNoPlaylist = document.getElementById('mt-opt-noplaylist');
        const optMeta = document.getElementById('mt-opt-meta');
        const optSubs = document.getElementById('mt-opt-subs');
        const cmdYtDlpEl = document.getElementById('mt-cmd-ytdlp');
        const cmdLocalEl = document.getElementById('mt-cmd-local');
        const thumbsGrid = document.getElementById('mt-thumbs-grid');
        const statusMsg = document.getElementById('mt-status-msg');
        const feedbackEl = document.getElementById('mt-dl-feedback');
        let activeDownload = false;
        let lastFmt = 'mp4';
        let activeBlobUrl = '';

        function clearFeedback() {
            if (!feedbackEl) return;
            feedbackEl.className = 'hidden rounded-xl p-3.5 text-xs border';
            feedbackEl.innerHTML = '';
        }

        function triggerSaveUrl(hrefUrl, filename) {
            const a = document.createElement('a');
            a.href = hrefUrl;
            if (filename) a.download = filename;
            a.style.display = 'none';
            document.body.appendChild(a);
            a.click();
            a.remove();
        }

        async function copyCmd(text, label) {
            if (!text) return;
            try {
                await navigator.clipboard.writeText(text);
                statusMsg.textContent = `Copied ${label} to clipboard.`;
            } catch (e) {
                statusMsg.textContent = `Select the ${label} text manually to copy.`;
            }
        }

        function refresh() {
            const vid = parseYouTubeId(state.input);
            parsedIdEl.textContent = vid || (state.input.trim() ? 'Invalid URL/ID' : '—');
            parsedIdEl.className = vid
                ? 'font-mono text-xs sm:text-sm font-bold text-emerald-700'
                : 'font-mono text-xs sm:text-sm font-bold text-gray-500';
            copyWatchBtn.disabled = !vid;

            dlButtons.forEach(btn => {
                if (!btn) return;
                const isDisabled = !vid || activeDownload;
                btn.disabled = isDisabled;
                btn.setAttribute('aria-disabled', String(isDisabled));
            });

            const built = buildMediaCommands(vid, state.mode, state.quality, {
                noPlaylist: state.noPlaylist,
                embedMeta: state.embedMeta,
                subs: state.subs
            });
            cmdYtDlpEl.textContent = built.ytDlpCmd;
            cmdLocalEl.textContent = built.localCmd;

            if (!vid) {
                clearFeedback();
                thumbsGrid.innerHTML = `
                    <div class="md:col-span-2 p-8 rounded-xl border border-dashed border-gray-300 text-center text-xs text-gray-500">
                        Paste a valid YouTube, youtu.be, or Shorts URL above — or click <strong>Load Example</strong> — to enable Download buttons and extract thumbnails.
                    </div>
                `;
                return;
            }

            const variants = [
                { key: 'hqdefault', label: 'High Quality (480×360)', file: 'hqdefault.jpg' },
                { key: 'mqdefault', label: 'Medium Quality (320×180)', file: 'mqdefault.jpg' }
            ];
            const hdLinks = [
                { label: 'MaxRes (1280×720)', file: 'maxresdefault.jpg' },
                { label: 'SD (640×480)', file: 'sddefault.jpg' },
                { label: 'Shorts Poster (oar2)', file: 'oar2.jpg' }
            ];

            thumbsGrid.innerHTML = variants.map(v => {
                const imgUrl = `https://i.ytimg.com/vi/${vid}/${v.file}`;
                return `
                    <div class="rounded-xl border border-gray-200 overflow-hidden bg-gray-50 flex flex-col">
                        <div class="aspect-video bg-slate-900/5 flex items-center justify-center overflow-hidden">
                            <img src="${imgUrl}" alt="${escapeHtml(v.label)} for ${vid}" loading="lazy" decoding="async"
                                data-thumb-img="${v.key}" class="w-full h-full object-contain">
                        </div>
                        <div class="p-3 bg-white border-t border-gray-200 flex items-center justify-between gap-2">
                            <span class="text-xs font-semibold text-gray-700">${escapeHtml(v.label)}</span>
                            <div class="flex items-center gap-1.5">
                                <button type="button" data-copy-thumb="${imgUrl}"
                                    class="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-gray-100 hover:bg-indigo-50 text-gray-700 hover:text-indigo-700">
                                    Copy URL
                                </button>
                                <a href="${imgUrl}" target="_blank" rel="noopener noreferrer"
                                    class="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-indigo-50 text-indigo-700 hover:bg-indigo-100 inline-flex items-center gap-1">
                                    Open <i class="ph-bold ph-arrow-up-right" aria-hidden="true"></i>
                                </a>
                            </div>
                        </div>
                    </div>
                `;
            }).join('') + `
                <div class="md:col-span-2 p-3 rounded-xl bg-gray-50 border border-gray-200/80 flex flex-wrap items-center justify-between gap-2">
                    <span class="text-xs font-semibold text-gray-600">Optional HD Thumbnail Links (video-dependent):</span>
                    <div class="flex flex-wrap items-center gap-2">
                        ${hdLinks.map(h => {
                            const hUrl = `https://i.ytimg.com/vi/${vid}/${h.file}`;
                            return `
                                <span class="inline-flex items-center gap-1 bg-white border border-gray-200 rounded-lg px-2 py-1">
                                    <a href="${hUrl}" target="_blank" rel="noopener noreferrer" class="text-[11px] font-semibold text-indigo-700 hover:underline">${escapeHtml(h.label)}</a>
                                    <button type="button" data-copy-thumb="${hUrl}" class="text-[10px] font-semibold text-gray-500 hover:text-indigo-700 px-1" aria-label="Copy ${escapeHtml(h.label)} URL">Copy</button>
                                </span>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;

            thumbsGrid.querySelectorAll('img[data-thumb-img]').forEach(img => {
                img.addEventListener('error', () => {
                    const wrap = img.parentElement;
                    if (!wrap) return;
                    wrap.innerHTML = '<span class="text-xs text-gray-400">Variant unavailable for this video</span>';
                }, { once: true });
            });
            thumbsGrid.querySelectorAll('[data-copy-thumb]').forEach(btn => {
                btn.addEventListener('click', () => copyCmd(btn.dataset.copyThumb, 'thumbnail URL'));
            });
        }

        async function showOfflineHelp(fmt, errMsg) {
            if (!feedbackEl) return;
            let lnaState = '';
            try {
                if (navigator.permissions && navigator.permissions.query) {
                    const perm = await navigator.permissions.query({ name: 'local-network-access' });
                    lnaState = perm && perm.state ? perm.state : '';
                }
            } catch (e) { /* unsupported permission name in older browsers */ }

            const built = buildMediaCommands(parseYouTubeId(state.input), fmt === 'mp3' || fmt === 'm4a' ? fmt : 'mp4-best', state.quality, {
                noPlaylist: true,
                embedMeta: false,
                subs: false
            });
            const headline = lnaState === 'denied'
                ? 'Browser blocked Local Network Access to 127.0.0.1:8765'
                : 'Local engine (127.0.0.1:8765) is not active or browser permission was declined';
            const detail = lnaState === 'denied'
                ? 'Click the site-settings icon to the left of the address bar, change "Local network access" to Allow, then click Retry right here without leaving this page.'
                : 'Static GitHub Pages cannot bypass YouTube CORS/cipher locks directly in browser JS. Open your Desktop shortcut <code class="px-1 py-0.5 bg-white/80 rounded border border-amber-200">YouTube Media Downloader</code> (<code class="px-1 py-0.5 bg-white/80 rounded border border-amber-200">launch-app.vbs</code>) for a standalone zero-terminal window, or run <code class="px-1 py-0.5 bg-white/80 rounded border border-amber-200">dl-bg.vbs</code> then retry.';

            feedbackEl.className = 'rounded-xl p-4 text-xs border bg-amber-50 border-amber-200 text-amber-950 space-y-2.5';
            feedbackEl.innerHTML = `
                <div class="font-bold flex items-center gap-1.5 text-amber-900">
                    <i class="ph-bold ph-warning-circle text-base" aria-hidden="true"></i>
                    ${escapeHtml(headline)}
                </div>
                <p class="leading-relaxed text-amber-900/90">${detail}</p>
                <div class="flex flex-wrap items-center gap-2 pt-0.5">
                    <a id="mt-direct-fallback" href="${escapeHtml(`${LOCAL_DL_ORIGIN}/api/direct?url=${encodeURIComponent(built.watchUrl)}&format=${encodeURIComponent(fmt)}&quality=${encodeURIComponent(fmt === 'mp4' ? state.quality : 'best')}`)}"
                        class="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-sm transition-colors inline-flex items-center gap-1.5">
                        <i class="ph-bold ph-download" aria-hidden="true"></i> Direct Save ${escapeHtml(fmt.toUpperCase())} (Same Page)
                    </a>
                    <button type="button" id="mt-retry-dl"
                        class="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold transition-colors inline-flex items-center gap-1.5">
                        <i class="ph-bold ph-arrow-counter-clockwise" aria-hidden="true"></i> Retry Fetch
                    </button>
                    <button type="button" id="mt-offline-copy"
                        class="px-3 py-2 rounded-lg bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 font-semibold transition-colors inline-flex items-center gap-1.5">
                        <i class="ph-bold ph-copy" aria-hidden="true"></i> Copy yt-dlp Command
                    </button>
                </div>
                ${errMsg ? `<div class="text-[11px] font-mono text-amber-800/80">${escapeHtml(errMsg)}</div>` : ''}
            `;
            document.getElementById('mt-retry-dl')?.addEventListener('click', () => startInPageDownload(lastFmt));
            document.getElementById('mt-offline-copy')?.addEventListener('click', () => copyCmd(built.ytDlpCmd, 'yt-dlp command'));
        }

        function showReadyFeedback(filename, sizeKb, saveHref, isBlob) {
            if (!feedbackEl) return;
            feedbackEl.className = 'rounded-xl p-3.5 text-xs border bg-emerald-50 border-emerald-200 text-emerald-950 flex flex-wrap items-center justify-between gap-2';
            feedbackEl.innerHTML = `
                <div class="font-semibold flex items-center gap-2 min-w-0">
                    <i class="ph-bold ph-check-circle text-emerald-600 text-base shrink-0" aria-hidden="true"></i>
                    <span class="truncate">Saved cleanly: <strong id="mt-saved-name"></strong> (${escapeHtml(String(sizeKb))} KB)</span>
                </div>
                <button type="button" id="mt-save-again-btn"
                    class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold shrink-0 inline-flex items-center gap-1.5">
                    <i class="ph-bold ph-download" aria-hidden="true"></i> Save Again
                </button>
            `;
            const nameEl = document.getElementById('mt-saved-name');
            if (nameEl) nameEl.textContent = filename;
            document.getElementById('mt-save-again-btn')?.addEventListener('click', () => {
                triggerSaveUrl(saveHref, filename);
            });
            feedbackEl.dataset.blobMode = isBlob ? '1' : '0';
        }

        async function startInPageDownload(fmt) {
            const vid = parseYouTubeId(state.input);
            if (!vid) {
                statusMsg.textContent = 'Paste a YouTube / Shorts URL first, or click "Load Example".';
                urlInput.focus();
                return;
            }
            if (activeDownload) return;
            lastFmt = fmt;
            activeDownload = true;
            refresh();
            clearFeedback();
            statusMsg.textContent = `Connecting directly to local engine (${LOCAL_DL_ORIGIN}) for ${fmt.toUpperCase()}...`;

            const canonicalUrl = `https://www.youtube.com/watch?v=${vid}`;
            try {
                const ac = new AbortController();
                const connectTimer = setTimeout(() => ac.abort(), 7000);
                let createRes;
                try {
                    createRes = await fetch(`${LOCAL_DL_ORIGIN}/api/jobs`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            url: canonicalUrl,
                            format: fmt,
                            quality: fmt === 'mp4' ? state.quality : 'best'
                        }),
                        signal: ac.signal
                    });
                } finally {
                    clearTimeout(connectTimer);
                }

                const created = await createRes.json().catch(() => ({}));
                if (!createRes.ok || !created.jobId) {
                    throw new Error(created.error || `Local engine returned HTTP ${createRes.status}`);
                }

                statusMsg.textContent = `Downloading & processing ${fmt.toUpperCase()} via yt-dlp + ffmpeg (staying on this page)...`;
                const jobUrl = `${LOCAL_DL_ORIGIN}/api/jobs/${encodeURIComponent(created.jobId)}`;
                let doneState = null;
                for (let attempt = 0; attempt < 900; attempt++) {
                    await new Promise(r => setTimeout(r, 550));
                    const pollRes = await fetch(jobUrl, { cache: 'no-store' });
                    const st = await pollRes.json();
                    if (st.status === 'done') {
                        doneState = st;
                        break;
                    }
                    if (st.status === 'error') {
                        throw new Error(st.error || 'yt-dlp failed to process video.');
                    }
                }
                if (!doneState) throw new Error('Timed out waiting for local download.');

                const fileEndpoint = `${LOCAL_DL_ORIGIN}/api/files/${encodeURIComponent(created.jobId)}`;
                const filename = doneState.filename || `video.${fmt}`;
                const sizeKb = doneState.sizeKb || 0;

                if (activeBlobUrl) {
                    URL.revokeObjectURL(activeBlobUrl);
                    activeBlobUrl = '';
                }

                if (sizeKb <= 262144) {
                    const fileRes = await fetch(fileEndpoint, { cache: 'no-store' });
                    if (!fileRes.ok) throw new Error(`Failed reading file from local engine (HTTP ${fileRes.status})`);
                    const blob = await fileRes.blob();
                    activeBlobUrl = URL.createObjectURL(blob);
                    triggerSaveUrl(activeBlobUrl, filename);
                    showReadyFeedback(filename, sizeKb, activeBlobUrl, true);
                } else {
                    triggerSaveUrl(fileEndpoint, filename);
                    showReadyFeedback(filename, sizeKb, fileEndpoint, false);
                }
                statusMsg.textContent = `Download complete (${fmt.toUpperCase()}) — saved right from this page.`;
            } catch (err) {
                const msg = err && err.name === 'AbortError'
                    ? 'Timed out connecting to 127.0.0.1:8765'
                    : (err && err.message ? err.message : 'Unable to reach 127.0.0.1:8765');
                if (/Failed to fetch|NetworkError|Timed out|Load failed/i.test(msg)) {
                    statusMsg.textContent = 'Local engine unreachable — see setup / permission instructions below.';
                    await showOfflineHelp(fmt, msg);
                } else {
                    statusMsg.textContent = `Error: ${msg}`;
                    if (feedbackEl) {
                        feedbackEl.className = 'rounded-xl p-3.5 text-xs border bg-rose-50 border-rose-200 text-rose-900 font-medium';
                        feedbackEl.textContent = msg;
                    }
                }
            } finally {
                activeDownload = false;
                refresh();
            }
        }

        dlButtons.forEach(btn => {
            btn?.addEventListener('click', () => startInPageDownload(btn.dataset.dlFmt));
        });

        urlInput.addEventListener('input', (e) => { state.input = e.target.value; refresh(); });
        modeSelect.addEventListener('change', (e) => { state.mode = e.target.value; refresh(); });
        qualitySelect.addEventListener('change', (e) => { state.quality = e.target.value; refresh(); });
        optNoPlaylist.addEventListener('change', (e) => { state.noPlaylist = e.target.checked; refresh(); });
        optMeta.addEventListener('change', (e) => { state.embedMeta = e.target.checked; refresh(); });
        optSubs.addEventListener('change', (e) => { state.subs = e.target.checked; refresh(); });

        document.getElementById('mt-sample-btn')?.addEventListener('click', () => {
            state.input = 'https://youtu.be/jNQXAC9IVRw?si=0xYN3qudRUCKjzNW';
            urlInput.value = state.input;
            refresh();
            statusMsg.textContent = 'Loaded example video (jNQXAC9IVRw) — click Download MP4, MP3, or M4A above.';
        });
        document.getElementById('mt-clear-btn')?.addEventListener('click', () => {
            state.input = '';
            urlInput.value = '';
            statusMsg.textContent = '';
            refresh();
        });
        copyWatchBtn.addEventListener('click', () => {
            const vid = parseYouTubeId(state.input);
            if (vid) copyCmd(`https://www.youtube.com/watch?v=${vid}`, 'canonical YouTube URL');
        });
        document.getElementById('mt-copy-ytdlp')?.addEventListener('click', () => copyCmd(cmdYtDlpEl.textContent, 'yt-dlp command'));
        document.getElementById('mt-copy-local')?.addEventListener('click', () => copyCmd(cmdLocalEl.textContent, 'local media-dl command'));

        refresh();
    }

    function initCvGenerator(workspaceEl) {
        if (!workspaceEl || workspaceEl.dataset.mounted === '1') return;
        workspaceEl.dataset.mounted = '1';

        let draft = loadDraft();
        let mobilePane = 'editor';

        workspaceEl.innerHTML = `
            <!-- Toolbar -->
            <div class="px-4 sm:px-6 py-4 border-b border-gray-200 bg-gray-50/80 flex flex-wrap items-center justify-between gap-3">
                <div class="flex items-center gap-2 text-xs text-gray-600 font-medium">
                    <i class="ph-bold ph-shield-check text-emerald-600 text-base" aria-hidden="true"></i>
                    <span>Runs 100% locally in your browser · No personal defaults</span>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    <button type="button" id="cv-load-sample"
                        class="px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition-colors inline-flex items-center gap-1.5">
                        <i class="ph-bold ph-sparkle" aria-hidden="true"></i> Load Sample (Dummy)
                    </button>
                    <button type="button" id="cv-reset-btn"
                        class="px-3 py-1.5 text-xs font-semibold rounded-lg bg-white text-gray-700 border border-gray-200 hover:bg-gray-100 transition-colors inline-flex items-center gap-1.5">
                        <i class="ph-bold ph-arrow-counter-clockwise" aria-hidden="true"></i> Reset
                    </button>
                    <button type="button" id="cv-import-btn"
                        class="px-3 py-1.5 text-xs font-semibold rounded-lg bg-white text-gray-700 border border-gray-200 hover:bg-gray-100 transition-colors inline-flex items-center gap-1.5">
                        <i class="ph-bold ph-upload-simple" aria-hidden="true"></i> Import JSON
                    </button>
                    <input id="cv-import-input" type="file" accept="application/json,.json" class="hidden" aria-label="Import CV JSON file">
                    <button type="button" id="cv-export-json"
                        class="px-3 py-1.5 text-xs font-semibold rounded-lg bg-white text-gray-700 border border-gray-200 hover:bg-gray-100 transition-colors inline-flex items-center gap-1.5">
                        <i class="ph-bold ph-download" aria-hidden="true"></i> Export JSON
                    </button>
                    <button type="button" id="cv-print-btn"
                        class="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white shadow-sm hover:bg-indigo-700 transition-colors inline-flex items-center gap-1.5">
                        <i class="ph-bold ph-printer" aria-hidden="true"></i> Export PDF / Print
                    </button>
                </div>
            </div>

            <div id="cv-status-bar" role="status" aria-live="polite" class="hidden px-6 py-2 text-xs font-medium bg-indigo-50 text-indigo-700 border-b border-indigo-100"></div>

            <!-- Mobile/Tablet Editor vs Preview Toggle -->
            <div class="xl:hidden px-4 pt-3 pb-2 border-b border-gray-100 flex gap-2 bg-white">
                <button type="button" id="cv-tab-editor"
                    class="flex-1 py-2 text-xs font-semibold rounded-lg bg-indigo-600 text-white">
                    Edit Content
                </button>
                <button type="button" id="cv-tab-preview"
                    class="flex-1 py-2 text-xs font-semibold rounded-lg bg-gray-100 text-gray-700">
                    Live A4 Preview
                </button>
            </div>

            <div class="grid grid-cols-1 xl:grid-cols-12">
                <!-- Left Editor Pane -->
                <div id="cv-editor-pane" class="xl:block xl:col-span-6 p-4 sm:p-6 space-y-6 border-b xl:border-b-0 xl:border-r border-gray-200 bg-white">
                    <div class="p-4 rounded-xl bg-gray-50 border border-gray-200/80 grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                            <label for="cv-template-select" class="block text-xs font-semibold text-gray-600 mb-1">Template</label>
                            <select id="cv-template-select" class="w-full px-3 py-2 text-sm bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400">
                                <option value="modern">Modern ATS</option>
                                <option value="classic">Classic Executive</option>
                                <option value="mono">Minimal Mono</option>
                            </select>
                        </div>
                        <div>
                            <label for="cv-density-select" class="block text-xs font-semibold text-gray-600 mb-1">Spacing</label>
                            <select id="cv-density-select" class="w-full px-3 py-2 text-sm bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400">
                                <option value="standard">Standard</option>
                                <option value="compact">Compact (1-Page)</option>
                            </select>
                        </div>
                        <div>
                            <span class="block text-xs font-semibold text-gray-600 mb-1">Accent Color</span>
                            <div id="cv-accent-group" class="flex items-center gap-2 pt-1.5" role="group" aria-label="Resume accent color">
                                ${ACCENT_PRESETS.map(c => `
                                    <button type="button" data-accent="${c.hex}" aria-label="${c.label} accent"
                                        class="cv-accent-swatch w-7 h-7 rounded-full border-2 transition-transform hover:scale-110"
                                        style="background-color: ${c.hex};"></button>
                                `).join('')}
                            </div>
                        </div>
                    </div>

                    <fieldset class="space-y-3">
                        <legend class="text-sm font-bold text-gray-900 flex items-center gap-2 mb-2">
                            <i class="ph-bold ph-user text-indigo-600" aria-hidden="true"></i> Header & Contact
                        </legend>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3" id="cv-basics-fields"></div>
                    </fieldset>

                    <div>
                        <label for="cv-summary-input" class="block text-sm font-bold text-gray-900 mb-2">Professional Summary</label>
                        <textarea id="cv-summary-input" rows="3" placeholder="2-3 concise lines highlighting focus areas, stack, and measurable impact..."
                            class="w-full px-3 py-2 text-sm bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 text-gray-800"></textarea>
                    </div>

                    <div>
                        <div class="flex items-center justify-between mb-2">
                            <h4 class="text-sm font-bold text-gray-900 flex items-center gap-2">
                                <i class="ph-bold ph-briefcase text-indigo-600" aria-hidden="true"></i> Experience
                            </h4>
                            <button type="button" id="cv-add-exp"
                                class="px-2.5 py-1 text-xs font-semibold rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 inline-flex items-center gap-1">
                                <i class="ph-bold ph-plus" aria-hidden="true"></i> Add Role
                            </button>
                        </div>
                        <div id="cv-exp-list" class="space-y-3"></div>
                    </div>

                    <div>
                        <div class="flex items-center justify-between mb-2">
                            <h4 class="text-sm font-bold text-gray-900 flex items-center gap-2">
                                <i class="ph-bold ph-rocket-launch text-indigo-600" aria-hidden="true"></i> Projects
                            </h4>
                            <button type="button" id="cv-add-proj"
                                class="px-2.5 py-1 text-xs font-semibold rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 inline-flex items-center gap-1">
                                <i class="ph-bold ph-plus" aria-hidden="true"></i> Add Project
                            </button>
                        </div>
                        <div id="cv-proj-list" class="space-y-3"></div>
                    </div>

                    <div>
                        <div class="flex items-center justify-between mb-2">
                            <h4 class="text-sm font-bold text-gray-900 flex items-center gap-2">
                                <i class="ph-bold ph-graduation-cap text-indigo-600" aria-hidden="true"></i> Education
                            </h4>
                            <button type="button" id="cv-add-edu"
                                class="px-2.5 py-1 text-xs font-semibold rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 inline-flex items-center gap-1">
                                <i class="ph-bold ph-plus" aria-hidden="true"></i> Add Education
                            </button>
                        </div>
                        <div id="cv-edu-list" class="space-y-3"></div>
                    </div>

                    <div class="space-y-3">
                        <h4 class="text-sm font-bold text-gray-900 flex items-center gap-2">
                            <i class="ph-bold ph-code text-indigo-600" aria-hidden="true"></i> Skills & Certifications
                        </h4>
                        <div class="grid grid-cols-1 gap-3" id="cv-skills-fields"></div>
                        <div>
                            <label for="cv-certs-input" class="block text-xs font-semibold text-gray-600 mb-1">Certifications (one per line)</label>
                            <textarea id="cv-certs-input" rows="2" placeholder="e.g. Certified Kubernetes Security Specialist — 2025"
                                class="w-full px-3 py-2 text-sm bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 text-gray-800"></textarea>
                        </div>
                    </div>
                </div>

                <!-- Right Live A4 Preview Pane -->
                <div id="cv-preview-pane" class="hidden xl:block xl:col-span-6 p-4 sm:p-6 bg-slate-100/90 overflow-x-auto">
                    <div class="flex items-center justify-between mb-3 text-xs text-gray-500">
                        <span class="font-semibold uppercase tracking-wider">Live A4 Preview</span>
                        <span>Selectable text · Ready for PDF</span>
                    </div>
                    <article id="cv-preview-sheet" class="cv-paper cv-theme-modern" aria-label="Generated CV Preview"></article>
                </div>
            </div>
        `;

        const statusBar = document.getElementById('cv-status-bar');
        const previewSheet = document.getElementById('cv-preview-sheet');
        const editorPane = document.getElementById('cv-editor-pane');
        const previewPane = document.getElementById('cv-preview-pane');
        const tabEditorBtn = document.getElementById('cv-tab-editor');
        const tabPreviewBtn = document.getElementById('cv-tab-preview');
        const tplSelect = document.getElementById('cv-template-select');
        const denSelect = document.getElementById('cv-density-select');
        const summaryInput = document.getElementById('cv-summary-input');
        const certsInput = document.getElementById('cv-certs-input');

        let statusTimer = 0;
        function announceStatus(msg) {
            if (!statusBar) return;
            clearTimeout(statusTimer);
            statusBar.textContent = msg;
            statusBar.classList.remove('hidden');
            statusTimer = setTimeout(() => {
                statusBar.classList.add('hidden');
                statusBar.textContent = '';
            }, 4000);
        }

        function syncPreview() {
            if (!previewSheet) return;
            previewSheet.className = `cv-paper cv-theme-${draft.template}${draft.density === 'compact' ? ' cv-compact' : ''}`;
            previewSheet.style.setProperty('--cv-accent', draft.accent);
            previewSheet.innerHTML = renderPreviewHtml(draft);
            saveDraft(draft);
        }

        function syncAccentButtons() {
            workspaceEl.querySelectorAll('.cv-accent-swatch').forEach(btn => {
                const active = btn.dataset.accent.toLowerCase() === draft.accent.toLowerCase();
                btn.classList.toggle('border-gray-900', active);
                btn.classList.toggle('ring-2', active);
                btn.classList.toggle('ring-indigo-300', active);
                btn.classList.toggle('border-white', !active);
                btn.setAttribute('aria-pressed', String(active));
            });
        }

        function renderBasicsAndSkillsFields() {
            const basicsWrap = document.getElementById('cv-basics-fields');
            if (basicsWrap) {
                const b = draft.basics;
                basicsWrap.innerHTML = [
                    buildInputField('cv-f-name', 'Full Name', b.fullName, 'e.g. Alex Rivera', 'data-basic="fullName"'),
                    buildInputField('cv-f-role', 'Target Role / Title', b.role, 'e.g. AI / Cloud Engineer', 'data-basic="role"'),
                    buildInputField('cv-f-email', 'Email', b.email, 'name@example.com', 'data-basic="email"'),
                    buildInputField('cv-f-phone', 'Phone (optional)', b.phone, '+1 555-014-8920', 'data-basic="phone"'),
                    buildInputField('cv-f-loc', 'Location', b.location, 'City, Country', 'data-basic="location"'),
                    buildInputField('cv-f-web', 'GitHub / Website', b.website, 'github.com/username', 'data-basic="website"'),
                    buildInputField('cv-f-li', 'LinkedIn', b.linkedin, 'linkedin.com/in/username', 'data-basic="linkedin"')
                ].join('');
                basicsWrap.querySelectorAll('[data-basic]').forEach(inp => {
                    inp.addEventListener('input', (e) => {
                        draft.basics[e.target.dataset.basic] = e.target.value;
                        syncPreview();
                    });
                });
            }

            const skillsWrap = document.getElementById('cv-skills-fields');
            if (skillsWrap) {
                const s = draft.skills;
                skillsWrap.innerHTML = [
                    buildInputField('cv-s-lang', 'Languages', s.languages, 'Python, TypeScript, Go, SQL', 'data-skill="languages"'),
                    buildInputField('cv-s-fw', 'Frameworks & AI', s.frameworks, 'PyTorch, FastAPI, React', 'data-skill="frameworks"'),
                    buildInputField('cv-s-cloud', 'Cloud, DevOps & Security', s.cloud, 'Docker, Kubernetes, GCP, Terraform', 'data-skill="cloud"')
                ].join('');
                skillsWrap.querySelectorAll('[data-skill]').forEach(inp => {
                    inp.addEventListener('input', (e) => {
                        draft.skills[e.target.dataset.skill] = e.target.value;
                        syncPreview();
                    });
                });
            }
        }

        function renderRepeaters() {
            const expWrap = document.getElementById('cv-exp-list');
            if (expWrap) {
                expWrap.innerHTML = draft.experience.length ? draft.experience.map((item, idx) => `
                    <div class="p-3.5 rounded-xl border border-gray-200 bg-gray-50/70 space-y-2.5" data-exp-idx="${idx}">
                        <div class="flex items-center justify-between">
                            <span class="text-xs font-bold text-gray-500">Role #${idx + 1}</span>
                            <button type="button" data-del-exp="${idx}" aria-label="Remove role ${idx + 1}"
                                class="p-1 text-gray-400 hover:text-red-600 rounded transition-colors">
                                <i class="ph-bold ph-trash text-sm" aria-hidden="true"></i>
                            </button>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            ${buildInputField(`cv-exp-role-${idx}`, 'Role Title', item.role, 'ML Engineer', `data-exp-field="role"`)}
                            ${buildInputField(`cv-exp-co-${idx}`, 'Company', item.company, 'Company Name', `data-exp-field="company"`)}
                            ${buildInputField(`cv-exp-per-${idx}`, 'Period', item.period, 'Jan 2024 - Present', `data-exp-field="period"`)}
                            ${buildInputField(`cv-exp-loc-${idx}`, 'Location', item.location, 'Remote', `data-exp-field="location"`)}
                        </div>
                        <div>
                            <label for="cv-exp-bul-${idx}" class="block text-xs font-semibold text-gray-600 mb-1">Key Achievements (one bullet per line)</label>
                            <textarea id="cv-exp-bul-${idx}" rows="3" data-exp-field="bullets" placeholder="Cut inference latency by 40%..."
                                class="w-full px-3 py-2 text-xs bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400">${escapeHtml(item.bullets)}</textarea>
                        </div>
                    </div>
                `).join('') : '<p class="text-xs text-gray-400 italic">No experience added yet.</p>';

                expWrap.querySelectorAll('[data-exp-idx]').forEach(box => {
                    const idx = Number(box.dataset.expIdx);
                    box.querySelectorAll('[data-exp-field]').forEach(el => {
                        el.addEventListener('input', (e) => {
                            draft.experience[idx][e.target.dataset.expField] = e.target.value;
                            syncPreview();
                        });
                    });
                });
                expWrap.querySelectorAll('[data-del-exp]').forEach(btn => {
                    btn.addEventListener('click', (e) => {
                        draft.experience.splice(Number(e.currentTarget.dataset.delExp), 1);
                        renderRepeaters();
                        syncPreview();
                    });
                });
            }

            const projWrap = document.getElementById('cv-proj-list');
            if (projWrap) {
                projWrap.innerHTML = draft.projects.length ? draft.projects.map((item, idx) => `
                    <div class="p-3.5 rounded-xl border border-gray-200 bg-gray-50/70 space-y-2.5" data-proj-idx="${idx}">
                        <div class="flex items-center justify-between">
                            <span class="text-xs font-bold text-gray-500">Project #${idx + 1}</span>
                            <button type="button" data-del-proj="${idx}" aria-label="Remove project ${idx + 1}"
                                class="p-1 text-gray-400 hover:text-red-600 rounded transition-colors">
                                <i class="ph-bold ph-trash text-sm" aria-hidden="true"></i>
                            </button>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            ${buildInputField(`cv-pr-name-${idx}`, 'Project Name', item.name, 'Guardrail Gateway', `data-proj-field="name"`)}
                            ${buildInputField(`cv-pr-stk-${idx}`, 'Tech Stack', item.stack, 'Python, Docker, Redis', `data-proj-field="stack"`)}
                        </div>
                        <div>
                            <label for="cv-pr-imp-${idx}" class="block text-xs font-semibold text-gray-600 mb-1">Summary / Impact</label>
                            <textarea id="cv-pr-imp-${idx}" rows="2" data-proj-field="impact" placeholder="What it solved and measurable outcome..."
                                class="w-full px-3 py-2 text-xs bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400">${escapeHtml(item.impact)}</textarea>
                        </div>
                    </div>
                `).join('') : '<p class="text-xs text-gray-400 italic">No projects added yet.</p>';

                projWrap.querySelectorAll('[data-proj-idx]').forEach(box => {
                    const idx = Number(box.dataset.projIdx);
                    box.querySelectorAll('[data-proj-field]').forEach(el => {
                        el.addEventListener('input', (e) => {
                            draft.projects[idx][e.target.dataset.projField] = e.target.value;
                            syncPreview();
                        });
                    });
                });
                projWrap.querySelectorAll('[data-del-proj]').forEach(btn => {
                    btn.addEventListener('click', (e) => {
                        draft.projects.splice(Number(e.currentTarget.dataset.delProj), 1);
                        renderRepeaters();
                        syncPreview();
                    });
                });
            }

            const eduWrap = document.getElementById('cv-edu-list');
            if (eduWrap) {
                eduWrap.innerHTML = draft.education.length ? draft.education.map((item, idx) => `
                    <div class="p-3.5 rounded-xl border border-gray-200 bg-gray-50/70 space-y-2.5" data-edu-idx="${idx}">
                        <div class="flex items-center justify-between">
                            <span class="text-xs font-bold text-gray-500">Education #${idx + 1}</span>
                            <button type="button" data-del-edu="${idx}" aria-label="Remove education ${idx + 1}"
                                class="p-1 text-gray-400 hover:text-red-600 rounded transition-colors">
                                <i class="ph-bold ph-trash text-sm" aria-hidden="true"></i>
                            </button>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            ${buildInputField(`cv-ed-deg-${idx}`, 'Degree / Program', item.degree, 'B.S. Computer Science', `data-edu-field="degree"`)}
                            ${buildInputField(`cv-ed-inst-${idx}`, 'Institution', item.institution, 'University Name', `data-edu-field="institution"`)}
                            ${buildInputField(`cv-ed-per-${idx}`, 'Period', item.period, '2020 - 2024', `data-edu-field="period"`)}
                            ${buildInputField(`cv-ed-det-${idx}`, 'Focus / Notes', item.details, 'GPA / Research focus', `data-edu-field="details"`)}
                        </div>
                    </div>
                `).join('') : '<p class="text-xs text-gray-400 italic">No education added yet.</p>';

                eduWrap.querySelectorAll('[data-edu-idx]').forEach(box => {
                    const idx = Number(box.dataset.eduIdx);
                    box.querySelectorAll('[data-edu-field]').forEach(el => {
                        el.addEventListener('input', (e) => {
                            draft.education[idx][e.target.dataset.eduField] = e.target.value;
                            syncPreview();
                        });
                    });
                });
                eduWrap.querySelectorAll('[data-del-edu]').forEach(btn => {
                    btn.addEventListener('click', (e) => {
                        draft.education.splice(Number(e.currentTarget.dataset.delEdu), 1);
                        renderRepeaters();
                        syncPreview();
                    });
                });
            }
        }

        function hydrateAllFormControls() {
            tplSelect.value = draft.template;
            denSelect.value = draft.density;
            summaryInput.value = draft.summary;
            certsInput.value = draft.certifications;
            syncAccentButtons();
            renderBasicsAndSkillsFields();
            renderRepeaters();
            syncPreview();
        }

        function setMobilePane(pane) {
            mobilePane = pane;
            if (!editorPane || !previewPane || !tabEditorBtn || !tabPreviewBtn) return;
            const showEditor = pane === 'editor';
            editorPane.classList.toggle('hidden', !showEditor);
            previewPane.classList.toggle('hidden', showEditor);
            tabEditorBtn.className = showEditor
                ? 'flex-1 py-2 text-xs font-semibold rounded-lg bg-indigo-600 text-white'
                : 'flex-1 py-2 text-xs font-semibold rounded-lg bg-gray-100 text-gray-700';
            tabPreviewBtn.className = !showEditor
                ? 'flex-1 py-2 text-xs font-semibold rounded-lg bg-indigo-600 text-white'
                : 'flex-1 py-2 text-xs font-semibold rounded-lg bg-gray-100 text-gray-700';
        }

        tabEditorBtn?.addEventListener('click', () => setMobilePane('editor'));
        tabPreviewBtn?.addEventListener('click', () => setMobilePane('preview'));

        tplSelect.addEventListener('change', (e) => { draft.template = e.target.value; syncPreview(); });
        denSelect.addEventListener('change', (e) => { draft.density = e.target.value; syncPreview(); });
        summaryInput.addEventListener('input', (e) => { draft.summary = e.target.value; syncPreview(); });
        certsInput.addEventListener('input', (e) => { draft.certifications = e.target.value; syncPreview(); });

        workspaceEl.querySelectorAll('.cv-accent-swatch').forEach(btn => {
            btn.addEventListener('click', () => {
                draft.accent = btn.dataset.accent;
                syncAccentButtons();
                syncPreview();
            });
        });

        document.getElementById('cv-add-exp')?.addEventListener('click', () => {
            draft.experience.push({ role: '', company: '', period: '', location: '', bullets: '' });
            renderRepeaters();
            syncPreview();
        });
        document.getElementById('cv-add-proj')?.addEventListener('click', () => {
            draft.projects.push({ name: '', stack: '', impact: '' });
            renderRepeaters();
            syncPreview();
        });
        document.getElementById('cv-add-edu')?.addEventListener('click', () => {
            draft.education.push({ degree: '', institution: '', period: '', details: '' });
            renderRepeaters();
            syncPreview();
        });

        document.getElementById('cv-load-sample')?.addEventListener('click', () => {
            draft = createDummySample();
            hydrateAllFormControls();
            announceStatus('Loaded fictional dummy sample — edit freely or export PDF.');
        });

        document.getElementById('cv-reset-btn')?.addEventListener('click', () => {
            draft = createEmptyDraft();
            try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* noop */ }
            hydrateAllFormControls();
            announceStatus('Cleared all CV fields cleanly.');
        });

        document.getElementById('cv-export-json')?.addEventListener('click', () => {
            const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'cv-draft.json';
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            announceStatus('Exported cv-draft.json.');
        });

        const importBtn = document.getElementById('cv-import-btn');
        const importInput = document.getElementById('cv-import-input');
        importBtn?.addEventListener('click', () => importInput?.click());
        importInput?.addEventListener('change', async (e) => {
            const file = e.target.files && e.target.files[0];
            if (!file) return;
            try {
                const text = await file.text();
                draft = normalizeDraft(JSON.parse(text));
                hydrateAllFormControls();
                announceStatus(`Imported ${file.name} safely.`);
            } catch (err) {
                announceStatus('Invalid JSON resume file.');
            }
            importInput.value = '';
        });

        document.getElementById('cv-print-btn')?.addEventListener('click', () => {
            if (!hasAnyContent(draft)) {
                announceStatus('Add content or click "Load Sample (Dummy)" before exporting PDF.');
                return;
            }
            document.body.classList.add('printing-cv');
            const cleanup = () => document.body.classList.remove('printing-cv');
            window.addEventListener('afterprint', cleanup, { once: true });
            setTimeout(cleanup, 3000);
            window.print();
        });

        hydrateAllFormControls();
        setMobilePane(mobilePane);
    }

    function initToolsApp() {
        const root = document.getElementById('tools-root');
        if (!root || root.dataset.mounted === '1') return;
        root.dataset.mounted = '1';

        let activeToolId = 'media-toolkit';

        root.innerHTML = `
            <div id="tools-hub-grid" class="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8" role="tablist" aria-label="Available tools">
                ${TOOLS_REGISTRY.map(tool => {
                    const isActive = tool.id === activeToolId;
                    return `
                        <button type="button" role="tab"
                            aria-selected="${isActive ? 'true' : 'false'}"
                            data-tool-id="${tool.id}"
                            class="tool-hub-card text-left p-5 rounded-2xl border transition-all flex items-start gap-4 cursor-pointer min-w-0 ${
                                isActive
                                    ? 'bg-white border-indigo-200 shadow-md ring-2 ring-indigo-500/15 hover:shadow-lg'
                                    : 'bg-white border-gray-200 hover:border-indigo-200 hover:shadow-md'
                            }">
                            <div class="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-indigo-600 text-white shadow-sm">
                                <i class="ph-bold ${tool.icon} text-xl" aria-hidden="true"></i>
                            </div>
                            <div class="min-w-0 flex-1">
                                <div class="flex flex-wrap items-center justify-between gap-2 mb-1">
                                    <h3 class="font-bold text-gray-900 text-base">${escapeHtml(tool.title)}</h3>
                                    <span class="shrink-0 text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                                        isActive
                                            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    }">${escapeHtml(tool.badge)}</span>
                                </div>
                                <p class="text-xs sm:text-sm text-gray-600 leading-relaxed">${escapeHtml(tool.description)}</p>
                            </div>
                        </button>
                    `;
                }).join('')}
            </div>

            <div id="media-toolkit-workspace" class="bg-white/95 rounded-2xl shadow-xl border border-gray-200/80 overflow-hidden"></div>
            <div id="cv-generator-workspace" class="hidden bg-white/95 rounded-2xl shadow-xl border border-gray-200/80 overflow-hidden"></div>
        `;

        const mediaWorkspace = document.getElementById('media-toolkit-workspace');
        const cvWorkspace = document.getElementById('cv-generator-workspace');

        function setActiveTool(toolId) {
            activeToolId = toolId;
            document.body.classList.remove('printing-cv');
            root.querySelectorAll('.tool-hub-card').forEach(card => {
                const isActive = card.dataset.toolId === toolId;
                card.setAttribute('aria-selected', String(isActive));
                card.classList.toggle('border-indigo-200', isActive);
                card.classList.toggle('shadow-md', isActive);
                card.classList.toggle('ring-2', isActive);
                card.classList.toggle('ring-indigo-500/15', isActive);
                card.classList.toggle('border-gray-200', !isActive);
            });
            if (mediaWorkspace) {
                mediaWorkspace.classList.toggle('hidden', toolId !== 'media-toolkit');
                if (toolId === 'media-toolkit') initMediaToolkit(mediaWorkspace);
            }
            if (cvWorkspace) {
                cvWorkspace.classList.toggle('hidden', toolId !== 'cv-generator');
                if (toolId === 'cv-generator') initCvGenerator(cvWorkspace);
            }
        }

        root.querySelectorAll('.tool-hub-card[data-tool-id]').forEach(card => {
            card.addEventListener('click', () => setActiveTool(card.dataset.toolId));
        });

        setActiveTool(activeToolId);
    }

    window.__mountToolsApp = initToolsApp;
    if (document.readyState !== 'loading') {
        initToolsApp();
    } else {
        document.addEventListener('DOMContentLoaded', initToolsApp, { once: true });
    }
})();
