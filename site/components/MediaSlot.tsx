/**
 * An image frame built to look deliberate while it is empty.
 * Drop a file into /public/media and pass its path as `src`.
 */

type Props = {
  src?: string;
  alt?: string;
  caption: string;
  pending: string;
  hint?: string;
  ratio?: string;
};

export default function MediaSlot({ src, alt, caption, pending, hint, ratio = "4 / 3" }: Props) {
  return (
    <figure className="slot">
      {src ? (
        <img src={src} alt={alt ?? caption} />
      ) : (
        <div className="slot-empty" style={{ aspectRatio: ratio }}>
          <div className="slot-body">
            <span className="slot-ic" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <circle cx="8.5" cy="10" r="1.6" />
                <path d="M21 16l-5-5-5.5 5.5L8 14l-5 5" />
              </svg>
            </span>
            <p>{pending}</p>
            {hint ? <small>{hint}</small> : null}
          </div>
        </div>
      )}
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
