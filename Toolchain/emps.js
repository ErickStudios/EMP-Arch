// Toolchain/sbin.js
import { argv, exit } from "node:process";

// Toolchain/slib.js
function tokenize(code) {
  const tokens = [];
  let i = 0;
  const isLetter = (c) => /[a-zA-Z_]/.test(c);
  const isNumber = (c) => /[0-9]/.test(c);
  while (i < code.length) {
    let c = code[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (c === "/" && code[i + 1] === "/") {
      while (i < code.length && code[i] !== "\n") {
        i++;
      }
      continue;
    }
    if (c === "'") {
      let quoteType = c;
      let value = "";
      i++;
      while (i < code.length && code[i] !== quoteType) {
        value += code[i++];
      }
      i++;
      for (let a = 0; a < value.length; a++) {
        tokens.push({ type: "number", value: value.charCodeAt(a) });
        if (a !== value.length - 1) {
          tokens.push({ type: "symbol", value: "," });
        }
      }
      continue;
    }
    if (isLetter(c)) {
      let value = "";
      while (i < code.length && (isLetter(code[i]) || isNumber(code[i]))) {
        value += code[i++];
      }
      tokens.push({ type: "identifier", value });
      continue;
    }
    if (isNumber(c)) {
      let value = "";
      while (i < code.length && (isNumber(code[i]) || "ABCDEFabcdef".includes(code[i]))) {
        value += code[i++];
      }
      if (i < code.length && code[i].toLowerCase() === "h") {
        i++;
        value = parseInt(value, 16);
      } else if (value === "0" && code[i] === "x") {
        i++;
        let value2 = "";
        while (i < code.length && (isNumber(code[i]) || ["A", "B", "C", "D", "E", "F"].includes(code[i].toUpperCase()))) {
          value2 += code[i++];
        }
        value = parseInt(value2, 16);
      } else {
        value = Number(value);
      }
      tokens.push({
        type: "number",
        value
      });
      continue;
    }
    tokens.push({ type: "symbol", value: c });
    i++;
  }
  return tokens;
}
var Context = class {
  constructor() {
    this.symbs = /* @__PURE__ */ new Map();
    this.equals = /* @__PURE__ */ new Map();
    this.codeLen = 0;
    this.currentIp = 0;
    this.currentLabel = "start";
    this.result = [];
    this.list = {};
    this.instr_assumes = /* @__PURE__ */ new Map();
    this.org = 0;
  }
};
function LineAsm(line, context) {
  let toks = tokenize(line);
  let i = 0;
  function peek() {
    return toks[i];
  }
  function consume() {
    return toks[i++];
  }
  function expect(x, msg) {
    let a = consume();
    if (a.value != x) {
      throw new Error(msg);
    }
    return a;
  }
  function getRegOf(name) {
    return { A: 0, B: 1, C: 2, P: 3, X: 4, Y: 5, Z: 6, W: 7, M: 8, H: 9, K: 15 }[name.toUpperCase()];
  }
  function getFlagOf(name) {
    return { C: 0, D: 6 }[name.toUpperCase()];
  }
  function getOpcodeOf(name) {
    let nam = name.toUpperCase();
    if (nam.startsWith("CP") && nam.length == 3) {
      return [1, [0 | getRegOf(nam[2])]];
    }
    if (nam == "TSA") {
      return [0, [0, "r"]];
    }
    if (nam == "MVA") {
      return [0, [1, "r"]];
    }
    if (nam == "ADC") {
      return [3, [0, "r"]];
    }
    if (nam == "MUL") {
      return [3, [6, "r"]];
    }
    if (nam == "ML8") {
      return [3, [7, "r"]];
    }
    if (nam == "SHR") {
      return [3, [2, "r"]];
    }
    if (nam == "SHL") {
      return [3, [3, "r"]];
    }
    if (nam == "AND") {
      return [3, [4, "r"]];
    }
    if (nam == "ORB") {
      return [3, [5, "r"]];
    }
    if (nam == "SSA") {
      return [15, [0, "r"]];
    }
    if (nam == "SLA") {
      return [15, [1, "r"]];
    }
    if (nam == "SBB") {
      return [3, [1, "r"]];
    }
    if (nam == "PAG") {
      return [4, "n"];
    }
    if (nam == "PG2") {
      return [16, "n"];
    }
    if (nam == "PG3") {
      return [17, "n"];
    }
    if (nam == "STA") {
      return [5, [0, "r"]];
    }
    if (nam == "CTA") {
      return [10, "n"];
    }
    if (nam.startsWith("ZR") && nam.length == 3) {
      return [2, 0 | getFlagOf(nam[2])];
    }
    if (nam.startsWith("ST") && nam.length == 3 && getFlagOf(nam[2]) !== void 0) {
      return [2, 16 | getFlagOf(nam[2])];
    }
    if (nam == "CHA") {
      return [6, "n"];
    }
    if (nam == "CHB") {
      return [9, "n"];
    }
    if (nam == "TWI") {
      return [18, "n"];
    }
    if (nam == "CHZ") {
      return [14, "n"];
    }
    if (nam == "CHC") {
      return [13, "n"];
    }
    if (nam == "CHH") {
      return [19, "n"];
    }
    if (nam == "LDA") {
      return [5, [1, "r"]];
    }
    if (nam == "LDB") {
      return [5, [2, "r"]];
    }
    if (nam == "CDA") {
      return [12, "n"];
    }
    if (nam == "LDC") {
      return [7, "n"];
    }
    if (nam == "BCC") {
      return [11, "n"];
    }
    if (nam == "BRC") {
      return [8, [0, "r"]];
    }
    return null;
  }
  function toBigEndianBytes(n, x) {
    if (n == 0) {
      return new Array(x).fill(0);
    }
    let bytes = [];
    while (n > 0) {
      bytes.push(n & 255);
      n = n >>> 8;
    }
    bytes.reverse();
    while (bytes.length < x) {
      bytes.unshift(0);
    }
    return bytes;
  }
  function parseStructured(str, bd = 8) {
    return str.map((v) => {
      if (Array.isArray(v)) {
        let bs = parseStructured(v, bd / 2);
        let ata = 0;
        bs.forEach((c) => {
          ata = ata << bd / 2 | Number(c);
        });
        return ata;
      } else if (v == "n") {
        expect("$", "expected number");
        if (peek().type != "number") {
          let inf = {};
          let na = parseSyntx(inf);
          if (inf.label) na += context.org;
          if (peek() && peek().value == ".") {
            consume();
            let pat = consume().value.toUpperCase();
            if (pat == "H") {
              return na >> 8 & 255;
            } else if (pat == "L") {
              return na & 255;
            }
          }
          return na;
        }
        return Number(consume().value);
      } else if (v == "r") {
        expect("%", "expected register");
        return Number(getRegOf(consume().value));
      }
      return Number(v);
    });
  }
  function parseSize(name) {
    switch (name) {
      case "db":
        return 1;
      case "dw":
        return 2;
      case "dd":
        return 4;
      case "dq":
        return 8;
      case "byte":
        return 1;
      case "word":
        return 2;
    }
  }
  function parseSyntx(info = {}) {
    info.label = false;
    if (peek().value == "(") {
      consume();
      let infa = {};
      let result3 = parseSyntx(infa);
      if (infa.label) result3 += context.org;
      let steps = [result3];
      while (peek() && peek().value != ")") {
        if (peek().value !== ")") {
          let xc = consume().value;
          steps.push(xc);
          if (xc == "+") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result3 = result3 + ra;
          } else if (xc == "-") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result3 = result3 - ra;
          } else if (xc == "*") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result3 = result3 * ra;
          } else if (xc == "/") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result3 = result3 / ra;
          }
        }
      }
      consume();
      return result3;
    }
    if (peek().type == "number") return consume().value;
    if (peek().value == ".") {
      consume();
      info.label = true;
      return context.symbs.get(context.currentLabel + "." + consume().value);
    }
    if (context.equals.has(peek().value)) {
      return context.equals.get(consume().value);
    }
    if (peek().value == "$") {
      consume();
      info.label = true;
      return context.currentIp;
    }
    if (peek().value == "offs8") {
      consume();
      let syn = parseSyntx();
      syn = syn - context.currentIp;
      if (syn < 0) {
        syn = 128 | -syn;
      }
      return syn & 255;
    }
    if (context.symbs.has(peek().value)) {
      info.label = true;
      return context.symbs.get(consume().value);
    }
    if (peek().type !== "number") {
      consume();
      return 0;
    }
    return consume().value;
  }
  let result2 = [];
  while (i < toks.length) {
    if (getOpcodeOf(peek().value) !== null) {
      let opr = getOpcodeOf(consume().value);
      let pr = parseStructured(opr);
      result2.push(...pr);
    } else if (peek().value.toUpperCase() === "JIC") {
      consume();
      expect("$", "expected number");
      let inf = {};
      let pk = parseSyntx(inf);
      if (inf.label) pk += context.org;
      result2.push(...LineAsm(`PAG $${pk >> 8 & 255} BCC $${pk & 255}`, context));
    } else if (peek().value.toUpperCase() === "STR") {
      consume();
      expect("$", "expected number");
      let inf = {};
      let pk = parseSyntx(inf);
      if (peek() && peek().value === ",") {
        consume();
        result2.push(...parseStructured([6, "n"]));
      }
      if (inf.label) pk += context.org;
      result2.push(...LineAsm(`PAG $${pk >> 8 & 255} CTA $${pk & 255}`, context));
    } else if (peek().value.toUpperCase() === "LDS") {
      consume();
      expect("$", "expected number");
      let inf = {};
      let pk = parseSyntx(inf);
      if (inf.label) pk += context.org;
      result2.push(...LineAsm(`PAG $${pk >> 8 & 255} CDA $${pk & 255}`, context));
    } else if (peek().value == ";") return result2;
    else if (parseSize(peek().value.toLowerCase()) !== void 0) {
      let sizeof = parseSize(consume().value.toLowerCase());
      let primarys = toBigEndianBytes(parseSyntx(), sizeof);
      while (peek() && peek().value === ",") {
        consume();
        primarys.push(...toBigEndianBytes(
          parseSyntx(),
          sizeof
        ));
      }
      result2.push(...primarys);
    } else if (peek().value.toUpperCase() === "DEF") {
      let arrayParse = function() {
        let arr = [];
        while (peek() && peek().value !== ")") {
          if (peek().value == "(") {
            consume();
            arr.push(arrayParse());
          } else if (peek().type === "number") {
            arr.push(consume().value);
          } else {
            arr.push(consume().value.toLowerCase());
          }
        }
        return arr;
      };
      consume();
      let nam = consume().value.toUpperCase();
      expect("(", "expected exp");
      context.instr_assumes.set(nam, arrayParse());
    } else if (context.instr_assumes.has(peek().value.toUpperCase())) {
      let al = consume().value.toUpperCase();
      let opr = context.instr_assumes.get(al);
      let pr = parseStructured(opr);
      result2.push(...pr);
    } else if (peek().value.toUpperCase() === "LOCAL") {
      consume();
      context.org = parseSyntx();
    } else if (peek().value.toUpperCase() == "RESERVE" || peek().value.toUpperCase() == "RSV") {
      consume();
      let sx = parseSyntx();
      result2.push(...new Array(sx).fill(0));
    } else if (peek().value == ".") {
      consume();
      let ident = consume().value;
      expect(":");
      context.symbs.set(context.currentLabel + "." + ident, context.currentIp);
    } else if (peek().type == "identifier") {
      let ident = consume().value;
      if (peek().value.toUpperCase() == "EQU") {
        consume();
        context.equals.set(ident, parseSyntx());
      } else if (parseSize(peek().value.toLowerCase()) !== void 0) {
        context.symbs.set(ident, context.currentIp);
      } else {
        expect(":");
        context.currentLabel = ident;
        context.symbs.set(ident, context.currentIp);
      }
    } else {
      consume();
    }
  }
  return result2;
}
function parseAsm(code) {
  let ctx = new Context();
  let lines = code.split("\n");
  lines.forEach((line) => {
    let instr = LineAsm(line, ctx);
    ctx.currentIp += instr.length;
  });
  ctx.currentIp = 0;
  lines.forEach((line) => {
    let instr = LineAsm(line, ctx);
    ctx.result.push(...instr);
    if (!ctx.list[ctx.currentIp]) ctx.list[ctx.currentIp] = [];
    ctx.list[ctx.currentIp].push({ instr, line });
    ctx.currentIp += instr.length;
  });
  return ctx;
}

