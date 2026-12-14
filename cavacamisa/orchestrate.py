"""Runs the exhaustive enumeration in resumable shards and merges the results.

  python3 -m cavacamisa.orchestrate plan   --dir runs/full --shards 4096        # whole deal space
  python3 -m cavacamisa.orchestrate plan   --dir runs/sample --sample 20        # 20 random blocks of 160 masks (unbiased stats)
  python3 -m cavacamisa.orchestrate run    --dir runs/full [--threads 10] [--hours 8]
  python3 -m cavacamisa.orchestrate run    --dir runs/full --exe ./cvc_gpu --gpus 0,1,2,3   # one worker per GPU
  python3 -m cavacamisa.orchestrate status --dir runs/full
  python3 -m cavacamisa.orchestrate merge  --dir runs/full                      # totals, records + infinite deals by cycle
  python3 -m cavacamisa.orchestrate check  --dir runs/full                      # consistency + infinite deals vs basins

The space is the 5,586,853,480 court-card masks (x 34,650 value patterns each).
A shard is a range of masks run by ./cvc_enum (CPU) or ./cvc_gpu (GPU) in its
own folder, so shards can be run in any order, on different machines, and
interrupted at any time.
"""
import argparse
import bisect
import json
import os
import random
import queue
import subprocess
import sys
import threading
import time
from collections import Counter
from math import comb

from . import KNOWN_CYCLES, ROOT

NMASKS = 5_586_853_480
NPAT = 34_650


def read_summary(path):
    d = {}
    try:
        for line in open(path):
            k, v = line.split()
            d[k] = v if k == "rule" else int(v)
    except FileNotFoundError:
        return None
    return d


def load_plan(run_dir):
    return json.load(open(os.path.join(run_dir, "plan.json")))


def mask_rank(deal):
    """Colex rank of a deal's court-card mask (bit i = position i), as in cvc_enum."""
    return sum(comb(p, k) for k, p in enumerate((i for i, c in enumerate(deal) if c != "0"), 1))


def deal_key(deal):
    """The order --stop-lower uses (cvc_deal_less): mask, then values packed 2 bits per court card."""
    vals = [int(c) for c in deal if c != "0"]
    return mask_rank(deal), sum(v << (2 * k) for k, v in enumerate(vals))


def shard_dir(run_dir, i):
    return os.path.join(run_dir, f"shard_{i:05d}")


def shard_state(run_dir, i, shard):
    s = read_summary(os.path.join(shard_dir(run_dir, i), "summary.txt"))
    done = 0 if s is None else s["next_rank"] - s["first_rank"]
    return s, done, done >= shard["count"]


