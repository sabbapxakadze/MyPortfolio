import { education, leetcode } from "@/data/portfolio";
import { Section } from "@/components/Section";
import { SectionHeading } from "@/components/SectionHeading";
import { Chip } from "@/components/Chip";

export function Education() {
  return (
    <Section id="education">
      <SectionHeading title="Education." />

      <div className="grid gap-6 md:grid-cols-2">
        {education.map((item, i) => (
          <article
            key={item.institution}
            className="flex flex-col rounded-tile bg-secondary p-7 sm:p-9"
          >
            <span className="self-start rounded-full bg-background px-3 py-1 text-sm text-muted-foreground">
              {item.period}
            </span>

            <h3 className="mt-6 text-2xl font-semibold tracking-tight sm:text-3xl">
              {item.institution}
            </h3>
            <p className="mt-1.5 text-lg text-muted-foreground">
              {item.program}
              <span> · {item.detail}</span>
            </p>

            <ul className="mt-7 flex flex-wrap gap-2">
              {item.highlights.map((h) => (
                <Chip key={h} className="bg-background">{h}</Chip>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-8 rounded-tile bg-secondary p-6 sm:flex-row sm:items-start sm:justify-between sm:p-8">
        <div className="sm:w-80 sm:shrink-0">
          <h3 className="text-lg font-semibold text-muted-foreground">LeetCode</h3>
          <p className="mt-1 text-4xl font-bold tracking-tight">{leetcode.solved} solved</p>
          <div aria-hidden="true" className="mt-4 flex h-2 overflow-hidden rounded-full bg-background">
            <div className="bg-primary/40" style={{ width: `${(leetcode.easy / leetcode.solved) * 100}%` }} />
            <div className="bg-primary/70" style={{ width: `${(leetcode.medium / leetcode.solved) * 100}%` }} />
            <div className="bg-primary" style={{ width: `${(leetcode.hard / leetcode.solved) * 100}%` }} />
          </div>
          <p className="mt-3 text-[15px] text-muted-foreground">
            Easy {leetcode.easy} · Medium {leetcode.medium} · Hard {leetcode.hard}
          </p>
        </div>

        <div className="flex-1">
          <ul className="flex flex-wrap gap-2">
            {leetcode.badges.map((b) => (
              <Chip key={b} className="bg-background">{b}</Chip>
            ))}
          </ul>
          <a
            href={leetcode.url}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-block text-[17px] font-medium text-primary hover:underline"
          >
            View profile
          </a>
        </div>
      </div>
    </Section>
  );
}
