
import { g3asm, cpuEmus } from "./Toolchain/emukit.js"

let cpu = new cpuEmus.cpuGen3();
let roma = g3asm.parseAsm(`

fact:
    swn %lnk %sp+%z $0 $4
    swn %x %sp+%z $0 $4
    swn %y %sp+%z $0 $4
    swn %w %sp+%z $0 $4
    mxl %n $16
    lw %x %sp+%n
    mxl %y $1
    sub %x %y %x
    adr %w $__endif_1
    jf %w %x $2
    mxl %a $1
    lwp %w %sp+%z $1 $4
    lwp %y %sp+%z $1 $4
    lwp %x %sp+%z $1 $4
    lwp %lnk %sp+%z $1 $4
    jf %lnk %z $0
__endif_1:
    mxl %n $16
    lw %a %sp+%n
    swn %a %sp+%z $0 $4
    swn %lnk %sp+%z $0 $4
    mxl %n $16
    lw %x %sp+%n
    subi %x %x $1
    swn %x %sp+%z $0 $4
    adr %lnk $fact
    jf %lnk %z $0
    addi %sp %sp $4
    lwp %lnk %sp+%z $1 $4
    add %x %a %z
    lwp %a %sp+%z $1 $4
    mul %a %a %x
    lwp %w %sp+%z $1 $4
    lwp %y %sp+%z $1 $4
    lwp %x %sp+%z $1 $4
    lwp %lnk %sp+%z $1 $4
    jf %lnk %z $0

reset:
    adr     %sp $stack          # load our stack

    swn     %lnk %sp+%z $0 $4   # save lnk
    mxl     %a $5               # set param
    swn     %a %sp+%z $0 $4     # push param
    mxl     %a $6               # set param
    swn     %a %sp+%z $0 $4     # push param
    adr     %lnk $fact          # load relative procedure address
    jf      %lnk %z $0          # jump to routine
    addi    %sp %sp $8          # clear params
    lwp     %lnk %sp+%z $1 $4   # recover lnk
    sw      %a %z+%z            # store for test

.hang:
    adr     %lnk $.hang         # load hang addr in lnk
    jf      %lnk %z $0          # jmp to addr in lnk

    # int manual_mul(int a, int b);
manual_mul:
    mxl     %n $4               # stacklast + 4
    lw      %y %sp+%n           # load b
    mxl     %n $8               # stacklast + 8
    lw      %x %sp+%n           # get param A
    mxl     %a $0               # reset a
    swn     %lnk %sp+%z $0 $4   # save lnk
.loop:
    adr     %lnk $.end          # load adr of end
    jf      %lnk %y $1          # if zero
    subi    %y %y $1            # decrement iterations
    add     %a %a %x            # increment acumulator
    adr     %lnk $.loop         # load loop
    jf      %lnk %z $0          # repeat
.end:
    lwp     %lnk %sp+%z $1 $4   # recover lnk
    jf      %lnk %z $0          # return

    rsv     (4*10)
stack:

    rsv     (0xfff0-$)          # reserve to reset vector of this specific machine
tax:
    adr     %lnk $reset         # load value of reset routine
    jf      %lnk %z $0          # jmp to addr in lnk, the lnk dont care in this case
    rsv     (0x10000-$)         # fill to end of ROM
`)
let rom = roma.result;
let pc;

// Write Bus 8 bit
function WriteBus8(adr, val) {
    if (adr >= 0xF0000 && adr <= 0xFFFFF)
        rom[adr - 0xF0000] = val;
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
    console.log(`W${mft} #${adr.toString(16).padStart(8, '0')} ${val.toString(16).padStart(8, '0')}`)

    if (mft == 0)
        WriteBus8(adr, val);
    else if (mft == 1)
        WriteBus16(adr, val);
    else if (mft == 2)
        WriteBus32(adr, val);
}

// Read Bus 8 bit
function ReadBus8(adr) {
    if (adr >= 0xF0000 && adr <= 0xFFFFF)
        return rom[adr - 0xF0000];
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

    console.log(`R${mtf} #${adr.toString(16).padStart(8, '0')}`)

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
    pc = 0xFFFF0;
}
cpu.jf = (a) => {
    pc = a - 3;
}
cpu.rex = ReadBus;
cpu.wex = WriteBus;
cpu.retval = () => pc + 3;
cpu.getip = () => pc;

cpu.rst()

let v = setInterval(function () {
    let opc = pc;
    let ins = FetchInstruction(
        pc
    ); 
    cpu.exi(ins);

    console.log(`#${opc.toString(16).padStart(8, '0')} ${ins.toString(16).padStart(6, '0')} ${g3asm.LineDisasm(ins)}`)

    pc += 3;
}, 50)