// SPDX-License-Identifier: MIT
// Copyright (c) 2026 ErickCraftStudios-Markarian (Markarian)
// EMP Architecture - open hardware fsm

/**
    # r (3 bits opr): z = 0b000, a = 0b001, x = 0b010, y = 0b011, w = 0b100, n = 0b101, lnk = 0b110
    # [group:4, func:3, lowMody:1] [r1:3, r2:3, (r3:r || pad:3)] i8? || i16

    add %rd %ra %rb # 0b0010:0b0000 0bRD:0bRA:0bRB (add)
    addi %rd %ra $i # 0b0010:0b0001 0bRD:0bRA 0x?? (add imm)
    sub %rd %ra %rb # 0b0010:0b0010 0bRD:0bRA:0bRB (sub)
    subi %rd %ra $i # 0b0010:0b0011 0bRD:0bRA 0x?? (sub imm)
    mul %rd %ra %rb # 0b0010:0b0100 0bRD:0bRA:0bRB (mul 350+)
    muli %rd %ra $i # 0b0010:0b0101 0bRD:0bRA 0x?? (mul imm 350+)
    div %rd %ra %rb # 0b0010:0b0110 0bRD:0bRA:0bRB (div 350+)
    divi %rd %ra $i # 0b0010:0b0111 0bRD:0bRA 0x?? (div imm 350+)
    and %rd %ra %rb # 0b0010:0b1000 0bRD:0bRA:0bRB (and 370+)
    andi %rd %ra $i # 0b0010:0b1001 0bRD:0bRA 0x?? (and imm 370+)
    orb %rd %ra %rb # 0b0010:0b1010 0bRD:0bRA:0bRB (or 370+)
    orbi %rd %ra $i # 0b0010:0b1011 0bRD:0bRA 0x?? (or imm 370+)
    xor %rd %ra %rb # 0b0010:0b1100 0bRD:0bRA:0bRB (xor 370+)
    xori %rd %ra $i # 0b0010:0b1101 0bRD:0bRA 0x?? (xor imm 370+)
    mv %rd %rs      # 0b0001:0b0010 0bRD:0bRS :: %rd = %rs
    mh %r $i        # 0b0001:0bRRR0 0x???? (load high) :: %r = %r | (i << 16)
    ml %r $l        # 0b0001:0bRRR1 0x???? (load low) :: %r = %r | i
    mxl %r $i       # 0b0011:0bRRR? 0x???? (load low zero) :: %r = (%r xor %r) | i
    sb %r %rb+%ro   # 0b0000:0b0000 0bRB:0bRO:0bR (store byte)
    sh %r %rb+%ro   # 0b0000:0b0010 0bRB:0bRO:0bR (store half)
    sw %r %rb+%ro   # 0b0000:0b0100 0bRB:0bRO:0bR (store word)
    lb %r %rb+%ro   # 0b0000:0b1000 0bRB:0bRO:0bR (load byte)
    lh %r %rb+%ro   # 0b0000:0b1010 0bRB:0bRO:0bR (load half)
    lw %r %rb+%ro   # 0b0000:0b1100 0bRB:0bRO:0bR (load word)
    jf %rt %rc $f   # 0b0100:0b0000 0bRT_:0bRC_ 0x?_ (jump if flag)
*/
module cpu#(
    parameter MODEL_TYPE = 300
)(
    // instructions and state clear pins
    input       [23:0] ins, // ins to execute
    input              exi, // execute ins flag
    input              clr, // clear state
    output reg         jf, // jump flag

    // memory signals
    output reg         wex, // write enable
    output reg         rex, // read enable
    output reg         gip, // get instruction pointer
    output reg  [31:0] adr, // address
    input  reg  [31:0] ad2, // ret address
    output reg  [31:0] wvx, // writed value
    input       [31:0] rvx, // read value
    output reg  [1:0]  mft  // mem fetch type, b = 0b00, h = 0b01, w = 0b10
);

reg [31:0]  a,
            x,
            y,
            w,
            n,
            lnk,
            sp;

wire [31:0] z;

reg [2:0]   rmi;
reg [2:0]   rsi;
wire [15:0] i16;
wire [7:0]  i8;
reg  [7:0]  ti8;
wire [3:0]  igr;
wire [2:0]  grfn;
wire        lowm;
wire [2:0]  rd;
wire [2:0]  ra;
wire [2:0]  rb;
reg  [15:0] flags;
reg  [31:0] tmp;

assign      rd = ins[15:13];
assign      ra = ins[12:10];
assign      rb = ins[9:7];
assign      igr = ins[23:20];
assign      grfn = ins[19:17];
assign      lowm = ins[16];

assign      i16 = ins[15:0];
assign      i8 = i16[7:0];
assign      z = 32'h0;

// Register Poke Function
task poke(
    input [2:0] r,
    input [31:0] val
);
    case (r)
        3'b001: a = val;
        3'b010: x = val;
        3'b011: y = val;
        3'b100: w = val;
        3'b101: n = val;
        3'b110: lnk = val;
        3'b111: if (MODEL_TYPE >= 3030) sp = val;
        default: ;
    endcase
