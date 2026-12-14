// cavacamisa_cuda.cu
//
// Compile (examples):
//   nvcc -O3 cavacamisa_cuda.cu -o cavacamisa_cuda -arch=sm_90a --ptxas-options=-v
//
// Run simulation:
//   ./cavacamisa_cuda 640 256 4096 12345
//   ./cavacamisa_cuda 640 256 4096 12345 --hist=1 --cap-hist=1
//   ./cavacamisa_cuda 640 256 4096 12345 --step-limit=10000 --record-long=10 --print-long=1
//   ./cavacamisa_cuda 640 256 4096 12345 --hist=0 --cap-hist=0    (upper bound)
//
// Replay a specific long game (deterministic):
//   ./cavacamisa_cuda 1 1 1 0 --rerun-seed=12345 --rerun-tid=1337 --rerun-game=17
//
// Output files (if enabled):
//   steps_hist.csv        (bin_start,bin_end,count) with bin_end=-1 overflow (should be 0 here)
//   captures_hist.csv     (captures,count) for captures = 0..(step_limit+1)

#include <cstdio>
#include <cstdint>
#include <cstdlib>
#include <cstring>
#include <cuda_runtime.h>
#include <curand_kernel.h>

// -------------------- Constants --------------------
static constexpr int DECK_SIZE     = 40;
static constexpr int HAND_SIZE     = 20;

// Steps histogram binning
static constexpr int STEP_BIN_SIZE = 10;
static constexpr int MAX_STEP_BINS = 2000; // plenty; last bin is overflow

// -------------------- Small ring buffer for gameplay --------------------
struct Ring40 {
  uint8_t data[DECK_SIZE];
  int head;
  int tail;

  __device__ __forceinline__ void clear() { head = 0; tail = 0; }
  __device__ __forceinline__ bool empty() const { return head == tail; }

  __device__ __forceinline__ int length() const {
    int x = tail - head;
    return (x >= 0) ? x : (x + DECK_SIZE);
  }

  __device__ __forceinline__ void push(uint8_t v) {
    data[tail] = v;
    tail = (tail + 1) % DECK_SIZE;
  }

  __device__ __forceinline__ uint8_t pop() {
    uint8_t v = data[head];
    head = (head + 1) % DECK_SIZE;
    return v;
  }

  __device__ __forceinline__ void appendFrom(Ring40 &pile) {
    int n = pile.length();
    #pragma unroll
    for (int i = 0; i < DECK_SIZE; i++) {
      if (i >= n) break;
      push(pile.pop());
    }
  }
};

// -------------------- Results --------------------
enum EndReason : int {
  A_WINS = 0,
  B_WINS = 1,
  HIT_STEP_LIMIT = 2
};

struct GameResult {
  EndReason reason;
  int captures;
  int steps;
};

struct ThreadStats {
  unsigned long long aWins;
  unsigned long long bWins;
  unsigned long long stepLimitHits;
  unsigned long long totalCaptures;
  unsigned long long totalSteps;
};

// -------------------- Long game recording --------------------
struct LongRecord {
  unsigned long long seed;
  int tid;
  int gameIndex;
  int stepLimit;
  int steps;
  int captures;
  uint8_t deck[DECK_SIZE]; // full 40-card deck (first 20 A, last 20 B)
};

// -------------------- Deck + shuffle --------------------
__device__ __forceinline__ void buildBaseDeck(uint8_t deck[DECK_SIZE]) {
  int idx = 0;
  for (int i = 0; i < 28; i++) deck[idx++] = 0;
  for (int i = 0; i < 4;  i++) deck[idx++] = 1;
  for (int i = 0; i < 4;  i++) deck[idx++] = 2;
  for (int i = 0; i < 4;  i++) deck[idx++] = 3;
}

