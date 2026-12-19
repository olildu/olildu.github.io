// Pen doodles for the notebook. Hand-drawn on purpose: wobbly lines, uneven caps, no fills
// except the odd hatch. Everything strokes currentColor so a page can tint it.

function Svg({ className = '', size, children, viewBox = '0 0 64 64', label }) {
  return (
    <svg
      className={`ab-doodle ${className}`}
      viewBox={viewBox}
      width={size}
      height={size}
      aria-hidden={label ? undefined : true}
      role={label ? 'img' : undefined}
      aria-label={label}
    >
      {children}
    </svg>
  );
}

/** A little countertop robot with a pot on its head. */
export function Robot(props) {
  return (
    <Svg {...props}>
      <path d="M31.5 6.5c.4 2.2.2 4.1-.1 6" />
      <circle cx="31.6" cy="5" r="2" />
      <path d="M14.8 14.2c10.6-1.3 23.8-1.1 34.6.2 1.3 6.1 1.5 13.9.6 19.6-11.4 1.2-24.2 1.4-35.6-.1-1-6.3-.8-13.6.4-19.7z" />
      <path d="M22.2 21.5c.1 1.4 0 2.6-.2 3.6M41.4 21.2c.2 1.5.1 2.7-.1 3.8" />
      <path d="M25.8 28.6c3.6 2.2 8.6 2.3 12.4-.2" />
      <path d="M14.3 23.4c-3.1-.4-5.8.6-7.6 3.2M49.9 23.2c3.3-.5 6 .9 7.6 3.6" />
      <path d="M18.6 34.4c-.6 5.6-.5 12 .2 17.3 8.6 1 18.3 1.1 26.8-.1.8-5.4.9-11.7.1-17.4" />
      <path d="M24.4 41.2c5.1-.6 10.6-.6 15.7.1M26.2 46.1c4.1-.4 8.2-.3 12.1.1" />
      <path d="M16.2 57.4c10.4.9 21.6 1 32 .1M20.2 52c-.6 1.9-.6 3.6-.3 5.4M44.1 52c.6 1.8.6 3.6.2 5.3" />
    </Svg>
  );
}

/** A city bus, side view. */
export function Bus(props) {
  return (
    <Svg {...props}>
      <path d="M5.6 18.4c15.2-1.5 33.6-1.7 49.4-.4 2.4 2.6 3.6 9.4 3.4 23.3-17.3 1-35.2 1.1-52.6.2-.8-7.6-.9-15.4-.2-23.1z" />
      <path d="M9.4 23.2c3.4-.3 6.6-.3 9.8 0l-.2 7.2c-3.3.2-6.5.2-9.6-.1zM23.4 23c3.3-.2 6.5-.2 9.7.1l-.1 7.2c-3.2.2-6.4.2-9.6 0zM37.5 23.1c3.3-.2 6.6-.2 9.9.1l-.1 7.1c-3.3.2-6.6.2-9.8 0z" />
      <path d="M51.6 22.8c1.7 1.8 2.9 4.8 3.1 8.4" />
      <path d="M6 35.6c17 .6 34.4.6 51.8-.1" />
      <circle cx="17" cy="42.6" r="4.6" />
      <circle cx="45.6" cy="42.4" r="4.6" />
      <path d="M17 41.6v2M45.6 41.4v2" />
      <path d="M3 50.4c3-.6 5.2.8 8.1.3M54 50.2c2.6-.5 4.3.4 6.6 0" />
    </Svg>
  );
}

