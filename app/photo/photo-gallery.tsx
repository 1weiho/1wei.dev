'use client'

import PageHeader from '@/components/page-header'
import { AspectRatio } from '@/components/ui/aspect-ratio'
import {
  Map,
  MapMarker,
  MarkerContent,
  MapPopup,
  MapControls,
  useMap,
} from '@/components/ui/map'
import ZoomOverlay, { type ZoomTarget } from '@/components/zoom-overlay'
import { Grid, MapIcon, Maximize } from 'lucide-react'
import Image from 'next/image'
import { useState, useCallback, useEffect, useRef } from 'react'

type ImageData = {
  path: string
  description: string
  date: string
  latitude?: number
  longitude?: number
}

type PhotoGalleryProps = {
  images: ImageData[]
}

export default function PhotoGallery({ images }: PhotoGalleryProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid')
  const [zoomTarget, setZoomTarget] = useState<ZoomTarget | null>(null)
  const [pendingFocusImage, setPendingFocusImage] = useState<ImageData | null>(
    null,
  )

  const openZoom = useCallback((container: HTMLElement, image: ImageData) => {
    const img = container.querySelector('img')
    setZoomTarget((current) =>
      current
        ? current
        : {
            rect: container.getBoundingClientRect(),
            src: img?.currentSrc || image.path,
            fullSrc: image.path,
            naturalWidth: img?.naturalWidth ?? 0,
            naturalHeight: img?.naturalHeight ?? 0,
            alt: image.description,
            originEl: container,
            caption: (
              <div className="bg-gradient-to-t from-black/60 to-transparent p-4 text-white">
                <p>{image.description}</p>
                <p className="mt-1 font-mono text-xs text-white/70 tabular-nums">
                  {image.date}
                </p>
              </div>
            ),
          },
    )
  }, [])

  const handleLocationClick = (image: ImageData) => {
    setPendingFocusImage(image)
    setViewMode('map')
  }

  const imagesWithLocation = images.filter(
    (image) => image.latitude && image.longitude,
  )

  // Calculate map center from all images with location
  const calculateCenter = (): [number, number] => {
    if (imagesWithLocation.length === 0) return [120.6417, 24.1784] // Default to Taichung

    const avgLng =
      imagesWithLocation.reduce((sum, img) => sum + (img.longitude || 0), 0) /
      imagesWithLocation.length
    const avgLat =
      imagesWithLocation.reduce((sum, img) => sum + (img.latitude || 0), 0) /
      imagesWithLocation.length

    return [avgLng, avgLat]
  }

  return (
    <div>
      <PageHeader title="Photo" description="Some memories I want to cherish.">
        {/* View Mode Toggle */}
        <div className="relative inline-flex shrink-0 items-center rounded-full bg-black/5 p-0.5">
          <div
            className={`absolute top-0.5 bottom-0.5 w-[calc(50%-2px)] rounded-full bg-white shadow-sm ring-1 ring-black/10 transition-all duration-300 ease-[cubic-bezier(0.25,0.1,0.25,1.0)] ${
              viewMode === 'grid' ? 'left-0.5' : 'left-1/2'
            }`}
          />

          <button
            onClick={() => setViewMode('grid')}
            className={`relative z-10 flex items-center justify-center px-4 py-1.5 rounded-full transition-colors duration-200 ${
              viewMode === 'grid'
                ? 'text-black'
                : 'text-muted-foreground hover:text-black'
            }`}
            aria-label="Grid view"
          >
            <Grid className="size-4" />
          </button>

          <button
            onClick={() => setViewMode('map')}
            className={`relative z-10 flex items-center justify-center px-4 py-1.5 rounded-full transition-colors duration-200 ${
              viewMode === 'map'
                ? 'text-black'
                : 'text-muted-foreground hover:text-black'
            }`}
            aria-label="Map view"
          >
            <MapIcon className="size-4" />
          </button>
        </div>
      </PageHeader>

      {/* Grid View */}
      {viewMode === 'grid' && (
        <div className="mt-12 grid gap-x-6 gap-y-12 md:grid-cols-3 xl:grid-cols-4">
          {[...images].reverse().map((image, index) => (
            <div key={index} className="group">
              <button
                type="button"
                onClick={(e) => openZoom(e.currentTarget, image)}
                className="block w-full cursor-zoom-in"
                aria-label={`View ${image.description} fullscreen`}
              >
                <AspectRatio ratio={3 / 4} className="overflow-hidden">
                  <Image
                    src={image.path}
                    alt={image.description}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 33vw, 25vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    priority={index < 8}
                  />
                </AspectRatio>
              </button>
              <div className="mt-3 flex justify-between font-mono text-xs text-muted-foreground tabular-nums">
                <p>{image.date}</p>
                {image.latitude && image.longitude && (
                  <button
                    onClick={() => handleLocationClick(image)}
                    className="hover:text-black hover:underline transition-colors"
                  >
                    {image.latitude.toFixed(4)}, {image.longitude.toFixed(4)}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Map View */}
      {viewMode === 'map' && (
        <div className="mt-12 h-[calc(100dvh-22.25rem)] md:h-[calc(100dvh-25.5rem)] min-h-[500px] rounded-lg overflow-hidden border">
          <Map center={calculateCenter()} zoom={4}>
            <MapControls showZoom showFullscreen />
            <PhotoMarkers
              images={imagesWithLocation}
              onFullscreen={openZoom}
              pendingFocusImage={pendingFocusImage}
              onFocusHandled={() => setPendingFocusImage(null)}
            />
          </Map>
        </div>
      )}

      {/* Fullscreen zoom */}
      {zoomTarget && (
        <ZoomOverlay
          target={zoomTarget}
          backdropClassName="bg-black/90"
          onClosed={() => setZoomTarget(null)}
        />
      )}
    </div>
  )
}

function PhotoMarkers({
  images,
  onFullscreen,
  pendingFocusImage,
  onFocusHandled,
}: {
  images: ImageData[]
  onFullscreen: (container: HTMLElement, image: ImageData) => void
  pendingFocusImage: ImageData | null
  onFocusHandled: () => void
}) {
  const { map } = useMap()
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const popupImageBoxRef = useRef<HTMLDivElement>(null)

  const handleMarkerClick = useCallback(
    (image: ImageData, index: number) => {
      if (!map) return

      // Close any open popup first
      setActiveIndex(null)

      const container = map.getContainer()
      const height = container.clientHeight

      const targetZoom = 8
      const currentZoom = map.getZoom()

      map.flyTo({
        center: [image.longitude!, image.latitude!],
        zoom: currentZoom > targetZoom ? currentZoom : targetZoom,
        padding: { top: height / 2 },
        duration: 800,
      })

      // Open popup after fly animation completes
      map.once('moveend', () => {
        setActiveIndex(index)
      })
    },
    [map],
  )

  // Handle focus from grid view
  useEffect(() => {
    if (!pendingFocusImage || !map) return

    const index = images.findIndex(
      (img) =>
        img.latitude === pendingFocusImage.latitude &&
        img.longitude === pendingFocusImage.longitude,
    )

    if (index !== -1) {
      // Small delay to ensure map is ready
      setTimeout(() => {
        handleMarkerClick(pendingFocusImage, index)
        onFocusHandled()
      }, 100)
    } else {
      onFocusHandled()
    }
  }, [pendingFocusImage, map, images, handleMarkerClick, onFocusHandled])

  const activeImage = activeIndex !== null ? images[activeIndex] : null

  return (
    <>
      {images.map((image, index) => (
        <MapMarker
          key={index}
          longitude={image.longitude!}
          latitude={image.latitude!}
          onClick={() => handleMarkerClick(image, index)}
        >
          <MarkerContent>
            <div className="size-8 rounded-full overflow-hidden border-2 border-white shadow-lg cursor-pointer hover:scale-110 transition-transform">
              <Image
                src={image.path}
                alt={image.description}
                width={32}
                height={32}
                className="object-cover size-full"
              />
            </div>
          </MarkerContent>
        </MapMarker>
      ))}

      {activeImage && (
        <MapPopup
          longitude={activeImage.longitude!}
          latitude={activeImage.latitude!}
          onClose={() => setActiveIndex(null)}
          className="!p-0 !border-0 !bg-transparent !shadow-none w-[300px] focus:outline-none cursor-default"
        >
          <div
            ref={popupImageBoxRef}
            className="relative aspect-[4/3] w-full overflow-hidden rounded-sm shadow-2xl ring-4 ring-white group isolate"
          >
            <Image
              fill
              src={activeImage.path}
              alt={activeImage.description}
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-90" />

            <div className="absolute bottom-0 left-0 right-0 p-5 flex flex-col justify-end gap-1 text-white transform transition-transform duration-500 group-hover:translate-y-[-4px]">
              <h3 className="text-base text-white drop-shadow-md">
                {activeImage.description}
              </h3>
              <p className="font-mono text-xs text-white/70 tabular-nums">
                {activeImage.date}
              </p>
            </div>

            <button
              onClick={() => {
                if (popupImageBoxRef.current) {
                  onFullscreen(popupImageBoxRef.current, activeImage)
                }
              }}
              className="absolute top-3 right-3 p-2 text-white/70 hover:text-white transition-colors opacity-0 group-hover:opacity-100"
              aria-label="View fullscreen"
            >
              <Maximize className="size-4 drop-shadow-md" />
            </button>
          </div>
        </MapPopup>
      )}
    </>
  )
}
