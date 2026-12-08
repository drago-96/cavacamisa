// cvc_sample.c - play uniformly random deals on all cores. For each starting hand of
// A, given by (n1, n2, n3) = how many 1s, 2s and 3s A holds, count A wins, B wins and
// loops; and the lengths of all finished games, an unbiased sample of the whole space.
//
//   ./cvc_sample --games=N --out=DIR [--seed=S] [--threads=T] [--rule=empty|must]
//   ./cvc_sample --games=N --dump=FILE ...   also every deal and its result (small N)
//
// Games come in blocks of 4096; block b draws its deals from its own random stream,
// seeded from (seed, b). So the results depend on the seed and N, not on the threads.
// Deals are uniform: a Fisher-Yates shuffle with unbiased bounded random numbers.
// Games are played with a step limit, and the few that reach it are replayed with
// exact loop detection (as in cvc_enum), so no game is cut short.
//
// Writes into DIR:
//   wins.csv           n1,n2,n3,games,A,B,loop,steps,captures   (125 rows; steps and
//                      captures are sums over the finished games of that hand)
//   steps_hist.csv     steps,count      finished games, same format as the run shards
//   captures_hist.csv  captures,count
//   summary.txt        rule, seed, games, A, B, loop, seconds; every looping deal
// --dump=FILE writes "deal outcome steps captures" per game, one thread, in order.

#include <pthread.h>
#include <stdatomic.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <time.h>
#include <unistd.h>
#include "cvc_engine.h"

#define BLOCK 4096
#define MAXS 65536  // histogram ranges; longer games are counted in `over` (expected: none)
#define MAXC 16384
#define NH 125      // A's starting hands (n1, n2, n3), 0..4 each
#define STEP_LIMIT 20000

static int hand(int n1, int n2, int n3) { return (n1 * 5 + n2) * 5 + n3; }

typedef struct {
  uint64_t games[NH], won[NH][3], steps[NH], caps[NH];
  uint64_t hs[MAXS], hc[MAXC], over;
} tally;

typedef struct {
  uint64_t seed, games, nblocks;
  int rule;
  _Atomic uint64_t next;
  pthread_mutex_t lock;
  tally total;
  char loops[64][41];
  int nloops;
  FILE *dump;
} job_t;

// ---- random numbers: xoshiro256**, seeded with splitmix64 from (seed, block)
typedef struct { uint64_t s[4]; } rng_t;
static uint64_t splitmix(uint64_t *x) {
  uint64_t z = (*x += 0x9e3779b97f4a7c15ULL);
  z = (z ^ (z >> 30)) * 0xbf58476d1ce4e5b9ULL;
  z = (z ^ (z >> 27)) * 0x94d049bb133111ebULL;
  return z ^ (z >> 31);
}
static void rng_seed(rng_t *r, uint64_t seed, uint64_t block) {
  uint64_t x = seed;
  x = splitmix(&x) ^ block;  // a different starting point per block
  for (int i = 0; i < 4; i++) r->s[i] = splitmix(&x);
}
static inline uint64_t rotl(uint64_t x, int k) { return (x << k) | (x >> (64 - k)); }
static inline uint64_t rng_next(rng_t *r) {
  uint64_t *s = r->s;
  const uint64_t out = rotl(s[1] * 5, 7) * 9, t = s[1] << 17;
  s[2] ^= s[0]; s[3] ^= s[1]; s[1] ^= s[2]; s[0] ^= s[3];
  s[2] ^= t; s[3] = rotl(s[3], 45);
  return out;
}
// Uniform in [0, n) without bias (Lemire's method).
static inline uint32_t rng_below(rng_t *r, uint32_t n) {
  uint64_t m = (rng_next(r) >> 32) * n;
  if ((uint32_t)m < n) {
    const uint32_t lim = (uint32_t)(-n) % n;
    while ((uint32_t)m < lim) m = (rng_next(r) >> 32) * n;
  }
  return (uint32_t)(m >> 32);
}