/** A phone with a tap ripple. */
export function Phone(props) {
  return (
    <Svg {...props}>
      <path d="M20.4 6.3c7.6-.8 15.6-.7 23.4.1 1.2 16.8 1.3 34.4.2 51.4-7.8.8-15.7.8-23.6 0-1-17.1-1-34.4 0-51.5z" />
      <path d="M28.6 10.6c2.3-.2 4.6-.2 6.8 0" />
      <path d="M23.8 15.4c5.5-.3 11-.3 16.6 0M23.8 47.8c5.5.3 11 .3 16.6 0" />
      <circle cx="32.2" cy="53" r="1.6" />
      <path d="M30 29.4c1.4-.3 2.8.2 3.5 1.4M27.8 26.8c3.1-1.6 6.8-.6 8.6 2.2M25.8 24.4c4.6-3 10.8-1.6 13.6 3.1" />
      <path d="M29.2 35.8c.4-1.3 1.7-2 3-1.5l.2 5.8 3.5.6c1.2.3 1.7 1.3 1.4 2.6l-1 3.2" />
    </Svg>
  );
}

/** A terminal window with a prompt and a cursor. */
export function Terminal(props) {
  return (
    <Svg {...props}>
      <path d="M5.4 11.2c17.6-1.1 35.6-1.2 53.4-.1.8 13.6.9 28 .1 42-17.8 1-35.7 1-53.5 0-.9-14-.9-28 0-41.9z" />
      <path d="M5.8 19.4c17.6.6 35.4.6 53 0" />
      <circle cx="10.4" cy="15.2" r="1.2" />
      <circle cx="15" cy="15.2" r="1.2" />
      <circle cx="19.6" cy="15.2" r="1.2" />
      <path d="M12.2 28.2l6.2 4.4-6.4 4.6" />
      <path d="M22.6 38.4c3.6-.2 7.1-.2 10.6.1" />
      <path d="M12.4 45.2c8.1-.4 16.4-.4 24.6 0" opacity=".45" />
    </Svg>
  );
}

/** Two chat bubbles, one with a heart. */
export function Chat(props) {
  return (
    <Svg {...props}>
      <path d="M8.2 10.6c10.4-.9 21.2-.9 31.6 0 1 5.6 1 11.6 0 17.2-5.8.5-11.6.6-17.4.4l-7.2 6.2.4-6.4c-2.4-.1-4.8-.1-7.3-.3-.9-5.7-.9-11.4-.1-17.1z" />
      <path d="M24 24.4c-3.7-2.4-6.1-4.6-5.8-7.2.2-2.1 2.8-3 4.5-1.6l1.3 1.2 1.2-1.3c1.7-1.6 4.4-.7 4.6 1.5.3 2.7-2.1 4.9-5.8 7.4z" />
      <path d="M33.4 32.6c7.3-.6 14.8-.6 22.2 0 .8 4.9.8 9.8 0 14.7-1.8.1-3.6.2-5.4.2l.4 6-6.6-5.9c-3.6 0-7.2-.1-10.8-.3-.7-4.9-.7-9.8.2-14.7z" />
      <path d="M38.8 40.2c.8.1 1.6.1 2.4 0M44 40.2c.8.1 1.6.1 2.4 0M49.2 40.2c.7.1 1.5.1 2.2 0" />
    </Svg>
  );
}

/** A phone beaming files to a laptop. */
export function Beam(props) {
  return (
    <Svg {...props}>
      <path d="M5.2 22.4c3.8-.4 7.6-.4 11.4 0 .6 8.4.6 16.9 0 25.4-3.8.4-7.6.4-11.4 0-.6-8.5-.6-17 0-25.4z" />
      <path d="M9.4 44.4c1.2-.1 2.4-.1 3.6 0" />
      <path d="M33.8 22.2c7.6-.6 15.4-.6 23 0 .6 5.4.6 10.8 0 16.2-7.6.5-15.4.5-23 0-.6-5.4-.6-10.8 0-16.2z" />
      <path d="M29.6 44.2c10.8.9 21.8.9 32.6 0-.4-1.8-1.6-3.6-3.4-4.4M31.4 40c-1 1.2-1.6 2.6-1.8 4.2" />
      <path d="M20.6 29.2c2.4-.8 5-.8 7.4.2M20.4 35c2.6-.9 5.2-.9 7.8 0M20.8 40.8c2.4-.6 4.8-.6 7.1.2" />
      <path d="M26 26.6l2.4 2.8-2.9 2.2" />
    </Svg>
  );
}

