import 'skulpt/dist/skulpt.min.js';
import python from './engine.py?raw';

const runtime = window.Sk;
runtime.configure({ __future__: runtime.python3 });
const program = runtime.importMainWithBody('engine', false, python, false);
export function run(name, ...args) {
  const objects = args.map((a) => runtime.ffi.remapToPy(a));
  return runtime.ffi.remapToJs(runtime.misceval.callsimArray(program.$d[name], objects));
}

export function expand(groups) {
  return run('expand', groups);
}

const row = (count, instruction, repeat = 1) => ({
  count,
  instruction,
  repeat,
});
const panel = [
  row(
    36,
    'Chain 37. Single crochet into the second chain from your hook and each chain across. Turn.'
  ),
  row(
    36,
    'Chain 1, then half double crochet in each stitch across. The turning chain does not count. Turn.',
    10
  ),
  row(
    36,
    'Chain 1. Single crochet across, then fasten off. Keep the edge flat and mark both top corners.'
  ),
];
export const patterns = [
  {
    id: 'tote',
    kind: 'tote',
    name: 'Daisy Tote Bag',
    hook: '4.5 mm',
    yarn: 'Cotton',
    level: 'Intermediate',
    notes:
      'Use worsted cotton in sage, cream and gold. Make two panels (rows 1–12 and 13–24). Steps 25–28 cover assembly and details. US terms. Check your strap length before attaching.',
    rows: expand([
      ...panel,
      ...panel,
      row(
        0,
        'Place the panels together. Slip stitch through both layers down one side, across the bottom and up the other side. Leave the top open. Turn right side out.'
      ),
      row(
        72,
        'Join cream at one seam. Single crochet in each stitch around the opening. Join to the first stitch and fasten off.'
      ),
      row(
        0,
        'Make two handles. Chain 51 and single crochet across from the second chain. Work three more rows of 50 single crochets. Sew ends securely, 6 stitches in from each side of each panel.'
      ),
      row(
        0,
        'Make 9 daisies. Work 8 single crochet in a gold magic ring and join. In cream, work (slip stitch, chain 2, 2 double crochet, chain 2, slip stitch) in each stitch. Sew in a 3 by 3 grid on the front and weave in ends.'
      ),
    ]),
  },
  {
    id: 'flower',
    kind: 'flower',
    name: 'Sunflower Coaster',
    hook: '4 mm',
    yarn: 'Cotton',
    level: 'Beginner',
    notes:
      'Use worsted cotton, gold, sage and ivory. Work in joined rounds. Join each round with a slip stitch. Turning chains do not count. US terms.',
    rows: expand([
      row(
        12,
        'With gold, make a magic ring. Chain 2, then work 12 double crochet into the ring. Pull closed and join.'
      ),
      row(24, 'Change to ivory. Chain 2. Work 2 double crochet in each stitch. Join.'),
      row(
        36,
        'Chain 2. Repeat 1 double crochet, then 2 double crochet in the next stitch, 12 times. Join.'
      ),
      row(
        48,
        'Switch to sage. Chain 1. Repeat a single crochet in each of the next 2 stitches and 2 in the third stitch, 12 times. Join and weave in ends.'
      ),
    ]),
  },
  {
    id: 'hat',
    kind: 'hat',
    name: 'Autumn Ribbed Beanie',
    hook: '5 mm',
    yarn: 'Wool blend',
    level: 'Easy',
    notes:
      'Use stretchy worsted wool. The rectangle runs from crown to turned brim. Check the fit by wrapping the ribbed fabric around your head before seaming. US terms.',
    rows: expand([
      row(42, 'Chain 43. Half double crochet from the second chain to the end. Turn.'),
      row(
        42,
        'Chain 1. Half double crochet through the back loop only of each stitch. Turn.',
        39
      ),
      row(
        42,
        'Fold the rectangle so the first and last rows meet. Slip stitch the two edges together.'
      ),
      row(
        0,
        'Run a long yarn tail through the row ends at the crown twice. Cinch, fasten securely, turn right side out and fold the brim.'
      ),
    ]),
  },
  {
    id: 'square',
    kind: 'square',
    name: 'Garden Granny Square',
    hook: '4 mm',
    yarn: 'Cotton',
    level: 'Intermediate',
    notes:
      'Use gold, ivory and sage cotton. Work in joined rounds. Counts cover stitches only, excluding chains and joins. US terms.',
    rows: expand([
      row(8, 'With gold, work 8 single crochet in a magic ring. Pull closed and join.'),
      row(
        8,
        'Join ivory. In each stitch, make a three-double-crochet cluster, then chain 2. Join to first cluster. Count clusters.'
      ),
      row(
        36,
        'With sage, repeat four times: work (3 double crochet, chain 2, 3 double crochet) in the next space, then 3 double crochet in the following space. Join.'
      ),
      row(
        48,
        'Join cream in a corner. Repeat four times: work (3 double crochet, chain 2, 3 double crochet) in corner, then 3 double crochet in each of the next two gaps. Join and weave in ends.'
      ),
    ]),
  },
];