static void random_deck(rng_t *r, uint8_t d[40]) {
  for (int i = 0; i < 40; i++) d[i] = i < 28 ? 0 : (uint8_t)(1 + (i - 28) / 4);
  for (int i = 39; i > 0; i--) {
    const uint32_t j = rng_below(r, (uint32_t)i + 1);
    const uint8_t t = d[i]; d[i] = d[j]; d[j] = t;
  }
}

static const char *names[] = {"A", "B", "loop"};

static void *worker(void *arg) {
  job_t *j = (job_t *)arg;
  tally *t = (tally *)calloc(1, sizeof *t);
  char loops[64][41];
  int nloops = 0;
  for (;;) {
    const uint64_t b = atomic_fetch_add(&j->next, 1);
    if (b >= j->nblocks) break;
    const uint64_t n = b + 1 < j->nblocks ? BLOCK : j->games - b * BLOCK;
    rng_t r;
    rng_seed(&r, j->seed, b);
    for (uint64_t g = 0; g < n; g++) {
      uint8_t d[40];
      random_deck(&r, d);
      int c[4] = {0};
      for (int i = 0; i < 20; i++) c[d[i]]++;
      const int h = hand(c[1], c[2], c[3]);
      uint64_t m; uint32_t v;
      cvc_deck_to_mv(d, &m, &v);
      cvc_result res = cvc_play_mv(m, v, j->rule, 0, STEP_LIMIT);
      if (res.outcome == CVC_LIMIT) res = cvc_play_mv(m, v, j->rule, CVC_EXACT, 0);
      t->games[h]++;
      t->won[h][res.outcome]++;
      if (res.outcome == CVC_LOOP) {
        if (nloops < 64) { for (int i = 0; i < 40; i++) loops[nloops][i] = (char)('0' + d[i]); loops[nloops++][40] = 0; }
      } else {
        t->steps[h] += (uint64_t)res.steps;
        t->caps[h] += (uint64_t)res.captures;
        if (res.steps < MAXS && res.captures < MAXC) { t->hs[res.steps]++; t->hc[res.captures]++; }
        else t->over++;
      }
      if (j->dump) {
        for (int i = 0; i < 40; i++) fputc('0' + d[i], j->dump);
        fprintf(j->dump, " %s %d %d\n", names[res.outcome], res.steps, res.captures);
      }
    }
  }
  pthread_mutex_lock(&j->lock);
  tally *T = &j->total;
  for (int h = 0; h < NH; h++) {
    T->games[h] += t->games[h]; T->steps[h] += t->steps[h]; T->caps[h] += t->caps[h];
    for (int o = 0; o < 3; o++) T->won[h][o] += t->won[h][o];
  }
  for (int i = 0; i < MAXS; i++) T->hs[i] += t->hs[i];
  for (int i = 0; i < MAXC; i++) T->hc[i] += t->hc[i];
  T->over += t->over;
  for (int i = 0; i < nloops && j->nloops < 64; i++) memcpy(j->loops[j->nloops++], loops[i], 41);
  pthread_mutex_unlock(&j->lock);
  free(t);
  return NULL;
}

static FILE *open_out(const char *dir, const char *name) {
  char path[1024];
  snprintf(path, sizeof path, "%s/%s", dir, name);
  FILE *f = fopen(path, "w");
  if (!f) { perror(path); exit(1); }
  return f;
}

static void write_hist(const char *dir, const char *name, const char *col, const uint64_t *h, int n) {
  FILE *f = open_out(dir, name);
  fprintf(f, "%s,count\n", col);
  for (int i = 0; i < n; i++)
    if (h[i]) fprintf(f, "%d,%llu\n", i, (unsigned long long)h[i]);
  fclose(f);
}

