const SIZE_SPECS = Object.freeze({
    1: Object.freeze({ suffix: 'b', bits: 8 }),
    2: Object.freeze({ suffix: 'h', bits: 16 }),
    4: Object.freeze({ suffix: 'w', bits: 32 }),
});

const C_TYPE_SIZES = Object.freeze({
    void: 0,
    char: 1,
    short: 2,
    int: 4,
    long: 4,
});

function fitsIn8Bits(value) {
    if (!Number.isInteger(value)) return false;
    return (value >= -128 && value <= 255);
}

const IMMEDIATE_OP_MNEMONICS = Object.freeze({
    '+': 'addi',
    '-': 'subi',
    '*': 'muli',
    '/': 'divi',
    '&': 'andi',
    '|': 'orbi',
    '^': 'xori',
    '&&': 'andi',
    '||': 'orbi',
});

export class InstructionLabel {
    constructor(ty, datas=[]) {
        this.ty = ty;
        this.datas = datas;
    }
    toString() {
        return `${this.ty + (this.datas.length ? ' ' : '')}${this.datas.join(' ')}`
    }
}

class TypeUsage {
    getByteSize() {
        return null;
    }
}
class StructureUsage extends TypeUsage {
    constructor(structName) {
        super();
        this.structName = String(structName);
    }
}
class TypeIdentifierUsage extends TypeUsage {
    constructor(identifier) {
        super();
        this.identifier = String(identifier);
    }
}
class TypePrimitiveUsage extends TypeUsage {
    /**
     * @param {number} byteSize - Byte width (1, 2, or 4).
     */
    constructor(byteSize) {
        super();
        const spec = SIZE_SPECS[byteSize];
        if (!spec) {
            throw new RangeError(`Unsupported primitive byte size: ${byteSize}`);
        }
        this.byteSize = byteSize;
        this.suffix = spec.suffix;
        this.bits = spec.bits;
    }

    static fromCType(cType) {
        const byteSize = C_TYPE_SIZES[cType];
        if (!byteSize) {
            throw new TypeError(`Unknown C primitive type: ${cType}`);
        }
        return new TypePrimitiveUsage(byteSize);
    }

    getByteSize() {
        return this.byteSize;
    }
}
class TypeArrayUsage extends TypeUsage {
    constructor(items, typeOfItem) {
        super();
        this.typeOfItem = typeOfItem instanceof TypeUsage
            ? typeOfItem
            : new TypePrimitiveUsage(C_TYPE_SIZES['int']);
        this.itemsCount = items;
    }
    getByteSize() {
        const itemSize = this.typeOfItem.getByteSize();
        return itemSize == null ? null : itemSize * this.itemsCount;
    }
}
class TypePointerUsage extends TypeUsage {
    constructor(typeOfItem) {
        super();
        this.typeOfItem = typeOfItem instanceof TypeUsage ? typeOfItem : new TypePrimitiveUsage(C_TYPE_SIZES['int']);
    }
    getByteSize() {
        return C_TYPE_SIZES['long'];
    }
}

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
        if (
            (c === '=' && code[i + 1] === '=') ||
            (c === '!' && code[i + 1] === '=') ||
            (c === '<' && code[i + 1] === '=') ||
            (c === '>' && code[i + 1] === '=') ||
            (c === '&' && code[i + 1] === '&') ||
            (c === '|' && code[i + 1] === '|')
        ) {
            tokens.push({ type: 'symbol', value: c + code[i + 1] });
            i += 2;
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
                if (a !== (value.length - 1)) {
                    tokens.push({ type: "symbol", value: ',' });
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

            while (
                i < code.length &&
                (
                    isNumber(code[i]) ||
                    "ABCDEFabcdef".includes(code[i])
                )
            ) {
                value += code[i++];
            }

            if (
                i < code.length &&
                code[i].toLowerCase() === "h"
            ) {
                i++;
                value = parseInt(value, 16);
            }
            else if (value === "0" && code[i] === "x") {
                i++;
                let value2 = "";
                while (i < code.length && (isNumber(code[i]) || ['A', 'B', 'C', 'D', 'E', 'F'].includes(code[i].toUpperCase()))) {
                    value2 += code[i++];
                }
                value = parseInt(value2, 16);
            }
            else {
                value = Number(value);
            }

            tokens.push({
                type: "number",
                value
            });

            continue;
        }
        if ((c === '&' && code[i + 1] === '&') || (c === '|' && code[i + 1] === '|')) {
            tokens.push({ type: 'symbol', value: c + code[i + 1] });
            i += 2;
            continue;
        }
        tokens.push({ type: "symbol", value: c });
        i++;
    }
    return tokens;
}

