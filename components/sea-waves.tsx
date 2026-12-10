import { cn } from '@/lib/utils'

// One wave period drawn twice side by side, so sliding it left by half loops seamlessly.
const WAVE =
  'M0 40 C 150 10, 300 70, 450 40 S 750 10, 900 40 S 1200 70, 1350 40 S 1650 10, 1800 40 V 100 H 0 Z'

const LAYERS = [
  { duration: '26s', opacity: 0.18, offset: 0, height: 'h-16' },
  { duration: '18s', opacity: 0.26, offset: 10, height: 'h-14' },
  { duration: '12s', opacity: 0.35, offset: 20, height: 'h-12' },
]

/** Decorative animated sea waves along the bottom edge of the parent (which must be `relative`). */
export function SeaWaves({ className, color = 'white' }: { className?: string; color?: string }) {
  return (
    <div aria-hidden="true" className={cn('pointer-events-none absolute inset-x-0 bottom-0 overflow-hidden', className)}>
      <div className="sea-swell relative h-20">
        {LAYERS.map((layer, i) => (
          <svg
            key={i}
            className={cn('sea-wave absolute bottom-0 left-0 w-[200%]', layer.height)}
            style={{ animationDuration: layer.duration, animationDelay: `-${i * 3}s`, bottom: -layer.offset / 2 }}
            viewBox="0 0 1800 100"
            preserveAspectRatio="none"
          >
            <path d={WAVE} fill={color} fillOpacity={layer.opacity} />
          </svg>
        ))}
      </div>
    </div>
  )
}
