#!/usr/bin/env python3
"""Figures (PNG) and the static web pages.

  ./viz.py site [--out site]      copy web/ into the site folder (open site/index.html)

More commands (hist, game, nearmiss, wins) come with VIZ_PLAN.md's milestones.
"""
import argparse
import os
import shutil

HERE = os.path.dirname(os.path.abspath(__file__))


def cmd_site(a):
    shutil.copytree(os.path.join(HERE, "web"), a.out, dirs_exist_ok=True,
                    ignore=shutil.ignore_patterns("tests"))
    print(f"site written to {a.out}/ - open {os.path.join(a.out, 'index.html')}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("site")
    p.add_argument("--out", default=os.path.join(HERE, "site"))
    a = ap.parse_args()
    {"site": cmd_site}[a.cmd](a)


if __name__ == "__main__":
    main()
