import { about, skills } from "@/data/portfolio";
import { Section } from "@/components/Section";
import { SectionHeading } from "@/components/SectionHeading";
import { Chip } from "@/components/Chip";
import { cn } from "@/lib/utils";

export function About() {
  return (
    <Section id="about" tone="soft">
      <SectionHeading title="About." />

      <div className="grid items-start gap-10 lg:grid-cols-[1fr_20rem] lg:gap-16">
        <div className="max-w-3xl space-y-5">
          {about.paragraphs.map((p, i) => (
            <p
              key={i}
              className={cn(
                "leading-relaxed tracking-tight",
                i === 0
                  ? "text-2xl font-medium text-foreground sm:text-[1.7rem] sm:leading-snug"
                  : "text-lg text-muted-foreground sm:text-xl"
              )}
            >
              {p}
            </p>
          ))}
        </div>

        <div className="mx-auto w-full max-w-xs lg:mx-0 lg:max-w-none">
          <img
            src={`${import.meta.env.BASE_URL}profile.jpg`}
            alt="Saba on an evening at a snowy ice rink, leaning on a railing in front of a lit Christmas tree."
            width={640}
            height={640}
            loading="lazy"
            decoding="async"
            className="aspect-[4/5] w-full rounded-tile object-cover object-[47%_50%] shadow-xl"
          />
        </div>
      </div>

      <div className="mt-16">
        <h3 className="mb-6 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
          Everything I use.
        </h3>

        <dl className="divide-y divide-border rounded-tile bg-card px-6 py-2 sm:px-8">
          {skills.map((g) => (
            <div
              key={g.group}
              className="grid gap-3 py-5 sm:grid-cols-[11rem_1fr] sm:gap-8"
            >
              <dt className="text-sm font-semibold text-muted-foreground sm:pt-1.5">
                {g.group}
              </dt>
              <dd>
                <ul className="flex flex-wrap gap-2">
                  {g.items.map((item) => (
                    <Chip key={item} className="bg-secondary">
                      {item}
                    </Chip>
                  ))}
                </ul>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </Section>
  );
}
