
import { createInterface } from "node:readline/promises";
import { g3asm, cpuEmus } from "../Toolchain/emukit.js"
import { readFileSync } from 'node:fs';

const rl = createInterface({
    input: process.stdin, 
    output: process.stdout
})

let cpu = new cpuEmus.cpuGen3();
let romurl = new URL('pa.bin', import.meta.url);
let rom = Array.from(await readFileSync(romurl));
let pc;

console.log(rom);

// Write Bus 8 bit
function WriteBus8(adr, val) {
    if (adr >= 0x900000 && adr <= 0x9FFFFF)
        rom[adr - 0x900000] = val;
    if (adr == 0x8C0001) {
        console.log(String.fromCharCode(val));
    }
}

// Write Bus 16 bit
function WriteBus16(adr, val) {
    WriteBus8(adr, (val >> 8) & 0xFF);
    WriteBus8(adr+1, val & 0xFF);
}

// Write Bus 32 bit
function WriteBus32(adr, val) {
    WriteBus16(adr, (val >> 16) & 0xFFFF);
    WriteBus16(adr+2, val & 0xFFFF);
}

// Write Bus General
function WriteBus(adr, mft, val) {
    //console.log(`W${mft} #${adr.toString(16).padStart(8, '0')} ${val.toString(16).padStart(8, '0')}`)

    if (mft == 0)
        WriteBus8(adr, val);
    else if (mft == 1)
        WriteBus16(adr, val);
    else if (mft == 2)
        WriteBus32(adr, val);
}

// Read Bus 8 bit
function ReadBus8(adr) {
    if (adr >= 0x900000 && adr <= 0x9FFFFF)
        return rom[adr - 0x900000];

    return 0;
}

// Read Bus 16 bit
function ReadBus16(adr) {
    return (ReadBus8(adr) << 8) | ReadBus8(adr+1);
}

// Read Bus 32 bit
function ReadBus32(adr) {
    return (ReadBus16(adr) << 16) | ReadBus16(adr+2);
}

// Read Bus General
function ReadBus(adr, mtf) {

    //console.log(`R${mtf} #${adr.toString(16).padStart(8, '0')}`)

    if (mtf == 0)
        return ReadBus8(adr);
    else if (mtf == 1)
        return ReadBus16(adr);
    else if (mtf == 2)
        return ReadBus32(adr);
}

// Instruction Fetcher
function FetchInstruction(adr) {
    return ((ReadBus8(adr) << 16) | (ReadBus8(adr+1) << 8) | ReadBus8(adr+2));
}

cpu.rst = (a) => { 
    pc = 0x900000;
}
cpu.jf = (a) => {
    pc = a - 3;
}
cpu.rex = ReadBus;
cpu.wex = WriteBus;
cpu.retval = () => pc + 3;
cpu.getip = () => pc;

cpu.rst()

let busTrace = [];

async function Letar() {
    busTrace = [];
    let opc = pc;
    let ins = FetchInstruction(pc);
    let disasm = g3asm.LineDisasm(ins);

    cpu.exi(ins);

    let registros = `A: ${cpu.a} X: ${cpu.x} Y: ${cpu.y} W: ${cpu.w} N: ${cpu.n} LNK: ${cpu.lnk} SP: ${cpu.sp}`;

    if (false) {
        console.log(`#${opc.toString(16).padStart(8, '0')} ${ins.toString(16).padStart(6, '0')} ${disasm}`);
        console.log(`   ${registros}`);
        for (const t of busTrace) {
            console.log(`   ${t}`);
        }
    }

    //await rl.question('x')

    pc += 3;
}

for (let index = 0; index < 1000; index++) {
    await Letar();    
}