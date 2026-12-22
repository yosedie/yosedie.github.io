(function () {
    'use strict';

    // Runtime clickjacking defense (static hosts cannot set X-Frame-Options / frame-ancestors headers)
    var frameGuardActive = true;
    var inTopFrame = true;
    try {
        inTopFrame = window.top === window.self;
        if (!inTopFrame) {
            document.documentElement.style.display = 'none';
            window.top.location.replace(window.self.location.href);
        }
    } catch (e) {
        inTopFrame = false;
        if (document.documentElement) {
            document.documentElement.style.display = 'none';
        }
    }

    function promoteDeferredCss() {
        var links = document.querySelectorAll('link[data-defer-css]');
        for (var i = 0; i < links.length; i++) {
            var link = links[i];
            if (link.dataset.promoted) continue;
            link.dataset.promoted = '1';
            if (link.sheet) {
                link.media = 'all';
            } else {
                (function (el) {
                    el.addEventListener('load', function () {
                        el.media = 'all';
                    }, { once: true });
                    el.addEventListener('error', function () {
                        el.media = 'all';
                    }, { once: true });
                    setTimeout(function () {
                        if (el.media === 'print') el.media = 'all';
                    }, 5000);
                })(link);
            }
        }
    }

    function isEditable(el) {
        if (!el || el.nodeType !== 1) return false;
        var tag = el.tagName;
        return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable ||
            (typeof el.closest === 'function' && !!el.closest('#cv-preview-sheet'));
    }

    function blockContext(e) {
        if (isEditable(e.target)) return;
        e.preventDefault();             // cancels the browser's native context menu
        e.stopImmediatePropagation();   // smothers any other contextmenu handler
        if (window.__ctxOpen) window.__ctxOpen(e); // hand over to the custom menu
        return false;
    }

    function blockSelection(e) {
        if (isEditable(e.target)) return;
        e.preventDefault();
        return false;
    }

    function blockSelectAllKey(e) {
        if (isEditable(e.target)) return;
        if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key && e.key.toLowerCase() === 'a') {
            e.preventDefault();
        }
    }

    window.__secState = Object.freeze({
        contextMenuLocked: true,
        selectionLocked: true,
        frameGuardActive: frameGuardActive,
        inTopFrame: inTopFrame
    });

    // window capture runs before document capture; both layers armed for redundancy
    window.addEventListener('contextmenu', blockContext, { capture: true });
    document.addEventListener('contextmenu', blockContext, { capture: true });
    window.addEventListener('selectstart', blockSelection, { capture: true });
    document.addEventListener('selectstart', blockSelection, { capture: true });
    window.addEventListener('dragstart', blockSelection, { capture: true });
    document.addEventListener('dragstart', blockSelection, { capture: true });
    window.addEventListener('keydown', blockSelectAllKey, { capture: true });
    document.addEventListener('DOMContentLoaded', promoteDeferredCss);
    window.addEventListener('load', promoteDeferredCss);
})();
