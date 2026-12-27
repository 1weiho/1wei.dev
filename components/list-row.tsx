interface ListRowProps {
  date: string
  children: React.ReactNode
}

/** Entry of a yearly list, its date sits on the baseline of the title. */
const ListRow = ({ date, children }: ListRowProps) => {
  return (
    <li className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
      <div className="min-w-0">{children}</div>
      <time
        dateTime={date}
        className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums"
      >
        {date}
      </time>
    </li>
  )
}

export default ListRow
