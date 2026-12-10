var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// Toolchain/pocket_cpu.js
var pocket_cpu_exports = {};
__export(pocket_cpu_exports, {
  cpuGen1: () => cpuGen1,
  cpuGen2: () => cpuGen2,
  cpuGen3: () => cpuGen3
});
var cpuGen1 = class {
  constructor(model = 1028) {
    this.model = model;
    this.def();
    this.rst();
  }
  def() {
    this.ar = 0;
    this.br = 0;
    this.cr = 0;
    this.pr = 0;
    this.xr = 0;
    this.yr = 0;
    this.zr = 0;
    this.tr = 0;
    this.ofr = 0;
    this.altpr = 0;
    this.alt2r = 0;
    this.xtr = 0;
    this.hr = 0;
  }
  rst() {
    this.ar = 0;
    this.br = 0;
    this.cr = 0;
    this.pr = 0;
    this.fr = [0, 0, 0, 0, 0, 0, 0];
    this.adr = 0;
  }
  init() {
    return 0;
  }
  setReg(id, val) {
    switch (id) {
      case 0:
        this.ar = val;
        break;
      case 1:
        this.br = val;
        break;
      case 2:
        this.cr = val;
        break;
      case 3:
        this.pr = val;
        break;
      case 4:
        this.xr = val;
        break;
      case 5:
        this.yr = val;
        break;
      case 6:
        this.zr = val;
        break;
      case 7:
        this.altpr = val;
        break;
      case 8:
        this.alt2r = val;
        break;
      case 9:
        this.hr = val;
        break;
      default:
        break;
    }
  }
  getReg(id) {
    switch (id) {
      case 0:
        return this.ar;
      case 1:
        return this.br;
      case 2:
        return this.cr;
      case 3:
        return this.pr;
      case 4:
        return this.xr;
      case 5:
        return this.yr;
      case 6:
        return this.zr;
      case 7:
        return this.altpr;
      case 8:
        return this.alt2r;
      case 9:
        return this.hr;
      default:
        return 0;
    }
  }
  normalize(x) {
    return (x % 256 + 256) % 256;
  }
  exi(ins) {
    let opcode = ins >> 8 & 255;
    let imm_vv = ins & 255;
    let reg_r = imm_vv & 15;
    let imm_nibl = imm_vv >> 4;
    switch (opcode) {
      case 0:
        if (imm_nibl == 0) {
          this.tr = this.ar - this.getReg(reg_r);
          this.fr[1] = 0;
          if (this.tr == 0) {
            this.fr[1] = 1;
            this.fr[4] = 0;
          } else {
            this.fr[1] = 0;
            this.fr[4] = 1;
          }
          if (this.tr < 0) {
            this.fr[2] = 1;
            this.fr[3] = 0;
          } else {
            this.fr[2] = 0;
            this.fr[3] = 1;
          }
        } else if (imm_nibl == 1) {
          this.ar = this.getReg(reg_r);
        }
        break;
      // 01 0r: CPr (r = a)
      case 1:
        this.setReg(reg_r, this.ar);
        break;
      // 02 00: ZRf/STf (fF = 0/1)
      case 2:
        if (imm_nibl == 0) this.fr[reg_r] = 0;
        else if (imm_nibl == 1) this.fr[reg_r] = 1;
        break;
      // 03 0r: ADC/SBB r (a = a +/- r +/- CF)
      case 3:
        if (imm_nibl == 0) {
          this.ar = this.ar + this.getReg(reg_r) + this.fr[0];
          this.fr[5] = this.ar >> 8;
          this.ar = this.ar & 255;
        } else if (imm_nibl == 1) {
          this.ar = this.normalize(this.ar - this.getReg(reg_r) + this.fr[0]);
        } else if (imm_nibl == 2) {
          this.ar = this.ar >> this.getReg(reg_r) & 255;
        } else if (imm_nibl == 3) {
          this.ar = this.ar << this.getReg(reg_r) & 255;
        } else if (imm_nibl == 4) {
          this.ar = this.ar & this.getReg(reg_r);
        } else if (imm_nibl == 5) {
          this.ar = this.ar | this.getReg(reg_r);
        } else if (imm_nibl == 6 && this.model >= 1028) {
          this.xtr = (this.hr << 8 | this.ar) * this.getReg(reg_r);
          this.ar = this.xtr & 255;
          this.hr = this.xtr >> 8 & 255;
        } else if (imm_nibl == 7 && this.model >= 1028) {
          this.xtr = this.ar * this.getReg(reg_r);
          this.ar = this.xtr & 255;
          this.hr = this.xtr >> 8 & 255;
        }
        break;
      // 04 VV: PAG $VV (page = 0xVV)
      case 4:
        this.pr = imm_vv;
        break;
      // 05 ?r: STA/LDA/MDC r ([page:r] = a // a/b = [page[r]])
      case 5:
        if (imm_nibl == 0) {
          this.adr = this.pr << 8 | this.getReg(reg_r);
          this.wex(this.adr, this.ar);
        } else if (imm_nibl == 1) {
          this.adr = this.pr << 8 | this.getReg(reg_r);
          this.ar = this.rex(this.adr);
        } else if (imm_nibl == 2) {
          this.adr = this.pr << 8 | this.getReg(reg_r);
          this.br = this.rex(this.adr);
        }
        break;
      // 06 1r: CHA v (a = v)
      case 6:
        this.ar = imm_vv;
        break;
      // 07 VV: LDC $VV
      case 7:
        this.fr[0] = this.fr[imm_vv];
        break;
      // 08 0r: BRC r
      case 8:
        if (this.fr[0]) {
          this.adr = this.pr << 8 | this.getReg(reg_r);
          this.jf(this.adr);
        }
        break;
      // 09 1r: CHB v (b = v)
      case 9:
        this.br = imm_vv;
        break;
      // 0a 0r: CTA $$V ([page:$VV] = a)
      case 10:
        this.adr = this.pr << 8 | imm_vv;
        this.wex(this.adr, this.ar);
        break;
      // 0b VV: BCC $VV
      case 11:
        if (this.fr[0]) {
          this.adr = this.pr << 8 | imm_vv;
          this.jf(this.adr);
        }
        break;
      // 0c VV: CDA $VV (a = [page:$VV])
      case 12:
        this.adr = this.pr << 8 | imm_vv;
        this.ar = this.rex(this.adr);
        break;
      // 0D 1r: CHC v (c = v)
      case 13:
        this.cr = imm_vv;
        break;
      // 0E VV: CHZ v (z = v)
      case 14:
        this.zr = imm_vv;
        break;
      case 15:
        if (this.model >= 1e3) {
          if (imm_nibl == 0) {
            this.adr = this.altpr << 8 | this.getReg(reg_r);
            this.wex(this.adr, this.ar);
            if (this.fr[6]) {
              if (this.getReg(reg_r) == 255) {
                this.altpr = this.altpr + 1;
              }
              this.setReg(reg_r, this.normalize(this.getReg(reg_r) + 1));
            } else {
              if (this.getReg(reg_r) == 0) {
                this.altpr = this.altpr - 1;
              }
              this.setReg(reg_r, this.normalize(this.getReg(reg_r) - 1));
            }
          } else if (imm_nibl == 1) {
            this.adr = this.alt2r << 8 | this.getReg(reg_r);
            this.ar = this.rex(this.adr);
            if (this.fr[6]) {
              if (this.getReg(reg_r) == 255) {
                this.alt2r = this.alt2r + 1;
              }
              this.setReg(reg_r, this.normalize(this.getReg(reg_r) + 1));
            } else {
              if (this.getReg(reg_r) == 0) {
                this.alt2r = this.alt2r - 1;
              }
              this.setReg(reg_r, this.normalize(this.getReg(reg_r) - 1));
            }
          }
        }
        break;
      // 10 VV: PG2 $VV = (alter = $vv)
      case 16:
        if (this.model >= 1e3) this.altpr = imm_vv;
        break;
      // 11 VV: PG3 $VV = (alte2 = $vv)
      case 17:
        if (this.model >= 1e3) this.alt2r = imm_vv;
        break;
      // 12 VV: TWI $VV = a test $vv
      case 18:
        if (this.model >= 1028) {
          this.tr = this.ar - imm_vv;
          this.fr[1] = 0;
          if (this.tr == 0) {
            this.fr[1] = 1;
            this.fr[4] = 0;
          } else {
            this.fr[1] = 0;
            this.fr[4] = 1;
          }
          if (this.tr < 0) {
            this.fr[2] = 1;
            this.fr[3] = 0;
          } else {
            this.fr[2] = 0;
            this.fr[3] = 1;
          }
        }
        break;
      // 13 VV: CHH $VV = h = $VV
      case 19:
        if (this.model >= 1028) this.hr = imm_vv;
        break;
      default:
        this.hlp(ins, opcode, imm_vv, imm_nibl, reg_r);
        break;
    }
    return [opcode, imm_vv];
  }
};
var cpuGen2 = class {
  constructor() {
    this.crt();
  }
  crt() {
    this.ar = 0;
    this.xr = 0;
    this.yr = 0;
    this.tmp = 0;
    this.zr = 0;
    this.flags = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  }
  rst() {
    this.crt();
  }
  nwi(ins) {
    this.lenx = ins >> 23 & 1;
    this.actx = ins >> 20 & 7;
    this.subg = ins >> 16 & 15;
    this.rdst = this.subg >> 2 & 3;
    this.ridx = this.subg & 3;
    this.sbac = this.rdst;
    this.rop = this.ridx;
    this.i16 = ins & 65535;
    this.i8 = this.i16 >> 8 & 255;
    this.ropr1 = ins >> 12 & 3;
    this.ropr2 = ins >> 8 & 3;
    this.rus = this.ropr2;
    this.oper = this.subg & 15;
    this.i8h = this.i8 >> 4 & 15;
    this.i8l = this.i8 & 15;
    this.i8lh = this.i8l >> 2 & 3;
    this.i8ll = this.i8l & 3;
  }
  operate2(opid, opr1, opr2) {
    switch (opid) {
      case 0:
        return opr1 + opr2;
      case 1:
        return opr1 - opr2;
      case 2:
        return opr1 * opr2;
      case 3:
        return Math.floor(opr1 / opr2);
      case 4:
        return opr1 ^ opr2;
      case 5:
        return opr1 | opr2;
      case 6:
        return opr1 & opr2;
      case 7:
        return opr1 >> opr2;
      case 8:
        return opr1 << opr2;
      default:
        return 0;
    }
  }
  operate(opid, opr1, opr2) {
    return this.operate2(opid, opr1, opr2) & 65535;
  }
  setRegister(rid, val) {
    switch (rid) {
      case 0:
        this.ar = val;
        break;
      case 1:
        this.xr = val;
        break;
      case 2:
        this.yr = val;
        break;
      default:
        break;
    }
  }
  getRegister(rid) {
    switch (rid) {
      case 0:
        return this.ar;
      case 1:
        return this.xr;
      case 2:
        return this.yr;
      case 3:
        return 0;
      default:
        return 0;
    }
  }
  exi(ins) {
    this.nwi(ins);
    if (this.lenx) {
      if (this.actx == 0) {
        this.ar = this.operate(this.oper, this.ar, this.i16);
      } else if (this.actx == 1) {
        let adr = this.i16 + this.getRegister(this.ridx);
        this.setRegister(this.rdst, this.rex(adr) << 8 | this.rex(adr + 1));
      } else if (this.actx == 2) {
        let adr = this.i16 + this.getRegister(this.ridx);
        let val = this.getRegister(this.rdst);
        this.wex(adr, val >> 8 & 255);
        this.wex(adr + 1, val & 255);
      } else if (this.actx == 4) {
        this.setRegister(this.rdst, this.rex(this.i16 + this.getRegister(this.ridx)) & 255);
      } else if (this.actx == 5) {
        this.wex(this.i16 + this.getRegister(this.ridx), this.getRegister(this.rdst) & 255);
      } else if (this.actx == 3) {
        if (this.subg == 0) {
          this.jf(this.i16);
        } else if (this.subg == 1) {
          if (this.flags[0] == 1) {
            this.jf(this.i16);
          }
        }
      } else if (this.actx == 6) {
        this.setRegister(this.ridx, this.i16);
      } else if (this.actx == 7) {
        this.tmp = this.getRegister(this.ridx) - this.i16;
        this.flags[1] = Number(this.tmp == 0);
        this.flags[2] = Number((this.tmp & 32768) != 0);
        this.flags[3] = Number(this.tmp != 0 && (this.tmp & 32768) == 0);
      }
    } else {
      if (this.actx == 0) {
        this.setRegister(this.ropr1, this.operate(this.oper, this.getRegister(this.ropr1), this.getRegister(this.ropr2)));
      } else if (this.actx == 1) {
        if (this.subg == 0) {
          this.jf(this.getRegister(this.rus));
        } else if (this.subg == 1) {
          if (this.flags[0] == 1) {
            this.jf(this.getRegister(this.rus));
          }
        }
      } else if (this.actx == 2) {
        if (this.sbac == 0) {
          this.tmp = this.getRegister(this.ridx) - this.getRegister(this.rus);
          this.flags[1] = Number(this.tmp == 0);
          this.flags[2] = Number((this.tmp & 32768) != 0);
          this.flags[3] = Number(this.tmp != 0 && (this.tmp & 32768) == 0);
        } else if (this.sbac == 1) {
          if (this.rop == 0) {
            this.flags[0] = this.flags[this.i8];
          } else if (this.rop == 1) {
            if (this.i8h == 0) {
              if (this.i8lh == 0) {
                this.setRegister(this.i8ll, this.getRegister(this.i8ll) + 1 & 65535);
              } else if (this.i8lh == 1) {
                this.setRegister(this.i8ll, this.getRegister(this.i8ll) - 1 & 65535);
              }
            } else if (this.i8h == 1) {
              this.setRegister(this.i8lh, this.getRegister(this.i8ll));
            }
          }
        }
      }
    }
    return this.lenx == 1 ? 3 : 2;
  }
};
var cpuGen3 = class {
  constructor(model_type = 3030) {
    this.model = model_type;
    this.clr();
  }
  rex(adr, mft) {
    return 0;
  }
  wex(adr, mft, wvx) {
  }
  jf(adr) {
  }
  clr() {
    this.a = 0;
    this.x = 0;
    this.y = 0;
    this.w = 0;
    this.n = 0;
    this.lnk = 0;
    this.sp = 0;
    this.z = 0;
    this.rmap = ["z", "a", "x", "y", "w", "n", "lnk", this.model >= 3030 ? "sp" : "z"];
  }
  upt() {
    if (this.z != 0)
      this.z = 0;
  }
  peek(_r) {
    let r = _r & 7;
    return this[this.rmap[r]];
  }
  poke(_r, v) {
    let r = _r & 7;
    this[this.rmap[r]] = v & 4294967295;
    this.upt();
  }
  gip(ins) {
    this.upt();
    this.rgs = (ins & 65408) >> 7;
    this.igr = (ins & 15728640) >> 20;
    this.grfn = (ins & 917504) >> 17;
    this.lowm = (ins & 65536) >> 16;
    this.rd = this.rgs >> 6 & 7;
    this.ra = this.rgs >> 3 & 7;
    this.rb = this.rgs & 7;
    this.i16 = ins & 65535;
    this.i8 = this.i16 & 255;
  }
  exi(_ins) {
    if (typeof _ins === "bigint")
      return this.exi(Number(_ins & 0xFFFFFFn));
    let ins = _ins & 16777215;
    this.gip(ins);
    switch (this.igr) {
      // Aritmethic
      case 2:
        let o1 = this.peek(this.ra);
        let o2 = this.lowm ? this.i8 : this.peek(this.rb);
        let v = o1;
        switch (this.grfn) {
          // Adition
          case 0:
            v = o1 + o2;
            break;
          // Substraction
          case 1:
            v = o1 - o2;
            break;
          // Mul
          case 2:
            if (this.model >= 350) v = o1 * o2;
            break;
          // Div
          case 3:
            if (this.model >= 350) v = Math.floor(o1 / o2);
            break;
          // And
          case 4:
            if (this.model >= 370) v = o1 & o2;
            break;
          // Or
          case 5:
            if (this.model >= 370) v = o1 | o2;
            break;
          // Xor
          case 6:
            if (this.model >= 370) v = o1 ^ o2;
            break;
          default:
            break;
        }
        ;
        this.poke(this.rd, v);
        break;
      // Immediates Load High/Low
      case 1:
        let rv = this.peek(this.grfn);
        if (this.lowm)
          rv = rv & 4294901760 | this.i16;
        else
          rv = rv & 65535 | this.i16 << 16;
        this.poke(this.grfn, rv);
        break;
      // Load Immediate Zero
      case 3:
        this.poke(this.grfn, this.i16);
        break;
      // Memory Stores
      case 0:
        var upta = () => {
          if (this.lowm && this.model >= 3030) {
            let i4 = this.i8 & 15;
            if ((i4 & 8) != 0) this.poke(this.ra, this.peek(this.ra) - (i4 & 7));
            else this.poke(this.ra, this.peek(this.ra) + (i4 & 7));
          }
        };
        if ((this.i16 & 16) != 0) upta();
        let adr = this.peek(this.ra) + this.peek(this.rb) & 4294967295;
        let mft = this.grfn & 3;
        let mask = mft == 0 ? 255 : mft == 1 ? 65535 : 4294967295;
        if (this.grfn & 4) {
          this.poke(this.rd, this.rex(adr, mft) & mask);
        } else {
          this.wex(adr, mft, this.peek(this.rd) & mask);
        }
        if ((this.i16 & 16) == 0) upta();
        break;
      // More
      case 4:
        switch (this.grfn) {
          // Jump Flag
          case 0:
            this.tmp = this.peek(this.ra);
            this.flags = [
              1,
              Number(this.tmp == 0),
              Number((this.tmp & 2147483648) != 0),
              Number(this.tmp != 0 && (this.tmp & 2147483648) == 0)
            ];
            let flagIndex = this.i16 >> 6 & 15;
            if (this.flags[flagIndex]) {
              let vr = this.peek(this.rd);
              this.lnk = this.retval();
              this.jf(vr);
            }
            break;
          // GIP Get Instruction Pointer
          case 1:
            if (this.model >= 3030) {
              this.poke(this.rd, (this.ra >> 2 & 1 ? this.peek(this.rd) : 0) + this.getip() - this.i8);
            }
          default:
            break;
        }
        break;
      default:
        break;
    }
  }
};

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
      let result2 = parseSyntx(infa);
      if (infa.label) result2 += context.org;
      let steps = [result2];
      while (peek() && peek().value != ")") {
        if (peek().value !== ")") {
          let xc = consume().value;
          steps.push(xc);
          if (xc == "+") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result2 = result2 + ra;
          } else if (xc == "-") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result2 = result2 - ra;
          } else if (xc == "*") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result2 = result2 * ra;
          } else if (xc == "/") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result2 = result2 / ra;
          }
        }
      }
      consume();
      return result2;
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
  let result = [];
  while (i < toks.length) {
    if (getOpcodeOf(peek().value) !== null) {
      let opr = getOpcodeOf(consume().value);
      let pr = parseStructured(opr);
      result.push(...pr);
    } else if (peek().value.toUpperCase() === "JIC") {
      consume();
      expect("$", "expected number");
      let inf = {};
      let pk = parseSyntx(inf);
      if (inf.label) pk += context.org;
      result.push(...LineAsm(`PAG $${pk >> 8 & 255} BCC $${pk & 255}`, context));
    } else if (peek().value.toUpperCase() === "STR") {
      consume();
      expect("$", "expected number");
      let inf = {};
      let pk = parseSyntx(inf);
      if (peek() && peek().value === ",") {
        consume();
        result.push(...parseStructured([6, "n"]));
      }
      if (inf.label) pk += context.org;
      result.push(...LineAsm(`PAG $${pk >> 8 & 255} CTA $${pk & 255}`, context));
    } else if (peek().value.toUpperCase() === "LDS") {
      consume();
      expect("$", "expected number");
      let inf = {};
      let pk = parseSyntx(inf);
      if (inf.label) pk += context.org;
      result.push(...LineAsm(`PAG $${pk >> 8 & 255} CDA $${pk & 255}`, context));
    } else if (peek().value == ";") return result;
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
      result.push(...primarys);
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
      result.push(...pr);
    } else if (peek().value.toUpperCase() === "LOCAL") {
      consume();
      context.org = parseSyntx();
    } else if (peek().value.toUpperCase() == "RESERVE" || peek().value.toUpperCase() == "RSV") {
      consume();
      let sx = parseSyntx();
      result.push(...new Array(sx).fill(0));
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
  return result;
}
function LineDisasm(bytes, context = null) {
  if (bytes.length < 2) return `DB ${bytes[0]}`;
  const [op, arg] = bytes;
  const hi = arg >> 4 & 15;
  const lo = arg & 15;
  const regName = (n) => ["A", "B", "C", "P", "X", "Y", "Z", "W", "M", "H", "?", "?", "?", "?", "?", "K"][n] || `R${n}`;
  const flagName = (n) => n === 0 ? "C" : n === 6 ? "D" : `F${n}`;
  const reg = `%${regName(lo)}`;
  switch (op) {
    case 0:
      if (hi === 0) return `TSA ${reg}`;
      if (hi === 1) return `MVA ${reg}`;
      break;
    case 1:
      if (hi == 0) return `CP${regName(lo)}`;
      break;
    case 2:
      if ((hi & 12) === 0) return `ZR${flagName(lo)}`;
      if ((hi & 12) === 1) return `ST${flagName(lo)}`;
      break;
    case 3:
      if (hi === 0) return `ADC ${reg}`;
      if (hi === 1) return `SBB ${reg}`;
      if (hi === 2) return `SHR ${reg}`;
      if (hi === 3) return `SHL ${reg}`;
      if (hi === 4) return `AND ${reg}`;
      if (hi === 5) return `ORB ${reg}`;
      if (hi === 6) return `MUL ${reg}`;
      if (hi === 7) return `ML8 ${reg}`;
      break;
    case 5:
      if (hi === 0) return `STA ${reg}`;
      if (hi === 1) return `LDA ${reg}`;
      if (hi === 2) return `LDB ${reg}`;
      break;
    case 15:
      if (hi === 0) return `SSA ${reg}`;
      if (hi === 1) return `SLA ${reg}`;
      break;
    case 8:
      return `BRC ${reg}`;
    case 4:
      return `PAG $${arg.toString(16).toUpperCase()}`;
    case 16:
      return `PG2 $${arg.toString(16).toUpperCase()}`;
    case 17:
      return `PG3 $${arg.toString(16).toUpperCase()}`;
    case 6:
      return `CHA $${arg}`;
    case 9:
      return `CHB $${arg}`;
    case 10:
      return `CTA $${arg}`;
    case 11:
      return `BCC $${arg}`;
    case 7:
      return `LDC $${arg}`;
    case 12:
      return `CDA $${arg}`;
    case 13:
      return `CHC $${arg}`;
    case 14:
      return `CHZ $${arg}`;
    case 19:
      return `CHH $${arg}`;
    case 18:
      return `TWI $${arg}`;
  }
  return `db $${op.toString(16)}, $${arg.toString(16)} ;??`;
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
var compiler = {
  make: parseAsm,
  info: Context,
  inspect: LineDisasm
};

// Toolchain/gen2lib.js
var gen2lib_exports = {};
__export(gen2lib_exports, {
  Context: () => Context2,
  LineAsm: () => LineAsm2,
  LineDisasm: () => LineDisasm2,
  compiler: () => compiler2,
  parseAsm: () => parseAsm2
});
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
      let result2 = parseSyntx(infa);
      if (infa.label) result2 += context.org;
      let steps = [result2];
      while (peek() && peek().value != ")") {
        if (peek().value !== ")") {
          let xc = consume().value;
          steps.push(xc);
          if (xc == "+") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result2 = result2 + ra;
          } else if (xc == "-") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result2 = result2 - ra;
          } else if (xc == "*") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result2 = result2 * ra;
          } else if (xc == "/") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result2 = result2 / ra;
          } else if (xc == "%") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result2 = result2 % ra;
          }
        }
      }
      consume();
      return result2;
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
  let result = [];
  while (i < toks.length) {
    if (getOpcodeOf(peek().value) !== null) {
      let opr = getOpcodeOf(peek().value);
      consume();
      let pr = parseStructured(opr);
      result.push(...pr);
    } else if (peek().value == ";") return result;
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
      result.push(...primarys);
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
      result.push(...pr);
    } else if (peek().value.toUpperCase() === "LOCAL") {
      consume();
      context.org = parseSyntx();
    } else if (peek().value.toUpperCase() == "RESERVE" || peek().value.toUpperCase() == "RSV") {
      consume();
      let sx = parseSyntx();
      result.push(...new Array(sx).fill(0));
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
  return result;
}
function LineDisasm2(bytes, context = null) {
  if (!bytes || bytes.length == 0) return "";
  if (bytes.length == 1) return `DB $${bytes[0].toString(16).padStart(2, "0").toUpperCase()}`;
  const b0 = bytes[0];
  const b1 = bytes[1];
  const b2 = bytes[2] || 0;
  const lenx = b0 >> 7 & 1;
  const actx = b0 >> 4 & 7;
  const subg = b0 & 15;
  const rdst = subg >> 2 & 3;
  const ridx = subg & 3;
  const ropr1 = b1 >> 4 & 3;
  const ropr2 = b1 & 3;
  const rus = b1 & 3;
  const rName = (n) => ["A", "X", "Y", "Z"][n] || `R${n}`;
  const opName = (o) => ["ADD", "SUB", "MUL", "DIV", "XOR", "OR", "AND", "SHR", "SHL"][o] || `OP${o}`;
  const i16 = b1 << 8 | b2;
  const i16h = `$0${i16.toString(16).padStart(4, "0").toUpperCase()}h`;
  if (!lenx) {
    switch (actx) {
      case 0:
        return `${opName(subg)} %${rName(ropr1)} %${rName(ropr2)}`;
      case 1:
        if (subg == 0) return `JMP %${rName(rus)}`;
        if (subg == 1) return `BCF %${rName(rus)}`;
        break;
      case 2:
        if (subg >> 2 == 0) return `TS${rName(ridx)} %${rName(rus)}`;
        if (subg == 4) return `LCF $0${b1.toString(16).toUpperCase()}h`;
        break;
    }
    return `DB $${b0.toString(16).padStart(2, "0")} $${b1.toString(16).padStart(2, "0")}`;
  }
  switch (actx) {
    case 0:
      return `${opName(subg)} ${i16h}`;
    case 1:
      return `LD${rName(rdst)} %${rName(ridx)} ${i16h}`;
    case 2:
      return `ST${rName(rdst)} %${rName(ridx)} ${i16h}`;
    case 4:
      return `LB${rName(rdst)} %${rName(ridx)} ${i16h}`;
    case 5:
      return `SB${rName(rdst)} %${rName(ridx)} ${i16h}`;
    case 3:
      if (subg == 0) return `JMP ${i16h}`;
      if (subg == 1) return `BCF ${i16h}`;
      break;
    case 6:
      return `CH${rName(ridx)} $${i16h}`;
    case 7: {
      return `TI${rName(ridx)} ${i16h}`;
    }
  }
  return `DB $${b0.toString(16).padStart(2, "0")} $${b1.toString(16).padStart(2, "0")} $${b2.toString(16).padStart(2, "0")}`;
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
var compiler2 = {
  make: parseAsm2,
  info: Context2,
  inspect: LineDisasm2
};

// Toolchain/gen3lib.js
var gen3lib_exports = {};
__export(gen3lib_exports, {
  Context: () => Context3,
  LineAsm: () => LineAsm3,
  LineDisasm: () => LineDisasm3,
  compiler: () => compiler3,
  parseAsm: () => parseAsm3
});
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
      let result2 = parseSyntx(infa);
      if (infa.label == true) result2 += context.org;
      let steps = [result2];
      while (peek() && peek().value != ")") {
        if (peek().value !== ")") {
          let xc = consume().value;
          steps.push(xc);
          if (xc == "+") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result2 = result2 + ra;
          } else if (xc == "-") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result2 = result2 - ra;
          } else if (xc == "*") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result2 = result2 * ra;
          } else if (xc == "/") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result2 = result2 / ra;
          } else if (xc == "%") {
            let fomi = {};
            let ra = parseSyntx(fomi);
            steps.push(ra);
            result2 = result2 % ra;
          }
        }
      }
      consume();
      return result2;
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
  let result = [];
  while (i < toks.length) {
    if (getOpcodeOf(peek().value) !== null) {
      let opr = getOpcodeOf(peek().value);
      consume();
      let pr = parseStructured(opr);
      result.push(...pr);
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
      result.push(...LineAsm3(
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
      result.push(...LineAsm3(`mh %${nam} $${nu1}`, context));
      result.push(...LineAsm3(`ml %${nam} $${nu0}`, context));
    } else if (peek().value == "#") return result;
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
      result.push(...primarys);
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
      result.push(...pr);
    } else if (peek().value.toUpperCase() === "LOCAL") {
      consume();
      context.org = parseSyntx();
    } else if (peek().value.toUpperCase() == "RESERVE" || peek().value.toUpperCase() == "RSV") {
      consume();
      let sx = parseSyntx();
      result.push(...new Array(sx).fill(0));
    } else if (peek().value == ".") {
      consume();
      let ident = consume().value;
      expect(":");
      if (!("ita" in context))
        context.symbs.set(context.currentLabel + "." + ident, context.currentIp);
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
  return result;
}
function LineDisasm3(bytes, context = null) {
  if (bytes.length >= 3 || typeof bytes === "number") {
    let info = {};
    let asm_info = {};
    let ins = bytes;
    if (typeof bytes === "number")
      Number.parseInt([bytes[0], bytes[1], bytes[2]].map((v) => Number(v).toString(16).padStart(2, "0")).join(""), 16);
    let regs = ["z", "a", "x", "y", "w", "n", "lnk", "sp"];
    info.rgs = (ins & 65408) >> 7;
    info.igr = (ins & 15728640) >> 20;
    info.grfn = (ins & 917504) >> 17;
    info.lowm = (ins & 65536) >> 16;
    info.rd = info.rgs >> 6 & 7;
    info.ra = info.rgs >> 3 & 7;
    info.rb = info.rgs & 7;
    info.i16 = ins & 65535;
    info.i8 = info.i16 & 255;
    info.flix = info.i16 >> 6 & 15;
    asm_info.rd = `%${regs[info.rd]}`;
    asm_info.ra = `%${regs[info.ra]}`;
    asm_info.rb = `%${regs[info.rb]}`;
    asm_info.grfnr = `%${regs[info.grfn]}`;
    asm_info.i16 = `$${info.i16.toString()}`;
    asm_info.i8 = `$${info.i8.toString()}`;
    switch (info.igr) {
      // Aritmethic
      case 2:
        let oprs = ["add", "sub", "mul", "div", "and", "orb", "xor"];
        let i_ind = info.lowm ? ["i", asm_info.i8] : ["", asm_info.rb];
        if (info.grfn < oprs.length) {
          return `${oprs[info.grfn]}${i_ind[0]} ${asm_info.rd} ${asm_info.ra} ${i_ind[1]}`;
        }
        break;
      // Immediates Load High/Low
      case 1:
        return `m${info.lowm ? "l" : "h"} ${asm_info.grfnr} ${asm_info.i16}`;
      // Load Immediate Zero
      case 3:
        return `mxl ${asm_info.grfnr} ${asm_info.i16}`;
      // Memory Stores
      case 0:
        let adr_repr = `${asm_info.ra}+${asm_info.rb}`;
        let thx = ["b", "h", "w", void 0][info.grfn & 3];
        let thi = `${info.grfn & 4 ? "l" : "s"}${thx}`;
        if (info.lowm) {
          let bhx = info.i8 & 15;
          let entri = bhx & 7;
          let sign = (bhx & 8) >> 3;
          let cat = (info.i8 & 16) >> 4;
          return `${thi}${sign ? "n" : "p"} ${asm_info.rd} ${adr_repr} $${cat} $${entri}`;
        }
        return `${thi} ${asm_info.rd} ${adr_repr}`;
      // More
      case 4:
        switch (info.grfn) {
          case 0:
            return `jf ${asm_info.rd} ${asm_info.ra} $${info.flix.toString()}`;
          case 1:
            return `gip ${asm_info.rd} $${info.ra >> 2 & 1} ${asm_info.i8}`;
          default:
            break;
        }
        break;
      default:
        break;
    }
  }
  return "invalid";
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
var compiler3 = {
  make: parseAsm3,
  info: Context3,
  inspect: LineDisasm3
};
export {
  Context,
  LineAsm,
  LineDisasm,
  compiler,
  pocket_cpu_exports as cpuEmus,
  cpuGen1,
  cpuGen2,
  cpuGen3,
  gen2lib_exports as g2asm,
  gen3lib_exports as g3asm,
  parseAsm
};
