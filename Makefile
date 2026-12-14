CC ?= clang
CFLAGS ?= -O3 -march=native -Wall -Wextra
NVCC ?= nvcc
# GPU architecture for nvcc, e.g. ARCH=sm_90 (H100), sm_80 (A100), sm_89 (L4, 4090)
ARCH ?= native

all: cvc_enum cvc_check cvc_sample

cvc_enum: engine/cvc_enum.c engine/cvc_flat.h engine/cvc_engine.h engine/cvc_enum_common.h
	$(CC) $(CFLAGS) -o $@ $< -lpthread

cvc_check: engine/cvc_check.c engine/cvc_engine.h
	$(CC) $(CFLAGS) -o $@ $<

cvc_sample: engine/cvc_sample.c engine/cvc_engine.h
	$(CC) $(CFLAGS) -o $@ $< -lpthread

# GPU enumerator (needs the CUDA toolkit)
cvc_gpu: engine/cvc_gpu.cu engine/cvc_flat.h engine/cvc_engine.h engine/cvc_enum_common.h
	$(NVCC) -O3 -arch=$(ARCH) -o $@ $<

# Same program with the kernel emulated on CPU threads, to check it anywhere
cvc_gpu_cpu: engine/cvc_gpu.cu engine/cvc_flat.h engine/cvc_engine.h engine/cvc_enum_common.h
	$(CXX) -O3 -march=native -Wall -Wextra -x c++ -o $@ $< -lpthread

# Cross-check the fast engine against reference.py on random deals.
test: cvc_check
	python3 -m cavacamisa.reference --random 20000 --seed 5 | cut -d' ' -f1 > .test_deals.txt
	python3 -m cavacamisa.reference < .test_deals.txt | sed 's/ mu_steps.*//; s/ loop steps=[0-9]* captures=[0-9]*/ loop/' > .test_ref.txt
	test "$$(wc -l < .test_deals.txt)" -eq 20000
	test "$$(wc -l < .test_ref.txt)" -eq 20000
	./cvc_check < .test_deals.txt > .test_fast.txt
	cmp .test_ref.txt .test_fast.txt && echo "engine matches reference on 20000 deals"
	rm -f .test_deals.txt .test_ref.txt .test_fast.txt

# Cross-check the random-deal sampler (cvc_sample) against reference.py, both rules.
test-sample: cvc_sample
	python3 -m tests.test_sample

# position.py (needs numpy: run with the .venv active)
test-positions: cvc_check
	python3 -m tests.test_positions

# D3 for the web pages (not committed): a pinned version, checked against its SHA-256.
D3_VERSION = 7.9.2
D3_SHA256 = 912111098ea99503a6f4967361d2bbdc9dbf58cf9c678c8e27e5b02d1a07f0c1

web/vendor/d3.min.js:
	mkdir -p web/vendor
	curl -fsSL -o $@.tmp https://cdn.jsdelivr.net/npm/d3@$(D3_VERSION)/dist/d3.min.js
	echo "$(D3_SHA256)  $@.tmp" | shasum -a 256 -c - || { rm -f $@.tmp; exit 1; }
	mv $@.tmp $@

vendor: web/vendor/d3.min.js
	echo "$(D3_SHA256)  web/vendor/d3.min.js" | shasum -a 256 -c -

# Cross-check the web pages' engine (web/cvc.js) against reference.py; needs node.
test-web: cvc_check
	python3 -m web.tests.make_fixture --random 10000 --runs results/full > .test_web.txt
	node web/tests/test_engine.mjs .test_web.txt
	rm -f .test_web.txt
	.venv/bin/python -m cavacamisa.viz site --out .test_site > /dev/null
	node web/tests/test_basins.mjs .test_site
	node web/tests/test_nav.mjs .test_site
	node web/tests/test_nearmiss.mjs .test_site
	node web/tests/test_stats.mjs .test_site
	node web/tests/test_eval.mjs .test_site results/position/formula_density.json
	node web/tests/test_i18n.mjs .test_site
	rm -rf .test_site

clean:
	rm -f cvc_enum cvc_check cvc_sample cvc_gpu cvc_gpu_cpu

.PHONY: all test test-sample test-positions test-web vendor clean
