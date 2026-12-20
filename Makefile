ZIRAN ?= ../../ziran/ziran
.PHONY: all check linux
all:
	mkdir -p build
	$(ZIRAN) build app.tsx --target zx -o build/print.zx
check:
	$(ZIRAN) check app.tsx
linux:
	mkdir -p build
	$(ZIRAN) build app.tsx --target native -o build/print
