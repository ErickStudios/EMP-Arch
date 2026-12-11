import * as emp3cc from './gen3cc.js';
import * as emp3as from './gen3lib.js';
import { argv, exit } from 'node:process';
import * as fileSystem from 'node:fs';

const asmPlatforms = {
  flat: {
    methodConvertor: (a) => Buffer.from(a),
  },
  scratch: {
    methodConvertor: (a) =>
      Array.isArray(a) ? a.map((v) => Number(v).toString(10)).join('\n') : '',
  },
  verilogRawBytes: {
    methodConvertor: (a) =>
      Array.isArray(a)
        ? a.map((v) => Number(v).toString(16).padStart(2, '0')).join('\n')
        : '',
  },
};

function printHelp() {
  console.log('Usage: emp3tool [ -c | -as ] [...files] [-o file] [-plat platform]');
  console.log(`Platforms: ${Object.keys(asmPlatforms).join(', ')}`);
}

const args = argv.slice(2);
if (args.length === 0 || args.includes('--h') || args.includes('-h') || args.includes('--help')) {
  printHelp();
  exit(0);
}

const compilationMode = args[0];
if (compilationMode !== '-c' && compilationMode !== '-as') {
  console.error(`Unknown mode: ${compilationMode}`);
  printHelp();
  exit(1);
}

let outputFile = 'a.out';
let platform = 'flat';
const rawInputs = [];

for (let i = 1; i < args.length; i++) {
  const token = args[i];
  if (token === '-o') {
    if (i + 1 >= args.length) {
      console.error('Missing value after -o');
      exit(1);
    }
    outputFile = args[++i];
  } else if (token === '-plat') {
    if (i + 1 >= args.length) {
      console.error('Missing value after -plat');
      exit(1);
    }
    platform = args[++i];
  } else {
    rawInputs.push(...token.split(',').filter(Boolean));
  }
}

if (rawInputs.length === 0) {
  console.error('No input files provided.');
  exit(1);
}

const combinedSource = rawInputs
  .map((fname) => fileSystem.readFileSync(fname, 'ascii'))
  .join('\n');

let declOut;

if (compilationMode === '-c') {
    declOut = emp3cc.Emp3gMaker.directCompilation(combinedSource).map(v => v instanceof emp3cc.InstructionLabel ? emp3cc.instructionParseToAsm(v) : '').join('\n');
} else {
  const platformEntry = asmPlatforms[platform];
  if (!platformEntry) {
    console.error(`Unknown platform "${platform}". Available: ${Object.keys(asmPlatforms).join(', ')}`);
    exit(1);
  }
  const parsed = emp3as.parseAsm(combinedSource);
  declOut = platformEntry.methodConvertor(parsed.result);
}

fileSystem.writeFileSync(outputFile, declOut);