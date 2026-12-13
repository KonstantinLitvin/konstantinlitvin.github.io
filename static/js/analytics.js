/* Track section heading views via Umami once per section per page load
 * after the entire heading remains visible in an active tab for at least 1s.
 */
(() => {
    if (!("IntersectionObserver" in window)) return;

    const headings = document.querySelectorAll("[data-track-section]");
    if (!headings.length) return;

    const lang = document.documentElement.lang || "en";
    const visible = new Set();
    const timers = new Map();
    let remaining = headings.length;

    const cancelTimer = (el) => {
        if (!timers.has(el)) return;
        window.clearTimeout(timers.get(el));
        timers.delete(el);
    };

    const cleanup = () => {
        observer.disconnect();
        document.removeEventListener("visibilitychange", onVisibilityChange);
    };

    const startTimer = (el) => {
        if (timers.has(el) || document.visibilityState !== "visible") return;
        const timer = window.setTimeout(() => {
            timers.delete(el);
            visible.delete(el);
            observer.unobserve(el);
            if (typeof window.umami?.track === "function") {
                window.umami.track("section_view", {
                    section: el.dataset.trackSection,
                    lang,
                });
            }
            remaining -= 1;
            if (remaining === 0) cleanup();
        }, 1000);
        timers.set(el, timer);
    };

    const onVisibilityChange = () => {
        if (document.visibilityState === "hidden") {
            for (const el of [...timers.keys()]) cancelTimer(el);
        } else {
            for (const el of visible) startTimer(el);
        }
    };

    const observer = new IntersectionObserver(
        (entries) => {
            for (const entry of entries) {
                const el = entry.target;
                if (entry.isIntersecting && entry.intersectionRatio >= 1) {
                    visible.add(el);
                    startTimer(el);
                } else {
                    visible.delete(el);
                    cancelTimer(el);
                }
            }
        },
        { threshold: 1 },
    );

    document.addEventListener("visibilitychange", onVisibilityChange);
    headings.forEach((heading) => observer.observe(heading));
})();
