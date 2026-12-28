"""Compares GPS test runs, and makes a chart you open in a browser. Nothing to install.

    python gps_chart.py results/*.csv        writes results/chart.html

Only compare runs from the same day and spot. Runs labelled A, A2 or A-anything are GPS alone: do one first and one last.
"""
import argparse
import csv
import glob
import html
import os
import re
import statistics

PASS, FAIL = 3, 6   # dB lost: up to 3 is good enough, over 6 is a fail
LOWEST = 15         # satellites lower than this many degrees are too jumpy to compare
WEAKEST = 25        # and so are ones this faint with GPS alone


def is_alone(run):
    return bool(re.match(r'A(?![a-z])', run['label'], re.I))


def load(path):
    with open(path, newline='', encoding='utf-8') as f:
        rows = list(csv.DictReader(f))
    if not rows or 'satellites' not in rows[0]:
        return None
    length = float(rows[-1]['seconds'])
    rows = [r for r in rows if float(r['seconds']) >= length / 10]  # skip the start, while your hands move away
    strengths, heights = {}, {}
    for r in rows:
        for part in r['satellites'].split():
            name, height, strength = part.split(':')
            strengths.setdefault(name, []).append(int(strength))
            heights[name] = int(height)
    best = [float(r['best4_db_hz']) for r in rows if r['best4_db_hz']]
    return {
        'label': rows[0]['label'], 'file': os.path.basename(path), 'time': statistics.median(int(r['utc']) for r in rows),
        'minutes': length / 60, 'heard': statistics.mean(int(r['satellites_heard']) for r in rows),
        'used': statistics.mean(int(r['satellites_used']) for r in rows),
        'position': 100 * statistics.mean(int(r['has_position']) for r in rows),
        # Fewer than 4 satellites in most rows means there is no fair number to show.
        'best4': statistics.mean(best) if len(best) * 2 > len(rows) else None,
        # A satellite heard less than half the time counts as lost.
        'middle': {n: statistics.median(v) for n, v in strengths.items() if len(v) * 2 > len(rows)}, 'heights': heights,
    }


def compare(runs):
    """Change against GPS alone, satellite by satellite. Between two A runs it uses the value in between, as satellites move."""
    alone = [r for r in runs if is_alone(r)]
    for run in runs:
        run['change'] = run['lost'] = None
        if run in alone or not alone:
            continue
        before = max((a for a in alone if a['time'] <= run['time']), key=lambda a: a['time'], default=None)
        after = min((a for a in alone if a['time'] > run['time']), key=lambda a: a['time'], default=None)
        first, last = before or after, after or before
        part = (run['time'] - first['time']) / (last['time'] - first['time']) if first is not last else 0
        changes, lost = [], 0
        for name, a in first['middle'].items():
            b = last['middle'].get(name, 0)
            if min(a, b) < WEAKEST or min(first['heights'][name], last['heights'][name]) < LOWEST:
                continue
            if name in run['middle']:
                changes.append(run['middle'][name] - (a + (b - a) * part))
            else:
                lost += 1
        if len(changes) + lost >= 4:
            run['lost'] = lost
            run['change'] = statistics.mean(changes) if changes else None
    drift = None
    if len(alone) > 1:
        a, b = alone[0]['middle'], alone[-1]['middle']
        both = [abs(a[n] - b[n]) for n in a if n in b and min(a[n], b[n]) >= WEAKEST and alone[0]['heights'][n] >= LOWEST]
        drift = statistics.mean(both) if both else None
    return drift


def verdict(run):
    if is_alone(run):
        return 'The comparison'
    if run['lost'] is None:
        return 'Can\'t tell'
    if run['change'] is None or run['change'] < -FAIL or run['lost'] >= 3:
        return 'Fail'
    return 'Good enough' if run['change'] >= -PASS and run['lost'] <= 1 else 'Borderline'


def bars(title, note, runs, value, low, high, step, lines=()):
    """A bar for each run. low and high are the ends of the scale."""
    left, width, row = 150, 520, 40
    x = lambda v: left + (min(max(v, low), high) - low) / (high - low) * width
    bottom = 34 + row * len(runs)
    out = [f'<h2>{title}</h2><p>{note}</p><svg viewBox="0 0 740 {bottom + 28}" role="img" aria-label="{title}. The table below has every number.">']
    for v in range(low, high + 1, step):
        out.append(f'<line class="grid" x1="{x(v):.1f}" x2="{x(v):.1f}" y1="26" y2="{bottom}"/><text class="soft" x="{x(v):.1f}" y="{bottom + 18}" text-anchor="middle">{v}</text>')
    for v, name in lines:
        out.append(f'<line class="limit" x1="{x(v):.1f}" x2="{x(v):.1f}" y1="26" y2="{bottom}"/><text class="soft" x="{x(v):.1f}" y="18" text-anchor="middle">{name}</text>')
    for i, run in enumerate(runs):
        v, y = value(run), 34 + i * row
        label = html.escape(run['label'])
        out.append(f'<text x="{left - 12}" y="{y + 17}" text-anchor="end">{label[:18]}</text>')
        if v is None:
            out.append(f'<text class="soft" x="{left + 8}" y="{y + 17}">not enough satellites</text>')
            continue
        a, b = sorted((x(0), x(v)))
        r = min(4, (b - a) / 2)
        # Rounded at the data end, square at zero.
        shape = (f'M{a:.1f} {y}H{b - r:.1f}q{r} 0 {r} {r}V{y + 24 - r}q0 {r} {-r} {r}H{a:.1f}Z' if v >= 0 else
                 f'M{b:.1f} {y}H{a + r:.1f}q{-r} 0 {-r} {r}V{y + 24 - r}q0 {r} {r} {r}H{b:.1f}Z')
        text = f'{v:.1f}' if low >= 0 else f'{v:+.1f}'
        out.append(f'<g class="bar" tabindex="0"><title>{label}: {text} dB, {run["heard"]:.0f} satellites heard</title>'
                   f'<rect class="hit" x="{left}" y="{y - 6}" width="{width}" height="36"/><path d="{shape}"/><text x="{b + 8:.1f}" y="{y + 17}">{text}</text></g>')
    return ''.join(out) + '</svg>'


