# cavacamisa

We enumerated all **193,584,473,082,000** distinct deals of *cavacamisa*
(*straccia camicia*, the Italian variant of beggar-my-neighbour). Under the
default `empty` rule, **162 deals** lead to **9 cycles**. The longest finite
game lasts **4,663 cards**.

[Explore the results](https://drago-96.github.io/cavacamisa/) in English or
Italian, or use the [merged data](results/full/) and [list of infinite deals](results/known_cycles.txt)
to reproduce the analysis.

## The game, as simulated here

- 40-card Italian deck. Only the value matters: `1`, `2`, `3` (asso, due, tre;
  4 of each) are *court cards*, and the other 28 cards are `0`.
- A deal is 40 digits: the first 20 are player A's hand, the last 20 are B's,
  top card first. A plays first.
- Players alternate, playing their top card. After a court card worth `p`, the
  opponent must pay up to `p` cards. If one of them is a court card, the roles
  swap. Otherwise whoever played the last court card takes the pile, puts it
  under their hand and leads the next trick.
- End of the game (`--rule`):
  - `empty` (default): you lose as soon as your hand is empty. This is what all
    the code here has always done.
  - `must`: you lose only when you have to play and have no cards left.

  The two rules give a different winner for only ~0.2% of deals. The 162
  infinite deals found with `empty` also loop with `must`, with the same basins.

There are C(40,12) × 12!/(4!·4!·4!) = 5,586,853,480 × 34,650 =
**193,584,473,082,000** distinct deals.

## Infinite games

The first infinite game was found on 2017-02-17 (see [original record](legacy/20170217.txt);
it is also the configuration quoted on Wikipedia):

```
A: 0 0 3 0 2 0 2 0 3 0 3 1 0 0 0 0 0 3 1 0
B: 0 0 1 0 0 2 0 0 0 0 2 0 0 0 0 0 0 0 1 0
```

Five more infinite deals were found later. Together with the 2017 one they fall
into 3 distinct cycles. The exhaustive search (2026, every deal, rule `empty`)
found **162 infinite deals in 9 cycles**, and no others. [cycles.py](cavacamisa/cycles.py) runs the game
backwards from each cycle and lists *every* deal that ends in it: the same 162
deals, all checked by playing them forward (`results/known_cycles.txt`).

| cycle | period (steps / tricks) | deals ending in it |
|---|---|---|
| 1 (contains the 2017 deal) | 273 / 42 | 90 |
| 2 | 232 / 33 | 4 |
| 3 | 78 / 10 | 28 |
| 4 | 94 / 18 | 26 |
| 5 | 232 / 33 | 2 |
| 6 | 232 / 33 | 2 |
| 7 | 232 / 33 | 4 |
| 8 | 233 / 33 | 2 |
| 9 | 233 / 33 | 4 |

Cycles 1–3 were known before the search. Cycles 4–9 were found during it and are
numbered by period, then by cycle id (`cycles.cycle_id`).

## Results of the exhaustive search

All 193,584,473,082,000 deals, rule `empty`, A leading, computed on an RTX 5090
([orchestrate.py](cavacamisa/orchestrate.py), 4096 shards; `python3 -m cavacamisa.orchestrate check` and `merge`):

| outcome | deals | share |
|---|---|---|
| A wins | 96,195,576,729,929 | 49.6918% |
| B wins | 97,388,896,351,909 | 50.3082% |
| infinite | 162 | |

Leading is a small disadvantage: B wins 0.62 percentage points more often than A.
A random sample of 10⁹ deals (`cvc_sample`) had given 49.692% for A.

Length of the finite games:

| | cards played | tricks |
|---|---|---|
| median | 142 | 22 |
| mean | 189.19 | 29.71 |
| 99% of games at most | 750 | 121 |
| 99.9% of games at most | 1,109 | 180 |
| longest | 4,663 | 757 |

The shortest games last 28 cards, and 181,828,531 games end before anyone takes a
trick. The share of games lasting at least n cards halves every 107.8 cards
(17.6 tricks) over most of the range. Further out it falls faster: an exponential
fit would put the longest game near 5,150 cards. 1,740 games last 4,000 cards or
more. The merged data is in `results/full/` (below), and `python3 -m cavacamisa.viz hist` draws
both distributions from it.

The longest finite games (checked with [reference.py](cavacamisa/reference.py)):

| deal | winner | cards | tricks |
|---|---|---|---|
| `0130023302200030010000000010000000000021` | B | 4,663 | 757 |
| `0000001000000000002113002330220003001000` | A | 4,662 | 757 |
| `3002330200300100001000001000000000001220` | B | 4,656 | 755 |
| `0001000000000002200100023302030010000103` | A | 4,653 | 753 |
| `0002330230010000103000100000000000200102` | B | 4,650 | 753 |

The exhaustive run records overall wins. Estimates by starting hand come
from a separate sample of 10⁹ random deals. The relative weights of aces,
twos and threes in that sample are approximately 1 : 0.49 : 0.37.

## Layout

| path | what |
|---|---|
| [reference.py](cavacamisa/reference.py) | Slow, step-by-step simulator with exact loop detection. The ground truth for the rules. |
| [engine/](engine/) | Native sources. `cvc_engine.h` plays a deal and `cvc_check.c` checks or benchmarks the engine. |
| `engine/cvc_enum.c`, `engine/cvc_gpu.cu` | CPU and CUDA enumerators with the same arguments, checkpoints and output files. |
| `engine/cvc_enum_common.h`, `engine/cvc_flat.h` | Shared enumeration code and the GPU event loop. |
| `engine/cvc_sample.c` | Uniform random sampling and win counts by starting hand. |
| `gpu_check.sh` | Compares CPU and GPU output and benchmarks the GPU. |
| [orchestrate.py](cavacamisa/orchestrate.py) | Splits the deal space into shards, runs them and merges the results. |
| [cycles.py](cavacamisa/cycles.py), [results/known_cycles.txt](results/known_cycles.txt) | Backward search and the complete list of infinite deals under `empty`. |
| [results/](results/) | Merged enumeration, random sample statistics and model data. |
| [analysis.py](cavacamisa/analysis.py), [position.py](cavacamisa/position.py), [notebooks/](notebooks/) | Analysis of game lengths, hands and positions. |
| [viz.py](cavacamisa/viz.py), [web/](web/) | Figure generation, site build and interactive pages. |
| [tests/](tests/), [web/tests/](web/tests/) | Checks for the sampler, position analysis and website. |
| [legacy/](legacy/) | The 2017 game record, Python 2 and C++ programs and the 2025 CUDA sampler. |

## Usage

Run commands from the repository root with `python3 -m cavacamisa.<module>`.
No package installation is required. The Python simulator and cycle search
need only Python 3. The native CPU tools need Make and a C compiler with
POSIX threads. Make writes the executables in the repository root.

```sh
make              # builds cvc_enum, cvc_check and cvc_sample
make test         # engine vs reference.py on 20,000 random deals
make test-sample  # sampler vs reference.py under both rules

python3 -m cavacamisa.reference 0030202030310000031000100200002000000010           # play one deal
python3 -m cavacamisa.reference --trace 0030202030310000031000100200002000000010   # every card
python3 -m cavacamisa.cycles 0030202030310000031000100200002000000010              # its cycle and basin
python3 -m cavacamisa.cycles --file results/known_cycles.txt                       # verify all 162 deals

./cvc_check --bench=20000000                # single-thread speed on random deals
./cvc_enum --out=runs/x --start=0 --count=1000   # all deals of masks 0..999

python3 -m cavacamisa.orchestrate plan --dir runs/sample --sample 50   # 50 random blocks: unbiased stats
python3 -m cavacamisa.orchestrate plan --dir runs/full                 # the whole space, 4096 shards
python3 -m cavacamisa.orchestrate run --dir runs/full --hours 8        # interrupt and rerun any time
python3 -m cavacamisa.orchestrate status --dir runs/full
python3 -m cavacamisa.orchestrate merge --dir runs/full                # totals, histograms, records, infinite.txt
python3 -m cavacamisa.orchestrate check --dir runs/full                # consistency + infinite deals vs basins
```

## Reproduce the website and figures

The tracked [results/](results/) directory contains the inputs for these commands.
No GPU or new enumeration is needed.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m cavacamisa.viz site                       # open site/index.html
.venv/bin/python -m cavacamisa.viz hist                       # exact length distributions
.venv/bin/python -m cavacamisa.viz wins --dir results/random  # estimates from the sample
make test-web                                                    # also needs Node.js
```

Figures go to `figures/`. Run `make vendor` once with internet access to make
the D3 charts available offline.

## Running on a GPU server

You need the CUDA toolkit (`nvcc`), `make`, a C compiler and `python3`.

```sh
make cvc_enum cvc_gpu             # ARCH=sm_90 for H100, sm_80 A100, sm_89 L4/4090 (default: native)
./gpu_check.sh                    # validate, then benchmark; output also in gpu_check_report.txt
python3 -m cavacamisa.orchestrate plan --dir runs/full
python3 -m cavacamisa.orchestrate run --dir runs/full --exe ./cvc_gpu --gpus 0,1,2,3   # one worker per GPU
```

`gpu_check.sh validate` runs `cvc_enum` (CPU) and `cvc_gpu` on the same slices:
both rules, `--stop-lower`, both ends of the deal space, and the mask of the
2017 infinite deal. The output files must be byte-identical. `gpu_check.sh bench`
times 4 slices of 2.3·10⁹ games each and the 2025 random sampler in
`legacy/cavacamisa_cuda.cu`. Set `OLD_CUDA` to override that path. Compare games/s
together with the average steps per game, since that is the work per game.

How the GPU version works: thread *t* of a launch plays mask *t*/30, one
thirtieth of its value patterns. It uses a flat event loop (`cvc_flat.h`): one
iteration plays one court card, and a thread starts its next deal as soon as a
game ends, so a warp never waits for its longest game. Histograms live in
shared memory and are flushed once per block. The rare games over the step
limit come back as records and are re-played exactly on the host.
`make cvc_gpu_cpu` builds the same program with the kernel run on CPU threads,
so the GPU code path can be checked without a GPU (`./gpu_check.sh validate ./cvc_gpu_cpu`).

## Output files

Each run folder contains `summary.txt` (counts per outcome), `steps_hist.csv`
and `captures_hist.csv` (exact), and `records.txt`. `records.txt` lists every
infinite deal and every finite game with at least 4096 steps or 1024 captures.

`python3 -m cavacamisa.orchestrate merge` sums the shards of a run into `merged/` with the same four
files, plus `infinite.txt` (the infinite deals grouped by cycle). `results/full/`
holds the merged output of the full search (148 KB). `analysis.load_run` reads a
merged folder like a run folder; the 4096 shards themselves (180 MB) are not in
the repository. The website's other inputs are here too: `results/random/` (the 10⁹
random deals of `./cvc_sample --games=1e9 --seed=2026`) and
`results/position/formula_density.json` (`python3 -m cavacamisa.position formula`), so `python3 -m cavacamisa.viz site`
builds it from the repository alone, as GitHub does on every push to master
(`.github/workflows/pages.yml`).

## How it works

- **Engine.** A hand is a 40-bit mask of where its court cards are, plus their
  values packed 2 bits each. "Next court card" is a single count-trailing-zeros,
  so the engine jumps from court card to court card instead of playing the
  zeros one by one. Everything fits in 64-bit registers, with no arrays.
- **Exact loop detection.** At every trick boundary the state is just (leader's
  hand, follower's hand). Brent's cycle detection on these states is exact and
  cheap. The enumerator uses a step limit as a fast filter and re-checks every
  game over the limit exactly, so no limit can cause false positives or misses.
- **Enumeration.** A deal is a court-card mask (ranked in colex order) together
  with one of the 34,650 orderings of the values. Masks are split into shards.
- **`--stop-lower`.** A trick boundary where the leader holds 20 cards is itself
  a deal with the same fate. Stopping a game when it reaches a deal that sorts
  lower saves ~35% of the work and still finds every cycle, because the lowest
  deal of each basin is always played to the end. Stopped games get no length
  statistics.
- **Backward search** ([cycles.py](cavacamisa/cycles.py)). One trick can be undone in a few
  ways: try every pile size and who led, and check each candidate by playing
  it forward. Basins are tiny (a few hundred to ~1200 states), so one deal per
  cycle is enough to list every deal that ends in that cycle.

All of this is cross-checked: the engine matches [reference.py](cavacamisa/reference.py) exactly
(winner, steps, captures) on 250,006 deals under both rules. The enumerator
matches an independent Python enumeration, and its results don't change with
batch size. On an RTX 5090, `cvc_gpu` gives byte-identical output files to
`cvc_enum` on all 12 checks of `gpu_check.sh validate`.

## Benchmarks

| implementation | games/s | whole deal space |
|---|---|---|
| `cvc_engine.h`, 1 core of an M1 Max | 1.9·10⁶ | — |
| `cvc_enum`, 10 threads, M1 Max | 2.0·10⁷ (2.7·10⁷ with `--stop-lower`) | ~113 days (~83) |
| 2025 random sampler (`cavacamisa_cuda.cu`), RTX 5090 | 1.0·10⁸ | ~22 days |
| `cvc_gpu`, RTX 5090 | 2.3·10⁹ (3.1·10⁹ with `--stop-lower`) | ~23 h (~17 h) |

The GPU numbers come from 32 random blocks of 16,384 masks: 1.8·10¹⁰ games,
averaging 186 steps per game against 189 for random deals.

The rates are end-to-end (wall clock over all games). They include generating
the deals, which costs ~0.3 ns per deal against ~360 ns to play it.

## Known issues in older code

- `legacy/mano.h`: the ring buffer has 40 slots and uses `start == end` for
  "empty", so a hand holding all 40 cards also looks empty, and `len()` returns
  40 for an empty pile. Harmless where it is used (long-game detection), but
  don't reuse it for winner statistics: B wins collecting the last pile would
  be counted wrong. The true split on random deals is about 49.7% A / 50.3% B.
- Some 2017 programs flag games after 100 captures as potentially infinite.
  Finite games reach [757 captures](results/full/captures_hist.csv).
- The [2025 CUDA sampler](legacy/cavacamisa_cuda.cu) is kept for historical
  benchmarks. Its `Ring40` treats a full hand as empty because the tail wraps
  around to the head. When B collects all 40 cards, both hands appear empty
  and the sampler credits A with the win. Use [cvc_sample](engine/cvc_sample.c)
  for win estimates. The exhaustive search used a separate engine.

## History

- 2017: Python scripts based on https://github.com/matthewmayer/beggarmypython,
  adapted to the Italian deck. Then C++ versions, and the first infinite game.
- 2025: CUDA random sampler (`legacy/cavacamisa_cuda.cu`).
- 2026: new engine, exact exhaustive enumerator, cycle and basin analysis.
