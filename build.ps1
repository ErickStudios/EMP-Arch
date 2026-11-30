
npx esbuild "./Toolchain/emukit.js" --bundle --platform=node --format=esm "--outfile=$PSScriptRoot/Toolchain/libemp.js"
npx esbuild "./Toolchain/sbin.js" --bundle --platform=node --format=esm "--outfile=$PSScriptRoot/Toolchain/emps.js"

powershell "./Machines/build.ps1"