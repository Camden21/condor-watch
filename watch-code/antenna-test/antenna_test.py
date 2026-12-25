"""Measures how much the Miyota weakens the GPS signal in 3 positions. See README.md here.

    python antenna_test.py COM3                 do the whole test, about 30 minutes
    python antenna_test.py COM3 --minutes 1     a quick try
    python antenna_test.py results/FILE.csv     show the summary of an old test again

The desk build must be running watch-code/condor. Needs: pip install pyserial
"""
import argparse
import csv
import datetime
import os
import statistics
import sys
import time

CLEAR = 'nothing near'
POSITIONS = {
    'above': 'Miyota flat on the table, 2 mm cardboard on it, antenna centered on top.',
    'beside': 'Antenna and Miyota flat, side by side at 3 o\'clock, with a 4 mm gap between them.',
    '12 edge': 'Same as beside, but the antenna is past the 12 o\'clock edge, with a 4 mm gap.',
}
CLEAR_WORDS = 'Take the Miyota at least 30 cm (1 foot) away. Don\'t move the antenna.'
# Nothing near comes before and after every position, because satellites move while you test.
ORDER = [CLEAR, 'above', CLEAR, 'beside', CLEAR, '12 edge', CLEAR]
COLUMNS = ['run', 'position', 'seconds', 'utc', 'has_position', 'satellites_used', 'satellite', 'height_degrees', 'strength_db_hz']
SETTLE = 20     # seconds ignored at the start of each run, while your hands move away
LOWEST = 15     # satellites lower than this many degrees are too jumpy to compare
WEAKEST = 25    # and so are ones this faint with nothing near


def read_signal(text):
    """'SIGNAL,1798387200,1,7,GP05:67:41' -> (utc, has position, used, [(name, height, strength)]), or None."""
    parts = text.strip().split(',')
    if parts[0] != 'SIGNAL' or len(parts) < 4:
        return None
    try:
        satellites = [(name, int(height), int(strength)) for name, height, strength in (p.split(':') for p in parts[4:])]
        return int(parts[1]), int(parts[2]), int(parts[3]), satellites
    except ValueError:
        return None  # a garbled line


def next_signal(port, seconds):
    end = time.time() + seconds
    while time.time() < end:
        found = read_signal(port.readline().decode('ascii', 'replace'))
        if found:
            return found
    return None


def best_four(satellites):
    strengths = sorted((s for name, _, s in satellites if name.startswith('GP') and s), reverse=True)[:4]
    return sum(strengths) / 4 if len(strengths) == 4 else None


def record(port, writer, run, position, seconds):
    port.reset_input_buffer()
    port.readline()  # the rest of a line that was cut
    start = time.time()
    lines = 0
    while time.time() - start < seconds:
        found = next_signal(port, 5)
        if not found:
            raise SystemExit('\nThe watch stopped sending. What was measured so far is saved. Check the cable and start again.')
        utc, fix, used, satellites = found
        passed = time.time() - start
        for name, height, strength in satellites:
            writer.writerow([run, position, round(passed, 1), utc, fix, used, name, height, strength])
        lines += 1
        best = best_four(satellites)
        print(f'\r  {max(0, seconds - passed):4.0f} s left. Best 4 GPS: {f"{best:.1f} dB-Hz" if best else "fewer than 4 heard"}      ', end='', flush=True)
    print()
    return lines


