// Minimal stroke icon set — Lucide-style, no external dependency.
const PATHS = {
  home: [
    'M3.5 10.5 12 3l8.5 7.5',
    'M5.5 9.5V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.5',
  ],
  study: [
    'M2.5 4.5h6a3.5 3.5 0 0 1 3.5 3.5v12A2.5 2.5 0 0 0 9.5 18H2.5z',
    'M21.5 4.5h-6A3.5 3.5 0 0 0 12 8v12a2.5 2.5 0 0 1 2.5-2.5h7z',
  ],
  game: [
    'M16.8 4.5H7.2A5.2 5.2 0 0 0 2 9.7v4.6a3.6 3.6 0 0 0 6.3 2.4L10 15h4l1.7 1.7a3.6 3.6 0 0 0 6.3-2.4V9.7a5.2 5.2 0 0 0-5.2-5.2z',
    'M6.5 11.5h3M8 10v3',
    'M14.8 12.8h.01M17.2 10.7h.01',
  ],
  trophy: [
    'M8.5 20.5h7M12 16.5v4',
    'M7 3.5h10V9a5 5 0 0 1-10 0z',
    'M7 5.5H4.5a1.5 1.5 0 0 0 1.5 3.5h1',
    'M17 5.5h2.5a1.5 1.5 0 0 1-1.5 3.5h-1',
  ],
  chart: ['M3.5 20.5h17', 'M7.5 16.5v-4', 'M12 16.5V7.5', 'M16.5 16.5v-6'],
  lock: [
    'M5.5 10.5h13v10h-13z',
    'M8.5 10.5V7a3.5 3.5 0 0 1 7 0v3.5',
  ],
  check: ['M19.5 6.5 9.5 16.5 4.5 11.5'],
  play: ['M6.5 4.5 19 12l-12.5 7.5z'],
  download: ['M12 3.5v11', 'm7.5 10 4.5 4.5L16.5 10', 'M4 20.5h16'],
  star: [
    'm12 3.5 2.6 5.4 5.9.8-4.3 4 1.1 5.8L12 16.6l-5.3 2.9 1.1-5.8-4.3-4 5.9-.8z',
  ],
  medal: [
    'M12 15.5a5 5 0 1 0 0-10 5 5 0 0 0 0 10z',
    'M8.8 14 7 20.5l5-2.5 5 2.5-1.8-6.5',
  ],
  spark: [
    'M12 4v3M12 17v3',
    'M4 12h3M17 12h3',
    'M6.6 6.6 8.4 8.4M15.6 15.6l1.8 1.8',
    'M17.4 6.6 15.6 8.4M8.4 15.6l-1.8 1.8',
  ],
  scissors: [
    'M6.5 8.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
    'M6.5 19.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
    'M8.1 7.3 20 19',
    'M8.1 16.7 20 5',
  ],
  app: [
    'M8 2.5h8A1.5 1.5 0 0 1 17.5 4v16A1.5 1.5 0 0 1 16 21.5H8A1.5 1.5 0 0 1 6.5 20V4A1.5 1.5 0 0 1 8 2.5z',
    'M10.5 18.5h3',
  ],
  arrow: ['M5 12h14', 'm13 6 6 6-6 6'],
}

export default function Icon({ name, size = 18, strokeWidth = 2, className = '' }) {
  const paths = PATHS[name]
  if (!paths) return null
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`ic ${className}`}
      aria-hidden="true"
    >
      {paths.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  )
}
