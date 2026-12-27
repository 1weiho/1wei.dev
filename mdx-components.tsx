import { highlightToHtml } from './lib/shiki'
import { parseUrl } from './lib/utils'
import SectionTitle from '@/components/section-title'
import CopyButton from '@/components/ui/copy-button'
import ZoomImage from '@/components/zoom-image'
import type { MDXComponents } from 'mdx/types'

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    wrapper: ({ children }) => (
      <article className="prose mx-auto my-20 md:my-32 prose-headings:font-serif prose-headings:font-normal prose-headings:text-balance prose-h2:mb-8 prose-h2:text-title prose-h3:mt-12 prose-h3:mb-4 prose-h3:text-heading prose-h4:mt-8 prose-h4:mb-2 prose-h4:text-subheading prose-p:my-6 prose-p:leading-7 prose-li:leading-7 prose-img:rounded-lg prose-img:ring-1 prose-img:ring-black/5 prose-hr:border-black/10">
        <SectionTitle />
        {children}
      </article>
    ),
    // Shiki-highlight for fenced code blocks
    pre: async (props) => {
      const child = props.children as React.ReactElement<{
        className?: string
        children?: string
      }>
      const maybeCode = child?.props ? child : null
      const className: string | undefined = maybeCode?.props?.className
      const rawCode: string = String(maybeCode?.props?.children ?? '')
      // Remove trailing newlines to avoid rendering an extra blank line at the end
      const trimmedCode = rawCode.replace(/\n+$/, '')
      const match = className?.match(/language-([\w-]+)/)
      const lang = match?.[1]

      // Highlight only for fenced code blocks with a language
      if (lang && trimmedCode) {
        const html = await highlightToHtml({ code: trimmedCode, lang })
        return (
          <div className="not-prose relative group">
            <CopyButton
              content={trimmedCode}
              className="absolute right-3 top-3 opacity-0 transition-opacity group-hover:opacity-100"
            />
            <div dangerouslySetInnerHTML={{ __html: html }} />
          </div>
        )
      }
      // Fallback to default rendering
      return <pre {...props} />
    },
    code: (props) => {
      return (
        <code
          {...props}
          className="relative rounded-md px-[0.4em] py-[0.2em] font-mono text-[0.875em] font-normal before:content-none after:content-none border"
          style={{
            backgroundColor: 'hsl(0 0% 97%)',
            borderColor: 'hsl(0 0% 89%)',
            color: 'hsl(0 0% 20%)',
          }}
        />
      )
    },
    img: (props) => <ZoomImage {...props} />,
    a: (props) => {
      const href = props.href
      if (href && (href.startsWith('http://') || href.startsWith('https://'))) {
        const domain = parseUrl(href, true)
        return (
          <a
            target="_blank"
            rel="noopener noreferrer"
            {...props}
            className="inline-flex items-baseline gap-1 decoration-black/30 underline-offset-[3px] transition-colors duration-300 hover:decoration-black"
          >
            <img
              src={`https://www.google.com/s2/favicons?domain=${domain}&sz=128`}
              alt={`Favicon of ${domain}`}
              width={16}
              height={16}
              className="inline-block align-baseline flex-shrink-0 rounded-sm"
              style={{
                marginTop: 0,
                marginBottom: 0,
                transform: 'translateY(2px)',
              }}
            />
            {props.children}
          </a>
        )
      }
      return (
        <a
          target="_blank"
          rel="noopener noreferrer"
          {...props}
          className="decoration-black/30 underline-offset-[3px] transition-colors duration-300 hover:decoration-black"
        />
      )
    },
    ...components,
  }
}
