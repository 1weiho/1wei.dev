import images from './images.json'
import PhotoGallery from './photo-gallery'
import { generateOgImageUrl } from '@/lib/utils'
import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Photo | Yiwei Ho',
  description: 'Some memories I want to cherish.',
  openGraph: {
    title: 'Photo | Yiwei Ho',
    description: 'Some memories I want to cherish.',
    images: [{ url: generateOgImageUrl('Photo'), alt: '1wei.dev' }],
  },
}

const PhotoPage = () => {
  return (
    <div className="mt-20 pb-20 md:mt-32">
      <PhotoGallery images={images} />
    </div>
  )
}

export default PhotoPage