def summary(rows):
    """Compares each position with the nothing-near runs just before and after it, satellite by satellite."""
    runs = {}
    for r in rows:
        if float(r['seconds']) >= SETTLE:
            run = runs.setdefault(int(r['run']), {'position': r['position'], 'heard': {}, 'height': {}})
            run['heard'].setdefault(r['satellite'], []).append(int(r['strength_db_hz']))
            run['height'][r['satellite']] = int(r['height_degrees'])
    for run in runs.values():
        run['middle'] = {name: statistics.median(v) for name, v in run['heard'].items()}

    out = ['Best 4 GPS satellites in each run (dB-Hz, higher is better):']
    for i, run in sorted(runs.items()):
        best = best_four([(name, 0, s) for name, s in run['middle'].items()])
        out.append(f'  {i + 1}. {run["position"]:<13} {f"{best:.1f}" if best else "fewer than 4 heard"}')
    out += ['', 'Change caused by the Miyota, comparing the same satellites (3 dB less is half the signal):']
    for i, run in sorted(runs.items()):
        if run['position'] == CLEAR:
            continue
        before, after = runs.get(i - 1), runs.get(i + 1)
        if not (before and after and before['position'] == after['position'] == CLEAR):
            out.append(f'  {run["position"]:<9} can\'t tell: the nothing-near run before or after it is missing')
            continue
        changes, wobble, lost = [], [], 0
        for name, a in before['middle'].items():
            b = after['middle'].get(name, 0)
            if min(a, b) < WEAKEST or before['height'][name] < LOWEST:
                continue
            now = run['middle'].get(name, 0)
            wobble.append(abs(a - b))
            if now:
                changes.append(now - (a + b) / 2)
            else:
                lost += 1
        if len(changes) + lost < 4:
            out.append(f'  {run["position"]:<9} can\'t tell: fewer than 4 satellites to compare. Try a more open spot')
            continue
        size = f'{statistics.mean(changes):+.1f} dB' if changes else 'nothing heard'
        out.append(f'  {run["position"]:<9} {size} over {len(changes)} satellites, {lost} lost completely. '
                   f'With nothing near, they changed by {statistics.mean(wobble):.1f} dB on their own')
    out += ['', 'If a change is no bigger than what happened on its own, it doesn\'t count. Repeat the test on another day.']
    return '\n'.join(out)


def show(path):
    with open(path, newline='', encoding='utf-8') as f:
        text = summary(list(csv.DictReader(f)))
    print('\n' + text)
    with open(path[:-4] + '-summary.txt', 'w', encoding='utf-8') as f:
        f.write(text + '\n')
    print(f'\nSaved: {path}\n       {path[:-4]}-summary.txt')


def main():
    ask = argparse.ArgumentParser(description='Measures how the Miyota affects the GPS signal.')
    ask.add_argument('port', help='the board\'s port, like COM3, or an old results .csv')
    ask.add_argument('--minutes', type=float, default=3, help='length of each of the 7 runs')
    args = ask.parse_args()
    if args.port.lower().endswith('.csv'):
        return show(args.port)
    seconds = args.minutes * 60
    if seconds <= SETTLE:
        raise SystemExit(f'Each run must be longer than {SETTLE} seconds.')
    try:
        import serial
    except ImportError:
        raise SystemExit('First run: pip install pyserial')

    folder = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'results')
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, datetime.datetime.now().strftime('%Y-%m-%d-%H%M%S.csv'))
    try:
        port = serial.Serial(args.port, 115200, timeout=1)
    except serial.SerialException as e:
        raise SystemExit(f'Can\'t open {args.port}. Close the Serial Monitor and check the port.\n{e}')
    with port:
        if not next_signal(port, 3):  # s turns it on or off, so only press it when it is off
            port.write(b's')
            if not next_signal(port, 5):
                raise SystemExit('The watch isn\'t sending signal strengths. Load watch-code/condor on it, and check the GPS wires.')
        print('Waiting for a position. Keep the antenna under open sky.')
        while not (next_signal(port, 5) or (0, 0))[1]:
            pass
        try:
            with open(path, 'w', newline='', encoding='utf-8') as f:
                writer = csv.writer(f)
                writer.writerow(COLUMNS)
                for run, position in enumerate(ORDER):
                    print(f'\nRun {run + 1} of {len(ORDER)}: {position.upper()}\n  {POSITIONS.get(position, CLEAR_WORDS)}')
                    input('  Step back 2 meters after you press Enter. ')
                    record(port, writer, run, position, seconds)
                    f.flush()
        finally:
            port.write(b's')
    show(path)


if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        sys.exit('\nStopped. Finished runs are saved in the results folder.')
