import { useId } from 'react';

const seq = n => Array.from({ length: n }, (_, i) => i);

export function Logo() {
  return (
    <svg
      width="44"
      height="44"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.45"
      strokeLinecap="round"
      viewBox="0 0 48 48"
      aria-hidden
    >
      <circle cx="21" cy="26" r="16.6" />
      <path d="M5 29Q13 15 27 11M6 34Q16 18 32 15M10 38Q21 22 35 19M8 16L14 19M21 25Q29 29 31 39M25 22Q32 26 35 34M29 20Q35 22 37 28M13 40L23 27M19 42L26 31M28 11L34 3M33 15L42 5Q45 2 46 5Q46 7 44 8M28 41C35 37 38 48 46 39" />
    </svg>
  );
}

export function Rays() {
  return (
    <svg
      viewBox="0 0 32 32"
      className="rays"
      fill="none"
      stroke="#ec9463"
      strokeLinecap="round"
      strokeWidth="3.3"
      aria-hidden
    >
      <path d="M5 13Q7 8 7 3M13 18L23 8M18 26L28 24" />
    </svg>
  );
}

function Star({ x, y, s = 1, c = '#e8a234' }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      fill={c}
      d="M0 -14Q1 -2 10 0Q1 2 0 14Q-1 2 -10 0Q-1 -2 0 -14"
    />
  );
}

function Flower({ x = 0, y = 0, s = 1, n = 8 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {seq(n).map(i => (
        <g key={i} transform={`rotate(${(360 * i) / n})`}>
          <path fill="#c4b18e" d="M-1 2Q-16 -18 -2 -20Q11 -20 3 1Z" />
          <path
            fill="#fff6dc"
            stroke="#ecdfbe"
            strokeWidth=".7"
            d="M0 1C-5 -1 -10 -21 0 -21S6 -4 0 1"
          />
          <path
            d="M-1 -5Q-4 -12 -1 -17M1 -7L2 -14"
            fill="none"
            stroke="#eadcb8"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        </g>
      ))}
      <circle r="7.4" cy="1" fill="#b87127" />
      <circle r="7" fill="#efaa36" />
      <path
        d="M-5 1A5 5 0 0 1 3 -4M-2 3Q1 4 3 0"
        fill="none"
        stroke="#ffdb6e"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </g>
  );
}

function Square({ x, y, tone = 0 }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        x="-30"
        y="-30"
        width="60"
        height="60"
        rx="6"
        fill={['#679880', '#7ea38b', '#5e8a76'][tone]}
        stroke="#e7ce99"
        strokeWidth="4"
      />
      {[0, 90, 180, 270].map(a => (
        <g key={a} transform={`rotate(${a})`}>
          <path
            d="M-27 -26H27"
            stroke="#416f59"
            strokeWidth="2"
            strokeDasharray="3 3"
          />
          <path
            d="M-30 -29H30"
            stroke="#fff2d1"
            strokeWidth="3.8"
            strokeLinecap="round"
            strokeDasharray="1.7 3.3"
          />
          <path
            d="M-26 -25l4 4 2 -4m3 1 2 4 2 -4m3 0 3 4 2 -4m3 0 3 4 2 -4m3 0 3 4 2 -4m3 0 3 4 2 -4"
            stroke="#a4bba0"
            strokeWidth="2.3"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M-21 -19l5 3 -3 -5M-12 -17l2 4 1 -5M12 -18l-3 4 1 -5"
            stroke="#3c7965"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      ))}
      <Flower s={1.03} />
    </g>
  );
}

