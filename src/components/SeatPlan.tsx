import { config } from '../config';

/* Plan geometry, in viewBox units (320 x 400). */
const ROWS = 5;
const PER_SIDE = 3;
const PER_ROW = PER_SIDE * 2;
const TOTAL = ROWS * PER_ROW;
const DESK_W = 30;
const DESK_H = 11;
const GAP = 7;
const AISLE = 44;
const LEFT = 34;
const FIRST_ROW = 104;
const ROW_STEP = 54;
const SIDE_W = PER_SIDE * DESK_W + (PER_SIDE - 1) * GAP;

const seatX = (col: number) =>
  LEFT + (col < PER_SIDE ? 0 : SIDE_W + AISLE) + (col % PER_SIDE) * (DESK_W + GAP);

function Seat({ x, y, open }: { x: number; y: number; open: boolean }) {
  return (
    <g className={open ? 'is-open' : undefined}>
      <rect className="plan-desk" x={x} y={y} width={DESK_W} height={DESK_H} />
      <rect className="plan-chair" x={x + 7} y={y + 16} width={16} height={12} rx={2} />
      <line className="plan-back" x1={x + 6} y1={y + 31} x2={x + 24} y2={y + 31} />
    </g>
  );
}

function Swatch({ open }: { open: boolean }) {
  return (
    <svg className="plan shrink-0" width="24" height="22" viewBox="0 0 24 22" aria-hidden="true">
      <g className={open ? 'is-open' : undefined}>
        <rect className="plan-desk" x="1" y="1" width="22" height="7" />
        <rect className="plan-chair" x="6" y="11" width="12" height="7" rx="1.5" />
        <line className="plan-back" x1="5" y1="20.5" x2="19" y2="20.5" />
      </g>
    </svg>
  );
}

export function SeatPlan() {
  const open = Math.max(0, Math.min(TOTAL, config.seatsMax - config.seatsMin));
  const firm = TOTAL - open;
  const label =
    `Plan of the classroom. At the front are the board and the teacher's table. ` +
    `Facing them are ${TOTAL} desks with chairs, in ${ROWS} rows of ${PER_ROW} with a centre aisle. ` +
    (open > 0
      ? `${firm} are drawn solid and the last ${open} in outline, because the batch is ${config.seatsMin} to ${config.seatsMax} students.`
      : `All ${TOTAL} are drawn solid.`);

  return (
    <figure className="mx-auto w-full max-w-[23rem] lg:mx-0">
      <svg viewBox="0 0 320 400" role="img" aria-label={label} className="plan block h-auto w-full">
        {/* Walls, drawn as poché between the outer and inner faces. */}
        <path className="plan-wall" fillRule="evenodd" d="M12 12H308V388H12Z M20 20H300V380H20Z" />

        {/* Windows on the left wall. */}
        <rect className="plan-window" x={12} y={140} width={8} height={56} />
        <line className="plan-thin" x1={16} y1={140} x2={16} y2={196} />
        <rect className="plan-window" x={12} y={262} width={8} height={56} />
        <line className="plan-thin" x1={16} y1={262} x2={16} y2={318} />

        {/* Door on the right wall, swinging in. */}
        <rect className="plan-gap" x={299} y={60} width={10} height={36} />
        <line className="plan-line" x1={300} y1={60} x2={308} y2={60} />
        <line className="plan-line" x1={300} y1={96} x2={308} y2={96} />
        <line className="plan-line" x1={300} y1={60} x2={264} y2={60} />
        <path className="plan-thin" d="M264 60A36 36 0 0 0 300 96" />

        {/* Board, teacher's chair and table. */}
        <rect className="plan-board" x={96} y={21} width={128} height={4} />
        <text x={230} y={30}>
          Board
        </text>
        <line className="plan-back" x1={153} y1={33} x2={167} y2={33} />
        <rect className="plan-chair" x={153} y={36} width={14} height={10} rx={2} />
        <rect className="plan-table" x={132} y={50} width={56} height={20} />
        <text x={196} y={64}>
          Teacher
        </text>

        {/* Centre aisle. */}
        <text x={160} y={232} textAnchor="middle" transform="rotate(-90 160 232)">
          Aisle
        </text>

        {Array.from({ length: TOTAL }, (_, i) => (
          <Seat
            key={i}
            x={seatX(i % PER_ROW)}
            y={FIRST_ROW + Math.floor(i / PER_ROW) * ROW_STEP}
            open={i >= firm}
          />
        ))}
      </svg>

      <figcaption className="mt-5 flex flex-wrap gap-x-7 gap-y-3 text-[0.9375rem] text-chalk-soft">
        <span className="inline-flex items-center gap-2.5">
          <Swatch open={false} />
          {firm} seats
        </span>
        {open > 0 && (
          <span className="inline-flex items-center gap-2.5">
            <Swatch open />
            Up to {open} more
          </span>
        )}
      </figcaption>
    </figure>
  );
}
