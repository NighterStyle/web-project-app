'use client'

import Link from 'next/link'
import { StarIcon } from '@heroicons/react/24/solid'
import { cn } from '@/lib/utils'

export interface HeroBannerProps {
  titleLine1: string
  titleLine2: string
  rating: string
  ratingMax?: string
  genres: string[]
  ctaLabel?: string
  ctaHref?: string
  imageUrl?: string | null
  className?: string
}

export function HeroBanner({
  titleLine1,
  titleLine2,
  rating,
  ratingMax = '10',
  genres,
  ctaLabel = 'TRACK FILM',
  ctaHref = '/movie/eclipse',
  imageUrl,
  className,
}: HeroBannerProps) {
  return (
    <section
      className={cn(
        'relative w-full overflow-hidden rounded-xl border border-[#223638] bg-[#142123] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.8)]',
        className
      )}
    >
      {/* Backdrop art layer */}
      <div className="pointer-events-none absolute inset-0">
        {imageUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={imageUrl}
            alt={`${titleLine1} ${titleLine2}`}
            className="h-full w-full object-cover object-right opacity-85"
          />
        ) : (
          <div className="relative h-full w-full overflow-hidden bg-[#0D1617]">
            {/* Spectral emerald sky glow */}
            <div className="absolute -top-24 right-[14%] h-[420px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(46,229,157,0.28)_0%,rgba(30,138,99,0.14)_35%,transparent_72%)] blur-2xl" />
            {/* Warm amber streetlamp reflections */}
            <div className="absolute right-[6%] bottom-0 h-[180px] w-[260px] rounded-full bg-[radial-gradient(circle,rgba(245,185,66,0.16)_0%,transparent_70%)] blur-xl" />
            <div className="absolute right-[42%] bottom-0 h-[140px] w-[200px] rounded-full bg-[radial-gradient(circle,rgba(245,185,66,0.12)_0%,transparent_70%)] blur-xl" />
            {/* Subtle art-deco skyline silhouette */}
            <svg
              viewBox="0 0 1120 380"
              preserveAspectRatio="xMaxYMax slice"
              className="absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="skyFade" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#0D1617" stopOpacity="1" />
                  <stop offset="38%" stopColor="#0D1617" stopOpacity="0.88" />
                  <stop offset="70%" stopColor="#142123" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#0D1617" stopOpacity="0.45" />
                </linearGradient>
                <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2EE59D" stopOpacity="0" />
                  <stop offset="100%" stopColor="#1E8A63" stopOpacity="0.22" />
                </linearGradient>
              </defs>

              {/* Distant spire skyline */}
              <g fill="#101D1F" opacity="0.9">
                <rect x="640" y="130" width="54" height="250" />
                <polygon points="656,130 667,82 678,130" />
                <rect x="708" y="170" width="44" height="210" />
                <rect x="768" y="108" width="58" height="272" />
                <polygon points="782,108 797,44 812,108" />
                <rect x="795" y="20" width="4" height="30" fill="#2EE59D" opacity="0.6" />
                <rect x="840" y="148" width="48" height="232" />
                <rect x="900" y="96" width="66" height="284" />
                <polygon points="914,96 933,56 952,96" />
                <rect x="980" y="140" width="58" height="240" />
                <rect x="1046" y="110" width="84" height="270" />
              </g>

              {/* Foreground gothic facades */}
              <g fill="#0A1112">
                <rect x="480" y="90" width="108" height="290" />
                <rect x="1004" y="60" width="124" height="320" />
              </g>

              {/* Subtle lit windows */}
              <g fill="#F5B942" opacity="0.32">
                <rect x="784" y="136" width="4" height="8" />
                <rect x="796" y="136" width="4" height="8" />
                <rect x="808" y="160" width="4" height="8" />
                <rect x="916" y="128" width="5" height="9" />
                <rect x="932" y="128" width="5" height="9" />
                <rect x="944" y="156" width="5" height="9" />
                <rect x="1028" y="120" width="6" height="10" />
                <rect x="1048" y="120" width="6" height="10" />
                <rect x="1028" y="150" width="6" height="10" />
                <rect x="1068" y="150" width="6" height="10" />
              </g>

              {/* Solitary noir detective silhouette */}
              <g transform="translate(762, 168)" fill="#070C0D">
                {/* Fedora */}
                <ellipse cx="32" cy="24" rx="22" ry="5" />
                <path d="M18 22 C20 6, 44 6, 46 22 Z" />
                {/* Shoulders & trench coat */}
                <path d="M10 46 Q32 34 54 46 L68 188 L46 188 L42 140 L30 140 L24 188 L0 188 Z" />
                {/* Subtle emerald rim light on coat */}
                <path
                  d="M54 46 L67 184"
                  stroke="#2EE59D"
                  strokeOpacity="0.45"
                  strokeWidth="1.5"
                  fill="none"
                />
                <path
                  d="M10 46 L1 184"
                  stroke="#2EE59D"
                  strokeOpacity="0.25"
                  strokeWidth="1.2"
                  fill="none"
                />
              </g>

              {/* Misty street floor */}
              <rect x="0" y="250" width="1120" height="130" fill="url(#mist)" />
              <rect x="0" y="0" width="1120" height="380" fill="url(#skyFade)" />
            </svg>
          </div>
        )}

        {/* Left dark scrim to guarantee crisp text contrast */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0D1617] via-[#0D1617]/85 to-[#0D1617]/45 sm:via-[#0D1617]/82 sm:to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0D1617]/70 to-transparent" />
      </div>

      {/* Foreground Content */}
      <div className="relative z-10 flex min-h-[250px] flex-col justify-center px-6 py-8 sm:min-h-[295px] sm:px-12 sm:py-10 lg:px-14">
        <h1 className="font-display max-w-md sm:max-w-lg text-[#E6EFEF] drop-shadow-[0_4px_20px_rgba(0,0,0,0.6)]">
          <span className="block text-lg font-medium tracking-[0.08em] text-[#C9D6D7] sm:text-2xl lg:text-[1.75rem]">
            {titleLine1}
          </span>
          <span className="mt-1 line-clamp-2 text-3xl font-semibold leading-[1.06] tracking-[0.04em] sm:text-4xl lg:text-[3rem]">
            {titleLine2}
          </span>
        </h1>

        <div className="mt-5 flex flex-wrap items-center gap-3.5">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-[#223638] bg-[#0D1617]/80 px-2.5 py-1 text-xs font-medium text-[#E6EFEF] backdrop-blur-sm">
            <StarIcon className="h-3.5 w-3.5 text-[#F5B942]" />
            <span>{rating}</span>
            <span className="text-[#8FA5A6]">/ {ratingMax}</span>
          </span>

          <span className="text-[11px] font-medium tracking-[0.14em] text-[#8FA5A6] uppercase">
            {genres.join(' • ')}
          </span>
        </div>

        <div className="mt-6">
          <Link
            href={ctaHref}
            className="inline-flex items-center justify-center rounded-lg border border-[#2EE59D]/60 bg-[#1E8A63]/35 px-6 py-2.5 text-xs font-semibold tracking-[0.14em] text-[#E6EFEF] uppercase backdrop-blur-sm transition-all duration-300 hover:border-[#2EE59D] hover:bg-[#1E8A63]/60 hover:text-white hover:shadow-[0_0_20px_-5px_rgba(46,229,157,0.55)] active:scale-[0.98]"
          >
            {ctaLabel}
          </Link>
        </div>
      </div>
    </section>
  )
}

export default HeroBanner
