interface YearSectionProps {
  year: string
  children: React.ReactNode
}

const YearSection = ({ year, children }: YearSectionProps) => {
  return (
    <section>
      <h2 className="font-serif text-heading text-muted-foreground">{year}</h2>
      <ul className="divide-y divide-black/10">{children}</ul>
    </section>
  )
}

export default YearSection
