interface PageHeaderProps {
  title: string
  description: string
  /** Controls for the page, lined up with the right margin. */
  children?: React.ReactNode
}

const PageHeader = ({ title, description, children }: PageHeaderProps) => {
  return (
    <div className="flex items-end justify-between gap-6">
      <div>
        <h1 className="font-serif text-title text-black">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  )
}

export default PageHeader