endtask

function [15:0] getFlagsFromFlat(
    input [31:0] f
);
begin
    getFlagsFromFlat = 0;
    getFlagsFromFlat[0] = 1;
    getFlagsFromFlat[1] = (f == 0);
    getFlagsFromFlat[2] = (f[31]); 
    getFlagsFromFlat[3] = (f!= 0 &&!f[31]);
end
endfunction

task updta();
begin
    // dop
    if (lowm && MODEL_TYPE >= 3030) begin
        if (i8[3]) 
            poke(ra, peek(ra) - i8[2:0]);
        else
            poke(ra, peek(ra) + i8[2:0]);
    end
end
endtask

// Register Peek Function
function [31:0] peek(
    input [2:0] r
);
    case (r)
        3'b000: peek = z;
        3'b001: peek = a;
        3'b010: peek = x;
        3'b011: peek = y;
        3'b100: peek = w;
        3'b101: peek = n;
        3'b110: peek = lnk;
        3'b111: if (MODEL_TYPE >= 3030) peek = sp;
        default: peek = 32'h0;
    endcase
endfunction

// Clear Status Check
always @(clr) begin
    if (clr) begin
        a = 32'h0;
        x = 32'h0;
        y = 32'h0;
        w = 32'h0;
        n = 32'h0;
        lnk = 32'h0;
        sp = 32'h0;
        jf = 0;
        gip = 0;
    end
end

// Instruction Status Check
always @(posedge exi) begin
    if (exi) begin
        if (wex) begin 
            wex = 1'b0;
        end
        if (gip) begin
            poke(rmi, (rsi[2] ? peek(rmi) : 0) + ad2 - ti8);
            gip = 0;
        end
        if (jf) begin
            jf = 0;
            lnk = ad2;
        end
        if (rex) begin 
            poke(rmi, rvx & (mft == 2'b00 ? 32'hFF :
                    mft == 2'b01 ? 32'hFFFF :
                    32'hFFFFFFFF
            ));
            rex = 1'b0;
        end

        case (igr)
            // Aritmethic
            4'b0010: begin
                tmp = lowm ? {24'h0, i8} : peek(rb);

                case (grfn)
                    // Addition
                    3'b000: poke(rd, peek(ra) + tmp);
                    // Substraction
                    3'b001: poke(rd, peek(ra) - tmp);
                    // Multiply
                    3'b010: if (MODEL_TYPE >= 350) poke(rd, peek(ra) * tmp);
                    // Divition
                    3'b011: if (MODEL_TYPE >= 350) poke(rd, peek(ra) / tmp);
                    // And
                    3'b100: if (MODEL_TYPE >= 370) poke(rd, peek(ra) & tmp);
                    // Or
                    3'b101: if (MODEL_TYPE >= 370) poke(rd, peek(ra) | tmp);
                    // Xor
                    3'b110: if (MODEL_TYPE >= 370) poke(rd, peek(ra) ^ tmp);
                    default: ;
                endcase
            end
            
            // Immediates Load High/Low
            4'b0001: begin
                if (lowm) begin
                    poke(grfn, (peek(grfn) & 32'hFFFF0000) | i16);
                end
                else begin
                    poke(grfn, (peek(grfn) & 32'h0000FFFF) | i16 << 16);
                end
            end

            // Load Immediate Zero
            4'b0011: begin
                poke(grfn, {16'h0000, i16});
            end

            // Memory Stores
            4'b0000: begin
                if (i8[4]) updta();
                adr = peek(ra) + peek(rb);
                mft = grfn[1:0];

                // Load
                if (grfn[2]) begin
                    rex = 1;
                    rmi = rd;
                end
                // Store
                else begin
                    wex = 1;
                    wvx = peek(rd) & (
                        mft == 2'b00 ? 32'hFF :
                        mft == 2'b01 ? 32'hFFFF :
                        32'hFFFFFFFF
                    );
                end

                if (!i8[4]) 
                    updta();
            end

            // More
            4'b0100: begin
                case (grfn)
                // Jump Flag
                3'b000: begin
                    tmp = peek(ra);
                    flags = getFlagsFromFlat(tmp);

                    // flags
                    if (flags[i16[9:6]]) begin
                        adr = peek(rd);
                        jf = 1;
                    end
                end
                // Gip = Get Instruction Pointer
                3'b001: begin if (MODEL_TYPE >= 3030) begin
                    rmi = rd;
                    gip = 1;
                    rsi = ra;
                    ti8 = i8;
                end end
                // Cmp = Boolean cmp make conditional
                3'b010: begin if (MODEL_TYPE >= 3805) begin
                    tmp = {16'h0, getFlagsFromFlat(peek(ra))};
                    flags = {16'h0, getFlagsFromFlat(peek(rb))};

                    case ({ lowm, i8[6:6] })
                    2'b00: tmp = tmp[i8[5:3]] & flags[i8[2:0]];
                    2'b01: tmp = tmp[i8[5:3]] | flags[i8[2:0]];
                    endcase
                    poke(rd, tmp);
                end end
                endcase
            end
            default: ;
        endcase
    end
end

endmodule