// Toolchain/sbin.js
import * as fileSystem from "node:fs";

// Toolchain/gen2lib.js
function tokenize2(code) {
  const tokens = [];
  let i = 0;
  const isLetter = (c) => /[a-zA-Z_]/.test(c);
  const isNumber = (c) => /[0-9]/.test(c);
  while (i < code.length) {
    let c = code[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (c === "/" && code[i + 1] === "/") {
      while (i < code.length && code[i] !== "\n") {
        i++;
      }
      continue;
    }
    if (c === "'") {
      let quoteType = c;
      let value = "";
      i++;
      while (i < code.length && code[i] !== quoteType) {
        value += code[i++];
      }
      i++;
      for (let a = 0; a < value.length; a++) {
        tokens.push({ type: "number", value: value.charCodeAt(a) });
        if (a !== value.length - 1) {
          tokens.push({ type: "symbol", value: "," });
        }
      }
      continue;
    }
    if (isLetter(c)) {
      let value = "";
      while (i < code.length && (isLetter(code[i]) || isNumber(code[i]))) {
        value += code[i++];
      }
      tokens.push({ type: "identifier", value });
      continue;
    }
    if (isNumber(c)) {
      let value = "";
      while (i < code.length && (isNumber(code[i]) || "ABCDEFabcdef".includes(code[i]))) {
        value += code[i++];
      }
      if (i < code.length && code[i].toLowerCase() === "h") {
        i++;
        value = parseInt(value, 16);
      } else if (value === "0" && code[i] === "x") {
        i++;
        let value2 = "";
        while (i < code.length && (isNumber(code[i]) || ["A", "B", "C", "D", "E", "F"].includes(code[i].toUpperCase()))) {
          value2 += code[i++];
        }
        value = parseInt(value2, 16);
      } else {
        value = Number(value);
      }
      tokens.push({
        type: "number",
        value
      });
      continue;
    }
    tokens.push({ type: "symbol", value: c });
    i++;
  }
  return tokens;
}
var Context2 = class {
  constructor() {
    this.symbs = /* @__PURE__ */ new Map();
    this.equals = /* @__PURE__ */ new Map();
    this.codeLen = 0;
    this.currentIp = 0;
    this.currentLabel = "start";
    this.result = [];
    this.list = {};
    this.instr_assumes = /* @__PURE__ */ new Map();
    this.org = 0;
  }
};
function LineAsm2(line, context) {
  let toks = tokenize2(line);
  let i = 0;
  function peek() {
    return toks[i];
  }
  function consume() {
    return toks[i++];
  }
  function expect(x, msg) {
    let a = consume();
    if (a.value != x) {
      throw new Error(msg);
    }
    return a;
  }
  function getRegOf(name) {
    return { A: 0, X: 1, Y: 2, ZERO: 3, Z: 3 }[name.toUpperCase()];
  }
  function getFlagOf(name) {
    return { C: 0, D: 6 }[name.toUpperCase()];
  }
  function getOperatorOf(name) {
    return { ADD: 0, SUB: 1, MUL: 2, DIV: 3, XOR: 4, OR: 5, AND: 6, SHL: 7, SHR: 8 }[name.toUpperCase()];
  }
  function getOpcodeOf(name) {
    let nam = name.toUpperCase();
    if (nam == "LCF") {
      return [[2, 4], "n"];
    } else if (nam == "INC") {
      return [[2, 5], [0, [0, "r"]]];
    } else if (nam == "DEC") {
      return [[2, 5], [0, [1, "r"]]];
    } else if (nam == "MOV") {
      return [[2, 5], [1, ["r", "r"]]];
    }
    if (nam.startsWith("LD") && nam.length == 3) {
      return [[9, [getRegOf(nam[2]), "r"]], "n16"];
    }
    if (nam.startsWith("ST") && nam.length == 3) {
      return [[10, [getRegOf(nam[2]), "r"]], "n16"];
    }
    if (nam.startsWith("TI") && nam.length == 3) {
      return [[15, [0, getRegOf(nam[2])]], "n16"];
    }
    if (nam.startsWith("CH") && nam.length == 3) {
      return [[14, [0, getRegOf(nam[2])]], "n16"];
    }
    if (nam.startsWith("TS") && nam.length == 3) {
      return [[2, [0, getRegOf(nam[2])]], "r"];
    }
    if (nam.startsWith("LB") && nam.length == 3) {
      return [[12, [getRegOf(nam[2]), "r"]], "n16"];
    }
    if (nam.startsWith("SB") && nam.length == 3) {
      return [[13, [getRegOf(nam[2]), "r"]], "n16"];
    }
    if (nam == "JMP") {
      let a = i;
      consume();
      let flg = false;
      if (peek().value === "$") {
        flg = true;
      }
      i = a;
      if (flg) {
        return [[11, 0], "n16"];
      } else {
        return [[1, 0], ["r"]];
      }
    }
    if (nam == "BCF") {
      let a = i;
      consume();
      let flg = false;
      if (peek().value === "$") {
        flg = true;
      }
      i = a;
      if (flg) {
        return [[11, 1], "n16"];
      } else {
        return [[1, 1], ["r"]];
      }
    }
    if (getOperatorOf(name) !== void 0) {
      let a = i;
      consume();
      let flg = false;
      if (peek().value === "$") {
        flg = true;
      }
      i = a;
      if (flg) {
        return [[8, getOperatorOf(name)], "n16"];
      } else {
        return [[0, getOperatorOf(name)], ["r", "r"]];
      }
    }
    return null;
  }
  function toBigEndianBytes(n, x) {
    if (n == 0) {
      return new Array(x).fill(0);
    }
    let bytes = [];
    while (n > 0) {
      bytes.push(n & 255);
      n = n >>> 8;
    }
    bytes.reverse();
    while (bytes.length < x) {
      bytes.unshift(0);
    }
    return bytes;
  }
  function parseStructured(str, bd = 8) {
    return str.map((v) => {
      if (Array.isArray(v)) {
        let bs = parseStructured(v, bd / 2);
        let ata = 0;
        bs.forEach((c) => {
          ata = ata << bd / 2 | Number(c);
        });
        return ata;
      } else if (v == "n") {
        expect("$", "expected number");
        if (peek().type != "number") {
          let inf = {};
          let na = parseSyntx(inf);
          if (inf.label) na += context.org;
          if (peek() && peek().value == ".") {
            consume();
            let pat = consume().value.toUpperCase();
            if (pat == "H") {
              return na >> 8 & 255;
            } else if (pat == "L") {
              return na & 255;
            }
          }
          return na;
        }
        return Number(consume().value);
      } else if (v == "n16") {
        expect("$", "expected number");
        if (peek().type != "number") {
          let inf = {};
          let na = parseSyntx(inf);
          if (inf.label) na += context.org;
          return toBigEndianBytes(na, 2);
        }
        return toBigEndianBytes(Number(consume().value), 2);
      } else if (v == "r") {
        expect("%", "expected register");
        return Number(getRegOf(consume().value));
      }
      return Number(v);
    }).flat();
  }
  function parseSize(name) {
    switch (name) {
      case "db":
        return 1;
      case "dw":
        return 2;
      case "dd":
        return 4;
      case "dq":
        return 8;
      case "byte":
        return 1;
      case "word":
        return 2;
    }
  }
  function parseSyntx(info = {}) {
    info.label = false;
    if (peek().value == "(") {
      consume();
      let infa = {};
      let result3 = parseSyntx(infa);
      if (infa.label) result3 += context.org;
      let steps = [result3];
      while (peek() && peek().value != ")") {
        if (peek().value !== ")") {
          let xc = consume().value;
          steps.push(xc);
          if (xc == "+") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result3 = result3 + ra;
          } else if (xc == "-") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result3 = result3 - ra;
          } else if (xc == "*") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result3 = result3 * ra;
          } else if (xc == "/") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result3 = result3 / ra;
          } else if (xc == "%") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result3 = result3 % ra;
          }
        }
      }
      consume();
      return result3;
    }
    if (peek().type == "number") return consume().value;
    if (peek().value == ".") {
      consume();
      info.label = true;
      return context.symbs.get(context.currentLabel + "." + consume().value);
    }
    if (context.equals.has(peek().value)) {
      return context.equals.get(consume().value);
    }
    if (peek().value == "$") {
      consume();
      info.label = true;
      return context.currentIp;
    }
    if (peek().value == "offs8") {
      consume();
      let syn = parseSyntx();
      syn = syn - context.currentIp;
      if (syn < 0) {
        syn = 128 | -syn;
      }
      return syn & 255;
    }
    if (context.symbs.has(peek().value)) {
      info.label = true;
      return context.symbs.get(consume().value);
    }
    if (peek().type !== "number") {
      consume();
      return 0;
    }
    return consume().value;
  }
  let result2 = [];
  while (i < toks.length) {
    if (getOpcodeOf(peek().value) !== null) {
      let opr = getOpcodeOf(peek().value);
      consume();
      let pr = parseStructured(opr);
      result2.push(...pr);
    } else if (peek().value == ";") return result2;
    else if (parseSize(peek().value.toLowerCase()) !== void 0) {
      let sizeof = parseSize(consume().value.toLowerCase());
      let primarys = toBigEndianBytes(parseSyntx(), sizeof);
      while (peek() && peek().value === ",") {
        consume();
        primarys.push(...toBigEndianBytes(
          parseSyntx(),
          sizeof
        ));
      }
      result2.push(...primarys);
    } else if (peek().value.toUpperCase() === "DEF") {
      let arrayParse = function() {
        let arr = [];
        while (peek() && peek().value !== ")") {
          if (peek().value == "(") {
            consume();
            arr.push(arrayParse());
          } else if (peek().type === "number") {
            arr.push(consume().value);
          } else {
            arr.push(consume().value.toLowerCase());
          }
        }
        return arr;
      };
      consume();
      let nam = consume().value.toUpperCase();
      expect("(", "expected exp");
      context.instr_assumes.set(nam, arrayParse());
    } else if (context.instr_assumes.has(peek().value.toUpperCase())) {
      let al = consume().value.toUpperCase();
      let opr = context.instr_assumes.get(al);
      let pr = parseStructured(opr);
      result2.push(...pr);
    } else if (peek().value.toUpperCase() === "LOCAL") {
      consume();
      context.org = parseSyntx();
    } else if (peek().value.toUpperCase() == "RESERVE" || peek().value.toUpperCase() == "RSV") {
      consume();
      let sx = parseSyntx();
      result2.push(...new Array(sx).fill(0));
    } else if (peek().value == ".") {
      consume();
      let ident = consume().value;
      expect(":");
      context.symbs.set(context.currentLabel + "." + ident, context.currentIp);
    } else if (peek().type == "identifier") {
      let ident = consume().value;
      if (peek().value.toUpperCase() == "EQU") {
        consume();
        context.equals.set(ident, parseSyntx());
      } else if (parseSize(peek().value.toLowerCase()) !== void 0) {
        context.symbs.set(ident, context.currentIp);
      } else {
        expect(":");
        context.currentLabel = ident;
        context.symbs.set(ident, context.currentIp);
      }
    } else {
      consume();
    }
  }
  return result2;
}
function parseAsm2(code) {
  let ctx = new Context2();
  let lines = code.split("\n");
  lines.forEach((line) => {
    let instr = LineAsm2(line, ctx);
    ctx.currentIp += instr.length;
  });
  ctx.currentIp = 0;
  lines.forEach((line) => {
    let instr = LineAsm2(line, ctx);
    ctx.result.push(...instr);
    if (!ctx.list[ctx.currentIp]) ctx.list[ctx.currentIp] = [];
    ctx.list[ctx.currentIp].push({ instr, line });
    ctx.currentIp += instr.length;
  });
  return ctx;
}

