import { cn } from '@/lib/utils'

// One wave period drawn twice side by side, so sliding it left by half loops seamlessly.
const WAVE =
  'M0 40 C 150 10, 300 70, 450 40 S 750 10, 900 40 S 1200 70, 1350 40 S 1650 10, 1800 40 V 100 H 0 Z'
// A shorter, choppier wave for the front layer.
const CHOP =
  'M0 45 C 112 25, 225 65, 337 45 S 562 25, 675 45 S 900 65, 1012 45 S 1237 25, 1350 45 S 1575 65, 1800 45 V 100 H 0 Z'

// Sea-water colours, back to front: deep navy blue, light blue, white foam.
const LAYERS = [
  { color: '#0b4a86', opacity: 0.85, path: WAVE, drift: '22s', swell: '7s', delay: '0s', height: 'h-20', bottom: 6 },
  { color: '#2f9fdc', opacity: 0.75, path: WAVE, drift: '15s', swell: '5.5s', delay: '-2s', height: 'h-16', bottom: 0 },
  { color: '#d6f1ff', opacity: 0.7, path: CHOP, drift: '10s', swell: '4.5s', delay: '-1s', height: 'h-12', bottom: -6 },
]

/** Decorative animated sea waves in three colours along the bottom edge of the parent (which must be `relative`). */
export function SeaWaves({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn('pointer-events-none absolute inset-x-0 bottom-0 overflow-hidden', className)}>
      <div className="relative h-24">
        {LAYERS.map((layer, i) => (
          <div
            key={i}
            className={cn('sea-swell absolute inset-x-0', layer.height)}
            style={{ bottom: layer.bottom, animationDuration: layer.swell, animationDelay: layer.delay }}
          >
            <svg
              className="sea-wave absolute bottom-0 left-0 h-full w-[200%]"
              style={{ animationDuration: layer.drift, animationDelay: `-${i * 3}s` }}
              viewBox="0 0 1800 100"
              preserveAspectRatio="none"
            >
              <path d={layer.path} fill={layer.color} fillOpacity={layer.opacity} />
            </svg>
          </div>
        ))}
      </div>
    </div>
  )
}
