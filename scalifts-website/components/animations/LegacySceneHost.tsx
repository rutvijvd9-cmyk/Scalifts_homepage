'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

export interface LegacyPageData {
  key: string;
  title: string;
  description: string;
  css: string;
  html: string;
  script: string;
}

export function LegacySceneHost({ page }: { page: LegacyPageData }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    if (!window.location.hash) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }

    let disposed = false;
    const activeRafs = new Set<number>();
    const activeTimers = new Set<number>();
    const winListeners: Array<[string, EventListenerOrEventListenerObject, boolean | AddEventListenerOptions | undefined]> = [];
    const docListeners: Array<[string, EventListenerOrEventListenerObject, boolean | AddEventListenerOptions | undefined]> = [];

    const origRaf = window.requestAnimationFrame.bind(window);
    const origCaf = window.cancelAnimationFrame.bind(window);
    const origSetInterval = window.setInterval.bind(window);
    const origClearInterval = window.clearInterval.bind(window);
    const origWinAdd = window.addEventListener.bind(window);
    const origDocAdd = document.addEventListener.bind(document);

    const trackedRaf = ((cb: FrameRequestCallback) => {
      if (disposed) return 0;
      const id = origRaf((ts) => {
        activeRafs.delete(id);
        if (!disposed) cb(ts);
      });
      activeRafs.add(id);
      return id;
    }) as typeof window.requestAnimationFrame;

    const trackedCaf = ((id: number) => {
      activeRafs.delete(id);
      origCaf(id);
    }) as typeof window.cancelAnimationFrame;

    window.requestAnimationFrame = trackedRaf;
    window.cancelAnimationFrame = trackedCaf;

    window.setInterval = ((handler: TimerHandler, timeout?: number, ...args: unknown[]) => {
      const id = origSetInterval(handler, timeout, ...args);
      activeTimers.add(id);
      return id;
    }) as typeof window.setInterval;

    window.clearInterval = ((id?: number) => {
      if (id !== undefined) activeTimers.delete(id);
      origClearInterval(id);
    }) as typeof window.clearInterval;

    window.addEventListener = ((type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions) => {
      winListeners.push([type, listener, options]);
      origWinAdd(type, listener, options);
    }) as typeof window.addEventListener;

    document.addEventListener = ((type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions) => {
      docListeners.push([type, listener, options]);
      origDocAdd(type, listener, options);
    }) as typeof document.addEventListener;

    // Intercept internal route links for smooth Next.js navigation
    const onLinkClick = (e: MouseEvent) => {
      const anchor = (e.target as HTMLElement | null)?.closest('a');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:')) {
        return;
      }
      if (href.startsWith('/')) {
        e.preventDefault();
        router.push(href);
      }
    };
    root.addEventListener('click', onLinkClick);

    try {
      // Execute the page's encapsulated animation & interaction script with tracked rAF
      const runner = new Function('requestAnimationFrame', 'cancelAnimationFrame', page.script);
      runner(trackedRaf, trackedCaf);
    } catch (err) {
      console.error(`[Scalifts:${page.key}] Scene init error:`, err);
    } finally {
      // Restore globals immediately after synchronous registration
      window.requestAnimationFrame = origRaf;
      window.cancelAnimationFrame = origCaf;
      window.setInterval = origSetInterval;
      window.clearInterval = origClearInterval;
      window.addEventListener = origWinAdd;
      document.addEventListener = origDocAdd;
    }

    // Capture canvases created for THIS page before any future DOM swap
    const pageCanvases = Array.from(root.querySelectorAll('canvas'));

    return () => {
      disposed = true;
      root.removeEventListener('click', onLinkClick);

      for (const id of activeRafs) origCaf(id);
      activeRafs.clear();

      for (const id of activeTimers) origClearInterval(id);
      activeTimers.clear();

      for (const [type, listener, options] of winListeners) {
        window.removeEventListener(type, listener, options);
      }
      for (const [type, listener, options] of docListeners) {
        document.removeEventListener(type, listener, options);
      }

      // Release WebGL contexts for THIS page's canvases only (after listeners are detached)
      for (const canvas of pageCanvases) {
        const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
        gl?.getExtension('WEBGL_lose_context')?.loseContext();
      }
    };
  }, [page, router]);

  return (
    <div id="main-content" key={page.key} className="scalifts-scene-host">
      <style dangerouslySetInnerHTML={{ __html: page.css }} />
      <div ref={containerRef} dangerouslySetInnerHTML={{ __html: page.html }} />
    </div>
  );
}