export function parseProgram(tokens) {
    if (typeof tokens === 'string') {
        return parseProgram(tokenize(tokens));
    }
    if (!Array.isArray(tokens)) {
        throw new TypeError('Expected token array or source string');
    }

    let i = 0;
    const body = [];

    function peek(offset = 0) {
        return tokens[i + offset];
    }

    function consume() {
        if (i >= tokens.length) {
            throw new Error('Unexpected end of token stream');
        }
        return tokens[i++];
    }

    function expect(expected, msg = '') {
        const tok = consume();
        if (!tok || tok.value !== expected) {
            throw new Error(msg || `Expected '${expected}', got '${tok ? tok.value : 'EOF'}'`);
        }
        return tok;
    }

    function parseType() {
        const tok = peek();
        if (!tok) {
            throw new Error('Unexpected EOF while parsing type');
        }

        let typeResult;
        if (tok.value === 'struct') {
            consume();
            typeResult = new StructureUsage(consume().value);
        } else if (Object.prototype.hasOwnProperty.call(C_TYPE_SIZES, tok.value)) {
            typeResult = TypePrimitiveUsage.fromCType(consume().value);
        } else {
            typeResult = new TypeIdentifierUsage(consume().value);
        }

        while (peek() && (peek().value === '[' || peek().value === '*')) {
            if (peek().value === '[') {
                consume();
                const countTok = consume();
                const itemCount = Number(countTok.value);
                expect(']');
                typeResult = new TypeArrayUsage(itemCount, typeResult);
            } else if (peek().value === '*') {
                consume();
                typeResult = new TypePointerUsage(typeResult);
            }
        }

        return typeResult;
    }

    function isDeclarationStart() {
        const tok = peek();
        if (!tok) return false;
        if (tok.value === 'struct') return true;
        if (Object.prototype.hasOwnProperty.call(C_TYPE_SIZES, tok.value)) return true;
        if (tok.type === 'identifier' && (peek(1)?.value === '*' || peek(1)?.type === 'identifier')) {
            return true;
        }
        return false;
    }

    function parsePrimaryExpr() {
        const tok = peek();
        if (!tok) {
            throw new Error('Unexpected EOF while parsing expression');
        }
        if (tok.value === '(') {
            consume();
            const inner = parseExpr();
            expect(')');
            return inner;
        }
        if (tok.type === 'identifier') {
            return { kind: 'IdentifierExpr', name: String(consume().value) };
        }
        if (tok.type === 'number') {
            return { kind: 'LiteralExpr', value: Number(consume().value) };
        }
        throw new Error(`Unexpected token in expression: '${tok.value}'`);
    }

    function parsePostfixExpr() {
        let expr = parsePrimaryExpr();
        while (peek()?.value === '[' || peek()?.value === '(' || peek()?.value === '.') {
            if (peek().value === '[') {
                consume();
                const index = parseExpr();
                expect(']');
                expr = { kind: 'IndexExpr', base: expr, index };
            } else if (peek().value === '(') {
                consume();
                const args = [];
                while (peek() && peek().value !== ')') {
                    args.push(parseExpr());
                    if (peek()?.value === ',') {
                        consume();
                    } else {
                        break;
                    }
                }
                expect(')');
                expr = { kind: 'CallExpr', callee: expr, args };
            } else if (peek().value === '.') {
                consume();
                const memberTok = consume();
                if (!memberTok || memberTok.type !== 'identifier') {
                    throw new Error(`Expected member name after '.', got '${memberTok ? memberTok.value : 'EOF'}'`);
                }
                expr = { kind: 'MemberExpr', object: expr, member: String(memberTok.value) };
            }
        }
        return expr;
    }

    function isTypeCast() {
        if (peek()?.value !== '(') return false;

        const savedIndex = i;
        try {
            consume(); // '('
            const nextTok = peek();
            if (!nextTok) {
                i = savedIndex;
                return false;
            }

            const isKnownTypeStart =
                nextTok.value === 'struct' ||
                Object.prototype.hasOwnProperty.call(C_TYPE_SIZES, nextTok.value);

            const afterFirst = peek(1);
            const looksLikeType =
                isKnownTypeStart ||
                (nextTok.type === 'identifier' &&
                    afterFirst &&
                    (afterFirst.value === '*' ||
                        afterFirst.value === '[' ||
                        afterFirst.value === ')'));

            if (!looksLikeType) {
                i = savedIndex;
                return false;
            }

            parseType();
            expect(')');
            i = savedIndex;
            return true;
        } catch {
            i = savedIndex;
            return false;
        }
    }

    function parseUnaryExpr() {
        if (isTypeCast()) {
            consume(); // '('
            const targetType = parseType();
            expect(')');
            const operand = parseUnaryExpr();
            return { kind: 'CastExpr', targetType, operand };
        }

        const tok = peek();
        if (tok?.value === '*') {
            consume();
            return { kind: 'DerefExpr', operand: parseUnaryExpr() };
        }
        if (tok?.value === '&') {
            consume();
            return { kind: 'AddrOfExpr', operand: parseUnaryExpr() };
        }
        if (tok?.value === '-') {
            consume();
            return {
                kind: 'BinaryExpr',
                op: '-',
                left: { kind: 'LiteralExpr', value: 0 },
                right: parseUnaryExpr(),
            };
        }
        return parsePostfixExpr();
    }

    function parseBinaryLevel(nextLevelFn, operators) {
        let left = nextLevelFn();
        while (peek() && operators.includes(peek().value)) {
            const op = consume().value;
            const right = nextLevelFn();
            left = { kind: 'BinaryExpr', op, left, right };
        }
        return left;
    }

    function parseMultiplicative() {
        return parseBinaryLevel(parseUnaryExpr, ['*', '/']);
    }

    function parseAdditive() {
        return parseBinaryLevel(parseMultiplicative, ['+', '-']);
    }

    function parseComparison() {
        return parseBinaryLevel(parseAdditive, ['==', '!=', '<', '<=', '>', '>=']);
    }

    function parseBitwiseAnd() {
        return parseBinaryLevel(parseComparison, ['&']);
    }

    function parseBitwiseXor() {
        return parseBinaryLevel(parseBitwiseAnd, ['^']);
    }

    function parseBitwiseOr() {
        return parseBinaryLevel(parseBitwiseXor, ['|']);
    }

    function parseLogicalAnd() {
        return parseBinaryLevel(parseBitwiseOr, ['&&']);
    }

    function parseLogicalOr() {
        return parseBinaryLevel(parseLogicalAnd, ['||']);
    }

    function parseExpr() {
        return parseLogicalOr();
    }

    function parseDeclaration() {
        let type = parseType();
        const nameTok = consume();
        if (!nameTok || nameTok.type !== 'identifier') {
            throw new Error(`Expected variable name, got '${nameTok ? nameTok.value : 'EOF'}'`);
        }

        while (peek()?.value === '[') {
            consume();
            const count = Number(consume().value);
            expect(']');
            type = new TypeArrayUsage(count, type);
        }

        const init = peek()?.value === '=' ? (consume(), parseExpr()) : null;
        return { kind: 'VarDecl', name: String(nameTok.value), type, init };
    }

    function parseStatement() {
        if (isDeclarationStart()) {
            return parseDeclaration();
        }
        const left = parseExpr();
        if (peek()?.value === '=') {
            consume();
            const right = parseExpr();
            return { kind: 'AssignStmt', target: left, value: right };
        }
        return { kind: 'ExprStmt', expr: left };
    }

    function parseStruct() {
        expect('struct');
        const name = String(consume().value);
        expect('{');

        const fields = [];
        while (peek() && peek().value !== '}') {
            let fieldType = parseType();
            const fieldName = String(consume().value);

            while (peek() && peek().value === '[') {
                consume();
                const count = Number(consume().value);
                expect(']');
                fieldType = new TypeArrayUsage(count, fieldType);
            }

            expect(';');
            fields.push({ name: fieldName, type: fieldType });
        }

        expect('}');
        if (peek() && peek().value === ';') {
            consume();
        }

        return { kind: 'StructDecl', name, fields };
    }

    function parseBlock() {
        expect('{');
        const stmts = [];
        while (peek() && peek().value !== '}') {
            if (peek().type === 'identifier' && peek().value === 'if') {
                stmts.push(parseIfStmt());
            } else if (peek().type === 'identifier' && peek().value === 'while') {
                stmts.push(parseWhileStmt());
            }
            else if (peek().type === 'identifier' && peek().value === 'return') {
                stmts.push(parseReturnStmt());
                expect(';');
            } else if (peek().value === 'struct' && peek(1) && peek(2)?.value === '{') {
                stmts.push(parseStruct());
            } else if (isDeclarationStart()) {
                stmts.push(parseFunctionOrDecl());
            } else {
                stmts.push(parseStatement());
                expect(';');
            }
        }
        expect('}');
        return { kind: 'BlockStmt', body: stmts };
    }

    function parseWhileStmt() {
        expect('while');
        expect('(');

        const condition = parseExpr();

        expect(')');

        const body = peek()?.value === '{'
            ? parseBlock()
            : (() => {
                const s = parseStatement();
                expect(';');
                return { kind: 'BlockStmt', body: [s] };
            })();

        return {
            kind: 'WhileStmt',
            condition,
            body
        };
    }
    
    function parseIfStmt() {
        expect('if');
        expect('(');
        const condition = parseExpr();
        expect(')');

        const thenBranch = peek()?.value === '{'
            ? parseBlock()
            : (() => {
                const s = parseStatement();
                expect(';');
                return { kind: 'BlockStmt', body: [s] };
            })();

        let elseBranch = null;
        if (peek()?.type === 'identifier' && peek().value === 'else') {
            consume();
            if (peek()?.type === 'identifier' && peek().value === 'if') {
                elseBranch = parseIfStmt();
            } else if (peek()?.value === '{') {
                elseBranch = parseBlock();
            } else {
                const s = parseStatement();
                expect(';');
                elseBranch = { kind: 'BlockStmt', body: [s] };
            }
        }

        return { kind: 'IfStmt', condition, thenBranch, elseBranch };
    }

    function parseReturnStmt() {
        expect('return');
        const value = peek()?.value === ';' ? null : parseExpr();
        return { kind: 'ReturnStmt', value };
    }

    function parseParamList() {
        expect('(');
        const params = [];
        while (peek() && peek().value !== ')') {
            const paramType = parseType();
            const nameTok = consume();
            if (!nameTok || nameTok.type !== 'identifier') {
                throw new Error(`Expected parameter name, got '${nameTok ? nameTok.value : 'EOF'}'`);
            }
            let fullType = paramType;
            while (peek()?.value === '[') {
                consume();
                const count = Number(consume().value);
                expect(']');
                fullType = new TypeArrayUsage(count, fullType);
            }
            params.push({ name: String(nameTok.value), type: fullType });
            if (peek()?.value === ',') {
                consume();
            } else {
                break;
            }
        }
        expect(')');
        return params;
    }

    function parseFunctionOrDecl() {
        const retType = parseType();
        const nameTok = consume();
        if (!nameTok || nameTok.type !== 'identifier') {
            throw new Error(`Expected identifier, got '${nameTok ? nameTok.value : 'EOF'}'`);
        }
        const name = String(nameTok.value);

        if (peek()?.value === '(') {
            const params = parseParamList();
            if (peek()?.value === ';') {
                consume();
                return { kind: 'FuncDecl', name, returnType: retType, params };
            }
            expect('{');
            const bodyStmts = [];
            while (peek() && peek().value !== '}') {
                if (peek().type === 'identifier' && peek().value === 'if') {
                    bodyStmts.push(parseIfStmt());
                } else if (peek().type === 'identifier' && peek().value === 'return') {
                    bodyStmts.push(parseReturnStmt());
                    expect(';');
                } else if (peek().type === 'identifier' && peek().value === 'while') {
                    bodyStmts.push(parseWhileStmt());
                } else if (peek().value === 'struct' && peek(1) && peek(2)?.value === '{') {
                    bodyStmts.push(parseStruct());
                } else {
                    bodyStmts.push(parseStatement());
                    expect(';');
                }
            }
            expect('}');
            return { kind: 'FuncDef', name, returnType: retType, params, body: bodyStmts };
        }

        let fullType = retType;
        while (peek()?.value === '[') {
            consume();
            const count = Number(consume().value);
            expect(']');
            fullType = new TypeArrayUsage(count, fullType);
        }
        const init = peek()?.value === '=' ? (consume(), parseExpr()) : null;
        expect(';');
        return { kind: 'VarDecl', name, type: fullType, init };
    }

    while (peek()) {
        if (peek().value === 'struct' && peek(1) && peek(2)?.value === '{') {
            body.push(parseStruct());
        } else if (peek().type === 'identifier' && peek().value === 'if') {
            body.push(parseIfStmt());
        } else if (peek().type === 'identifier' && peek().value === 'return') {
            body.push(parseReturnStmt());
            expect(';');
        } else if (isDeclarationStart()) {
            body.push(parseFunctionOrDecl());
        } else {
            body.push(parseStatement());
            expect(';');
        }
    }

    return { kind: 'Program', body };
}
const BINARY_OP_MNEMONICS = Object.freeze({
    '+': 'add',
    '-': 'sub',
    '*': 'mul',
    '/': 'div',
    '&': 'and',
    '|': 'orb',
    '^': 'xor',
    '&&': 'land',
    '||': 'lor',
});
export class Emp3gMaker {

