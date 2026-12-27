interface YearSectionProps {
  year: string
  children: React.ReactNode
}

// Shares the three columns of the home project grid from `md` up: the year in
// the first, its entries across the other two
const YearSection = ({ year, children }: YearSectionProps) => {
  return (
    <section className="gap-x-6 border-t border-black/10 pt-4 md:grid md:grid-cols-3 md:items-baseline md:pt-0">
      <h2 className="font-serif text-heading text-muted-foreground">{year}</h2>
      <ul className="divide-y divide-black/10 md:col-span-2">{children}</ul>
    </section>
  )
}

export default YearSection