function Wool({
  x,
  y,
  s = 1,
  color = '#eb855b',
  shade = '#bf573e',
  light = '#ffc899',
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(-10)`}>
      <circle r="44" fill={shade} />
      <ellipse cy="-2" rx="43.5" ry="41.5" fill={color} />
      <g fill="none" strokeWidth="2.1" strokeLinecap="round">
        {seq(6).map(i => (
          <path
            key={i}
            d={`M${-40 + i * 4} ${-12 - i * 4}Q${-16 + i * 6} ${-5 - i * 6} ${-9 + i * 7} ${40 - i * 1.3}`}
            stroke={i % 2 ? shade : light}
          />
        ))}
        <path
          d="M-44 4Q-10 -31 21 -38L34 -27Q-3 -17 -34 25Z"
          fill={color}
          stroke={shade}
        />
        {seq(5).map(i => (
          <path
            key={i}
            d={`M${-42 + i * 2} ${4 + i * 4.6}Q-19 ${-21 + i * 5} ${20 + i * 3} ${-38 + i * 3}`}
            stroke={i % 2 ? shade : light}
          />
        ))}
        <path
          d="M-31 30Q-3 -15 35 -26L42 -7Q10 9 -13 41Z"
          fill={color}
          stroke={shade}
        />
        {seq(6).map(i => (
          <path
            key={i}
            d={`M${-31 + i * 3.8} ${29 + i * 2.2}Q-8 ${-6 + i * 5} ${34 + i * 1.6} ${-25 + i * 4}`}
            stroke={i % 2 ? shade : light}
          />
        ))}
        <path
          d="M17 15Q21 29 20 37M23 10Q26 22 26 32M29 6L31 26M35 3L37 18M-22 19L-37 8M-26 24L-39 15"
          stroke={shade}
        />
        <path
          d="M13 -35Q-9 -25 -28 -7M-14 18Q-6 7 8 -2M-23 1L-10 -10"
          stroke={light}
          strokeWidth="3"
        />
      </g>
    </g>
  );
}

function Tote() {
  const id = useId().replace(/[^a-z0-9]/gi, '');
  const handle = 'M-64 43C-64 -75 62 -75 62 43';
  return (
    <svg viewBox="0 0 405 320" aria-hidden>
      <defs>
        <filter id={id + 'grain'} x="0%" y="0%" height="100%" width="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".78"
            numOctaves="3"
            result="noise"
          />
          <feComposite
            in="noise"
            in2="SourceGraphic"
            operator="in"
            result="cut"
          />
          <feBlend in="SourceGraphic" in2="cut" mode="soft-light" />
        </filter>
        <g id={id + 'patch'}>
          <Square x={0} y={0} />
        </g>
        <g id={id + 'side'}>
          <Square x={0} y={0} tone={1} />
        </g>
      </defs>
      <ellipse
        cx="220"
        cy="284"
        rx="150"
        ry="11"
        fill="#578570"
        opacity=".18"
      />
      <g fill="none" stroke="#63917a" strokeWidth="2.6" strokeLinecap="round">
        <path d="M303 258Q371 210 351 112M346 204Q376 183 382 162M346 148L325 118" />
        <g fill="#81a88a" stroke="none">
          <path d="M352 139Q361 113 338 96Q330 117 352 139M354 167Q350 133 384 124Q383 149 354 167M348 187Q342 153 316 151Q319 179 348 187M357 198Q387 167 399 181Q389 202 357 198M331 226Q359 197 382 212Q367 231 331 226M328 230Q331 209 308 191Q296 220 328 230" />
        </g>
      </g>
      <Star x={97} y={78} s={1.18} />
      <Star x={120} y={48} s={0.55} c="#fffaf0" />
      <Star x={327} y={63} s={0.75} />
      <Star x={363} y={250} c="#fffbec" />
      <g transform="translate(236 60) rotate(8)" strokeLinecap="round">
        <path
          d={handle}
          fill="none"
          stroke="#bc8c56"
          strokeWidth="15"
          transform="translate(0 7)"
        />
        <path d="M-108 52L-84 33H90L100 216L80 236H-100Z" fill="#b48b5b" />
        <path d="M-106 48Q-37 32 88 34L76 53Z" fill="#775c40" />
        <path d="M84 37L96 213L75 233Z" fill="#e2bf89" />
        {seq(28).map(i => (
          <path
            key={i}
            d={`M78 ${51 + i * 6.5}l${8 + i * 0.28} -7`}
            stroke="#c29962"
            strokeWidth="3"
          />
        ))}
        <g transform="translate(-15 0)">
          <rect
            x="-95"
            y="39"
            rx="8"
            width="190"
            height="201"
            fill="#e3be86"
            stroke="#be9967"
            strokeWidth="2"
          />
          {seq(9).map(i => (
            <use
              key={i}
              href={'#' + id + (i % 2 ? 'side' : 'patch')}
              x={((i % 3) - 1) * 60}
              y={83 + Math.floor(i / 3) * 60}
            />
          ))}
          <path d="M-90 45H91M-90 235H90" stroke="#f6deab" strokeWidth="9" />
          <path
            d="M-89 46H91M-89 235H90"
            stroke="#cfa86b"
            strokeWidth="6"
            strokeDasharray="1 5"
          />
          <path
            d="M-90 43H92M-91 232H91"
            stroke="#fff1cc"
            strokeWidth="3"
            strokeDasharray="2 3"
          />
          <path d={handle} stroke="#c3935e" fill="none" strokeWidth="17" />
          <path d={handle} stroke="#efcf96" fill="none" strokeWidth="14" />
          <path
            d={handle}
            stroke="#b7864c"
            fill="none"
            strokeWidth="12"
            strokeDasharray=".35 4.5"
          />
          <path
            d={handle}
            stroke="#fff1c8"
            fill="none"
            strokeWidth="8"
            strokeDasharray=".8 3.6"
          />
        </g>
      </g>
      <path
        d="M120 260C78 285 24 253 36 236S70 253 44 273S-10 269 -32 292"
        stroke="#d87959"
        strokeWidth="3.4"
        fill="none"
        strokeLinecap="round"
      />
      <g transform="translate(106 247) rotate(-24)">
        <path
          d="M0 3V-115Q0 -125 5 -118L1 -109"
          stroke="#9c6334"
          strokeWidth="6"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M-1 0V-116"
          stroke="#ffc65a"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <rect x="-6" y="-73" width="12" height="87" rx="5" fill="#db8f36" />
        <path
          d="M-3 -66V-36"
          stroke="#ffcd7e"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>
      <Wool x={99} y={241} s={1.14} />
      <g opacity=".25" filter={`url(#${id}grain)`}>
        <Wool x={99} y={241} s={1.14} />
      </g>
      <Flower x={154} y={279} s={0.74} />
      <Star x={43} y={163} s={0.68} c="#f4a74b" />
    </svg>
  );
}

function RescueArt() {
  return (
    <g transform="translate(75 72) rotate(-20)">
      <path
        d="M-50 0C-55 -32 -29 -52 0 -49S53 -33 50 0S25 51 0 50S-54 32 -50 0Z"
        fill="none"
        stroke="#895038"
        strokeWidth="3"
      />
      <circle r="32" fill="none" stroke="#af4739" strokeWidth="24" cy="4" />
      <circle r="32" fill="none" stroke="#ee7965" strokeWidth="24" />
      <circle
        r="32"
        fill="none"
        stroke="#fff9e7"
        strokeWidth="25"
        strokeDasharray="18 32.265"
        strokeDashoffset="9"
      />
      {seq(4).map(i => (
        <path
          key={i}
          transform={`rotate(${i * 90})`}
          d="M-35 -16Q-31 -29 -17 -34"
          stroke="#ffbaa1"
          strokeLinecap="round"
          strokeWidth="5"
          fill="none"
        />
      ))}
      <path
        d="M-13 -50l-1 12m27 -12 1 11m-27 87 -1 -10m27 10 1 -10M-49 -12h10M-49 12h10m78 0h10m-10 -24h10"
        stroke="#964332"
        strokeWidth="3"
      />
    </g>
  );
}

function BookArt() {
  return (
    <g transform="translate(76 75) rotate(11)" strokeLinejoin="round">
      <path
        d="M-52 -31Q-33 -40 0 -28Q29 -44 52 -33V39Q25 31 0 44Q-27 34 -52 39Z"
        fill="#8176b7"
        stroke="#695f9c"
        strokeWidth="3"
      />
      <path
        d="M-47 -38Q-19 -43 0 -31Q22 -45 47 -39V32Q17 28 0 40Q-20 29 -47 32Z"
        fill="#fffaf2"
        stroke="#ad94bb"
        strokeWidth="2.2"
      />
      <path d="M0 -31V39" stroke="#c6b6ce" strokeWidth="2" />
      <path d="M15 0V42L21 35L27 40V0Z" fill="#e38770" />
      <path fill="#fef7ed" d="M6 -29Q20 -36 43 -35V25Q25 25 6 32Z" />
      {seq(5).map(i => (
        <path
          key={i}
          transform={`translate(0 ${i * 10})`}
          d="M9 -21Q20 -26 36 -25"
          stroke="#9c92be"
          strokeLinecap="round"
          strokeWidth="3"
          fill="none"
        />
      ))}
      <rect x="-39" y="-24" width="31" height="31" rx="3" fill="#9d97ce" />
      <Flower x={-23.5} y={-8.5} s={0.62} />
      <path
        d="M-38 15Q-27 14 -10 18M-38 22L-21 23"
        stroke="#ae9cc5"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
}

function MagicArt() {
  return (
    <g>
      <path
        d="M84 95C116 73 118 137 137 103"
        fill="none"
        stroke="#447e83"
        strokeWidth="3.3"
        strokeLinecap="round"
      />
      <g transform="translate(77 76) rotate(32)">
        <rect x="-5" y="-51" width="10" height="78" rx="4" fill="#745495" />
        <rect x="-5" y="-51" width="10" height="16" rx="2" fill="#f2ac47" />
      </g>
      <Wool
        x={65}
        y={85}
        s={0.84}
        color="#66a9a2"
        shade="#357573"
        light="#b7ddc9"
      />
      <Star x={104} y={28} s={1.55} c="#de9233" />
      <Star x={127} y={55} s={0.86} c="#e18049" />
      <Star x={40} y={30} s={0.7} c="#458677" />
    </g>
  );
}

function Beanie() {
  return (
    <g transform="translate(68 75) rotate(-15)">
      <path
        d="M-44 22Q-40 -43 0 -43T44 22Z"
        fill="#d27951"
        stroke="#ba613d"
        strokeWidth="3"
      />
      {seq(9).map(i => (
        <path
          key={i}
          d={`M${(i - 4) * 5} -35Q${(i - 4) * 9} -17 ${(i - 4) * 10} 25`}
          fill="none"
          stroke="#edaa77"
          strokeLinecap="round"
          strokeWidth="4"
          strokeDasharray="3 4"
        />
      ))}
      <rect
        x="-48"
        y="10"
        width="96"
        height="30"
        rx="6"
        fill="#f4a471"
        stroke="#b75b3d"
        strokeWidth="3"
      />
      {seq(14).map(i => (
        <path
          key={i}
          d={`M${(i - 7) * 6.4 + 3} 15v20`}
          stroke="#cf7349"
          strokeWidth="3"
          strokeLinecap="round"
        />
      ))}
      <rect x="16" y="15" width="16" height="19" rx="2" fill="#fff1dc" />
    </g>
  );
}

export function Art({ kind }) {
  if (kind === 'tote') return <Tote />;
  const icon = {
    rescue: <RescueArt />,
    import: <BookArt />,
    generate: <MagicArt />,
    hat: <Beanie />,
    flower: (
      <g>
        <circle cx="72" cy="69" r="50" fill="#77a894" />
        <Flower x={72} y={69} s={2.25} n={12} />
      </g>
    ),
    square: (
      <g transform="translate(72 70) rotate(12) scale(1.52)">
        <Square x={0} y={0} />
      </g>
    ),
    yarn: <Wool x={69} y={72} s={1.05} />,
  }[kind];
  return (
    <svg viewBox="0 0 145 140" aria-hidden>
      {icon || <MagicArt />}
      {kind !== 'generate' && (
        <>
          <Star x={18} y={36} s={0.65} />
          <Star
            x={121}
            y={20}
            s={0.85}
            c={kind === 'import' ? '#9783c4' : '#dc7e53'}
          />
          <Star x={124} y={111} s={0.55} c="#fff" />
        </>
      )}
    </svg>
  );
}
