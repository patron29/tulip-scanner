import React from 'react';

// The tulip from the app icon, drawn so it sits on any background.
const TulipMark = ({ className = 'h-10 w-10', title }) => (
  <svg viewBox="0 0 120 152" className={className} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
    <path d="M55 92h10v58H55z" fill="#3E8E4C" />
    <path d="M56 150C50 118 30 99 4 96c-4 0-5 4-3 9 8 25 28 42 55 45Z" fill="#62B66C" />
    <path d="M64 150c6-32 26-51 52-54 4 0 5 4 3 9-8 25-28 42-55 45Z" fill="#62B66C" />
    <path d="M60 98C30 98 9 77 9 48c0-12 2-22 6-29 3-5 8-5 13-3 5 1 8 3 11 5C45 9 52 0 60 0s15 9 21 21Z" fill="#FF93BD" />
    <path d="M60 98c-8-2-11-10-11-22 0-28 22-52 46-61 6-2 10 0 12 5 3 7 4 17 4 28 0 29-21 50-51 50Z" fill="#FFABCC" />
  </svg>
);

export default TulipMark;
