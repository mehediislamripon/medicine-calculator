/*
 * The two marks the app draws itself. Every other icon comes from lucide-react,
 * imported by the component that uses it.
 */

import { Icon } from 'lucide-react'
import type { LucideIconNode, LucideProps } from 'lucide-react'

// Lucide dropped brand icons in version 1. This is the outline "in" it used to
// ship (ISC licence), kept so the LinkedIn link matches the other icons.
const LINKEDIN_OUTLINE: LucideIconNode[] = [
  ['path', { d: 'M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z', key: 'n' }],
  ['rect', { width: '4', height: '12', x: '2', y: '9', key: 'i' }],
  ['circle', { cx: '4', cy: '4', r: '2', key: 'dot' }],
]

/** Takes the same props as a Lucide icon. */
export const LinkedInIcon = (props: LucideProps) => <Icon iconNode={LINKEDIN_OUTLINE} {...props} />

/** The app's mark: a two-tone capsule in the bill's ink and highlighter. */
export function CapsuleMark({ className = 'size-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`shrink-0 ${className}`}>
      <g transform="rotate(-45 12 12)">
        <rect x="2" y="7" width="20" height="10" rx="5" className="fill-highlight" />
        <path d="M12 7h5a5 5 0 0 1 0 10h-5z" className="fill-ink" />
        <rect x="2" y="7" width="20" height="10" rx="5" strokeWidth="1.75" className="fill-none stroke-ink" />
      </g>
    </svg>
  )
}
