import { underTheHood } from "@/data/portfolio";

/** Measured facts about FlowDesc, on a band that stays dark in both themes (own `band-*` tokens). */
export function UnderTheHood() {
  return (
    <section
      id="under-the-hood"
      aria-labelledby="under-the-hood-title"
      className="relative scroll-mt-12 overflow-hidden border-y border-band-border bg-band-bg py-20 text-band-text sm:py-24"
    >
      <div aria-hidden="true" className="band-glow pointer-events-none absolute inset-0" />
      <div className="container relative">
        <h2
          id="under-the-hood-title"
          className="text-4xl font-bold tracking-[-0.035em] sm:text-5xl"
        >
          {underTheHood.title}
        </h2>
        <p className="mt-3 text-lg text-band-muted sm:text-xl">
          {underTheHood.subtitle}
        </p>

        <div className="mt-12 overflow-hidden rounded-2xl border border-band-border bg-band-surface">
          <ul
            aria-label="Measured facts"
            className="-mb-px -mr-px grid sm:grid-cols-2 lg:grid-cols-4"
          >
            {underTheHood.facts.map((fact) => (
              <li
                key={fact.value}
                className="border-b border-r border-band-border p-6 sm:p-7"
              >
                <p className="text-5xl font-bold tracking-[-0.045em]">
                  {fact.value}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-band-muted">
                  {fact.text}
                </p>
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-3 text-xs text-band-muted">{underTheHood.note}</p>

        <ul aria-label="Built with" className="mt-10 flex flex-wrap gap-2.5">
          {underTheHood.stack.map((name) => (
            <li
              key={name}
              className="rounded-full border border-band-border px-3.5 py-1 text-sm text-band-muted"
            >
              {name}
            </li>
          ))}
        </ul>
        <p className="mt-8">
          <a
            href={underTheHood.repoUrl}
            target="_blank"
            rel="noreferrer"
            className="text-base font-medium text-band-accent hover:underline"
          >
            Read the code on GitHub
          </a>
        </p>
      </div>
    </section>
  );
}
