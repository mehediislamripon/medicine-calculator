import { Globe } from 'lucide-react'
import type { LucideProps } from 'lucide-react'
import type { ComponentType } from 'react'
import { LinkedInIcon } from './Icons.tsx'

interface ProfileLink {
  label: string
  /** Where the link goes, for screen readers and the hover tooltip. */
  describes: string
  href: string
  icon: ComponentType<LucideProps>
}

const LINKS: ProfileLink[] = [
  {
    label: 'LinkedIn',
    describes: 'LinkedIn profile',
    href: 'https://www.linkedin.com/in/mehediislamripon',
    icon: LinkedInIcon,
  },
  {
    label: 'Portfolio',
    describes: 'Portfolio website',
    href: 'https://mehediislamripon.is-a.dev/',
    icon: Globe,
  },
]

/**
 * Who built the calculator, pinned to the foot of the screen. The bar's height
 * is the --credit-bar variable, which the page and the undo notice use to stay
 * clear of it.
 */
export function Credit() {
  return (
    <footer className="fixed inset-x-0 bottom-0 z-20 h-(--credit-bar) border-t border-rule bg-desk pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]">
      <div className="mx-auto flex h-full max-w-5xl items-center justify-between gap-3 px-3 md:px-6 lg:px-8">
        <p className="min-w-0 leading-tight">
          <span className="block truncate text-sm text-print-soft">
            {/* Dropped on the narrowest phones, where the name would otherwise be cut short. */}
            <span className="max-[359px]:hidden">Developed by </span>
            <span className="font-medium text-print">Mehedi Islam Ripon</span>
          </span>
          <span className="block truncate text-xs text-print-faint">Software Engineer</span>
        </p>

        <ul role="list" className="flex shrink-0 items-center gap-1">
          {LINKS.map(({ label, describes, href, icon: LinkIcon }) => (
            <li key={label}>
              {/* An icon on phones, to keep the bar to one short row; icon and word where there is room. */}
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${describes} (opens in a new tab)`}
                title={describes}
                className="flex h-11 min-w-11 items-center justify-center gap-2 rounded-control text-print-soft transition-colors hover:bg-rule/70 hover:text-print active:bg-rule md:px-3 md:font-medium"
              >
                <LinkIcon className="shrink-0" />
                <span className="hidden md:inline">{label}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  )
}
