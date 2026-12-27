import { Project } from '@/lib/type'
import Link from 'next/link'

/** Compact project with its preview as a thumbnail on the left. */
const ProjectRow = ({ title, description, url, preview }: Project) => {
  return (
    <Link
      className="group flex items-center gap-4 md:gap-6"
      href={url}
      target="_blank"
    >
      {/* Previews are drawn for full-size cards, keep their lines from getting
          thinner as they shrink */}
      <div className="w-28 shrink-0 overflow-hidden rounded-xl bg-neutral-100 md:w-36 [&_path]:[vector-effect:non-scaling-stroke]">
        {preview}
      </div>

      <div className="min-w-0">
        <h3 className="text-black underline decoration-transparent decoration-1 underline-offset-4 transition-colors duration-300 group-hover:decoration-black/30">
          {title}
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
    </Link>
  )
}

export default ProjectRow