STYLE = '''
:root{--page:#fff;--ink:#191919;--soft:#666;--grid:#e6e6e6;--bar:#257de0}
@media (prefers-color-scheme:dark){:root{--page:#191919;--ink:#efefef;--soft:#9c9c9c;--grid:#333;--bar:#3a8be8}}
body{max-width:760px;margin:24px auto;padding:0 16px;background:var(--page);color:var(--ink);font:16px/1.5 system-ui,sans-serif}
h2{margin:32px 0 0;font-size:19px}p{margin:4px 0 12px;color:var(--soft)}svg{width:100%;height:auto;font-size:14px}
svg text{fill:var(--ink)}svg .soft{fill:var(--soft);font-size:12px}.grid{stroke:var(--grid)}.limit{stroke:var(--soft);stroke-width:1.5;stroke-dasharray:6 4}
.bar path{fill:var(--bar)}.hit{fill:transparent}.bar:hover path,.bar:focus path{opacity:.8}
.scroll{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:14px}th,td{padding:6px 8px;border-bottom:1px solid var(--grid);text-align:left}
'''


def page(runs, drift):
    number = lambda v, form: '-' if v is None else format(v, form)
    tested = [r for r in runs if not is_alone(r)]
    parts = [bars('Signal strength in each run', 'Average of the 4 strongest GPS satellites, in dB-Hz. Longer is better.', runs, lambda r: r['best4'], 0, 50, 10)]
    if any(r['lost'] is not None for r in tested):
        lowest = min([-9] + [int(r['change']) - 2 for r in tested if r['change'] is not None])
        parts.append(bars('Change compared with GPS alone', 'The same satellites in both runs, in dB. Closer to 0 is better.', tested, lambda r: r['change'],
                          lowest - lowest % 3, 3, 3, [(-PASS, f'Good enough: -{PASS}'), (-FAIL, f'Fail: -{FAIL}')]))
    if drift is None:
        steady = 'There is only one GPS-alone run (label A), so I can\'t tell how much the sky changed by itself. Do one first and one last.'
    else:
        steady = f'Between the first and last GPS-alone runs, satellites changed by {drift:.1f} dB on their own.' + (
            ' That is a lot: repeat the test before trusting it.' if drift > PASS else ' Differences smaller than that don\'t count.')
    rows = ''.join('<tr>' + ''.join(f'<td>{html.escape(str(c))}</td>' for c in (
        r['label'], number(r['best4'], '.1f'), number(r['change'], '+.1f'), number(r['lost'], 'd'), f'{r["heard"]:.0f}', f'{r["used"]:.0f}',
        f'{r["position"]:.0f}%', f'{r["minutes"]:.0f}', verdict(r))) + '</tr>' for r in runs)
    heads = ''.join(f'<th>{h}</th>' for h in ('Run', 'Best 4 (dB-Hz)', 'Change (dB)', 'Satellites lost', 'Heard', 'Used', 'Had a position', 'Minutes', 'Result'))
    return (f'<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>GPS test</title><style>{STYLE}</style>'
            f'<h1>GPS test</h1><p>{steady}</p>{"".join(parts)}<h2>Every number</h2><div class="scroll"><table><tr>{heads}</tr>{rows}</table></div></html>')


def main():
    ask = argparse.ArgumentParser(description='Compares GPS test runs in a chart.')
    ask.add_argument('files', nargs='+')
    ask.add_argument('--out', help='where to save the chart. Normally chart.html beside the first file')
    args = ask.parse_args()
    paths = sorted({p for f in args.files for p in (glob.glob(f) or [f])})  # Windows leaves *.csv for us to look up
    runs = sorted(filter(None, map(load, paths)), key=lambda r: r['time'])
    if not runs:
        raise SystemExit('Those files have no GPS readings in them.')
    if max(r['time'] for r in runs) - min(r['time'] for r in runs) > 3 * 3600:
        print('These runs are more than 3 hours apart, so the comparison isn\'t fair. Name only the files from one test.')
    drift = compare(runs)
    out = args.out or os.path.join(os.path.dirname(paths[0]), 'chart.html')
    with open(out, 'w', encoding='utf-8') as f:
        f.write(page(runs, drift))
    for r in runs:
        change = 'none heard' if r['change'] is None and r['lost'] else '' if r['change'] is None else f'{r["change"]:+.1f} dB, {r["lost"]} lost'
        print(f'{r["label"]:<12} {verdict(r):<15} {change}')
    print(f'Open {out}')


if __name__ == '__main__':
    main()
