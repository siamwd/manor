import { img } from "../../lib/format";

/*
 * Payment method logo. An uploaded logo (Dashboard → Settings → Payment methods)
 * always wins; otherwise a built-in brand-coloured mark is drawn.
 */

const BN = "'Hind Siliguri','Noto Sans Bengali','Nirmala UI',sans-serif";

function CardMark() {
  return (
    <svg viewBox="0 0 48 48" className="h-full w-full" aria-hidden="true">
      <rect x="5" y="9" width="32" height="22" rx="3.5" fill="#7cc6fb" />
      <rect x="11" y="16" width="32" height="22" rx="3.5" fill="#2f80ed" />
      <rect x="11" y="21" width="32" height="4.5" fill="#1b5fc1" />
      <rect x="15" y="29.5" width="7" height="4.5" rx="1" fill="#ffd166" />
      <rect x="25" y="31" width="13" height="2" rx="1" fill="#bcdcff" />
    </svg>
  );
}

function BkashMark() {
  // folded-paper bird in bKash pink
  return (
    <svg viewBox="0 0 48 48" className="h-full w-full" aria-hidden="true">
      <path d="M8 14 L26 22 L20 36 Z" fill="#E2136E" />
      <path d="M26 22 L40 10 L33 30 Z" fill="#C30F5C" />
      <path d="M20 36 L26 22 L33 30 Z" fill="#9E0C4B" />
      <path d="M33 30 L40 10 L42 24 Z" fill="#F0468D" />
    </svg>
  );
}

function NagadMark() {
  return (
    <svg viewBox="0 0 48 48" className="h-full w-full" aria-hidden="true">
      <circle cx="24" cy="17" r="11" fill="none" stroke="#F7941D" strokeWidth="4" />
      <circle cx="24" cy="17" r="4.5" fill="#EC1C24" />
      <text x="24" y="43" textAnchor="middle" fontFamily={BN} fontWeight="700" fontSize="13" fill="#EC1C24">
        নগদ
      </text>
    </svg>
  );
}

function RocketMark() {
  return (
    <svg viewBox="0 0 48 48" className="h-full w-full" aria-hidden="true">
      <path d="M10 22 L40 6 L30 30 L24 24 Z" fill="#8C3494" />
      <path d="M24 24 L30 30 L26 32 Z" fill="#5E1F66" />
      <path d="M10 22 L24 24 L40 6 Z" fill="#B158BC" />
      <text x="24" y="44" textAnchor="middle" fontFamily={BN} fontWeight="700" fontSize="12" fill="#8C3494">
        রকেট
      </text>
    </svg>
  );
}

function CashMark() {
  return (
    <svg viewBox="0 0 48 48" className="h-full w-full" aria-hidden="true">
      <rect x="5" y="13" width="38" height="22" rx="3" fill="#16a34a" />
      <rect x="9" y="17" width="30" height="14" rx="2" fill="none" stroke="#bbf7d0" strokeWidth="1.5" />
      <circle cx="24" cy="24" r="5" fill="#bbf7d0" />
      <text x="24" y="27.5" textAnchor="middle" fontSize="9" fontWeight="700" fill="#15803d">
        ৳
      </text>
    </svg>
  );
}

function GenericMark({ name }) {
  return (
    <svg viewBox="0 0 48 48" className="h-full w-full" aria-hidden="true">
      <rect x="6" y="6" width="36" height="36" rx="10" fill="#111827" />
      <text x="24" y="31" textAnchor="middle" fontSize="20" fontWeight="700" fill="#fff">
        {(name || "?").slice(0, 1).toUpperCase()}
      </text>
    </svg>
  );
}

const MARKS = { card: CardMark, bkash: BkashMark, nagad: NagadMark, rocket: RocketMark, cod: CashMark };

function markFor(method) {
  if (MARKS[method.code]) return MARKS[method.code];
  if (method.kind === "card") return CardMark;
  if (method.kind === "cod") return CashMark;
  return null;
}

export default function ProviderBadge({ method, size = 40, className = "" }) {
  const Mark = markFor(method);
  return (
    <span className={`flex shrink-0 items-center justify-center ${className}`} style={{ width: size, height: size }}>
      {method.logo ? (
        <img src={img(method.logo)} alt="" className="max-h-full max-w-full object-contain" />
      ) : Mark ? (
        <Mark />
      ) : (
        <GenericMark name={method.name} />
      )}
    </span>
  );
}