__device__ __forceinline__ void fisherYatesShuffle(uint8_t deck[DECK_SIZE],
                                                   curandStatePhilox4_32_10_t &rng) {
  // Fixed 39 RNG draws, independent of gameplay (good for deterministic replay).
  for (int i = DECK_SIZE - 1; i > 0; --i) {
    unsigned int r = curand(&rng);
    int j = (int)(r % (unsigned int)(i + 1));
    uint8_t tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
}

// -------------------- Gameplay from a given deck --------------------
__device__ __forceinline__ GameResult playFromDeck(const uint8_t deck[DECK_SIZE], int stepLimit) {
  Ring40 handA, handB, tablePile;
  handA.clear(); handB.clear(); tablePile.clear();

  for (int i = 0; i < HAND_SIZE; i++) handA.push(deck[i]);
  for (int i = HAND_SIZE; i < DECK_SIZE; i++) handB.push(deck[i]);

  int currentPlayer = 0;
  int penaltyLeft   = 0;
  int captureCount  = 0;
  int stepCount     = 0;

  while (!handA.empty() && !handB.empty()) {
    stepCount++;
    if (stepCount > stepLimit) {
      // LONG by steps: steps is stepLimit+1 (e.g. 10001)
      return GameResult{HIT_STEP_LIMIT, captureCount, stepCount};
    }

    Ring40 &currentHand = (currentPlayer == 0) ? handA : handB;
    if (currentHand.empty()) break;

    uint8_t card = currentHand.pop();
    tablePile.push(card);

    if (penaltyLeft != 0 && card == 0) {
      penaltyLeft--;
      if (penaltyLeft == 0) {
        currentPlayer = 1 - currentPlayer;
        Ring40 &winnerHand = (currentPlayer == 0) ? handA : handB;
        winnerHand.appendFrom(tablePile);
        tablePile.clear();
        captureCount++;
      }
    } else {
      penaltyLeft = (int)card;      // 0..3
      currentPlayer = 1 - currentPlayer;
    }
  }

  if (handB.empty()) return GameResult{A_WINS, captureCount, stepCount};
  if (handA.empty()) return GameResult{B_WINS, captureCount, stepCount};

  // Should not happen, but treat as long-safe
  return GameResult{HIT_STEP_LIMIT, captureCount, stepCount};
}

__device__ __forceinline__ GameResult playOneGame(curandStatePhilox4_32_10_t &rng,
                                                  int stepLimit,
                                                  uint8_t outDeck[DECK_SIZE]) {
  uint8_t deck[DECK_SIZE];
  buildBaseDeck(deck);
  fisherYatesShuffle(deck, rng);

  // Copy deck out for optional recording/replay
  #pragma unroll
  for (int i = 0; i < DECK_SIZE; i++) outDeck[i] = deck[i];

  return playFromDeck(deck, stepLimit);
}

// -------------------- RNG init --------------------
__global__ void initRng(curandStatePhilox4_32_10_t *states, unsigned long long seed) {
  int tid = blockIdx.x * blockDim.x + threadIdx.x;
  curand_init(seed, (unsigned long long)tid, 0ULL, &states[tid]);
}

// -------------------- Simulation kernels --------------------
__global__ void simulateKernel(curandStatePhilox4_32_10_t *states,
                               ThreadStats *out,
                               unsigned long long *stepsHist,  // nullable if disabled
                               unsigned long long *capsHist,   // nullable if disabled
                               int capsHistSize,
                               int gamesPerThread,
                               int stepLimit,
                               unsigned long long seed,
                               LongRecord *longRecords,        // nullable if record_long=0
                               int maxLongRecords,
                               int *longCount) {
  int tid = blockIdx.x * blockDim.x + threadIdx.x;
  curandStatePhilox4_32_10_t rng = states[tid];

  unsigned long long aWins = 0, bWins = 0, stepHits = 0;
  unsigned long long capturesSum = 0, stepsSum = 0;

  uint8_t deckOut[DECK_SIZE];

  for (int g = 0; g < gamesPerThread; g++) {
    GameResult gr = playOneGame(rng, stepLimit, deckOut);

    capturesSum += (unsigned long long)gr.captures;
    stepsSum    += (unsigned long long)gr.steps;

    // Steps histogram (binned)
    if (stepsHist) {
      int bin = gr.steps / STEP_BIN_SIZE;
      if (bin > MAX_STEP_BINS) bin = MAX_STEP_BINS;
      atomicAdd(&stepsHist[bin], 1ULL);
    }

    // Captures histogram (bin size 1): bins 0..stepLimit+1
    if (capsHist) {
      int c = gr.captures;
      if (c < 0) c = 0;
      if (c >= capsHistSize) c = capsHistSize - 1;
      atomicAdd(&capsHist[c], 1ULL);
    }

    if (gr.reason == A_WINS) aWins++;
    else if (gr.reason == B_WINS) bWins++;
    else {
      stepHits++;

      // Record long deck if requested and there is space
      if (longRecords && maxLongRecords > 0 && longCount) {
        int slot = atomicAdd(longCount, 1);
        if (slot < maxLongRecords) {
          LongRecord &lr = longRecords[slot];
          lr.seed = seed;
          lr.tid = tid;
          lr.gameIndex = g;
          lr.stepLimit = stepLimit;
          lr.steps = gr.steps;
          lr.captures = gr.captures;
          #pragma unroll
          for (int i = 0; i < DECK_SIZE; i++) lr.deck[i] = deckOut[i];
        }
      }
    }
  }

  states[tid] = rng;
  out[tid] = ThreadStats{aWins, bWins, stepHits, capturesSum, stepsSum};
}

// -------------------- Replay kernel (deterministic deck regen) --------------------
__global__ void replayKernel(unsigned long long seed,
                             int targetTid,
                             int targetGame,
                             int stepLimit,
                             LongRecord *outOne) {
  // Single-thread kernel is fine.
  if (blockIdx.x != 0 || threadIdx.x != 0) return;

  curandStatePhilox4_32_10_t rng;
  curand_init(seed, (unsigned long long)targetTid, 0ULL, &rng);

  // Advance RNG by (targetGame * 39) calls since each shuffle uses exactly 39 curand() draws.
  unsigned long long skip = (unsigned long long)targetGame * 39ULL;
  for (unsigned long long i = 0; i < skip; i++) {
    (void)curand(&rng);
  }

  uint8_t deck[DECK_SIZE];
  buildBaseDeck(deck);
  fisherYatesShuffle(deck, rng);

  GameResult gr = playFromDeck(deck, stepLimit);

  outOne->seed = seed;
  outOne->tid = targetTid;
  outOne->gameIndex = targetGame;
  outOne->stepLimit = stepLimit;
  outOne->steps = gr.steps;
  outOne->captures = gr.captures;
  #pragma unroll
  for (int i = 0; i < DECK_SIZE; i++) outOne->deck[i] = deck[i];
}

// -------------------- Helpers --------------------
static void dieCuda(cudaError_t e, const char *msg) {
  if (e != cudaSuccess) {
    std::fprintf(stderr, "CUDA error: %s: %s\n", msg, cudaGetErrorString(e));
    std::exit(1);
  }
}

static bool starts_with(const char* s, const char* prefix) {
  return std::strncmp(s, prefix, std::strlen(prefix)) == 0;
}

static void usage(const char* prog) {
  std::fprintf(stderr,
    "Usage:\n"
    "  %s <blocks> <threads> <games_per_thread> <seed>\n"
    "     [--hist=0|1] [--cap-hist=0|1]\n"
    "     [--step-limit=N] [--record-long=K] [--print-long=0|1]\n"
    "     [--rerun-seed=S --rerun-tid=T --rerun-game=G]\n"
    "\n"
    "Defaults:\n"
    "  --hist=1 --cap-hist=1 --step-limit=10000 --record-long=10 --print-long=1\n"
    "\n"
    "Replay mode (deterministic):\n"
    "  %s 1 1 1 0 --rerun-seed=123 --rerun-tid=1337 --rerun-game=17\n",
    prog, prog
  );
}

static void printDeck(const uint8_t deck[DECK_SIZE]) {
  std::printf("Deck[40] (A first 20, B last 20):\n");
  std::printf("A: ");
  for (int i = 0; i < HAND_SIZE; i++) {
    std::printf("%u%s", (unsigned)deck[i], (i+1==HAND_SIZE) ? "" : " ");
  }
  std::printf("\nB: ");
  for (int i = HAND_SIZE; i < DECK_SIZE; i++) {
    std::printf("%u%s", (unsigned)deck[i], (i+1==DECK_SIZE) ? "" : " ");
  }
  std::printf("\n");
}

// -------------------- Main --------------------
int main(int argc, char **argv) {
  if (argc < 5) {
    usage(argv[0]);
    return 1;
  }

  int blocks         = std::atoi(argv[1]);
  int threads        = std::atoi(argv[2]);
  int gamesPerThread = std::atoi(argv[3]);
  unsigned long long seed = std::strtoull(argv[4], nullptr, 10);

  bool enableStepsHist = true;
  bool enableCapsHist  = true;
  int stepLimit = 10000;             // default
  int recordLong = 10;               // default
  bool printLong = true;             // default

  bool doReplay = false;
  unsigned long long replaySeed = 0;
  int replayTid = 0;
  int replayGame = 0;

  for (int i = 5; i < argc; i++) {
    if (starts_with(argv[i], "--hist=")) {
      enableStepsHist = (std::atoi(argv[i] + std::strlen("--hist=")) != 0);
    } else if (starts_with(argv[i], "--cap-hist=")) {
      enableCapsHist = (std::atoi(argv[i] + std::strlen("--cap-hist=")) != 0);
    } else if (starts_with(argv[i], "--step-limit=")) {
      stepLimit = std::atoi(argv[i] + std::strlen("--step-limit="));
    } else if (starts_with(argv[i], "--record-long=")) {
      recordLong = std::atoi(argv[i] + std::strlen("--record-long="));
    } else if (starts_with(argv[i], "--print-long=")) {
      printLong = (std::atoi(argv[i] + std::strlen("--print-long=")) != 0);
    } else if (starts_with(argv[i], "--rerun-seed=")) {
      doReplay = true;
      replaySeed = std::strtoull(argv[i] + std::strlen("--rerun-seed="), nullptr, 10);
    } else if (starts_with(argv[i], "--rerun-tid=")) {
      doReplay = true;
      replayTid = std::atoi(argv[i] + std::strlen("--rerun-tid="));
    } else if (starts_with(argv[i], "--rerun-game=")) {
      doReplay = true;
      replayGame = std::atoi(argv[i] + std::strlen("--rerun-game="));
    } else if (std::strcmp(argv[i], "--help") == 0 || std::strcmp(argv[i], "-h") == 0) {
      usage(argv[0]);
      return 0;
    } else {
      std::fprintf(stderr, "Unknown argument: %s\n", argv[i]);
      usage(argv[0]);
      return 1;
    }
  }

  if (blocks <= 0 || threads <= 0) {
    usage(argv[0]);
    return 1;
  }
  if (stepLimit <= 0) {
    std::fprintf(stderr, "stepLimit must be > 0\n");
    return 1;
  }
  if (recordLong < 0) recordLong = 0;

  // Captures histogram bins: 0..stepLimit+1 inclusive => size stepLimit+2.
  const int capsHistSize = stepLimit + 2;

  // -------------------- Replay mode --------------------
  if (doReplay) {
    std::printf("Mode: REPLAY\n");
    std::printf("seed=%llu tid=%d game=%d stepLimit=%d\n",
                (unsigned long long)replaySeed, replayTid, replayGame, stepLimit);

    LongRecord *d_one = nullptr;
    dieCuda(cudaMalloc(&d_one, sizeof(LongRecord)), "cudaMalloc replay out");
    dieCuda(cudaMemset(d_one, 0, sizeof(LongRecord)), "cudaMemset replay out");

    replayKernel<<<1,1>>>(replaySeed, replayTid, replayGame, stepLimit, d_one);
    dieCuda(cudaGetLastError(), "replayKernel launch");
    dieCuda(cudaDeviceSynchronize(), "replayKernel sync");

    LongRecord h;
    dieCuda(cudaMemcpy(&h, d_one, sizeof(LongRecord), cudaMemcpyDeviceToHost), "memcpy replay out");
    cudaFree(d_one);

    std::printf("Replay result: steps=%d captures=%d (LONG if steps==%d)\n",
                h.steps, h.captures, stepLimit + 1);
    printDeck(h.deck);

    return 0;
  }

  // -------------------- Simulation mode --------------------
  if (gamesPerThread <= 0) {
    usage(argv[0]);
    return 1;
  }

  const int totalThreads = blocks * threads;
  const unsigned long long totalGames =
      (unsigned long long)totalThreads * (unsigned long long)gamesPerThread;

  std::printf("Mode: SIMULATION\n");
  std::printf("Launching: blocks=%d threads=%d total_threads=%d games/thread=%d seed=%llu\n",
              blocks, threads, totalThreads, gamesPerThread, seed);
  std::printf("Step limit: %d (LONG if steps==%d)\n", stepLimit, stepLimit + 1);
  std::printf("Steps histogram: %s\n", enableStepsHist ? "ENABLED" : "DISABLED");
  std::printf("Captures histogram: %s (bins=0..%d)\n", enableCapsHist ? "ENABLED" : "DISABLED", stepLimit + 1);
  std::printf("Record long: %d | Print long: %s\n", recordLong, printLong ? "YES" : "NO");
  if (enableStepsHist) {
    std::printf("STEP_BIN_SIZE=%d, MAX_STEP_BINS=%d\n", STEP_BIN_SIZE, MAX_STEP_BINS);
  }

  // Device allocations
  curandStatePhilox4_32_10_t *d_states = nullptr;
  ThreadStats *d_out = nullptr;
  unsigned long long *d_stepsHist = nullptr;
  unsigned long long *d_capsHist = nullptr;

  LongRecord *d_long = nullptr;
  int *d_longCount = nullptr;

  dieCuda(cudaMalloc(&d_states, sizeof(curandStatePhilox4_32_10_t) * (size_t)totalThreads), "cudaMalloc states");
  dieCuda(cudaMalloc(&d_out, sizeof(ThreadStats) * (size_t)totalThreads), "cudaMalloc out");

  if (enableStepsHist) {
    dieCuda(cudaMalloc(&d_stepsHist, sizeof(unsigned long long) * (size_t)(MAX_STEP_BINS + 1)), "cudaMalloc stepsHist");
    dieCuda(cudaMemset(d_stepsHist, 0, sizeof(unsigned long long) * (size_t)(MAX_STEP_BINS + 1)), "cudaMemset stepsHist");
  }
  if (enableCapsHist) {
    dieCuda(cudaMalloc(&d_capsHist, sizeof(unsigned long long) * (size_t)capsHistSize), "cudaMalloc capsHist");
    dieCuda(cudaMemset(d_capsHist, 0, sizeof(unsigned long long) * (size_t)capsHistSize), "cudaMemset capsHist");
  }

  if (recordLong > 0) {
    dieCuda(cudaMalloc(&d_long, sizeof(LongRecord) * (size_t)recordLong), "cudaMalloc longRecords");
    dieCuda(cudaMalloc(&d_longCount, sizeof(int)), "cudaMalloc longCount");
    dieCuda(cudaMemset(d_longCount, 0, sizeof(int)), "cudaMemset longCount");
  }

  // RNG init
  initRng<<<blocks, threads>>>(d_states, seed);
  dieCuda(cudaGetLastError(), "initRng launch");
  dieCuda(cudaDeviceSynchronize(), "initRng sync");

  // Run simulation
  simulateKernel<<<blocks, threads>>>(
      d_states, d_out,
      enableStepsHist ? d_stepsHist : nullptr,
      enableCapsHist ? d_capsHist : nullptr,
      capsHistSize,
      gamesPerThread,
      stepLimit,
      seed,
      d_long,
      recordLong,
      d_longCount
  );
  dieCuda(cudaGetLastError(), "simulateKernel launch");
  dieCuda(cudaDeviceSynchronize(), "simulateKernel sync");

  // Copy back per-thread stats
  ThreadStats *h_out = (ThreadStats*)std::malloc(sizeof(ThreadStats) * (size_t)totalThreads);
  if (!h_out) {
    std::fprintf(stderr, "malloc failed\n");
    return 1;
  }
  dieCuda(cudaMemcpy(h_out, d_out, sizeof(ThreadStats) * (size_t)totalThreads, cudaMemcpyDeviceToHost),
          "memcpy out");

  // Reduce
  unsigned long long totalAWins = 0, totalBWins = 0;
  unsigned long long totalLong = 0;
  unsigned long long totalCaptures = 0, totalSteps = 0;

  for (int i = 0; i < totalThreads; i++) {
    totalAWins    += h_out[i].aWins;
    totalBWins    += h_out[i].bWins;
    totalLong     += h_out[i].stepLimitHits;
    totalCaptures += h_out[i].totalCaptures;
    totalSteps    += h_out[i].totalSteps;
  }

  std::printf("Total games:               %llu\n", totalGames);
  std::printf("A wins:                    %llu (%.4f%%)\n", totalAWins, 100.0 * (double)totalAWins / (double)totalGames);
  std::printf("B wins:                    %llu (%.4f%%)\n", totalBWins, 100.0 * (double)totalBWins / (double)totalGames);
  std::printf("Step-limit LONG:           %llu (%.4f%%)\n", totalLong, 100.0 * (double)totalLong / (double)totalGames);
  std::printf("Total captures:            %llu\n", totalCaptures);
  std::printf("Avg captures/game:         %.6f\n", (double)totalCaptures / (double)totalGames);
  std::printf("Total steps:               %llu\n", totalSteps);
  std::printf("Avg steps/game:            %.6f\n", (double)totalSteps / (double)totalGames);

  // Write steps histogram
  unsigned long long *h_stepsHist = nullptr;
  if (enableStepsHist) {
    h_stepsHist = (unsigned long long*)std::malloc(sizeof(unsigned long long) * (size_t)(MAX_STEP_BINS + 1));
    if (!h_stepsHist) {
      std::fprintf(stderr, "malloc failed\n");
      return 1;
    }
    dieCuda(cudaMemcpy(h_stepsHist, d_stepsHist, sizeof(unsigned long long) * (size_t)(MAX_STEP_BINS + 1),
                       cudaMemcpyDeviceToHost),
            "memcpy stepsHist");

    FILE *f = std::fopen("steps_hist.csv", "w");
    if (!f) {
      std::fprintf(stderr, "Failed to write steps_hist.csv\n");
    } else {
      std::fprintf(f, "bin_start,bin_end,count\n");
      for (int b = 0; b <= MAX_STEP_BINS; b++) {
        int start = b * STEP_BIN_SIZE;
        int end   = start + STEP_BIN_SIZE;
        if (b == MAX_STEP_BINS) {
          std::fprintf(f, "%d,%d,%llu\n", start, -1, (unsigned long long)h_stepsHist[b]);
        } else {
          std::fprintf(f, "%d,%d,%llu\n", start, end, (unsigned long long)h_stepsHist[b]);
        }
      }
      std::fclose(f);
      std::printf("Wrote histogram: steps_hist.csv\n");
    }
  }

  // Write captures histogram
  unsigned long long *h_capsHist = nullptr;
  if (enableCapsHist) {
    h_capsHist = (unsigned long long*)std::malloc(sizeof(unsigned long long) * (size_t)capsHistSize);
    if (!h_capsHist) {
      std::fprintf(stderr, "malloc failed\n");
      return 1;
    }
    dieCuda(cudaMemcpy(h_capsHist, d_capsHist, sizeof(unsigned long long) * (size_t)capsHistSize,
                       cudaMemcpyDeviceToHost),
            "memcpy capsHist");

    FILE *f = std::fopen("captures_hist.csv", "w");
    if (!f) {
      std::fprintf(stderr, "Failed to write captures_hist.csv\n");
    } else {
      std::fprintf(f, "captures,count\n");
      for (int c = 0; c < capsHistSize; c++) {
        std::fprintf(f, "%d,%llu\n", c, (unsigned long long)h_capsHist[c]);
      }
      std::fclose(f);
      std::printf("Wrote histogram: captures_hist.csv\n");
    }
  }

  // Copy + print long records
  int h_longCount = 0;
  LongRecord *h_long = nullptr;
  if (recordLong > 0 && d_longCount) {
    dieCuda(cudaMemcpy(&h_longCount, d_longCount, sizeof(int), cudaMemcpyDeviceToHost), "memcpy longCount");
    if (h_longCount < 0) h_longCount = 0;
    int toCopy = h_longCount;
    if (toCopy > recordLong) toCopy = recordLong;

    if (toCopy > 0) {
      h_long = (LongRecord*)std::malloc(sizeof(LongRecord) * (size_t)toCopy);
      dieCuda(cudaMemcpy(h_long, d_long, sizeof(LongRecord) * (size_t)toCopy, cudaMemcpyDeviceToHost),
              "memcpy longRecords");

      if (printLong) {
        std::printf("\n=== LONG GAMES (showing up to %d; total found %d) ===\n", recordLong, h_longCount);
        for (int i = 0; i < toCopy; i++) {
          const LongRecord &lr = h_long[i];
          std::printf("\n[LONG %d] seed=%llu tid=%d game=%d steps=%d captures=%d stepLimit=%d\n",
                      i, (unsigned long long)lr.seed, lr.tid, lr.gameIndex,
                      lr.steps, lr.captures, lr.stepLimit);
          printDeck(lr.deck);
          std::printf("Replay:\n  %s 1 1 1 0 --rerun-seed=%llu --rerun-tid=%d --rerun-game=%d --step-limit=%d\n",
                      argv[0], (unsigned long long)lr.seed, lr.tid, lr.gameIndex, lr.stepLimit);
        }
        std::printf("\n=============================================\n");
      }
    }
  }

  // Cleanup
  if (h_out) std::free(h_out);
  if (h_stepsHist) std::free(h_stepsHist);
  if (h_capsHist) std::free(h_capsHist);
  if (h_long) std::free(h_long);

  cudaFree(d_states);
  cudaFree(d_out);
  if (d_stepsHist) cudaFree(d_stepsHist);
  if (d_capsHist) cudaFree(d_capsHist);
  if (d_long) cudaFree(d_long);
  if (d_longCount) cudaFree(d_longCount);

  return 0;
}
