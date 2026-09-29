/**
 * CoreSkills — §3: grouped technology skill display.
 *
 * Seven groups rendered as compact labelled pill clusters.
 * No proficiency bars or ratings — those convey false precision.
 * The skill list itself is the signal.
 */
import { useResume } from '@/hooks/use-resume'
import { Section } from '@/components/ui/section'
import { Container } from '@/components/ui/container'
import { Skeleton } from '@/components/ui/skeleton'

export function CoreSkills() {
  const { data, isLoading } = useResume()

  return (
    <Section id="skills" aria-labelledby="skills-heading">
      <Container>
        <div className="mb-10">
          <p className="mb-2 text-xs font-semibold tracking-widest text-text-tertiary uppercase">
            Core skills
          </p>
          <h2
            id="skills-heading"
            className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl"
          >
            Technologies and tools
          </h2>
        </div>

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 7 }).map((_, i) => (
              <Skeleton key={i} className="h-28 w-full rounded-xl" />
            ))}
          </div>
        ) : (
          <div
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            role="list"
            aria-label="Skill groups"
          >
            {data?.skill_groups.map((group) => (
              <div
                key={group.id}
                role="listitem"
                className="rounded-xl border border-border bg-surface p-4"
              >
                <h3 className="mb-3 text-xs font-semibold tracking-wider text-accent uppercase">
                  {group.group_name}
                </h3>
                <ul className="flex flex-wrap gap-1.5" aria-label={`${group.group_name} skills`}>
                  {group.skills.map((skill) => (
                    <li key={skill}>
                      <span className="rounded-md border border-border bg-surface-raised px-2.5 py-1 text-xs font-medium text-text-secondary">
                        {skill}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Container>
    </Section>
  )
}
