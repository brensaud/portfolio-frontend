/**
 * ProfessionalSummary — §2: written professional summary.
 *
 * Three paragraphs covering engineering focus, current flagship project,
 * and core philosophy. Honest about current stage without underselling
 * the depth of the work being done.
 */
import { useResume } from '@/hooks/use-resume'
import { Section } from '@/components/ui/section'
import { Container } from '@/components/ui/container'
import { Skeleton } from '@/components/ui/skeleton'

export function ProfessionalSummary() {
  const { data, isLoading } = useResume()

  return (
    <Section
      id="summary"
      aria-labelledby="summary-heading"
      className="bg-surface"
    >
      <Container>
        <div className="mb-8">
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-text-tertiary">
            Professional summary
          </p>
          {isLoading ? (
            <Skeleton className="h-8 w-96" />
          ) : (
            <h2
              id="summary-heading"
              className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl"
            >
              {data?.profile.headline}
            </h2>
          )}
        </div>

        <div className="max-w-3xl space-y-4">
          {isLoading
            ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-5 w-full" />)
            : data?.profile.summary_paragraphs.map((para, idx) => (
                <p key={idx} className="text-base leading-relaxed text-text-secondary">
                  {para}
                </p>
              ))}
        </div>
      </Container>
    </Section>
  )
}
