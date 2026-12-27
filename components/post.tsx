import ListRow from '@/components/list-row'
import { Post } from '@/lib/type'
import Link from 'next/link'

const PostItem = ({ slug, title, date }: Post) => {
  return (
    <ListRow date={date}>
      <Link
        href={`/blog/${slug}`}
        className="font-serif text-subheading text-black underline decoration-transparent decoration-1 underline-offset-4 transition-colors duration-300 hover:decoration-black/40"
      >
        {title}
      </Link>
    </ListRow>
  )
}

export default PostItem
