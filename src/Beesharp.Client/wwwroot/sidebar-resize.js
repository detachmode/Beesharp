// Resizable desktop sidebars: drag the border between a sidebar and the main area, double-click to reset, or use Left/Right arrows when focused.
// Widths are stored as CSS custom properties on <html> and persisted in localStorage under "beesharp.sidebars".
const STORAGE_KEY = "beesharp.sidebars";

function loadSaved() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
        return {};
    }
}

function saveWidth(cssVar, width) {
    try {
        const map = loadSaved();
        if (width == null) delete map[cssVar];
        else map[cssVar] = width;
        if (Object.keys(map).length === 0) localStorage.removeItem(STORAGE_KEY);
        else localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    } catch { }
}

export function applySaved() {
    const map = loadSaved();
    for (const [k, v] of Object.entries(map)) {
        if (typeof k === "string" && k.startsWith("--") && typeof v === "number" && Number.isFinite(v) && v > 0) {
            document.documentElement.style.setProperty(k + "-saved", Math.round(v) + "px");
        }
    }
}

applySaved();

export function attach(handle, opts) {
    if (!handle || !opts || !opts.cssVar) return { dispose() {} };
    const { cssVar, side = "left", min = 180, sidebarSelector = null } = opts;

    const panel = handle.closest(sidebarSelector) || handle.parentElement.parentElement.querySelector(sidebarSelector);
    const toggle = handle.nextElementSibling;
    const folded = () => toggle.getAttribute("aria-expanded") === "false";
    const direction = side === "left" ? 1 : -1;
    const width = () => Math.round(panel.getBoundingClientRect().width);
    const style = document.documentElement.style;
    const property = cssVar + "-saved";

    function limit() {
        const container = panel.parentElement;
        const fixed = getComputedStyle(panel).position === "fixed";
        const available = fixed ? (side === "left" ? window.innerWidth : panel.getBoundingClientRect().right) : container.clientWidth;
        const other = container.matches(".scn") && container.querySelector(side === "left" ? ".scn-right" : ".scn-left");
        // Keep the neighboring divider reachable, even when both sides are open.
        return Math.max(0, available - 20 - (other ? other.offsetWidth : 0));
    }

    function sync() {
        handle.setAttribute("aria-valuemax", String(Math.max(width(), Math.floor(limit()))));
        handle.setAttribute("aria-valuenow", folded() ? "0" : String(width()));
    }
    const observer = new ResizeObserver(sync);
    observer.observe(panel);
    observer.observe(panel.parentElement);
    const events = new AbortController();
    const listen = (type, action) => handle.addEventListener(type, action, { signal: events.signal });

    function resize(raw) {
        const next = Math.round(Math.min(limit(), Math.max(min, raw)));
        style.setProperty(property, next + "px");
        return next;
    }

    function reset() {
        style.removeProperty(property);
        saveWidth(cssVar, null);
        if (folded()) toggle.click();
    }

    let drag, lastWasDrag = false, previousWasDrag = false;
    function finish(cancel) {
        if (!drag) return;
        const { id, previous, next, collapse, button, folded: dragWasFolded } = drag;
        previousWasDrag = lastWasDrag;
        lastWasDrag = next != null;
        drag = null;
        if (handle.hasPointerCapture(id)) handle.releasePointerCapture(id);
        document.body.classList.remove("sidebar-resizing");
        handle.classList.remove("resizing", "will-collapse");
        if (cancel || collapse) style.setProperty(property, previous);
        else if (next != null) saveWidth(cssVar, next);
        if (cancel ? dragWasFolded !== folded() : (next == null ? button : collapse !== folded())) toggle.click();
    }

    // Capture on the grip even over the chevron so the whole border can be dragged.
    handle.parentElement.addEventListener("pointerdown", e => {
        if (e.button !== 0 || drag) return;
        e.preventDefault();
        handle.setPointerCapture(e.pointerId);
        drag = { button: toggle.contains(e.target), folded: folded(), id: e.pointerId, x: e.clientX, width: width(), previous: style.getPropertyValue(property) };
        document.body.classList.add("sidebar-resizing");
        handle.classList.add("resizing");
    }, { signal: events.signal });
    function move(e) {
        if (drag?.id !== e.pointerId) return;
        const delta = direction * (e.clientX - drag.x);
        if (Math.abs(delta) < 3 && drag.next == null) return;
        const raw = drag.width + delta;
        drag.collapse = drag.folded ? delta < 8 : raw < min - 40;
        if (drag.folded && !drag.collapse && folded()) toggle.click();
        handle.classList.toggle("will-collapse", drag.collapse);
        drag.next = resize(raw);
    }
    listen("pointermove", move);
    listen("pointerup", e => {
        if (drag?.id !== e.pointerId) return;
        move(e);
        finish(false);
    });
    listen("pointercancel", e => { if (drag?.id === e.pointerId) finish(true); });
    listen("lostpointercapture", e => { if (drag?.id === e.pointerId) finish(drag.next == null); });
    // The browser can report two quick drag releases as a double-click on the moving grip.
    listen("dblclick", () => { if (!lastWasDrag && !previousWasDrag) reset(); });
    listen("keydown", e => {
        if (e.key === "Enter" || e.key === " ") toggle.click();
        else if (e.key === "Home") reset();
        else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            const step = direction * (e.key === "ArrowRight" ? 1 : -1) * (e.shiftKey ? 48 : 16);
            if (folded()) {
                if (step > 0) toggle.click();
            } else if (width() <= min && step < 0) toggle.click();
            else saveWidth(cssVar, resize(width() + step));
        } else return;
        e.preventDefault();
    });
    return {
        dispose() {
            finish(true);
            observer.disconnect();
            events.abort();
        }
    };
}
