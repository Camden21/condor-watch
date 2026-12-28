"""Records one GPS test run from the desk build, every second, to a CSV file. See README.md here.

    python gps_log.py COM3 A          GPS alone, 10 minutes
    python gps_log.py COM3 B          any other test in the README, or your own label
    python gps_log.py COM3 A --minutes 1     a quick try

The board must be running watch-code/condor. Needs pyserial: pip install pyserial
Your position is never saved, only signal strengths.
"""
import argparse
import csv
import datetime
import os
import re
import sys
import time

COLUMNS = ['label', 'seconds', 'utc', 'has_position', 'satellites_used', 'satellites_heard', 'best4_db_hz', 'average_db_hz', 'satellites']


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


def make_row(label, seconds, signal):
    utc, fix, used, satellites = signal
    heard = [(name, height, strength) for name, height, strength in satellites if strength]
    strengths = [s for _, _, s in heard]
    best = sorted((s for name, _, s in heard if name.startswith('GP')), reverse=True)[:4]
    return [label, round(seconds, 1), utc, fix, used, len(heard),
            round(sum(best) / 4, 1) if len(best) == 4 else '',
            round(sum(strengths) / len(strengths), 1) if strengths else '',
            ' '.join(f'{name}:{height}:{strength}' for name, height, strength in heard)]


def main():
    ask = argparse.ArgumentParser(description='Records one GPS test run to a CSV file.')
    ask.add_argument('port', help='the board\'s port, like COM3')
    ask.add_argument('label', help='what is being tested: A, B, B-stopped, C or D. Use A and A-again for GPS alone')
    ask.add_argument('--minutes', type=float, default=10)
    ask.add_argument('--folder', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'results'))
    args = ask.parse_args()
    try:
        import serial
    except ImportError:
        raise SystemExit('This needs pyserial. Run: pip install pyserial')
    try:
        port = serial.Serial(args.port, 115200, timeout=1)
    except serial.SerialException as e:
        raise SystemExit(f'Can\'t open {args.port}. Close the Serial Monitor and check the port.\n{e}')

    os.makedirs(args.folder, exist_ok=True)
    name = datetime.datetime.now().strftime('%Y-%m-%d-%H%M%S-') + re.sub(r'[^A-Za-z0-9]+', '-', args.label).strip('-') + '.csv'
    path = os.path.join(args.folder, name)
    with port:
        if not next_signal(port, 3):  # s turns it on or off, so only press it when it is off
            port.write(b's')
            if not next_signal(port, 5):
                raise SystemExit('No signal strengths are coming. Load watch-code/condor on the board, and check the GPS wires.')
        try:
            print('Waiting for a position, for up to 3 minutes...')
            end = time.time() + 180
            while not (next_signal(port, 5) or (0, 0))[1]:
                if time.time() > end:
                    print('No position yet. Recording anyway: that is a result too.')
                    break
            seconds = args.minutes * 60
            start = time.time()
            with open(path, 'w', newline='', encoding='utf-8') as f:
                writer = csv.writer(f)
                writer.writerow(COLUMNS)
                while time.time() - start < seconds:
                    signal = next_signal(port, 5)
                    if not signal:
                        raise SystemExit(f'\nThe board stopped sending. Check the cable. What was recorded is in {path}')
                    row = make_row(args.label, time.time() - start, signal)
                    writer.writerow(row)
                    f.flush()
                    print(f'\r{max(0, seconds - row[1]):4.0f} s left. {row[5]} satellites heard. Best 4 GPS: {row[6] or "fewer than 4"} dB-Hz    ',
                          end='', flush=True)
        finally:
            port.write(b's')
    print(f'\nSaved {path}')


if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        sys.exit('\nStopped early. What was recorded is saved.')
