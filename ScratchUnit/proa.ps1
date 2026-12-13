node ../Toolchain/sbin3.js -c pa.main.c -o pa.main.s
node ../Toolchain/sbin3.js -as pa.start.s pa.main.s -o pa.o -plat scratch
node ../Toolchain/sbin3.js -as pa.start.s pa.main.s -o pa.bin
node pa.test.mjs