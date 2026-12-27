import Github from '@/components/svg/github'
import Link from 'next/link'

const Footer = () => {
  const currentYear = new Date().getFullYear()

  return (
    <div className="flex items-center justify-between border-t border-black/10 py-8 text-sm">
      <p>1wei.dev © {currentYear}</p>
      <Link
        href="https://github.com/1weiho/1wei.dev"
        target="_blank"
        aria-label="View source on GitHub"
        className="opacity-60 transition-opacity duration-300 hover:opacity-100"
      >
        <Github className="size-4" />
      </Link>
    </div>
  )
}

export default Footer
