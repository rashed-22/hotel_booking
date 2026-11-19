/*
 * Animated "done" mark for the booking confirmation (CSS only, see
 * globals.css): the green circle pops in, a ring ripples out twice and the
 * tick draws itself. With reduced motion everything shows at once.
 */
export default function SuccessCheck() {
  return (
    <div className="relative mx-auto h-24 w-24" aria-hidden="true">
      <span className="absolute inset-0 animate-ripple rounded-full bg-green-400" />
      <span className="absolute inset-0 flex animate-pop-in items-center justify-center rounded-full bg-gradient-to-br from-green-400 to-green-600 shadow-xl shadow-green-600/30">
        <svg viewBox="0 0 24 24" fill="none" className="h-12 w-12">
          {/* pathLength="1" lets the "draw" keyframes work for any path length. */}
          <path
            d="M5 12.5 10 17.5 19 7"
            pathLength="1"
            strokeDasharray="1"
            stroke="white"
            strokeWidth="2.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="animate-draw"
          />
        </svg>
      </span>
    </div>
  );
}