export const defaults = {
  active: 'example',
  projects: [{ ...patterns[0], id: 'example', demo: true, row: 12, stitch: 18 }],
  saved: [],
  name: 'Maker',
  profile: null,
  sensitivity: 0,
  speed: 1,
  narrate: true,
  wake: 'HookYarn',
  commands: {},
};

export function readState(key = 'hookyarn-v1') {
  try {
    const stored = JSON.parse(localStorage.getItem(key));
    if (stored?.projects && stored?.saved) return { ...defaults, ...stored };
  } catch {}
  return defaults;
}

export function voiceAction(input, wake, commands = {}) {
  const clean = (s) =>
    s
      .toLowerCase()
      .replace(/[^a-zа-яёіїєґ0-9]/g, '')
      .replace(/ярн(?:синк|сінк|синг|сінг|синх)/g, 'hookyarn');
  const line = clean(input).replace(/yarn(sink|sing|sinc|think)/, 'hookyarn');
  const key = clean(wake);
  if (!key || !line.includes(key)) return null;
  const command = line.slice(line.indexOf(key) + key.length);
  if (!command) return null;
  if (/^(stop|pause|stoplistening)$/.test(command)) return ['stop'];
  for (const [action, phrase] of Object.entries(commands)) {
    if (clean(phrase) === command) return [action];
  }
  const jump = command.match(
    /(?:ряд|крок|шаг)(?:номер)?(\d+|один|два|три|четыре|чотири|пять|пять|шесть|шість|семь|сім|восемь|вісім|девять|девять|десять)$/
  );
  if (jump) {
    const words = [
      '',
      'один',
      'два',
      'три',
      'четыре',
      'пять',
      'шесть',
      'семь',
      'восемь',
      'девять',
      'десять',
    ];
    const uk = [
      '',
      'один',
      'два',
      'три',
      'чотири',
      'пять',
      'шість',
      'сім',
      'вісім',
      'девять',
      'десять',
    ];
    return ['row', Number(jump[1]) || Math.max(words.indexOf(jump[1]), uk.indexOf(jump[1]))];
  }
  if (/стоп|пауза|останов|зупини/.test(command)) return ['stop'];
  if (/скільки|сколько|осталось|залишил/.test(command)) return ['left'];
  if (/наступн|следующ/.test(command)) return ['next'];
  if (/отмен|скасу|мінус|минус|відніми|убав/.test(command)) return ['minus'];
  if (/читай|прочти|повтор/.test(command)) return ['read'];
  if (/добав|додай|плюс/.test(command)) return ['plus'];
  const num = command.match(
    /(?:start|goto)?(?:row|round|step)(\d+|one|two|three|four|five|six|seven|eight|nine|ten)$/
  );
  if (num)
    return [
      'row',
      Number(num[1]) ||
        'zero one two three four five six seven eight nine ten'.split(' ').indexOf(num[1]),
    ];
  if (/(left|remaining|howmany)/.test(command)) return ['left'];
  if (/next(row|step|round)/.test(command)) return ['next'];
  if (/(undo|subtract|minus)/.test(command)) return ['minus'];
  if (/(stop|pause)/.test(command)) return ['stop'];
  if (/(read|repeat)/.test(command)) return ['read'];
  if (/(add|plus|count|stitch)/.test(command)) return ['plus'];
  return null;
}
