# Condor golf watch: where the project stands

Status as of December 24, 2026. Update this file when something here changes. How everything works is in `README.md`,
`watch-code/README.md` and `ring-board/SPEC.md`.

**Keep explanations simple:** Camden is new to electronics. This repository and the website are public.

Website: https://camden21.github.io/condor-watch/

## Fixed decisions

- Real hands on a Miyota 2035 quartz movement. No motors driving the hands.
- 10 mm thick at most. The 3D design is 9.85 mm.
- The dial print itself hides the screen. No cut-out, no tinted window.
- The screen must make clear whether a number is yards to the hole or the last shot.
- GPS in the watch finds the position, not a phone.
- Flat sapphire crystal, about 32 x 1.0 mm.
- No USB port in the finished watch. It charges with a 4-contact magnetic cable.
- **Tonneau and Clubhouse are the favorites. Leave both designs exactly as they are.**
- The Tonneau's two red dots are 1.8 mm crystals glued into seats in the 3D file. They don't light up.
- Photos of the watch are design images, and must stay labelled that way until one is built.
- Missing holes are marked missing, never guessed. The OpenStreetMap credit stays on the site.

## Status

| Part | Status |
|---|---|
| Website and simulator | Live |
| Desk version parts | Ordered, except the battery (waits until it runs by USB) and the film for the screen test |
| Desk version | Not built. Waiting for parts |
| Watch software | Tested on a computer. **Never run on a real board** |
| Golf courses | 1,245 in all 50 states. The desk board carries the 302 California and Texas ones |
| Ring board | Drafted. Not reviewed, not built. Free PCBSignoff review submitted December 23, report pending. The paid check will probably be skipped |
| 3D case files | Four shapes, no test print yet. None for the Sandpiper dial or the round bezel (`cushionRound`) |
| Final screen | **Not chosen:** a 0.32 inch OLED if the desk screen can be read through the film in full sun, otherwise LED digits with lit words |

## Don't order yet

| Part | Wait for |
|---|---|
| Watch screen | The film test in full sun |
| Ring board | The screen choice, a working desk version and a design check. The 8 MB chip also needs a quote |
| Dial | The film test, the screen choice and a test case that fits |
| Final case | Everything fitted in a resin case, with GPS working inside it |

A resin test case, crystal, crown, screws and strap can be ordered any time.

## Case material

Resin for the first test case, black nylon for the one to wear. For steel, the plan is a plastic body with a separate
steel bezel, tested against all-resin. Full steel only if GPS works in a metal test case.

## Next steps

- [ ] Test the XIAO by itself when it arrives, before soldering: load `watch-code/board-test`
- [ ] Build the desk version with the website's Build lesson, then load `watch-code/condor` and walk a hole with a range finder
- [ ] Do the film test in full sun and choose the screen
- [ ] Camden shares the PCBSignoff report
- [ ] Camden decides whether to make 3D files for a Clubhouse Sport with a separate steel bezel
- [ ] Print a resin test case

## Biggest risks

1. GPS reception: a tiny antenna beside a metal movement.
2. Reading the hidden screen in full sun.
3. The ring board is unreviewed, and its Bluetooth antenna layout is a compromise.
4. The 2 mm thin battery isn't a stock size, and its battery life is unknown.
5. Not waterproof until it passes a pressure test.
6. Cost per watch. Parts for a first Tonneau come to about $718, including one-time costs.
