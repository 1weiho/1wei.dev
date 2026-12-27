import HeroIdentity from '@/components/home/hero-identity'
import BuyMeACoffee from '@/components/svg/buy-me-a-coffee'
import Github from '@/components/svg/github'
import X from '@/components/svg/x'
import Link from 'next/link'

const linkClassName =
  'flex items-center gap-2 hover:text-black duration-300 group text-sm'

const iconClassName =
  'size-5 md:size-4 grayscale-0 md:grayscale opacity-100 md:opacity-50 transition-all duration-300 md:group-hover:grayscale-0 md:group-hover:opacity-100'

// Icon-only on mobile, label stays available to screen readers
const labelClassName = 'sr-only md:not-sr-only'

const Hero = () => {
  return (
    <div>
      <HeroIdentity />

      <p className="mt-6 max-w-2xl text-pretty">
        I am currently a backend developer at Microprogram, where we have built
        a <span className="whitespace-nowrap">world-class</span> public
        bike-sharing system in Taiwan. I have a passion for exploring new
        frontend and backend technologies, and I am deeply inspired by beautiful
        and innovative designs.
      </p>

      <div className="mt-8 flex items-center gap-6">
        <Link
          href="https://x.com/1weiho"
          target="_blank"
          className={linkClassName}
        >
          <X className={iconClassName} />
          <span className={labelClassName}>Twitter</span>
        </Link>

        <Link
          href="https://github.com/1weiho"
          target="_blank"
          className={linkClassName}
        >
          <Github className={iconClassName} />
          <span className={labelClassName}>GitHub</span>
        </Link>

        <Link
          href="https://buymeacoffee.com/1weiho"
          target="_blank"
          className={linkClassName}
        >
          <BuyMeACoffee className={iconClassName} />
          <span className={labelClassName}>Sponsor</span>
        </Link>
      </div>
    </div>
  )
}

export default Hero