// Toolchain/gen3lib.js
function tokenize3(code) {
  const tokens = [];
  let i = 0;
  const isLetter = (c) => /[a-zA-Z_]/.test(c);
  const isNumber = (c) => /[0-9]/.test(c);
  while (i < code.length) {
    let c = code[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (c === "/" && code[i + 1] === "/") {
      while (i < code.length && code[i] !== "\n") {
        i++;
      }
      continue;
    }
    if (c === "'") {
      let quoteType = c;
      let value = "";
      i++;
      while (i < code.length && code[i] !== quoteType) {
        value += code[i++];
      }
      i++;
      for (let a = 0; a < value.length; a++) {
        tokens.push({ type: "number", value: value.charCodeAt(a) });
        if (a !== value.length - 1) {
          tokens.push({ type: "symbol", value: "," });
        }
      }
      continue;
    }
    if (isLetter(c)) {
      let value = "";
      while (i < code.length && (isLetter(code[i]) || isNumber(code[i]))) {
        value += code[i++];
      }
      tokens.push({ type: "identifier", value });
      continue;
    }
    if (isNumber(c)) {
      let value = "";
      while (i < code.length && (isNumber(code[i]) || "ABCDEFabcdef".includes(code[i]))) {
        value += code[i++];
      }
      if (i < code.length && code[i].toLowerCase() === "h") {
        i++;
        value = parseInt(value, 16);
      } else if (value === "0" && code[i] === "x") {
        i++;
        let value2 = "";
        while (i < code.length && (isNumber(code[i]) || ["A", "B", "C", "D", "E", "F"].includes(code[i].toUpperCase()))) {
          value2 += code[i++];
        }
        value = parseInt(value2, 16);
      } else {
        value = Number(value);
      }
      tokens.push({
        type: "number",
        value
      });
      continue;
    }
    tokens.push({ type: "symbol", value: c });
    i++;
  }
  return tokens;
}
var Context3 = class {
  constructor() {
    this.symbs = /* @__PURE__ */ new Map();
    this.equals = /* @__PURE__ */ new Map();
    this.codeLen = 0;
    this.currentIp = 0;
    this.currentLabel = "start";
    this.result = [];
    this.list = {};
    this.instr_assumes = /* @__PURE__ */ new Map();
    this.org = 0;
  }
};
function LineAsm3(line, context) {
  let toks = tokenize3(line);
  let i = 0;
  function peek() {
    return toks[i];
  }
  function consume() {
    return toks[i++];
  }
  function expect(x, msg) {
    let a = consume();
    if (a.value != x) {
      throw new Error(msg);
    }
    return a;
  }
  function getRegOf(name) {
    return { Z: 0, A: 1, X: 2, Y: 3, W: 4, N: 5, LNK: 6, L: 6, SP: 7 }[name.toUpperCase()];
  }
  function getOperatorOf(name) {
    return { ADD: 0, SUB: 1, MUL: 2, DIV: 3, XOR: 4, OR: 5, AND: 6, SHL: 7, SHR: 8 }[name.toUpperCase()];
  }
  function getOpcodeOf(name) {
    let nam = name.toUpperCase();
    function FastOperationsCreator(Name, Opcode) {
      return {
        [Name]: [
          { type: "const", value: 32 | Opcode << 1, bits: 8 },
          { type: "reg", bits: 3 },
          { type: "reg", bits: 3 },
          { type: "reg", bits: 3 },
          { type: "const", value: 0, bits: 24 - 17 }
        ],
        [Name + "I"]: [
          { type: "const", value: 33 | Opcode << 1, bits: 8 },
          { type: "reg", bits: 3 },
          { type: "reg", bits: 3 },
          { type: "const", value: 0, bits: 2 },
          { type: "imm", bits: 8 }
        ]
      };
    }
    function FastMemoryOperation2(ope, lat) {
      return [
        { type: "const", value: ope << 1 | 1, bits: 8 },
        { type: "reg", bits: 3 },
        { type: "reg", bits: 3 },
        { type: "str", value: "+" },
        { type: "reg", bits: 3 },
        { type: "const", value: 0, bits: 20 - 17 - 1 },
        { type: "imm", bits: 1 },
        { type: "const", value: lat & 1, bits: 1 },
        { type: "imm", bits: 3 }
      ];
    }
    const instrs = {
      JF: [
        { type: "const", value: 64, bits: 8 },
        { type: "reg", bits: 3 },
        { type: "reg", bits: 3 },
        { type: "imm", bits: 4 },
        { type: "const", value: 0, bits: 24 - 18 }
      ],
      GIP: [
        { type: "const", value: 66, bits: 8 },
        { type: "reg", bits: 3 },
        { type: "imm", bits: 1 },
        { type: "const", value: 0, bits: 16 - 12 },
        { type: "imm", bits: 8 }
      ],
      MH: [
        { type: "const", value: 1, bits: 4 },
        { type: "reg", bits: 3 },
        { type: "const", value: 0, bits: 1 },
        { type: "imm", bits: 16 }
      ],
      ML: [
        { type: "const", value: 1, bits: 4 },
        { type: "reg", bits: 3 },
        { type: "const", value: 1, bits: 1 },
        { type: "imm", bits: 16 }
      ],
      MXL: [
        { type: "const", value: 3, bits: 4 },
        { type: "reg", bits: 3 },
        { type: "const", value: 0, bits: 1 },
        { type: "imm", bits: 16 }
      ],
      MV: [
        { type: "const", value: 18, bits: 8 },
        { type: "reg", bits: 3 },
        { type: "reg", bits: 3 },
        { type: "const", value: 0, bits: 24 - 14 }
      ],
      ADD: [
        { type: "const", value: 32, bits: 8 },
        { type: "reg", bits: 3 },
        { type: "reg", bits: 3 },
        { type: "reg", bits: 3 },
        { type: "const", value: 0, bits: 24 - 17 }
      ],
      ADDI: [
        { type: "const", value: 33, bits: 8 },
        { type: "reg", bits: 3 },
        { type: "reg", bits: 3 },
        { type: "const", value: 0, bits: 2 },
        { type: "imm", bits: 8 }
      ],
      SUB: [
        { type: "const", value: 34, bits: 8 },
        { type: "reg", bits: 3 },
        { type: "reg", bits: 3 },
        { type: "reg", bits: 3 },
        { type: "const", value: 0, bits: 24 - 17 }
      ],
      SUBI: [
        { type: "const", value: 35, bits: 8 },
        { type: "reg", bits: 3 },
        { type: "reg", bits: 3 },
        { type: "const", value: 0, bits: 2 },
        { type: "imm", bits: 8 }
      ],
      MUL: [
        { type: "const", value: 36, bits: 8 },
        { type: "reg", bits: 3 },
        { type: "reg", bits: 3 },
        { type: "reg", bits: 3 },
        { type: "const", value: 0, bits: 24 - 17 }
      ],
      MULI: [
        { type: "const", value: 37, bits: 8 },
        { type: "reg", bits: 3 },
        { type: "reg", bits: 3 },
        { type: "const", value: 0, bits: 2 },
        { type: "imm", bits: 8 }
      ],
      DIV: [
        { type: "const", value: 38, bits: 8 },
        { type: "reg", bits: 3 },
        { type: "reg", bits: 3 },
        { type: "reg", bits: 3 },
        { type: "const", value: 0, bits: 24 - 17 }
      ],
      DIVI: [
        { type: "const", value: 39, bits: 8 },
        { type: "reg", bits: 3 },
        { type: "reg", bits: 3 },
        { type: "const", value: 0, bits: 2 },
        { type: "imm", bits: 8 }
      ],
      ...FastOperationsCreator("AND", 4),
      ...FastOperationsCreator("ORB", 5),
      ...FastOperationsCreator("XOR", 6),
      LWP: FastMemoryOperation2(6, 0),
      LWN: FastMemoryOperation2(6, 1),
      LHP: FastMemoryOperation2(5, 0),
      LHN: FastMemoryOperation2(5, 1),
      LBP: FastMemoryOperation2(4, 0),
      LBN: FastMemoryOperation2(4, 1),
      SWP: FastMemoryOperation2(2, 0),
      SWN: FastMemoryOperation2(2, 1),
      SHP: FastMemoryOperation2(1, 0),
      SHN: FastMemoryOperation2(1, 1),
      SBP: FastMemoryOperation2(0, 0),
      SBN: FastMemoryOperation2(0, 1),
      LW: [
        { type: "const", value: 12, bits: 8 },
        { type: "reg", bits: 3 },
        { type: "reg", bits: 3 },
        { type: "str", value: "+" },
        { type: "reg", bits: 3 },
        { type: "const", value: 0, bits: 24 - 17 }
      ],
      LH: [
        { type: "const", value: 10, bits: 8 },
        { type: "reg", bits: 3 },
        { type: "reg", bits: 3 },
        { type: "str", value: "+" },
        { type: "reg", bits: 3 },
        { type: "const", value: 0, bits: 24 - 17 }
      ],
      LB: [
        { type: "const", value: 8, bits: 8 },
        { type: "reg", bits: 3 },
        { type: "reg", bits: 3 },
        { type: "str", value: "+" },
        { type: "reg", bits: 3 },
        { type: "const", value: 0, bits: 24 - 17 }
      ],
      SW: [
        { type: "const", value: 4, bits: 8 },
        { type: "reg", bits: 3 },
        { type: "reg", bits: 3 },
        { type: "str", value: "+" },
        { type: "reg", bits: 3 },
        { type: "const", value: 0, bits: 24 - 17 }
      ],
      SH: [
        { type: "const", value: 2, bits: 8 },
        { type: "reg", bits: 3 },
        { type: "reg", bits: 3 },
        { type: "str", value: "+" },
        { type: "reg", bits: 3 },
        { type: "const", value: 0, bits: 24 - 17 }
      ],
      SB: [
        { type: "const", value: 0, bits: 8 },
        { type: "reg", bits: 3 },
        { type: "reg", bits: 3 },
        { type: "str", value: "+" },
        { type: "reg", bits: 3 },
        { type: "const", value: 0, bits: 24 - 17 }
      ]
    };
    if (nam in instrs) return instrs[nam];
    return null;
  }
  function createBitWriter() {
    let bytes = [];
    let buffer = 0;
    let used = 0;
    function write(value, bits) {
      value = BigInt(Number.isNaN(value) ? 0 : value);
      bits = Number(bits);
      if (bits < 0 || bits > 32) {
        throw new Error(`Invalid field width: ${bits}`);
      }
      const max = 1n << BigInt(bits);
      if (value < 0n || value >= max) {
        throw new Error(
          `Value ${value} does not fit in ${bits} bits`
        );
      }
      for (let b = bits - 1; b >= 0; b--) {
        buffer = buffer << 1 | Number(value >> BigInt(b) & 1n);
        used++;
        if (used === 8) {
          bytes.push(buffer);
          buffer = 0;
          used = 0;
        }
      }
    }
    function finish() {
      if (used !== 0) {
        bytes.push(buffer << 8 - used);
        buffer = 0;
        used = 0;
      }
      return bytes;
    }
    return { write, finish };
  }
  function toBigEndianBytes(n, x) {
    if (n == 0) {
      return new Array(x).fill(0);
    }
    let bytes = [];
    while (n > 0) {
      bytes.push(n & 255);
      n = n >>> 8;
    }
    bytes.reverse();
    while (bytes.length < x) {
      bytes.unshift(0);
    }
    return bytes;
  }
  function parseStructured(fields) {
    const writer = createBitWriter();
    for (const field of fields) {
      let value;
      let noWrt = false;
      if (field.type === "reg") {
        expect("%", "expected register");
        const regName = consume().value;
        value = getRegOf(regName);
        if (value === void 0) {
          throw new Error(`Unknown register: ${regName}`);
        }
      } else if (field.type === "imm") {
        expect("$", "expected immediate");
        const info = {};
        value = parseSyntx(info);
        if (info.label) {
          value += context.org;
        }
      } else if (field.type === "const") {
        value = field.value;
      } else if (field.type === "str") {
        expect(field.value);
        noWrt = true;
      } else {
        throw new Error(
          `Unknown field type: ${field.type}`
        );
      }
      if (!noWrt)
        writer.write(value, field.bits);
    }
    return writer.finish();
  }
  function parseSize(name) {
    switch (name) {
      case "db":
        return 1;
      case "dw":
        return 2;
      case "dd":
        return 4;
      case "dq":
        return 8;
      case "byte":
        return 1;
      case "half":
        return 2;
      case "word":
        return 4;
    }
  }
  var parseSyntx = (info = null) => {
    if (info == null) info = {};
    info.label = false;
    if (peek().value == "(") {
      consume();
      let infa = {};
      let result3 = parseSyntx(infa);
      if (infa.label == true) result3 += context.org;
      let steps = [result3];
      while (peek() && peek().value != ")") {
        if (peek().value !== ")") {
          let xc = consume().value;
          steps.push(xc);
          if (xc == "+") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result3 = result3 + ra;
          } else if (xc == "-") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result3 = result3 - ra;
          } else if (xc == "*") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result3 = result3 * ra;
          } else if (xc == "/") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result3 = result3 / ra;
          } else if (xc == "%") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result3 = result3 % ra;
          }
        }
      }
      consume();
      return result3;
    }
    if (peek().type == "number") return consume().value;
    if (peek().value == ".") {
      consume();
      info.label = true;
      let nat = context.currentLabel + "." + consume().value;
      return context.symbs.get(nat) ?? 0;
    }
    if (context.equals.has(peek().value)) {
      return context.equals.get(consume().value);
    }
    if (peek().value == "%") {
      consume();
      if (peek().value == "ip") {
        consume();
        return context.org + context.currentIp;
      }
    }
    if (peek().value == "$") {
      consume();
      info.label = true;
      return context.currentIp;
    }
    if (peek().value == "offs8") {
      consume();
      let syn = parseSyntx();
      syn = syn - context.currentIp;
      if (syn < 0) {
        syn = 128 | -syn;
      }
      return syn & 255;
    }
    if (context.symbs.has(peek().value)) {
      info.label = true;
      return context.symbs.get(consume().value);
    }
    if (peek().type !== "number") {
      consume();
      return 0;
    }
    return consume().value;
  };
  let result2 = [];
  while (i < toks.length) {
    if (getOpcodeOf(peek().value) !== null) {
      let opr = getOpcodeOf(peek().value);
      consume();
      let pr = parseStructured(opr);
      result2.push(...pr);
    } else if (peek().value.toUpperCase() == "ADR") {
      consume();
      expect("%", "expected register");
      let nam = consume().value;
      expect("$", "expected number");
      let inf = {};
      let target = parseSyntx(inf);
      if (inf.label == true) {
        target += context.org;
      }
      let current = context.org + context.currentIp;
      let offset = target - current;
      var patch = false;
      if (offset < 0) {
        patch = true;
      }
      let nuv = Number(BigInt(offset) & 0xFFFFFFFFn);
      result2.push(...LineAsm3(
        `li %${nam} $${nuv} gip %${nam} $1 $6`,
        context
      ));
    } else if (peek().value.toUpperCase() == "LI") {
      consume();
      expect("%", "expected register");
      let nam = consume().value;
      expect("$", "expected number");
      let inf = {};
      let nu = parseSyntx(inf);
      if (inf.label) {
        nu += context.org;
      }
      let nu0 = nu & 65535;
      let nu1 = nu >> 16 & 65535;
      result2.push(...LineAsm3(`mh %${nam} $${nu1}`, context));
      result2.push(...LineAsm3(`ml %${nam} $${nu0}`, context));
    } else if (peek().value == "#") return result2;
    else if (parseSize(peek().value.toLowerCase()) !== void 0) {
      let sizeof = parseSize(consume().value.toLowerCase());
      let primarys = toBigEndianBytes(parseSyntx(), sizeof);
      while (peek() && peek().value === ",") {
        consume();
        primarys.push(...toBigEndianBytes(
          parseSyntx(),
          sizeof
        ));
      }
      result2.push(...primarys);
    } else if (peek().value.toUpperCase() === "DEF") {
      let arrayParse = function() {
        let arr = [];
        while (peek() && peek().value !== ")") {
          if (peek().value == "(") {
            consume();
            arr.push(arrayParse());
          } else if (peek().type === "number") {
            arr.push(consume().value);
          } else {
            arr.push(consume().value.toLowerCase());
          }
        }
        return arr;
      };
      consume();
      let nam = consume().value.toUpperCase();
      expect("(", "expected exp");
      context.instr_assumes.set(nam, arrayParse());
    } else if (context.instr_assumes.has(peek().value.toUpperCase())) {
      let al = consume().value.toUpperCase();
      let opr = context.instr_assumes.get(al);
      let pr = parseStructured(opr);
      result2.push(...pr);
    } else if (peek().value.toUpperCase() === "LOCAL") {
      consume();
      context.org = parseSyntx();
    } else if (peek().value.toUpperCase() == "RESERVE" || peek().value.toUpperCase() == "RSV") {
      consume();
      let sx = parseSyntx();
      result2.push(...new Array(sx).fill(0));
    } else if (peek().value == ".") {
      consume();
      let ident = consume().value;
      if (ident.toUpperCase() === "SET") {
        let name = consume().value;
        context.equals.set(name, parseSyntx());
      } else {
        expect(":");
        if (!("ita" in context))
          context.symbs.set(context.currentLabel + "." + ident, context.currentIp);
      }
    } else if (peek().type == "identifier") {
      let ident = consume().value;
      if (peek().value.toUpperCase() == "EQU") {
        consume();
        context.equals.set(ident, parseSyntx());
      } else if (parseSize(peek().value.toLowerCase()) !== void 0) {
        if (!("ita" in context))
          context.symbs.set(ident, context.currentIp);
      } else {
        expect(":");
        context.currentLabel = ident;
        if (!("ita" in context))
          context.symbs.set(ident, context.currentIp);
      }
    } else {
      consume();
    }
  }
  return result2;
}
function parseAsm3(code) {
  let ctx = new Context3();
  let lines = code.split("\n");
  lines.forEach((line) => {
    let instr = LineAsm3(line, ctx);
    ctx.currentIp += instr.length;
  });
  ctx.currentIp = 0;
  ctx.ita = true;
  lines.forEach((line) => {
    let instr = LineAsm3(line, ctx);
    ctx.result.push(...instr);
    if (!ctx.list[ctx.currentIp]) ctx.list[ctx.currentIp] = [];
    ctx.list[ctx.currentIp].push({ instr, line });
    ctx.currentIp += instr.length;
  });
  return ctx;
}

// Toolchain/sbin.js
var asmFile = argv[2];
var outpudFile = argv[3];
if (outpudFile.startsWith("-g")) {
  outpudFile = null;
}
var asmFileContent = fileSystem.readFileSync(asmFile, "utf-8");
var fna = argv.includes("-g2") ? parseAsm2 : argv.includes("-g3") ? parseAsm3 : parseAsm;
var resulta = fna(asmFileContent);
var result = resulta.result;
var hex = result.map((b) => b.toString(16).padStart(2, "0")).join("\n");
if (!outpudFile) {
  console.log(result.length, result);
  exit(0);
}
if (argv.includes("-d")) {
  hex = result.map((b) => b.toString()).join("\n");
} else if (argv.includes("-rbin")) {
  fileSystem.writeFileSync(outpudFile, Buffer.from(result));
  exit(0);
}
fileSystem.writeFileSync(outpudFile, hex);
