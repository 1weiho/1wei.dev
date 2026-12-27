interface YearSectionProps {
  year: string
  children: React.ReactNode
}

// Shares the three columns of the home project grid from `md` up: the year in
// the first, its entries across the other two
const YearSection = ({ year, children }: YearSectionProps) => {
  return (
    <section className="gap-x-6 md:grid md:grid-cols-3 md:items-baseline">
      <h2 className="font-serif text-heading text-muted-foreground">{year}</h2>
      <ul className="mt-4 space-y-5 md:col-span-2 md:mt-0">{children}</ul>
    </section>
  )
}

export default YearSection