    constructor() {
        this.symbols = Object.create(null);
        this.structs = Object.create(null);
        this.functions = Object.create(null);
        this.labelId = 0;
        this.paramOffsets = Object.create(null); // paramName -> { offset, byteSize, suffix }
        this.localOffsets = Object.create(null); // localName -> { offset, byteSize, suffix, type }
        this.currentFrameBytes = 0;
        this.stackDelta = 0;
    }

    /** 
     * @param {string | {type: string, value: number | string}[]} sourceCode 
     */
    static directCompilation(sourceCode) {
        return new Emp3gMaker().compile(parseProgram(sourceCode));
    }

    getStructLayout(structName) {
        const fields = this.structs[structName];
        if (!fields) {
            throw new Error(`Unknown struct type: '${structName}'`);
        }

        let offset = 0;
        const fieldMap = Object.create(null);

        for (const field of fields) {
            const allocSize = field.type instanceof TypeArrayUsage
                ? field.type.getByteSize()
                : this.getTypeByteSizeAndSuffix(field.type).byteSize;

            fieldMap[field.name] = {
                offset,
                byteSize: allocSize,
                type: field.type,
            };
            offset += allocSize;
        }

        return { fields: fieldMap, totalBytes: offset };
    }

    getTypeByteSizeAndSuffix(type) {
        if (type instanceof TypePrimitiveUsage) {
            return { byteSize: type.byteSize, suffix: type.suffix };
        }
        if (type instanceof TypePointerUsage) {
            return { byteSize: C_TYPE_SIZES.long, suffix: 'w' };
        }
        if (type instanceof TypeArrayUsage) {
            return { byteSize: C_TYPE_SIZES.long, suffix: 'w' };
        }
        if (type instanceof StructureUsage) {
            return { byteSize: this.getStructLayout(type.structName).totalBytes, suffix: 'w' };
        }
        return { byteSize: 4, suffix: 'w' };
    }

