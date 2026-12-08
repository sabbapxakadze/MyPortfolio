import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { useTheme } from "next-themes";
import { showcase } from "@/data/portfolio";
import { Section } from "@/components/Section";
import { useTabKeys } from "@/hooks/useTabKeys";
import { cn } from "@/lib/utils";

/** Time each screen is shown during the one-lap tour. Two changes = 5 s in total. */
const AUTO_MS = 2500;

/**
 * FlowDesc's real screenshots behind pill tabs; they follow the light/dark theme.
 *
 * The screens also move on by themselves, once: when the tabs are on screen, Board gives way to Issues and then to Analytics, 2.5 s each,
 * and it stops there, so nothing moves for more than 5 seconds and no Pause button is needed (WCAG 2.2.2). Pointer, keyboard focus or a
 * click on the screenshots stops it for good. It never runs with reduced motion. If it was never touched it starts again after the
 * section has been scrolled away.
 */
export function Showcase() {
  const { resolvedTheme } = useTheme();
  const [active, setActive] = useState(0);
  const [onScreen, setOnScreen] = useState(false);
  const [stopped, setStopped] = useState(false); // the visitor touched it: leave it alone from now on
  const touched = useRef(false); // the same fact, for the observer below, which must not be rebuilt when it changes
  const stage = useRef<HTMLDivElement>(null);
  const [still] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const onTabKeys = useTabKeys(showcase.shots.length, active, setActive);
  const shot = showcase.shots[active];
  const running = !still && onScreen && !stopped && active < showcase.shots.length - 1;

  const stop = () => {
    touched.current = true;
    setStopped(true);
  };

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setOnScreen(entry.isIntersecting);
        // Out of sight and never touched: back to the first screen, so the next visit plays the lap again.
        if (!entry.isIntersecting && !touched.current) setActive(0);
      },
      { threshold: 0.5 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setActive((a) => a + 1), AUTO_MS);
    return () => window.clearTimeout(timer);
  }, [running, active]);

  // Fetch the other screens (for the current theme) once the page is idle, so a switch shows at once and not a blank frame.
  useEffect(() => {
    const theme = resolvedTheme === "light" ? "light" : "dark";
    for (const s of showcase.shots) {
      new Image().src = `${import.meta.env.BASE_URL}flowdesc/${s.file}-${theme}.webp`;
    }
  }, [resolvedTheme]);

  // overflow-x-clip on the section: the dark-mode glow behind the screenshot reaches 40px past the content,
  // which made the whole page wider than a phone screen.
  return (
    <Section id="flowdesc" className="overflow-x-clip pt-8 sm:pt-12">
      <div>
        <p className="text-lg font-semibold text-muted-foreground">
          {showcase.eyebrow}
        </p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <h2 className="text-5xl font-bold tracking-[-0.045em] sm:text-7xl">
            {showcase.title}
          </h2>
          <a
            href={showcase.url}
            target="_blank"
            rel="noreferrer"
            className="group inline-flex items-center text-[17px] font-medium text-primary hover:underline"
          >
            Visit FlowDesc
            <ArrowUpRight className="h-5 w-5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </a>
        </div>
        <p className="mt-5 max-w-2xl text-xl leading-snug text-muted-foreground sm:text-2xl">
          {showcase.summary}
        </p>

        <div ref={stage} onPointerEnter={stop} onFocusCapture={stop}>
          <div
            role="tablist"
            aria-label="FlowDesc screenshots"
            onKeyDown={onTabKeys}
            className="-mx-1 mt-10 flex gap-1 overflow-x-auto px-1 pb-1 sm:inline-flex sm:max-w-full sm:rounded-full sm:bg-secondary sm:p-1"
          >
            {showcase.shots.map((s, i) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                id={`shot-tab-${i}`}
                aria-selected={i === active}
                aria-controls="shot-panel"
                tabIndex={i === active ? 0 : -1}
                onClick={() => {
                  stop();
                  setActive(i);
                }}
                className={cn(
                  "relative shrink-0 whitespace-nowrap rounded-full px-5 py-2.5 text-[15px] font-medium transition-colors",
                  i === active
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground max-sm:bg-secondary"
                )}
              >
                {s.label}
                {running && i === active && (
                  <span
                    key={active}
                    aria-hidden="true"
                    className="animate-shot-fill absolute inset-x-5 bottom-1 h-0.5 rounded-full bg-primary"
                  />
                )}
              </button>
            ))}
          </div>

          <div
            role="tabpanel"
            id="shot-panel"
            aria-labelledby={`shot-tab-${active}`}
            className="relative mt-6"
          >
            {/* soft glow behind the screenshot (dark mode only) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-10 -bottom-10 -top-6 -z-0 hidden rounded-[3rem] bg-primary/10 blur-3xl dark:block"
            />
            {(["light", "dark"] as const).map((theme) => {
              const src = `${import.meta.env.BASE_URL}flowdesc/${shot.file}-${theme}.webp`;
              return (
                // The whole picture links to the sharp full-size file: on a phone that opens the browser's own viewer, where pinch-zoom works.
                <a
                  key={`${shot.id}-${theme}`}
                  href={src}
                  target="_blank"
                  rel="noreferrer"
                  className={cn(
                    "relative z-10 rounded-2xl sm:rounded-3xl",
                    theme === "light" ? "block dark:hidden" : "hidden dark:block"
                  )}
                >
                  <img
                    src={src}
                    alt={shot.alt}
                    width={2560}
                    height={1600}
                    loading="lazy"
                    decoding="async"
                    className="animate-in-up block w-full rounded-2xl border border-border shadow-2xl sm:rounded-3xl"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full border border-border bg-background/85 px-3 py-1.5 text-xs font-medium text-foreground backdrop-blur md:hidden"
                  >
                    Open full size
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                  <span className="sr-only"> (opens the full-size image in a new tab)</span>
                </a>
              );
            })}
          </div>
        </div>
        <p className="mt-10 max-w-2xl text-[15px] text-muted-foreground">
          {shot.caption}
        </p>
      </div>
    </Section>
  );
}
