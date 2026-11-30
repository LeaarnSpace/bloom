import s from "./Brand.module.css";

// The bloom flower mark (Figma lockup "Bloom by Learnspace", 124:1530).
export function BloomMark({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 38 38" fill="none" aria-hidden="true" focusable="false">
      <g stroke="var(--text-primary)" strokeWidth="0.95" fill="var(--surface-accent-1)">
        <path d="M28.5 22.9267C32.6974 22.9267 36.1 21.1686 36.1 19C36.1 16.8314 32.6974 15.0733 28.5 15.0733C24.3026 15.0733 20.9 16.8314 20.9 19C20.9 21.1686 24.3026 22.9267 28.5 22.9267Z" />
        <path d="M20.3494 29.1906C22.4481 32.8256 25.6719 34.8934 27.55 33.809C29.4281 32.7247 29.2493 28.8989 27.1506 25.2639C25.0519 21.6289 21.8281 19.5611 19.95 20.6454C18.0719 21.7298 18.2507 25.5556 20.3494 29.1906Z" />
        <path d="M10.8494 25.2639C8.75072 28.8989 8.5719 32.7247 10.45 33.809C12.3281 34.8934 15.5519 32.8256 17.6506 29.1906C19.7493 25.5556 19.9281 21.7298 18.05 20.6454C16.1719 19.5611 12.9481 21.6289 10.8494 25.2639Z" />
        <path d="M9.5 15.0733C5.30264 15.0733 1.9 16.8314 1.9 19C1.9 21.1686 5.30264 22.9267 9.5 22.9267C13.6974 22.9267 17.1 21.1686 17.1 19C17.1 16.8314 13.6974 15.0733 9.5 15.0733Z" />
        <path d="M17.6506 8.80943C15.5519 5.1744 12.3281 3.10665 10.45 4.19097C8.5719 5.27528 8.75073 9.10107 10.8494 12.7361C12.9481 16.3711 16.1719 18.4389 18.05 17.3546C19.9281 16.2702 19.7493 12.4444 17.6506 8.80943Z" />
        <path d="M27.1506 12.7361C29.2493 9.10107 29.4281 5.27528 27.55 4.19097C25.6719 3.10665 22.4481 5.1744 20.3494 8.80943C18.2507 12.4444 18.0719 16.2702 19.95 17.3546C21.8281 18.4389 25.0519 16.3711 27.1506 12.7361Z" />
        <path
          d="M19 23.4333C21.4485 23.4333 23.4333 21.4485 23.4333 19C23.4333 16.5515 21.4485 14.5667 19 14.5667C16.5515 14.5667 14.5667 16.5515 14.5667 19C14.5667 21.4485 16.5515 23.4333 19 23.4333Z"
          fill="var(--surface-highlight)"
        />
      </g>
    </svg>
  );
}

// "Bloom / BY LEARNSPACE" lockup used in the footer.
export function BloomLockup() {
  return (
    <span className={s.lockup}>
      <BloomMark />
      <span className={s.lockupText}>
        <span className={s.lockupName}>Bloom</span>
        <span className={s.lockupBy}>BY LEARNSPACE</span>
      </span>
    </span>
  );
}

// Header wordmark: lower-case "bloom" set in Manrope Bold 28.
export function BloomWordmark() {
  return <span className={s.wordmark}>bloom</span>;
}