    getParamStackOffset(pInfo) {
        const savedRegsBytes = 4 * 4;
        return pInfo.offset + savedRegsBytes + this.stackDelta;
    }
    
    collectLocalVars(stmts, startOffset = 0) {
        const locals = Object.create(null);
        let offset = startOffset;

        const walk = (node) => {
            if (!node) return;
            if (node.kind === 'VarDecl') {
                const { byteSize, suffix } = this.getTypeByteSizeAndSuffix(node.type);
                const allocSize = node.type instanceof TypeArrayUsage
                    ? node.type.getByteSize()
                    : byteSize;
                locals[node.name] = {
                    offset,
                    byteSize: allocSize,
                    suffix,
                    type: node.type,
                };
                offset += allocSize;
                return;
            }
            if (node.kind === 'BlockStmt') {
                for (const sub of node.body) walk(sub);
                return;
            }
            if (node.kind === 'WhileStmt') {
                walk(node.body);
                return;
            }
            if (node.kind === 'IfStmt') {
                walk(node.thenBranch);
                if (node.elseBranch) walk(node.elseBranch);
            }
        };

        for (const stmt of stmts) walk(stmt);
        return { locals, totalBytes: offset };
    }

    resolveExprType(expr) {
        if (!expr) return null;
        if (expr.kind === 'IdentifierExpr') {
            if (Object.prototype.hasOwnProperty.call(this.localOffsets, expr.name)) {
                return this.localOffsets[expr.name].type;
            }
            if (Object.prototype.hasOwnProperty.call(this.paramOffsets, expr.name)) {
                return this.paramOffsets[expr.name].type;
            }
            return this.symbols[expr.name] || null;
        }
        if (expr.kind === 'MemberExpr') {
            const objType = this.resolveExprType(expr.object);
            if (!(objType instanceof StructureUsage)) {
                throw new Error(`Member access '.${expr.member}' on non-struct type`);
            }
            const layout = this.getStructLayout(objType.structName);
            const fieldInfo = layout.fields[expr.member];
            if (!fieldInfo) {
                throw new Error(`Struct '${objType.structName}' has no field '${expr.member}'`);
            }
            return fieldInfo.type;
        }
        if (expr.kind === 'CastExpr') {
            return expr.targetType;
        }
        if (expr.kind === 'CallExpr' && expr.callee.kind === 'IdentifierExpr') {
            const fn = this.functions[expr.callee.name];
            return fn ? fn.returnType : new TypePrimitiveUsage(C_TYPE_SIZES.int);
        }

        if (expr.kind === 'DerefExpr') {
            const inner = this.resolveExprType(expr.operand);
            if (inner instanceof TypePointerUsage || inner instanceof TypeArrayUsage) {
                return inner.typeOfItem;
            }
            return null;
        }
        if (expr.kind === 'AddrOfExpr') {
            const inner = this.resolveExprType(expr.operand);
            return inner ? new TypePointerUsage(inner) : null;
        }
        if (expr.kind === 'LiteralExpr') {
            return new TypePrimitiveUsage(C_TYPE_SIZES.int);
        }

        if (expr.kind === 'BinaryExpr') {
            return this.resolveExprType(expr.left) || new TypePrimitiveUsage(C_TYPE_SIZES.int);
        }

        if (expr.kind === 'IndexExpr') {
            const baseType = this.resolveExprType(expr.base);
            if (baseType instanceof TypeArrayUsage || baseType instanceof TypePointerUsage) {
                return baseType.typeOfItem;
            }
            return null;
        }

        return null;
    }
    nextLabel(prefix = 'if') {
        return `__${prefix}_${this.labelId++}`;
    }

