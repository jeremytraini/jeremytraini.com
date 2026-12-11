"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { parseAnalyticsProps, trackEvent } from "@/lib/analytics";

type Props = ReturnType<typeof parseAnalyticsProps>;

interface ObserverOptions {
  element: HTMLElement;
  eventName?: string;
  props: Props;
  threshold: number;
  rootMargin: string;
  trackingKey: string;
  durationMs?: number;
}

function getTrackingKey(
  element: HTMLElement,
  eventName: string | undefined,
  props: Props,
  pathname: string
) {
  const explicitKey = element.dataset.analyticsKey;

  if (explicitKey) {
    return `${pathname}:${explicitKey}`;
  }

  if (props.section_id) {
    return `${pathname}:${eventName}:section:${props.section_id}`;
  }

  if (props.project_id) {
    return `${pathname}:${eventName}:project:${props.project_id}`;
  }

  return `${pathname}:${eventName}:${JSON.stringify(props)}`;
}

export default function AnalyticsObserver() {
  const pathname = usePathname();
  const trackedEventKeysRef = useRef(new Set<string>());

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) {
        return;
      }

      const element = event.target.closest<HTMLElement>("[data-analytics-click]");

      if (!element) {
        return;
      }

      trackEvent(
        element.dataset.analyticsClick,
        parseAnalyticsProps(element.dataset.analyticsProps)
      );
    };

    document.addEventListener("click", handleClick);

    return () => {
      document.removeEventListener("click", handleClick);
    };
  }, []);

  useEffect(() => {
    trackedEventKeysRef.current = new Set();

    const observedElements = new WeakSet();
    const cleanupObservers: (() => void)[] = [];

    const registerObserver = ({
      element,
      eventName,
      props,
      threshold,
      rootMargin,
      trackingKey,
      durationMs = 0,
    }: ObserverOptions) => {
      if (!eventName || trackedEventKeysRef.current.has(trackingKey)) {
        return;
      }

      let timeoutId: number | null = null;

      const fireEvent = () => {
        if (trackedEventKeysRef.current.has(trackingKey)) {
          return;
        }

        trackedEventKeysRef.current.add(trackingKey);
        trackEvent(eventName, props);
        observer.disconnect();
      };

      const observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          const isVisible =
            entry?.isIntersecting && entry.intersectionRatio >= threshold;

          if (!isVisible) {
            if (timeoutId) {
              window.clearTimeout(timeoutId);
              timeoutId = null;
            }
            return;
          }

          if (durationMs <= 0) {
            fireEvent();
            return;
          }

          if (!timeoutId) {
            timeoutId = window.setTimeout(() => {
              timeoutId = null;
              fireEvent();
            }, durationMs);
          }
        },
        {
          threshold,
          rootMargin,
        }
      );

      observer.observe(element);
      cleanupObservers.push(() => {
        if (timeoutId) {
          window.clearTimeout(timeoutId);
        }
        observer.disconnect();
      });
    };

    const registerTrackedView = (element: HTMLElement) => {
      if (!element || observedElements.has(element)) {
        return;
      }

      observedElements.add(element);

      const eventName = element.dataset.analyticsView;
      const props = parseAnalyticsProps(element.dataset.analyticsProps);
      const threshold = Number(element.dataset.analyticsThreshold || 0.6);
      const rootMargin = element.dataset.analyticsRootMargin || "0px 0px -10% 0px";
      const trackingKey = getTrackingKey(element, eventName, props, pathname);
      registerObserver({
        element,
        eventName,
        props,
        threshold,
        rootMargin,
        trackingKey,
      });

      const engagedEventName = element.dataset.analyticsEngaged;
      const engagedThreshold = Number(
        element.dataset.analyticsEngagedThreshold || threshold
      );
      const engagedRootMargin =
        element.dataset.analyticsEngagedRootMargin || rootMargin;
      const engagedDurationMs = Number(
        element.dataset.analyticsEngagedDuration || 3000
      );
      const engagedProps = {
        ...props,
        engagement_duration_ms: engagedDurationMs,
      };
      const engagedTrackingKey = getTrackingKey(
        element,
        engagedEventName,
        engagedProps,
        pathname
      );

      registerObserver({
        element,
        eventName: engagedEventName,
        props: engagedProps,
        threshold: engagedThreshold,
        rootMargin: engagedRootMargin,
        trackingKey: engagedTrackingKey,
        durationMs: engagedDurationMs,
      });
    };

    const scan = (root: HTMLElement) => {
      if (!root) {
        return;
      }

      if (root.matches?.("[data-analytics-view]")) {
        registerTrackedView(root);
      }

      root
        .querySelectorAll<HTMLElement>("[data-analytics-view]")
        .forEach((element) => registerTrackedView(element));
    };

    scan(document.body);

    const mutationObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node instanceof HTMLElement) {
            scan(node);
          }
        });
      });
    });

    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      mutationObserver.disconnect();
      cleanupObservers.forEach((cleanup) => cleanup());
    };
  }, [pathname]);

  return null;
}
