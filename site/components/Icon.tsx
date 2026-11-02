/** Small line icons for the point cards. 20px, stroked, inherit colour. */

const PATHS: Record<string, React.ReactNode> = {
  question: <><circle cx="12" cy="12" r="9" /><path d="M9.3 9.3a2.8 2.8 0 1 1 3.4 3.3c-.5.2-.7.6-.7 1.1v.6" /><path d="M12 17.2h.01" /></>,
  norecord: <><path d="M5 4h10l4 4v12H5z" /><path d="M15 4v4h4" /><path d="M8.5 15.5l7-7" /></>,
  grey: <><circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none" /></>,
  depth: <><path d="M12 3v14" /><path d="M8 13l4 4 4-4" /><path d="M4 20h16" /></>,
  camera: <><rect x="3" y="7" width="18" height="13" rx="2" /><circle cx="12" cy="13.5" r="3.4" /><path d="M8.5 7l1.5-3h4l1.5 3" /></>,
  dish: <><path d="M3.5 15h17" /><path d="M5.5 15a6.5 6.5 0 0 1 13 0" /><path d="M12 8.5V6" /><path d="M3 19h18" /></>,
  lock: <><rect x="4.5" y="10.5" width="15" height="9.5" rx="2" /><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7" /></>,
  chain: <><path d="M9.5 14.5l5-5" /><path d="M13 7.5l1.6-1.6a3.6 3.6 0 0 1 5 5L18 12.5" /><path d="M11 16.5l-1.6 1.6a3.6 3.6 0 0 1-5-5L6 11.5" /></>,
  count: <><path d="M4 19V9" /><path d="M10 19V5" /><path d="M16 19v-7" /><path d="M3 21h18" /></>,
  photo: <><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="8.5" cy="10" r="1.6" /><path d="M21 16l-5-5-5.5 5.5L8 14l-5 5" /></>,
};

export default function Icon({ name }: { name: keyof typeof PATHS | string }) {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name] ?? PATHS.question}
    </svg>
  );
}
