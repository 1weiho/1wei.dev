'use client'

import { cn } from '@/lib/utils'
import { X } from 'lucide-react'
import { useRef } from 'react'

/** Button that opens the rest of the projects in a scrollable dialog. */
const MoreProjects = ({ children }: { children: React.ReactNode }) => {
  const dialogRef = useRef<HTMLDialogElement>(null)

  const open = () => {
    // Opening hides the scrollbar, see `globals.css`
    const root = document.documentElement
    root.style.setProperty(
      '--scrollbar-width',
      `${window.innerWidth - root.clientWidth}px`,
    )
    dialogRef.current?.showModal()
  }

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        className="h-10 rounded-full border border-black/10 px-5 text-sm text-black transition-all duration-300 hover:bg-neutral-100 active:scale-95"
        onClick={open}
      >
        More
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="more-projects-title"
        // The content covers the whole dialog, so only the backdrop gets here
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close()
        }}
        className={cn(
          'm-auto max-h-[min(42rem,85dvh)] w-[calc(100%-2rem)] max-w-xl flex-col overflow-hidden rounded-3xl bg-background text-foreground shadow-2xl open:flex',
          'scale-95 opacity-0 transition-all transition-discrete duration-300 ease-out open:scale-100 open:opacity-100 starting:open:scale-95 starting:open:opacity-0',
          'backdrop:bg-black/0 backdrop:transition-all backdrop:transition-discrete backdrop:duration-300 open:backdrop:bg-black/40 starting:open:backdrop:bg-black/0',
          'motion-reduce:transition-none motion-reduce:backdrop:transition-none',
        )}
      >
        <div className="flex shrink-0 items-center justify-between px-6 pt-6 pb-4 md:px-8 md:pt-8">
          <h2
            id="more-projects-title"
            className="font-serif text-heading text-black"
          >
            More projects
          </h2>
          <button
            type="button"
            aria-label="Close"
            // Puts the cross itself, not its hit area, on the right margin
            className="-mr-4 flex size-10 items-center justify-center rounded-full text-black transition-all duration-300 hover:bg-neutral-100 active:scale-95"
            onClick={() => dialogRef.current?.close()}
          >
            <X className="size-4" />
          </button>
        </div>

        <ul className="flex min-h-0 flex-col gap-6 overflow-y-auto overscroll-contain px-6 pt-2 pb-6 md:px-8 md:pb-8">
          {children}
        </ul>
      </dialog>
    </>
  )
}

export default MoreProjects
