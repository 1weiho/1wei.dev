import { talks } from './talks'
import PageHeader from '@/components/page-header'
import Talk from '@/components/talk'
import YearSection from '@/components/year-section'
import { generateOgImageUrl } from '@/lib/utils'
import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Talk | Yiwei Ho',
  description: 'Talks given by Yiwei Ho.',
  openGraph: {
    title: 'Talk | Yiwei Ho',
    description: 'Talks given by Yiwei Ho.',
    images: [{ url: generateOgImageUrl('Talk'), alt: '1wei.dev' }],
  },
}

const TalkPage = () => {
  const talksByYear = talks.reduce(
    (acc, talk) => {
      const year = new Date(talk.date).getFullYear().toString()
      if (!acc[year]) {
        acc[year] = []
      }
      acc[year].push(talk)
      return acc
    },
    {} as Record<string, typeof talks>,
  )

  const years = Object.keys(talksByYear).sort((a, b) => Number(b) - Number(a))

  return (
    <div className="mt-20 pb-20 md:mt-32">
      <PageHeader
        title="Talk"
        description="Sharing what I have learned on stage."
      />

      <div className="mt-12 space-y-12">
        {years.map((year) => (
          <YearSection key={year} year={year}>
            {talksByYear[year]
              .sort(
                (a, b) =>
                  new Date(b.date).getTime() - new Date(a.date).getTime(),
              )
              .map((talk) => (
                <Talk key={talk.title} {...talk} />
              ))}
          </YearSection>
        ))}
      </div>
    </div>
  )
}

export default TalkPage
