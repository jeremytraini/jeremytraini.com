"use client";

import { useEffect } from "react";

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

/**
 * Scrolls to a section when its link is clicked. The browser's own smooth scrolling gives up and
 * jumps if the page is still coasting from a trackpad swipe, so this sets the position every frame
 * and holds it until the coasting has died down.
 */
export default function SectionScroll() {
  useEffect(() => {
    let stop = () => {};

    const scrollTo = (target: HTMLElement) => {
      stop();
      const from = window.scrollY;
      const goal = () => {
        const top = target.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(target).scrollMarginTop);
        return Math.max(0, Math.min(top, document.documentElement.scrollHeight - window.innerHeight));
      };
      const length = Math.min(900, 420 + Math.abs(goal() - from) * 0.16);
      let request = 0;
      let start = 0;
      let wheelAt = 0;
      let wheelSize = Infinity;

      const onWheel = (event: WheelEvent) => {
        // Coasting only ever slows down. A push that gets stronger is the visitor, so let go.
        const size = Math.abs(event.deltaY);
        if (start && performance.now() - start > length && size > wheelSize + 4) return stop();
        wheelAt = performance.now();
        wheelSize = size;
        if (event.cancelable) event.preventDefault();
      };
      const frame = (now: number) => {
        start ||= now;
        const t = Math.min(1, (now - start) / length);
        window.scrollTo({ top: from + (goal() - from) * ease(t), behavior: "instant" });
        if (t === 1 && now - wheelAt > 120) return stop();
        request = requestAnimationFrame(frame);
      };

      stop = () => {
        cancelAnimationFrame(request);
        window.removeEventListener("wheel", onWheel);
        for (const type of ["touchstart", "mousedown", "keydown"]) window.removeEventListener(type, stop);
        stop = () => {};
      };
      window.addEventListener("wheel", onWheel, { passive: false });
      for (const type of ["touchstart", "mousedown", "keydown"]) window.addEventListener(type, stop, { passive: true });
      request = requestAnimationFrame(frame);
    };

    const onClick = (event: MouseEvent) => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>("a[href*='#']");
      if (!link || link.target === "_blank" || link.origin + link.pathname !== location.origin + location.pathname) return;
      const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
      if (!target || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      event.preventDefault();
      if (link.hash !== location.hash) history.pushState(null, "", link.hash);
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
      scrollTo(target);
    };

    // Before React's own listener, so the router leaves the click alone.
    document.addEventListener("click", onClick, true);
    return () => {
      stop();
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  return null;
}
