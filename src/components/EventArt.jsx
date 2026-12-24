/**
 * One original line drawing per event, in a 200 x 200 box. Every drawing is painted twice: once wide and faint
 * (the glow), once thin and bright. `.k` strokes are gold, `.f` shapes are filled, `mv-*` parts move (see stage.css).
 */
const TAU = Math.PI * 2
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i))
const at = (a, r, cx = 100, cy = 100) => `${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`
const spokes = (n, r1, r2, off = 0, cx = 100, cy = 100) => range(n, (i) => `M${at((i / n) * TAU + off, r1, cx, cy)}L${at((i / n) * TAU + off, r2, cx, cy)}`).join('')
const star = (cx, cy, r) => `M${cx} ${cy - r}Q${cx} ${cy} ${cx + r} ${cy}Q${cx} ${cy} ${cx} ${cy + r}Q${cx} ${cy} ${cx - r} ${cy}Q${cx} ${cy} ${cx} ${cy - r}Z`

const ART = {
  // a crown and a tiara under two stage lights
  'mr-mrs': () => (
    <>
      <path className="mv-beam" d="M22 6L70 176M22 6L118 176M178 6L82 176M178 6L130 176" opacity=".32" />
      <path d="M14 0l16 0l-4 12h-8zM170 0l16 0l-4 12h-8z" />
      <g className="mv-float">
        <path d="M34 118L26 74L46 94L62 62L78 94L98 74L90 118Z M34 126H90 M36 134H88" />
        <path className="k" d="M34 118H90M34 126V134M90 126V134M47 122h30" />
        <path className="k f" d={[[26, 70], [62, 57], [98, 70]].map(([x, y]) => `M${x - 4} ${y}a4 4 0 1 0 8 0a4 4 0 1 0 -8 0`).join('')} />
        <path d="M62 100l7 9l-7 9l-7-9z" />
      </g>
      <g className="mv-float mv-late">
        <path className="k" d="M104 128Q140 100 176 128M108 134Q140 110 172 134" />
        <path d="M104 128Q112 96 122 108Q128 78 140 66Q152 78 158 108Q168 96 176 128M122 108Q130 96 140 88Q150 96 158 108M140 66V88" />
        <path className="f" d="M137 62a3 3 0 1 0 6 0a3 3 0 1 0-6 0M119 105a3 3 0 1 0 6 0a3 3 0 1 0-6 0M155 105a3 3 0 1 0 6 0a3 3 0 1 0-6 0" />
        <path className="k" d="M140 94l6 8l-6 8l-6-8z" />
      </g>
      <path d="M30 176H170M44 184H156M58 192H142" opacity=".6" />
      <path className="k f mv-blink" d={star(100, 36, 9) + star(58, 34, 5) + star(144, 36, 5) + star(100, 152, 6)} />
    </>
  ),

  // the wheel turns under its pointer
  spinwheel: () => (
    <>
      <circle cx="100" cy="104" r="84" />
      <g className="mv-spin" style={{ transformOrigin: '100px 104px' }}>
        <circle cx="100" cy="104" r="76" />
        <path d={spokes(12, 18, 76, 0, 100, 104)} />
        <path className="k" d={range(6, (i) => { const a = (i / 6) * TAU; return `M${at(a, 66, 100, 104)}A66 66 0 0 1 ${at(a + TAU / 12, 66, 100, 104)}M${at(a, 58, 100, 104)}A58 58 0 0 1 ${at(a + TAU / 12, 58, 100, 104)}` }).join('')} />
        <path className="f" d={range(12, (i) => { const [x, y] = at((i / 12) * TAU + TAU / 24, 44, 100, 104).split(' ').map(Number); return star(x, y, i % 2 ? 6 : 3) }).join('')} />
      </g>
      <path className="f" d={range(24, (i) => { const [x, y] = at((i / 24) * TAU, 80, 100, 104).split(' ').map(Number); return `M${x - 1.6} ${y}a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0` }).join('')} />
      <circle className="k" cx="100" cy="104" r="16" /><circle className="k f" cx="100" cy="104" r="5" />
      <path className="k f" d="M90 6H110L100 32Z" />
    </>
  ),

  // a folded-paper bird leaning in for the pick
  'peck-pick': () => (
    <>
      <g className="mv-peck" style={{ transformOrigin: '60px 150px' }}>
        <path d="M118 40L150 58L132 84L92 74Z M118 40L132 84 M92 74L118 40 M92 74L40 108L70 150L112 128L132 84 M40 108L112 128 M70 150L92 74 M40 108L10 84L24 122L40 108 M24 122L10 140L70 150 M112 128L92 74" />
        <path className="k" d="M150 58L188 96L132 84M150 58L146 87M188 96L146 87" />
        <circle className="k f" cx="126" cy="62" r="4" />
        <path d="M74 150V178M74 178L62 186M74 178L86 186M92 139V174M92 174L80 182M92 174L104 182" />
      </g>
      <path className="f" d={[[150, 178], [166, 170], [182, 180], [134, 184]].map(([x, y]) => `M${x - 5} ${y}a5 5 0 1 0 10 0a5 5 0 1 0-10 0`).join('')} opacity=".75" />
      <path className="k f mv-blink" d={star(170, 134, 8) + star(152, 24, 5)} />
      <path d="M8 192H192" opacity=".5" />
    </>
  ),

  // the vault, and the beams in front of it
  'the-heist': () => (
    <>
      <circle cx="100" cy="100" r="88" /><circle cx="100" cy="100" r="78" /><circle cx="100" cy="100" r="50" />
      <path d={spokes(16, 78, 88)} />
      <path className="f" d={range(8, (i) => { const [x, y] = at((i / 8) * TAU + 0.2, 64).split(' ').map(Number); return `M${x - 4.5} ${y}a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0` }).join('')} />
      <g className="mv-dial" style={{ transformOrigin: '100px 100px' }}>
        <path d={spokes(40, 42, 47)} />
        <path className="k" d={range(5, (i) => `M${at((i / 5) * TAU - Math.PI / 2, 14)}L${at((i / 5) * TAU - Math.PI / 2, 37)}`).join('')} />
        <path className="k f" d={range(5, (i) => { const [x, y] = at((i / 5) * TAU - Math.PI / 2, 38).split(' ').map(Number); return `M${x - 4} ${y}a4 4 0 1 0 8 0a4 4 0 1 0-8 0` }).join('')} />
      </g>
      <circle className="k" cx="100" cy="100" r="14" />
      <path className="k f" d="M100 92a5 5 0 0 1 3 9l2.500 8h-11l2.500-8a5 5 0 0 1 3-9z" />
      <path className="mv-beam" d="M0 40L200 88M0 168L200 122M0 128L200 176" stroke="#FF7A6B" opacity=".75" />
    </>
  ),

  // a terminal asking for permission
  sudo: () => (
    <>
      <path d="M14 30Q14 18 26 18H174Q186 18 186 30V152Q186 164 174 164H26Q14 164 14 152Z M14 42H186" />
      <path className="f" d="M26 30a4 4 0 1 0 8 0a4 4 0 1 0-8 0M40 30a4 4 0 1 0 8 0a4 4 0 1 0-8 0" />
      <path className="k f" d="M54 30a4 4 0 1 0 8 0a4 4 0 1 0-8 0" />
      <path className="k" d="M30 58L42 68L30 78" strokeWidth="2.600" />
      <text x="52" y="75" className="f art__type">sudo</text>
      <path className="k f mv-caret" d="M104 60h11v17h-11z" />
      <path className="mv-type" pathLength="1" d="M30 96H92M100 96H132M44 110H78M86 110H150M44 124H112M58 138H96M104 138H128" />
      <path className="k" d="M160 88l-8 8l8 8M168 112l8 8l-8 8" />
      <path d="M84 164L78 184H122L116 164M62 184H138" />
    </>
  ),

  // a chip with ideas running out of it in every direction
  hackathon: () => {
    const legs = [70, 85, 100, 115, 130]
    return (
      <>
        <path d="M62 62H138V138H62Z M70 70H130V130H70Z" />
        <path d={legs.map((n, i) => { const o = (i - 2) * 9; const d = 30 - Math.abs(i - 2) * 7; return `M${n} 62V${62 - d}L${n + o} ${44 - d - 4}V${8 + Math.abs(i - 2) * 6}M${n} 138V${138 + d}L${n + o} ${160 + d}V${192 - Math.abs(i - 2) * 6}M62 ${n}H${62 - d}L${40 - d} ${n + o}H${8 + Math.abs(i - 2) * 6}M138 ${n}H${138 + d}L${160 + d} ${n + o}H${192 - Math.abs(i - 2) * 6}` }).join('')} />
        <path className="k mv-run" pathLength="1" d="M85 62V39L76 12M115 62V39L124 12M62 85H39L12 76M138 115H161L188 124M100 138V192M62 115H39L12 124M138 85H161L188 76" />
        <path className="f" d={legs.flatMap((n, i) => { const e = Math.abs(i - 2) * 6; const o = n + (i - 2) * 9; return [[o, 8 + e], [o, 192 - e], [8 + e, o], [192 - e, o]] }).map(([x, y]) => `M${x - 2.6} ${y}a2.600 2.600 0 1 0 5.200 0a2.600 2.600 0 1 0-5.200 0`).join('')} />
        <path className="k" d="M106 76L82 106H98L92 126L118 94H102Z" />
        <path className="k f mv-blink" d={star(76, 78, 5) + star(124, 122, 5)} />
      </>
    )
  },

  // a poster on its easel
  poster: () => (
    <>
      <path d="M40 20H160V140H40Z M48 28H152V132H48Z" />
      <path d="M100 4V20M70 140L48 194M130 140L152 194M100 140V180M62 160H138" />
      <path className="k" d="M94 4h12" />
      <circle cx="78" cy="62" r="20" /><path className="k f" d="M78 62V42A20 20 0 0 1 97 68Z" />
      <path className="mv-type" pathLength="1" d="M108 46H142M108 56H136M108 66H142M108 76H126" />
      <path d="M58 122V108H68V122M76 122V98H86V122M94 122V104H104V122" />
      <path className="k mv-run" pathLength="1" d="M58 100L81 90L99 96L122 84L142 92" />
      <path d="M112 122H142M112 112H142M54 122H144" />
      <path className="k f mv-blink" d={star(176, 34, 8) + star(24, 60, 5)} />
    </>
  ),

  // pages rising off the pile
  paper: () => {
    const sheet = (y) => `M100 ${y}L172 ${y + 36}L100 ${y + 72}L28 ${y + 36}Z`
    return (
      <>
        {[108, 100, 92].map((y) => <path key={y} d={sheet(y)} opacity=".55" />)}
        <g className="mv-float"><path d={sheet(66)} /><path d="M70 90L106 108M60 96L96 114M80 84L116 102" /><path className="k" d="M104 124L140 106M112 128L148 110" /></g>
        <g className="mv-float mv-late">
          <path d={sheet(16)} />
          <path className="k" d="M58 53L78 60L88 44L108 56L122 38L144 50" />
          <path d="M52 56L96 78M84 30L124 50" opacity=".7" />
          <path className="k f" d="M85 44a3 3 0 1 0 6 0a3 3 0 1 0-6 0M119 38a3 3 0 1 0 6 0a3 3 0 1 0-6 0" />
        </g>
        <path d="M28 144V152L100 188L172 152V144" />
        <path className="k f mv-blink" d={star(172, 28, 7) + star(26, 74, 5)} />
      </>
    )
  },

  // the board, two tokens and a die
  techludo: () => (
    <>
      <path d="M16 16H184V184H16Z M83 16V184M117 16V184M16 83H184M16 117H184" />
      <path d={range(4, (i) => { const p = 16 + (i + 1) * 13.4; const q = 117 + (i + 1) * 13.4; return `M83 ${p}H117M83 ${q}H117M${p} 83V117M${q} 83V117` }).join('') + 'M94.300 16V83M105.700 16V83M94.300 117V184M105.700 117V184M16 94.300H83M16 105.700H83M117 94.300H184M117 105.700H184'} opacity=".55" />
      <path className="k" d="M83 83L117 117M117 83L83 117M83 83H117V117H83Z" />
      <path d={[[26, 26], [127, 26], [26, 127], [127, 127]].map(([x, y]) => `M${x} ${y}h47v47h-47z`).join('')} />
      <path className="f" d={[[40, 40], [59, 40], [40, 59], [59, 59], [141, 141], [160, 141], [141, 160], [160, 160]].map(([x, y]) => `M${x - 5} ${y}a5 5 0 1 0 10 0a5 5 0 1 0-10 0`).join('')} />
      <g className="mv-hop"><path className="k f" d="M144 60Q144 44 150.500 42A7 7 0 1 1 156 42Q162 44 162 60Z" /></g>
      <g className="mv-tumble" style={{ transformOrigin: '50px 150px' }}><path className="k" d="M34 134H66V166H34Z" /><path className="k f" d={[[42, 142], [58, 142], [50, 150], [42, 158], [58, 158]].map(([x, y]) => `M${x - 2.8} ${y}a2.800 2.800 0 1 0 5.600 0a2.800 2.800 0 1 0-5.600 0`).join('')} /></g>
    </>
  ),

  // a stopwatch with no patience
  'rapid-fire': () => (
    <>
      <circle cx="100" cy="112" r="74" /><circle cx="100" cy="112" r="64" />
      <path d="M90 14H110V28H90ZM100 28V38M154 48L164 38M160 54L170 44M158 36L172 50" />
      <path d={spokes(60, 58, 62, 0, 100, 112)} opacity=".7" /><path className="k" d={spokes(12, 53, 62, 0, 100, 112)} />
      <path className="k mv-run" pathLength="1" d={`M${at(-Math.PI / 2, 69, 100, 112)}A69 69 0 0 1 ${at(1.9, 69, 100, 112)}`} strokeWidth="4" />
      <path className="k f mv-zap" d="M110 66L74 120H97L88 158L128 102H104Z" />
      <path className="mv-beam" d="M2 84H18M-2 104H14M2 124H18M8 144H22" />
    </>
  ),
}

export default function EventArt({ id, className = '' }) {
  const draw = ART[id]
  if (!draw) return null
  return (
    <svg className={`art ${className}`} viewBox="-4 -4 208 208" aria-hidden="true" focusable="false">
      <g className="art__halo">{draw()}</g>
      <g className="art__line">{draw()}</g>
    </svg>
  )
}
