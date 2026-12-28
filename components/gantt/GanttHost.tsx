"use client";
import { useEffect, useRef } from "react";
import * as timeline from "./timeline.js";
import * as tasks from "./tasks.js";

const CHARTS = { timeline, tasks };

/** Mounts one of the Gantt components in a shadow root, as Streamlit did. */
export function GanttHost({ chart, data }: { chart: keyof typeof CHARTS; data: object }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const { html, css, mount } = CHARTS[chart] as {
      html: string; css: string; mount: (a: { parentElement: ShadowRoot; data: object }) => void;
    };
    let shadow = el.shadowRoot;
    if (!shadow) {
      shadow = el.attachShadow({ mode: "open" });
      shadow.innerHTML = `<style>${css}</style>${html}`;
    }
    mount({ parentElement: shadow, data });
  }, [chart, data]);
  return <div ref={host} />;
}
