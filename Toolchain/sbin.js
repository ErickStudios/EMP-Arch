import { argv, exit } from "node:process";
import * as asm from "./slib.js";
import * as fileSystem from "node:fs";
import * as asm2 from "./gen2lib.js";
import * as asm3 from "./gen3lib.js";

let asmFile = argv[2];
let outpudFile = argv[3];
if (outpudFile.startsWith('-g')) {
    outpudFile = null;
}
let asmFileContent = fileSystem.readFileSync(asmFile, 'utf-8');

let fna = argv.includes('-g2') ? asm2.parseAsm : ( 
    argv.includes('-g3') ? asm3.parseAsm :
    asm.parseAsm 
)

let resulta = fna(asmFileContent);
let result = resulta.result;
let hex = result.map(b => b.toString(16).padStart(2, '0')).join('\n');

if (!outpudFile) {
    console.log(result.length,result)
    exit(0);
}

if (argv.includes("-d")) {
    hex = result.map(b => b.toString()).join('\n');
}
else if (argv.includes("-rbin")) {
    fileSystem.writeFileSync(outpudFile, Buffer.from(result));
    exit(0);
}

fileSystem.writeFileSync(outpudFile, hex);