    emitBranchIfFalse(condExpr, falseLabel, regNum = 2, depth = 0) {
        const cmpReg = 'e' + String(regNum);
        const rhsRegNum = regNum + 1;
        const rhsReg = 'e' + String(rhsRegNum);
        const addrReg = 'e4';

        if (
            condExpr.kind === 'BinaryExpr' &&
            ['==', '!=', '<', '<=', '>', '>='].includes(condExpr.op)
        ) {
            const expra = this.emitExpr(condExpr, regNum, true, depth + 1);

            function xa(tr) {
                return (!Array.isArray(tr) && tr.kind === 'operationBin') ? [
                    ...tr.leftInstrs, 
                    ...tr.rightInstrs,
                    ...tr.extraInstrs,
                    //new InstructionLabel('sub', [tr.reg, tr.rightReg, tr.reg]),
                ] : tr;
            }
            let flagCode = expra.flags;

            return [
                ...xa(expra),
                new InstructionLabel('ldi', [addrReg, falseLabel]),
                new InstructionLabel('jf', [addrReg, cmpReg, flagCode]),
            ];
        }

        const exprInstrs = this.emitExpr(condExpr, regNum, true, depth + 1);
        return [
            ...exprInstrs,
            new InstructionLabel('ldi', [addrReg, falseLabel]),
            new InstructionLabel('jf', [addrReg, cmpReg, 1]),
        ];
    }
    emitExpr(expr, regNum, atExpr = false, depth = 0, noEmPtr = false) {
        const reg = 'e' + String(regNum);
        if (expr.kind === 'CastExpr') {
            const isLiteralAddr = expr.operand.kind === 'LiteralExpr';
            return this.emitExpr(expr.operand, regNum, atExpr, depth, noEmPtr || isLiteralAddr);
        }
        if (expr.kind === 'IdentifierExpr') {
            if (Object.prototype.hasOwnProperty.call(this.paramOffsets, expr.name)) {
                const pInfo = this.paramOffsets[expr.name];
                const adjustedOffset = this.getParamStackOffset(pInfo);
                //console.log(pInfo, expr, atExpr)
                if (atExpr) {
                    return [new InstructionLabel(`load_param_${pInfo.suffix}`, [reg, adjustedOffset, this.currentFrameBytes])];
                }
                return [new InstructionLabel('param_addr', [reg, adjustedOffset, this.currentFrameBytes])];
            }

            if (Object.prototype.hasOwnProperty.call(this.localOffsets, expr.name)) {
                const lInfo = this.localOffsets[expr.name];
                const adjustedOffset = lInfo.offset + this.stackDelta;
                if (atExpr && !(lInfo.type instanceof TypeArrayUsage)) {
                    return [new InstructionLabel(`load_local_${lInfo.suffix}`, [reg, adjustedOffset])];
                }
                return [new InstructionLabel('local_addr', [reg, adjustedOffset])];
            }

            if (!Object.prototype.hasOwnProperty.call(this.symbols, expr.name)) {
                throw new ReferenceError(`Undeclared identifier: '${expr.name}'`);
            }

            const symType = this.symbols[expr.name];
            const suffix = symType instanceof TypePrimitiveUsage ? symType.suffix : 'w';
            const instrs = [new InstructionLabel('ldi', [reg, expr.name])];
            if (atExpr && !(symType instanceof TypeArrayUsage)) {
                instrs.push(new InstructionLabel(`load${suffix}`, [reg]));
            }
            return instrs;
        }
        if (expr.kind === 'MemberExpr') {
            const objType = this.resolveExprType(expr.object);
            if (!(objType instanceof StructureUsage)) {
                throw new Error(`Member access '.${expr.member}' on non-struct type`);
            }
            const layout = this.getStructLayout(objType.structName);
            const fieldInfo = layout.fields[expr.member];
            if (!fieldInfo) {
                throw new Error(`Struct '${objType.structName}' has no field '${expr.member}'`);
            }

            const suffix = fieldInfo.type instanceof TypePrimitiveUsage
                ? fieldInfo.type.suffix
                : 'w';
            const offsetRegNum = regNum === 1 ? 2 : 1;
            const offsetReg = 'e' + String(offsetRegNum);

            const instrs = [
                ...this.emitExpr(expr.object, regNum, false, depth + 1, noEmPtr),
            ];

            if (fieldInfo.offset !== 0) {
                instrs.push(
                    new InstructionLabel('li', [offsetReg, fieldInfo.offset]),
                    new InstructionLabel('add', [reg, reg, offsetReg]),
                );
            }

            if (atExpr && !(fieldInfo.type instanceof TypeArrayUsage)) {
                instrs.push(new InstructionLabel(`load${suffix}`, [reg]));
            }

            return instrs;
        }
        if (expr.kind === 'CallExpr') {
            if (expr.callee.kind !== 'IdentifierExpr') {
                throw new Error('Only direct function calls are supported');
            }
            const fnName = expr.callee.name;
            const fnMeta = this.functions[fnName];
            const instrs = []
            this.stackDelta += 8;
            instrs.push(new InstructionLabel('subi', ['stk', 'stk', 4]));

            if (atExpr && reg !== 'e1') {
                this.stackDelta += 4;
                instrs.push(new InstructionLabel('push', ['e1']));
            }
        
            instrs.push(new InstructionLabel('save_lnk', []))
            let totalParamsBytes = 0;
            for (let idx = 0; idx < expr.args.length; idx++) {
                const argExpr = expr.args[idx];
                const paramType = fnMeta?.params?.[idx]?.type ?? this.resolveExprType(argExpr);
                const { byteSize } = this.getTypeByteSizeAndSuffix(paramType);
                totalParamsBytes += byteSize;

                instrs.push(...this.emitExpr(argExpr, 2, true, depth + 1));
                instrs.push(new InstructionLabel('push_arg', ['e2', byteSize]));
                this.stackDelta += byteSize;
            }

            instrs.push(new InstructionLabel('call_fn', [fnName, totalParamsBytes]));
            this.stackDelta -= totalParamsBytes;

            if (atExpr && reg !== 'e1') {
                instrs.push(new InstructionLabel('mov', [reg, 'e1']));
                instrs.push(new InstructionLabel('pop', ['e1']));
                this.stackDelta -= 4;
            }
            instrs.push(new InstructionLabel('addi', ['stk', 'stk', 4]));

            this.stackDelta -= 8;

            return instrs;
        }
        if (expr.kind === 'BinaryExpr') {
            const immMnemonic = IMMEDIATE_OP_MNEMONICS[expr.op];
            const mnemonic = BINARY_OP_MNEMONICS[expr.op];
            const oprTrans = {
                '&&': 'land',
                '||': 'lor'
            }

            let flags = {
                '==': 1,
                '<': 2,
                '>': 3,
                '!=': null,
                '>=': null,
                '<=': null,
                'sim>=': [3, 1],
                'sim<=': [2, 1],
                'sim!=': [2, 3]
            }

            if (expr.op in oprTrans) {
                const rightRegNum = regNum + 1;
                const rightReg = 'e' + String(rightRegNum);
                
                const leftInstrs = this.emitExpr(expr.left, regNum, true, depth + 1);
                const rightInstrs = this.emitExpr(expr.right, rightRegNum, true, depth + 1);

                const leftTrue = (!Array.isArray(leftInstrs) && leftInstrs.kind === 'operationBin') ? leftInstrs.flags : 3;
                const rightTrue = (!Array.isArray(rightInstrs) && rightInstrs.kind === 'operationBin') ? rightInstrs.flags : 3;

                function xa(tr) {
                    return (!Array.isArray(tr) && tr.kind === 'operationBin') ? [
                        ...tr.leftInstrs, 
                        ...tr.rightInstrs,
                        ...tr.extraInstrs,
                        new InstructionLabel('sub', [tr.reg, tr.rightReg, tr.reg]),
                    ] : tr;
                }

                const leftTr = xa(leftInstrs);
                const rightTr = xa(rightInstrs);

                return [
                    ...leftTr,
                    ...rightTr,
                    new InstructionLabel(oprTrans[expr.op], [reg, reg, rightReg, leftTrue, rightTrue]),
                ];
            }

            if (expr.op in flags) {
                const rightRegNum = regNum + 1;
                const rightReg = 'e' + String(rightRegNum);

                const leftInstrs = this.emitExpr(expr.left, regNum, true, depth + 1);
                const rightInstrs = this.emitExpr(expr.right, rightRegNum, true, depth + 1);
                const extraInstrs = [];

                extraInstrs.push(new InstructionLabel('sub', [reg, rightReg, reg]));
                if (flags[expr.op] == undefined) {
                    let fa = flags['sim' + expr.op];
                    if (Array.isArray(fa)) {
                        extraInstrs.push(new InstructionLabel('lor', [reg, reg, reg, ...fa]))
                    }
                }

                return {
                    kind: 'operationBin',
                    reg,
                    rightReg,
                    leftInstrs,
                    rightInstrs,
                    extraInstrs,
                    flags: flags[expr.op] ?? 3
                }
            }

            if (!mnemonic) {
                throw new Error(`Unsupported binary operator: '${expr.op}'`);
            }

            const commutativeOps = new Set(['+', '*', '&', '|', '^', '&&', '||']);



            if (
                immMnemonic &&
                expr.right.kind === 'LiteralExpr' &&
                fitsIn8Bits(Number(expr.right.value))
            ) {
                const immVal = Number(expr.right.value);
                const leftInstrs = this.emitExpr(expr.left, regNum, true, depth + 1);
                return [
                    ...leftInstrs,
                    new InstructionLabel(immMnemonic, [reg, reg, immVal]),
                ];
            }

            if (
                immMnemonic &&
                commutativeOps.has(expr.op) &&
                expr.left.kind === 'LiteralExpr' &&
                fitsIn8Bits(Number(expr.left.value))
            ) {
                const immVal = Number(expr.left.value);
                const rightInstrs = this.emitExpr(expr.right, regNum, true, depth + 1);

                return [
                    ...rightInstrs,
                    new InstructionLabel(immMnemonic, [reg, reg, immVal]),
                ];
            }

            const rightRegNum = regNum + 1;
            const rightReg = 'e' + String(rightRegNum);

            const leftInstrs = this.emitExpr(expr.left, regNum, true, depth + 1);
            const rightInstrs = this.emitExpr(expr.right, rightRegNum, true, depth + 1);

            return [
                ...leftInstrs,
                ...rightInstrs,
                new InstructionLabel(mnemonic, [reg, reg, rightReg]),
            ];
        }

        if (expr.kind === 'LiteralExpr') {
            return [new InstructionLabel('li', [reg, expr.value])];
        }

        if (expr.kind === 'AddrOfExpr') {
            return this.emitExpr(expr.operand, regNum, false, depth);
        }

        if (expr.kind === 'DerefExpr') {
            const pointeeType = this.resolveExprType(expr);
            const suffix = pointeeType instanceof TypePrimitiveUsage ? pointeeType.suffix : 'w';
            const isDirectLiteralCast =
                expr.operand.kind === 'CastExpr' &&
                expr.operand.operand.kind === 'LiteralExpr';

            const innerInstrs = this.emitExpr(expr.operand, regNum, false, depth + 1, noEmPtr || isDirectLiteralCast);
            const instrs = [...innerInstrs];

            if (!noEmPtr && !isDirectLiteralCast) {
                instrs.push(new InstructionLabel('loadp', [reg]));
            }

            if (atExpr) {
                instrs.push(new InstructionLabel(`load${suffix}`, [reg]));
            }

            return instrs;
        }

        if (expr.kind === 'IndexExpr') {
            const elemSize = this.getElementByteSize(expr);
            const elemType = this.resolveExprType(expr);
            const suffix = elemType instanceof TypePrimitiveUsage ? elemType.suffix : 'w';
            const offsetRegNum = regNum === 1 ? 2 : 1;
            const offsetReg = 'e' + String(offsetRegNum);

            const instrs = [
                ...this.emitExpr(expr.base, regNum, false, depth + 1),
            ];

            if (expr.index.kind === 'LiteralExpr') {
                const byteOffset = Number(expr.index.value) * elemSize;
                instrs.push(new InstructionLabel('li', [offsetReg, byteOffset]));
            } else {
                instrs.push(
                    ...this.emitExpr(expr.index, offsetRegNum, true, depth + 1),
                    new InstructionLabel('li', ['e3', elemSize]),
                    new InstructionLabel('mul', [offsetReg, offsetReg, 'e3']),
                );
            }

            instrs.push(new InstructionLabel('add', [reg, reg, offsetReg]));

            if (atExpr) {
                instrs.push(new InstructionLabel(`load${suffix}`, [reg]));
            }

            return instrs;
        }

        throw new Error(`Unsupported expression kind: ${expr.kind}`);
    }
    inspectTarget(targetExpr) {
        const type = this.resolveExprType(targetExpr);
        const isDeref = targetExpr?.kind === 'DerefExpr' || 
                        targetExpr?.kind === 'IndexExpr' || 
                        targetExpr?.kind === 'MemberExpr';

        let suffix = 'w';
        let byteSize = C_TYPE_SIZES.int;

        if (type instanceof TypePrimitiveUsage) {
            suffix = type.suffix;
            byteSize = type.byteSize;
        } else if (type instanceof TypePointerUsage) {
            suffix = 'w';
            byteSize = C_TYPE_SIZES.long;
        } else if (type instanceof TypeArrayUsage) {
            const innerSize = type.typeOfItem?.getByteSize() ?? C_TYPE_SIZES.int;
            const spec = SIZE_SPECS[innerSize] || SIZE_SPECS[4];
            suffix = spec.suffix;
            byteSize = innerSize;
        } else if (type instanceof StructureUsage) {
            const fields = this.structs[type.structName] || [];
            byteSize = fields.reduce((acc, f) => acc + (f.type.getByteSize() ?? 0), 0);
            suffix = 'w';
        }

        return {
            kind: isDeref ? 'pointer-or-element' : 'variable',
            isPointerOrIndex: isDeref,
            type,
            suffix,
            byteSize,
        };
    }
    emitNode(node) {
        if (node.kind === 'WhileStmt') {
            const startLabel = this.nextLabel('while');
            const endLabel = this.nextLabel('endwhile');

            return [
                new InstructionLabel('label', [startLabel]),

                ...this.emitBranchIfFalse(
                    node.condition,
                    endLabel,
                    2,
                    0
                ),

                ...this.emitNode(node.body),

                new InstructionLabel('ldi', ['e4', startLabel]),
                new InstructionLabel('jf', ['e4', 'e2', 0]),

                new InstructionLabel('label', [endLabel])
            ];
        }
        if (node.kind === 'FuncDecl') {
            this.functions[node.name] = {
                returnType: node.returnType,
                params: node.params,
            };
            return [];
        }
        if (node.kind === 'BlockStmt') {
            const out = [];
            for (const sub of node.body) {
                out.push(...this.emitNode(sub));
            }
            return out;
        }

        if (node.kind === 'IfStmt') {
            const elseLabel = this.nextLabel('else');
            const endLabel = this.nextLabel('endif');
            const jumpTarget = node.elseBranch ? elseLabel : endLabel;

            const instrs = [
                ...this.emitBranchIfFalse(node.condition, jumpTarget, 2, 0),
                ...this.emitNode(node.thenBranch),
            ];

            if (node.elseBranch) {
                instrs.push(
                    new InstructionLabel('ldi', ['e4', endLabel]),
                    new InstructionLabel('jf', ['e4', 'e2', 0]),
                    new InstructionLabel('label', [elseLabel]),
                    ...this.emitNode(node.elseBranch),
                );
            }

            instrs.push(new InstructionLabel('label', [endLabel]));
            return instrs;
        }
        if (node.kind === 'FuncDef') {
            this.functions[node.name] = {
                returnType: node.returnType,
                params: node.params,
            };

            const prevOffsets = this.paramOffsets;
            const prevLocals = this.localOffsets;
            const prevFrameBytes = this.currentFrameBytes;

            const nextOffsets = Object.create(null);
            let currentOffset = 4;
            for (const p of node.params) {
                const info = this.getTypeByteSizeAndSuffix(p.type);
                nextOffsets[p.name] = {
                    offset: currentOffset,
                    byteSize: info.byteSize,
                    suffix: info.suffix,
                };
                currentOffset += info.byteSize;
            }

            const { locals, totalBytes } = this.collectLocalVars(node.body, 0);

            this.paramOffsets = nextOffsets;
            this.localOffsets = locals;
            this.currentFrameBytes = totalBytes;

            const instrs = [
                new InstructionLabel('func_label', [node.name]),
                new InstructionLabel('save_lnk', []),
                new InstructionLabel('startfunc', [totalBytes]),
            ];

            for (const stmt of node.body) {
                instrs.push(...this.emitNode(stmt));
            }

            const lastStmt = node.body[node.body.length - 1];
            if (!lastStmt || lastStmt.kind !== 'ReturnStmt') {
                instrs.push(new InstructionLabel('ret_fn', [totalBytes]));
            }

            this.paramOffsets = prevOffsets;
            this.localOffsets = prevLocals;
            this.currentFrameBytes = prevFrameBytes;
            return instrs;
        }

        if (node.kind === 'ReturnStmt') {
            const instrs = [];
            if (node.value) {
                instrs.push(...this.emitExpr(node.value, 1, true, 0));
            }
            instrs.push(new InstructionLabel('ret_fn', [this.currentFrameBytes]));
            return instrs;
        }
        if (node.kind === 'StructDecl') {
            this.structs[node.name] = node.fields;
            return [];
        }

        if (node.kind === 'VarDecl') {
            if (!Object.prototype.hasOwnProperty.call(this.localOffsets, node.name)) {
                this.symbols[node.name] = node.type;
            }
            const instrs = [];
            if (node.init) {
                const { suffix } = this.getTypeByteSizeAndSuffix(node.type);
                const rightInstrs = this.emitExpr(node.init, 2, true, 0);
                if (Object.prototype.hasOwnProperty.call(this.localOffsets, node.name)) {
                    const lInfo = this.localOffsets[node.name];
                    instrs.push(
                        ...rightInstrs,
                        new InstructionLabel(`store_local_${suffix}`, ['e2', lInfo.offset]),
                    );
                } else {
                    instrs.push(
                        ...rightInstrs,
                        new InstructionLabel('ldi', ['e1', node.name]),
                        new InstructionLabel(`store${suffix}`, ['e1', 'e2']),
                    );
                }
            }
            return instrs;
        }

        if (node.kind === 'AssignStmt') {
            const info = this.inspectTarget(node.target);
            if (
                node.target.kind === 'IdentifierExpr' &&
                Object.prototype.hasOwnProperty.call(this.localOffsets, node.target.name)
            ) {
                const lInfo = this.localOffsets[node.target.name];
                const rightInstrs = this.emitExpr(node.value, 2, true, 0, false);
                return [
                    ...rightInstrs,
                    new InstructionLabel(`store_local_${info.suffix}`, ['e2', lInfo.offset]),
                ];
            }

            const rightInstrs = this.emitExpr(node.value, 2, true, 0);
            const leftInstrs = this.emitExpr(node.target, 1, false, 0, false);
            const storeTy = info.isPointerOrIndex ? `storep${info.suffix}` : `store${info.suffix}`;

            return [
                ...rightInstrs,
                ...leftInstrs,
                new InstructionLabel(storeTy, ['e1', 'e2']),
            ];
        }

        if (node.kind === 'ExprStmt') {
            return this.emitExpr(node.expr, 1, true, 0);
        }

        return [];
    }

