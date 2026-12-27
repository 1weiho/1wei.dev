import { Project } from '@/lib/type'
import Link from 'next/link'

const ProjectItem = ({ title, description, url, preview }: Project) => {
  return (
    <Link className="group block" href={url} target="_blank">
      <div className="overflow-hidden rounded-2xl bg-neutral-100">
        {preview}
      </div>

      <h3 className="mt-4 text-black underline decoration-transparent decoration-1 underline-offset-4 transition-colors duration-300 group-hover:decoration-black/30">
        {title}
      </h3>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    </Link>
  )
}

export default ProjectItem
