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

    function isEditable(el) {
        if (!el || el.nodeType !== 1) return false;
        var tag = el.tagName;
        return tag === 'INPUT' || tag === 'TEXTAREA' || el.isContentEditable;
    }

    function blockContext(e) {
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
})();
