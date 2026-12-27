import { posts } from './posts'
import PageHeader from '@/components/page-header'
import Post from '@/components/post'
import YearSection from '@/components/year-section'
import { generateOgImageUrl } from '@/lib/utils'
import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Blog | Yiwei Ho',
  description: 'Blog posts by Yiwei Ho.',
  openGraph: {
    title: 'Blog | Yiwei Ho',
    description: 'Blog posts by Yiwei Ho.',
    images: [{ url: generateOgImageUrl('Blog'), alt: '1wei.dev' }],
  },
}

const Blog = () => {
  const postsByYear = posts.reduce(
    (acc, post) => {
      const year = new Date(post.date).getFullYear().toString()
      if (!acc[year]) {
        acc[year] = []
      }
      acc[year].push(post)
      return acc
    },
    {} as Record<string, typeof posts>,
  )

  const years = Object.keys(postsByYear).sort((a, b) => Number(b) - Number(a))

  return (
    <div className="mt-20 pb-20 md:mt-32">
      <PageHeader
        title="Blog"
        description="Try to develop the habit of writing articles."
      />

      <div className="mt-12 space-y-12">
        {years.map((year) => (
          <YearSection key={year} year={year}>
            {postsByYear[year]
              .sort(
                (a, b) =>
                  new Date(b.date).getTime() - new Date(a.date).getTime(),
              )
              .map((post) => (
                <Post key={post.slug} {...post} />
              ))}
          </YearSection>
        ))}
      </div>
    </div>
  )
}

export default Blog