/** A waving hand. */
export function Wave(props) {
  return (
    <Svg {...props}>
      <path d="M22 50c-6.4-5.6-10.8-12.6-12.8-18.4-.8-2.3 2-3.8 3.6-2l6 7.2-4.4-19.6c-.5-2.4 2.8-3.4 3.8-1.2l4.4 14.6-1.8-19.4c-.2-2.6 3.4-3 3.8-.5l2.6 18.4.6-16.4c.1-2.6 3.6-2.6 3.8 0l.8 17.8 2.4-12.2c.5-2.4 3.9-1.9 3.7.6l-1.6 18.6c-.4 6.8-2.6 12.6-6.8 16.6" />
      <path d="M47.4 13.2c2.6 1.6 4.4 4 5.2 7M51.4 8.4c3.4 2.2 5.8 5.4 6.8 9.4" />
    </Svg>
  );
}

/** A rough circle to ring a number with. */
export function Ring({ className = '' }) {
  return (
    <svg className={`ab-ring ${className}`} viewBox="0 0 120 50" preserveAspectRatio="none" aria-hidden="true">
      <path d="M100 8C78 1.6 34 2.4 14 11 0 17-1 33 16 40c22 8.6 70 7 88-1 15-6.8 16-22-2-29.4-14-5.6-34-6-52-4.8" />
    </svg>
  );
}

/** A loose arrow, pointing right. */
export function Arrow({ className = '' }) {
  return (
    <svg className={`ab-arrow ${className}`} viewBox="0 0 80 30" aria-hidden="true">
      <path d="M3 20c14-9.4 34-12.4 64-7.2" />
      <path d="M57.4 5.6c4 2.4 7.6 4.6 10.4 7.4-3.6 2.4-7.4 4.6-11.6 6.6" />
    </svg>
  );
}

/** A hand-drawn checkbox, ticked or empty. */
export function Check({ on = true }) {
  return (
    <svg className="ab-check" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4.2 5.4c5.2-.5 10.4-.6 15.6-.1.5 4.6.5 9.4 0 14-5.2.5-10.4.5-15.6 0-.6-4.6-.6-9.3 0-13.9z" />
      {on && <path className="ab-check__tick" d="M6.6 12.4c1.6 1.4 2.8 2.9 3.8 4.6 2.6-5.4 6.2-10.2 11.6-14.6" />}
    </svg>
  );
}

/** A small star scribble for margins. */
export function Star({ className = '' }) {
  return (
    <svg className={`ab-star ${className}`} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.6l2.6 6.4 6.8.4-5.2 4.4 1.8 6.8-6-3.8-6 3.8 1.8-6.8-5.2-4.4 6.8-.4z" />
    </svg>
  );
}

/** An envelope with a little heart seal. */
export function Envelope(props) {
  return (
    <Svg {...props}>
      <path d="M6.4 16.2c17-1.2 34.2-1.2 51.4 0 .8 10.8.8 21.8 0 32.4-17.2 1-34.4 1-51.6 0-.7-10.8-.6-21.6.2-32.4z" />
      <path d="M7 17.4c8.2 6.6 16.6 12.4 25.2 17.2 8.4-4.8 16.6-10.6 24.8-17.4" />
      <path d="M7.4 47.6c6.6-5.8 13.4-11 20.4-15.4M56.8 47.4c-6.4-5.6-13-10.6-19.8-15" />
      <path d="M32.2 42.2c-2.6-1.8-4.2-3.4-4-5.2.2-1.5 2-2.1 3.2-1.1l.9.9.9-.9c1.2-1.1 3.1-.5 3.2 1.1.2 1.8-1.6 3.4-4.2 5.2z" />
    </Svg>
  );
}