int main(int argc, char **argv) {
  const char *out = NULL, *dump = NULL;
  uint64_t games = 0, seed = 1;
  int threads = (int)sysconf(_SC_NPROCESSORS_ONLN), rule = CVC_RULE_EMPTY;
  for (int i = 1; i < argc; i++) {
    const char *a = argv[i];
    if (!strncmp(a, "--games=", 8)) games = (uint64_t)strtod(a + 8, NULL);  // accepts 1e9
    else if (!strncmp(a, "--out=", 6)) out = a + 6;
    else if (!strncmp(a, "--seed=", 7)) seed = strtoull(a + 7, NULL, 10);
    else if (!strncmp(a, "--threads=", 10)) threads = atoi(a + 10);
    else if (!strncmp(a, "--dump=", 7)) dump = a + 7;
    else if (!strcmp(a, "--rule=empty")) rule = CVC_RULE_EMPTY;
    else if (!strcmp(a, "--rule=must")) rule = CVC_RULE_MUST;
    else { fprintf(stderr, "unknown argument %s\n", a); return 1; }
  }
  if (!out || games == 0) { fprintf(stderr, "usage: ./cvc_sample --games=N --out=DIR [--seed=S] [--threads=T] [--rule=empty|must] [--dump=FILE]\n"); return 1; }
  if (threads < 1 || threads > 256) { fprintf(stderr, "bad --threads\n"); return 1; }
  mkdir(out, 0777);

  job_t *j = (job_t *)calloc(1, sizeof *j);
  j->seed = seed; j->games = games; j->rule = rule;
  j->nblocks = (games + BLOCK - 1) / BLOCK;
  pthread_mutex_init(&j->lock, NULL);
  if (dump) {
    threads = 1;  // keeps the dump in order
    if (!(j->dump = fopen(dump, "w"))) { perror(dump); return 1; }
  }

  struct timespec t0, t1;
  clock_gettime(CLOCK_MONOTONIC, &t0);
  pthread_t th[256];
  for (int i = 0; i < threads; i++) pthread_create(&th[i], NULL, worker, j);
  for (int i = 0; i < threads; i++) pthread_join(th[i], NULL);
  clock_gettime(CLOCK_MONOTONIC, &t1);
  const double s = (double)(t1.tv_sec - t0.tv_sec) + 1e-9 * (double)(t1.tv_nsec - t0.tv_nsec);
  if (j->dump) fclose(j->dump);

  const tally *T = &j->total;
  uint64_t cnt[3] = {0};
  FILE *f = open_out(out, "wins.csv");
  fprintf(f, "n1,n2,n3,games,A,B,loop,steps,captures\n");
  for (int n1 = 0; n1 <= 4; n1++)
    for (int n2 = 0; n2 <= 4; n2++)
      for (int n3 = 0; n3 <= 4; n3++) {
        const int h = hand(n1, n2, n3);
        for (int o = 0; o < 3; o++) cnt[o] += T->won[h][o];
        fprintf(f, "%d,%d,%d,%llu,%llu,%llu,%llu,%llu,%llu\n", n1, n2, n3, (unsigned long long)T->games[h],
                (unsigned long long)T->won[h][0], (unsigned long long)T->won[h][1], (unsigned long long)T->won[h][2],
                (unsigned long long)T->steps[h], (unsigned long long)T->caps[h]);
      }
  fclose(f);
  write_hist(out, "steps_hist.csv", "steps", T->hs, MAXS);
  write_hist(out, "captures_hist.csv", "captures", T->hc, MAXC);
  f = open_out(out, "summary.txt");
  fprintf(f, "rule %s\nseed %llu\ngames %llu\nA %llu\nB %llu\nloop %llu\nover %llu\nthreads %d\nseconds %.1f\n",
          rule ? "must" : "empty", (unsigned long long)seed, (unsigned long long)games, (unsigned long long)cnt[0],
          (unsigned long long)cnt[1], (unsigned long long)cnt[2], (unsigned long long)T->over, threads, s);
  for (int i = 0; i < j->nloops; i++) fprintf(f, "loop_deal %s\n", j->loops[i]);
  fclose(f);
  fprintf(stderr, "%llu games in %.1f s (%.1f M games/s, %d threads): A %.5f  B %.5f  loops %llu\n",
          (unsigned long long)games, s, (double)games / s / 1e6, threads, (double)cnt[0] / (double)games,
          (double)cnt[1] / (double)games, (unsigned long long)cnt[2]);
  return T->over ? 2 : 0;
}
