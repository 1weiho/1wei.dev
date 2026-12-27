import ListRow from '@/components/list-row'
import { Talk } from '@/lib/type'
import { parseUrl } from '@/lib/utils'
import { ArrowUpRight } from 'lucide-react'
import Link from 'next/link'

const TalkItem = ({ title, slidesUrl, videoUrl, date }: Talk) => {
  const links = [
    { label: 'Slides', url: slidesUrl },
    { label: 'Video', url: videoUrl },
  ]

  return (
    <ListRow date={date}>
      <h3 className="font-serif text-subheading text-black">{title}</h3>

      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
        {links.map((link) => (
          <Link
            key={link.label}
            href={link.url}
            target="_blank"
            title={parseUrl(link.url)}
            className="group/link flex items-center gap-0.5 text-sm text-muted-foreground transition-colors duration-300 hover:text-black"
          >
            {link.label}
            <ArrowUpRight className="size-3.5 transition-transform duration-300 group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5" />
          </Link>
        ))}
      </div>
    </ListRow>
  )
}

export default TalkItem