def cmd_plan(a):
    if os.path.exists(os.path.join(a.dir, "plan.json")):
        sys.exit(f"{a.dir} already has a plan")
    os.makedirs(a.dir, exist_ok=True)
    if a.sample:
        rng = random.Random(a.seed)
        blocks = rng.sample(range(NMASKS // a.block), a.sample)
        shards = [{"start": b * a.block, "count": a.block} for b in sorted(blocks)]
    else:
        step = -(-NMASKS // a.shards)
        shards = [{"start": s, "count": min(step, NMASKS - s)} for s in range(0, NMASKS, step)]
    plan = {"rule": a.rule, "stop_lower": a.stop_lower, "shards": shards}
    json.dump(plan, open(os.path.join(a.dir, "plan.json"), "w"), indent=1)
    games = sum(s["count"] for s in shards) * NPAT
    print(f"{len(shards)} shards, {games:,} games")


def cmd_run(a):
    plan = load_plan(a.dir)
    exe = os.path.abspath(a.exe) if a.exe else os.path.join(ROOT, "cvc_enum")
    if not os.path.exists(exe):
        subprocess.run(["make", "-C", ROOT, os.path.basename(exe)], check=True)
    deadline = time.time() + a.hours * 3600 if a.hours else None
    todo = queue.Queue()
    for i, sh in enumerate(plan["shards"]):
        if not shard_state(a.dir, i, sh)[2]:
            todo.put(i)
    failed = []

    def worker(device):
        while not failed:
            if deadline and time.time() > deadline:
                return
            try:
                i = todo.get_nowait()
            except queue.Empty:
                return
            sh = plan["shards"][i]
            cmd = [exe, f"--out={shard_dir(a.dir, i)}", f"--threads={a.threads}"]
            if device is not None:
                cmd.append(f"--device={device}")
            if shard_state(a.dir, i, sh)[0] is not None:
                cmd.append("--resume")
            else:
                cmd += [f"--start={sh['start']}", f"--count={sh['count']}", f"--rule={plan['rule']}"]
                if plan["stop_lower"]:
                    cmd.append("--stop-lower")
            where = f" on GPU {device}" if device is not None else ""
            print(f"shard {i}/{len(plan['shards'])}{where}", flush=True)
            if subprocess.run(cmd).returncode != 0:
                failed.append(i)

    workers = [threading.Thread(target=worker, args=(d,)) for d in (a.gpus.split(",") if a.gpus else [None])]
    for w in workers:
        w.start()
    for w in workers:
        w.join()
    if failed:
        sys.exit(f"{os.path.basename(exe)} failed on shard(s) {failed}")
    if not todo.empty():
        print("time budget used up; run again to continue")


def cmd_status(a):
    plan = load_plan(a.dir)
    total = sum(s["count"] for s in plan["shards"])
    done = 0
    for i, sh in enumerate(plan["shards"]):
        done += shard_state(a.dir, i, sh)[1]
    print(f"{done:,}/{total:,} masks ({100 * done / total:.4f}%), {done * NPAT:,} games")


def cmd_merge(a):
    from . import cycles
    from . import reference as R

    plan = load_plan(a.dir)
    counts, steps, caps = Counter(), Counter(), Counter()
    loops, longest, records, masks, shards = [], [], [], 0, 0
    for i, sh in enumerate(plan["shards"]):
        s, done, _ = shard_state(a.dir, i, sh)
        if s is None:
            continue
        masks += done
        shards += 1
        for k in ("A", "B", "loop", "limit", "stopped"):
            counts[k] += s[k]
        d = shard_dir(a.dir, i)
        for name, hist in (("steps_hist.csv", steps), ("captures_hist.csv", caps)):
            for line in open(os.path.join(d, name)).read().split()[1:]:
                x, c = line.split(",")
                hist[int(x)] += int(c)
        for line in open(os.path.join(d, "records.txt")):
            idx, deal, outcome, st, cp = line.split()
            if int(idx) >= s["next_rank"] * NPAT:  # past the checkpoint
                continue
            records.append((int(idx), line))
            if outcome == "loop":
                loops.append(deal)
            else:
                longest.append((int(st), deal, outcome, int(cp)))

    games = sum(counts.values())
    if not games:
        sys.exit("nothing to merge yet")
    out = os.path.join(a.dir, "merged")
    os.makedirs(out, exist_ok=True)
    for name, hist in (("steps_hist.csv", steps), ("captures_hist.csv", caps)):
        with open(os.path.join(out, name), "w") as f:
            f.write(name.split("_")[0] + ",count\n")
            for x in sorted(hist):
                f.write(f"{x},{hist[x]}\n")
    # summary.txt and records.txt in the shards' format, so analysis.load_run reads this folder as a run
    all_masks = sum(sh["count"] for sh in plan["shards"])
    with open(os.path.join(out, "summary.txt"), "w") as f:
        f.write(f"rule {plan['rule']}\nshards {shards}\nof_shards {len(plan['shards'])}\nmasks {masks}\n"
                f"all_masks {all_masks}\ngames {games}\n")
        f.write("".join(f"{k} {counts[k]}\n" for k in ("A", "B", "loop", "limit", "stopped")))
    with open(os.path.join(out, "records.txt"), "w") as f:
        f.write("".join(line for _, line in sorted(records)))

    by_cycle = {}
    for deal in loops:
        states, r = cycles.cycle_states(R.parse_deal(deal), plan["rule"])
        by_cycle.setdefault(cycles.cycle_id(states), (r, []))[1].append(deal)
    with open(os.path.join(out, "infinite.txt"), "w") as f:
        for n, (cid, (r, deals)) in enumerate(sorted(by_cycle.items()), 1):
            f.write(f"# cycle {n}: {cid} period {r['period_steps']} steps / {r['period_tricks']} tricks\n")
            for deal in sorted(deals):
                f.write(f"{deal} {n}\n")

    finished = counts["A"] + counts["B"]
    mean = sum(k * v for k, v in steps.items()) / max(1, sum(steps.values()))
    print(f"masks {masks:,} ({100 * masks / NMASKS:.4f}% of the space), games {games:,}")
    print(f"A wins {counts['A'] / games:.6f}  B wins {counts['B'] / games:.6f}  "
          f"infinite {counts['loop']}  stopped early {counts['stopped']}")
    if finished:
        print(f"mean steps {mean:.3f}, max steps {max(steps)}")
    if longest:
        print("longest finite games:")
        for st, deal, outcome, cp in sorted(longest, reverse=True)[:5]:
            print(f"  {deal} {outcome} steps={st} captures={cp}")
    print(f"infinite deals: {len(loops)} in {len(by_cycle)} cycles -> {out}/infinite.txt (numbered by cycle id, "
          "not as in results/known_cycles.txt)")
    print(f"totals, histograms and records -> {out}/ (analysis.load_run reads it)")


def check_shard(d, sh, s, plan, bad):
    """Checks one checkpointed shard; returns the infinite deals it found."""
    lo, hi, end = s["first_rank"], s["next_rank"], s["end_rank"]
    if (lo, end) != (sh["start"], sh["start"] + sh["count"]):
        bad(f"mask ranks [{lo}, {end}), the plan says [{sh['start']}, {sh['start'] + sh['count']})")
    flags = 2 if plan["stop_lower"] else 0  # CVC_STOP_LOWER
    if s["rule"] != plan["rule"] or s["flags"] != flags:
        bad(f"rule {s['rule']} flags {s['flags']}, the plan says rule {plan['rule']} flags {flags}")
    if s["games"] != (hi - lo) * NPAT:
        bad(f"{s['games']} games for {hi - lo} masks")
    if sum(s[k] for k in ("A", "B", "loop", "limit", "stopped")) != s["games"]:
        bad("A + B + loop + limit + stopped != games")
    if s["limit"]:
        bad(f"{s['limit']} step-limit games left unresolved")
    if s["stopped"] and not plan["stop_lower"]:
        bad(f"{s['stopped']} stopped games without --stop-lower")
    # The histograms count every finished game; they are written before summary.txt,
    # so a mismatch can also mean an interrupted checkpoint (resuming would double count).
    for name in ("steps_hist.csv", "captures_hist.csv"):
        n = sum(int(line.split(",")[1]) for line in open(os.path.join(d, name)).read().split()[1:])
        if n != s["A"] + s["B"]:
            bad(f"{name} counts {n} games, the summary has A + B = {s['A'] + s['B']}")
    loops = []
    for line in open(os.path.join(d, "records.txt")):
        idx, deal, outcome = line.split()[:3]
        idx = int(idx)
        if hi < end and idx >= hi * NPAT:
            continue  # written after the last checkpoint; dropped on resume
        if not lo * NPAT <= idx < hi * NPAT or idx // NPAT != mask_rank(deal):
            bad(f"record {idx} {deal} is outside the shard or has the wrong mask")
        if outcome == "loop":
            loops.append(deal)
    if len(loops) != s["loop"]:
        bad(f"{len(loops)} loop records, the summary has {s['loop']}")
    return loops


def cmd_check(a):
    """Checks every checkpointed shard, then compares the infinite deals found with
    the basins of their cycles and of the known cycles (cycles.py). A missed deal is
    caught only if its cycle is known or has some other deal found."""
    from . import cycles
    from . import reference as R

    plan = load_plan(a.dir)
    problems, covered, found = [], [], set()
    complete = started = 0
    for i, sh in enumerate(plan["shards"]):
        d = shard_dir(a.dir, i)
        s = read_summary(os.path.join(d, "summary.txt"))
        if s is None:
            started += os.path.isdir(d)
            continue
        bad = lambda msg, i=i: problems.append(f"shard {i}: {msg}")
        try:
            found.update(check_shard(d, sh, s, plan, bad))
        except (OSError, ValueError, KeyError) as e:
            bad(f"unreadable: {e!r}")
        covered.append((s["first_rank"], s["next_rank"]))
        complete += s["next_rank"] >= s["first_rank"] + sh["count"]

    covered.sort()
    starts = [lo for lo, _ in covered]

    def is_covered(deal):
        r = mask_rank(deal)
        j = bisect.bisect_right(starts, r) - 1
        return j >= 0 and r < covered[j][1]

    masks = sum(hi - lo for lo, hi in covered)
    n = len(plan["shards"])
    print(f"shards: {complete} complete, {len(covered) - complete} checkpointed, "
          f"{started} started without a checkpoint, {n - len(covered) - started} not started (of {n})")
    print(f"masks done: {masks:,} ({100 * masks / sum(s['count'] for s in plan['shards']):.4f}% of the plan)")

    # Seeds: every infinite deal found, plus the known cycles.
    known, seeds = {}, [(deal, True) for deal in sorted(found)]
    for line in open(KNOWN_CYCLES):
        if line.startswith("# cycle"):
            p = line.split()
            known[p[3]] = p[2].rstrip(":")
        elif line.strip():
            seeds.append((line.split()[0], False))

    basins, member = {}, set()
    for deal, from_run in seeds:
        if deal in member:
            continue
        states, r = cycles.cycle_states(R.parse_deal(deal), plan["rule"])
        if states is None:
            if from_run:
                problems.append(f"{deal} is recorded as infinite but ends ({r['outcome']})")
            continue
        cid = cycles.cycle_id(states)
        if cid in basins:
            problems.append(f"{deal} reaches cycle {cid} but is not in its basin")
            continue
        b = [R.deal_str(L + F) for L, F in cycles.basin(states, plan["rule"]) if len(L) == 20]
        basins[cid] = (r, b)
        member.update(b)

    print("cycles (deals in the basin / in the masks done / found):")
    order = sorted(basins, key=lambda c: (c not in known, int(known.get(c, 0)), c))
    missing = []
    for cid in order:
        r, b = basins[cid]
        in_range = [x for x in b if is_covered(x)]
        if plan["stop_lower"]:  # only the lowest deal of a basin is sure to be played to the end
            low = min(b, key=deal_key)
            expected = [low] if is_covered(low) else []
        else:
            expected = in_range
        missing += [x for x in expected if x not in found]
        label = f"known {known[cid]}" if cid in known else "NEW"
        print(f"  {label:<8} {r['period_steps']:>4} steps / {r['period_tricks']:>2} tricks"
              f"  {len(b):>4} / {len(in_range):>4} / {sum(x in found for x in b):>4}  {cid}")
    problems += [f"{x} is infinite and in the masks done, but was not found" for x in missing]
    new = sum(c not in known for c in basins)
    print(f"infinite deals found: {len(found)}, in {sum(any(x in found for x in basins[c][1]) for c in basins)} "
          f"cycles; {new} cycle(s) not in results/known_cycles.txt")

    if problems:
        print(f"{len(problems)} problem(s):")
        for p in problems[:50]:
            print("  " + p)
        sys.exit(1)
    print("OK: no problems")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("plan")
    p.add_argument("--dir", required=True)
    p.add_argument("--shards", type=int, default=4096)
    p.add_argument("--sample", type=int, help="this many random blocks of masks instead of the full space")
    p.add_argument("--block", type=int, default=160, help="masks per sample block")
    p.add_argument("--seed", type=int, default=1)
    p.add_argument("--rule", choices=("empty", "must"), default="empty")
    p.add_argument("--stop-lower", action="store_true")
    p = sub.add_parser("run")
    p.add_argument("--dir", required=True)
    p.add_argument("--threads", type=int, default=os.cpu_count())
    p.add_argument("--hours", type=float)
    p.add_argument("--exe", help="enumerator binary (default ./cvc_enum; ./cvc_gpu for NVIDIA GPUs)")
    p.add_argument("--gpus", help="comma separated CUDA devices, one worker each (e.g. 0,1,2,3)")
    for name in ("status", "merge", "check"):
        sub.add_parser(name).add_argument("--dir", required=True)
    a = ap.parse_args()
    {"plan": cmd_plan, "run": cmd_run, "status": cmd_status, "merge": cmd_merge, "check": cmd_check}[a.cmd](a)


if __name__ == "__main__":
    main()
