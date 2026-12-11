import type { ReactNode } from 'react'
import { ChevronLeftIcon } from './Icons'

const SUITS = [
  { glyph: '★', className: 'suit--star' },
  { glyph: '♥', className: 'suit--red' },
  { glyph: '♠', className: 'suit--ink' },
  { glyph: '♣', className: 'suit--ink' },
  { glyph: '♦', className: 'suit--red' },
]

export function SuitRow({ className = '' }: { className?: string }) {
  return (
    <span className={`suit-row ${className}`} aria-hidden="true">
      {SUITS.map((suit) => (
        <span key={suit.glyph} className={`suit ${suit.className}`}>
          {suit.glyph}
        </span>
      ))}
    </span>
  )
}

export function Brand() {
  return (
    <div className="brand">
      <SuitRow className="brand__suits" />
      <span className="brand__name">Five Crowns</span>
      <span className="brand__tag">Scorecard</span>
    </div>
  )
}

interface TopBarProps {
  onBack?: () => void
  title?: string
  subtitle?: string
  right?: ReactNode
}

export function TopBar({ onBack, title, subtitle, right }: TopBarProps) {
  return (
    <header className="topbar">
      {onBack ? (
        <button
          type="button"
          className="icon-button icon-button--back"
          onClick={onBack}
          aria-label="Go back"
        >
          <ChevronLeftIcon />
        </button>
      ) : (
        <Brand />
      )}
      {title ? (
        <div className="topbar__titles">
          <span className="topbar__title">{title}</span>
          {subtitle ? (
            <span className="topbar__subtitle">{subtitle}</span>
          ) : null}
        </div>
      ) : null}
      <div className="topbar__spacer" />
      {right}
    </header>
  )
}

const AVATAR_SUITS = ['★', '♥', '♠', '♣', '♦'] as const

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase()
}

export function PlayerAvatar({
  name,
  index = 0,
  small = false,
}: {
  name: string
  index?: number
  small?: boolean
}) {
  const suit = AVATAR_SUITS[index % AVATAR_SUITS.length]!
  const suitClass =
    suit === '♥' || suit === '♦'
      ? 'avatar--red'
      : suit === '★'
        ? 'avatar--star'
        : 'avatar--ink'

  return (
    <span
      className={`avatar ${suitClass} ${small ? 'avatar--small' : ''}`}
      aria-hidden="true"
    >
      <span className="avatar__initials">{initials(name)}</span>
      <span className="avatar__suit">{suit}</span>
    </span>
  )
}