    getElementByteSize(expr) {
        const baseType = this.resolveExprType(expr.base);
        if (baseType instanceof TypeArrayUsage || baseType instanceof TypePointerUsage) {
            const sz = baseType.typeOfItem?.getByteSize();
            if (sz != null) return sz;
        }
        throw new Error('Cannot resolve element byte size for index expression');
    }

    compile(ast) {
        const out = [];
        for (const node of ast.body) {
            out.push(...this.emitNode(node));
        }
        return out;
    }
}

export function instructionParseToAsm(instr) {
    let mapedt = {
        'e1': 'a',
        'e2': 'x',
        'e3': 'y',
        'e4': 'w',
        'stk': 'sp'
    }
    if (instr instanceof InstructionLabel) {
        switch (instr.ty) {
            case 'land':
            case 'lor':
                return `   ${instr.ty} %${mapedt[instr.datas[0]]} %${mapedt[instr.datas[1]]} %${mapedt[instr.datas[2]]} $${instr.datas[3]} $${instr.datas[4]}`
            case 'ldi':
                return `   adr %${mapedt[instr.datas[0]]} $${instr.datas[1]}`
                break;
            case 'func_label':
                return `${instr.datas[0]}:`;
            case 'label':
                return `${instr.datas[0]}:`;
            case 'jf':
                return `   jf %${mapedt[instr.datas[0]]} %${mapedt[instr.datas[1]]} $${instr.datas[2]}`
            case 'push':
                return `   swn %${mapedt[instr.datas[0]]} %sp+%z $0 $4`;
            case 'pop':
                return `   lwp %${mapedt[instr.datas[0]]} %sp+%z $1 $4`;
            case 'save_lnk':
                return [
                    `   swn %lnk %sp+%z $0 $4`
                ].join('\n');
            case 'startfunc': {
                const lines = [
                    `   swn %x %sp+%z $0 $4`,
                    `   swn %y %sp+%z $0 $4`,
                    `   swn %w %sp+%z $0 $4`,
                ];
                const frameBytes = Number(instr.datas[0] || 0);
                if (frameBytes > 0) {
                    lines.push(`   subi %sp %sp $${frameBytes}`);
                }
                return lines.join('\n');
            }

            case 'ret_fn': {
                const lines = [];
                const frameBytes = Number(instr.datas[0] || 0);
                if (frameBytes > 0) {
                    lines.push(`   addi %sp %sp $${frameBytes}`);
                }
                lines.push(
                    `   lwp %w %sp+%z $1 $4`,
                    `   lwp %y %sp+%z $1 $4`,
                    `   lwp %x %sp+%z $1 $4`,
                    `   lwp %lnk %sp+%z $1 $4`,
                    `   jf %lnk %z $0`,
                );
                return lines.join('\n');
            }

            case 'local_addr':
                return [
                    `   mxl %n $${instr.datas[1]}`,
                    `   add %${mapedt[instr.datas[0]]} %sp %n`,
                ].join('\n');

            case 'load_local_b':
                return [
                    `   mxl %n $${instr.datas[1]}`,
                    `   lb %${mapedt[instr.datas[0]]} %sp+%n`,
                ].join('\n');

            case 'load_local_h':
                return [
                    `   mxl %n $${instr.datas[1]}`,
                    `   lh %${mapedt[instr.datas[0]]} %sp+%n`,
                ].join('\n');

            case 'load_local_w':
                return [
                    `   mxl %n $${instr.datas[1]}`,
                    `   lw %${mapedt[instr.datas[0]]} %sp+%n`,
                ].join('\n');

            case 'store_local_b':
                return [
                    `   mxl %n $${instr.datas[1]}`,
                    `   sb %${mapedt[instr.datas[0]]} %sp+%n`,
                ].join('\n');

            case 'store_local_h':
                return [
                    `   mxl %n $${instr.datas[1]}`,
                    `   sh %${mapedt[instr.datas[0]]} %sp+%n`,
                ].join('\n');

            case 'store_local_w':
                return [
                    `   mxl %n $${instr.datas[1]}`,
                    `   sw %${mapedt[instr.datas[0]]} %sp+%n`,
                ].join('\n');

            case 'push_arg':
                return `   swn %${mapedt[instr.datas[0]]} %sp+%z $0 $${instr.datas[1]}`;

            case 'call_fn':
                return [
                    `   adr %lnk $${instr.datas[0]}`,
                    `   jf %lnk %z $0`,
                    `   addi %sp %sp $${instr.datas[1]}`,
                    `   lwp %lnk %sp+%z $1 $4`,
                ].join('\n');

            case 'mov':
                return `   add %${mapedt[instr.datas[0]]} %${mapedt[instr.datas[1]]} %z`

            case 'load_param_b': {
                const adjOffset = Number(instr.datas[1]) + Number(instr.datas[2] || 0);
                return [
                    `   mxl %n $${adjOffset}`,
                    `   lb %${mapedt[instr.datas[0]]} %sp+%n`,
                ].join('\n');
            }

            case 'load_param_h': {
                const adjOffset = Number(instr.datas[1]) + Number(instr.datas[2] || 0);
                return [
                    `   mxl %n $${adjOffset}`,
                    `   lh %${mapedt[instr.datas[0]]} %sp+%n`,
                ].join('\n');
            }

            case 'load_param_w': {
                const adjOffset = Number(instr.datas[1]) + Number(instr.datas[2] || 0);
                return [
                    `   mxl %n $${adjOffset}`,
                    `   lw %${mapedt[instr.datas[0]]} %sp+%n`,
                ].join('\n');
            }

            case 'param_addr': {
                const adjOffset = Number(instr.datas[1]) + Number(instr.datas[2] || 0);
                return [
                    `   mxl %n $${adjOffset}`,
                    `   add %${mapedt[instr.datas[0]]} %sp %n`,
                ].join('\n');
            }

            case 'li':
                let el = Number(instr.datas[1]);
                let at = el & 0xFFFFFFFF;
                if (at <= 0xFFFF) 
                    return `   mxl %${mapedt[instr.datas[0]]} $${at}`
                else {
                    return `   li %${mapedt[instr.datas[0]]} $${at}`

                }
            default:
                break;
        }

        let localsloads = {
            'loadb': 'lb',
            'loadh': 'lh',
            'loadw': 'lw',
            'loadp': 'lw',
        }
        let stores = {
            storeb: 'sb',
            storeh: 'sh',
            storew: 'sw',
            storepb: 'sb',
            storeph: 'sh',
            storepw: 'sw',
        }

        if (Object.values(BINARY_OP_MNEMONICS).includes(instr.ty)) {
            return `   ${instr.ty} %${mapedt[instr.datas[0]]} %${mapedt[instr.datas[1]]} %${mapedt[instr.datas[2]]}`
        }
        if (instr.ty in localsloads) {
            return `   ${localsloads[instr.ty]} %${mapedt[instr.datas[0]]} %${mapedt[instr.datas[0]]}+%z`
        }
        if (instr.ty in stores) {
            return `   ${stores[instr.ty]} %${mapedt[instr.datas[1]]} %${mapedt[instr.datas[0]]}+%z`
        }

        const immediateOps = new Set([
            'addi',
            'subi',
            'muli',
            'divi',
            'andi',
            'orbi',
            'xori',
        ]);

        if (immediateOps.has(instr.ty)) {
            return `   ${instr.ty} %${mapedt[instr.datas[0]]} %${mapedt[instr.datas[1]]} $${instr.datas[2]}`;
        }
    }
    return ``;
}

/**
     int fact(int n) {
        if (n <= 1) {
            return 1;
        }
        return n * fact(n - 1);
    }
    int main() {
        int xa;
        xa = fact(4);
        xa = xa + fact(6);
        return 0;
    }
 */

/*let par = parseProgram(`
     int fact(int n) {
        if (n <= 1) {
            return 1;
        }
        return n * fact(n - 1);
    }
    int main() {
        int xa;
        xa = fact(4);
        xa = xa + fact(6);
        return 0;
    }
    `);

var xd = new Emp3gMaker().compile(par);
for (const ins of xd) {
    if (ins instanceof InstructionLabel) {
        console.log(instructionParseToAsm(ins))
    }
}*/