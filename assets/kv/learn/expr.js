// Safe arithmetic expressions for Knovay lessons.
//
// Lesson files are data, never code: every formula in a lesson (an answer, a completion condition, a table column)
// and every number a student types ("sqrt(41)", "2pi/3", "6.40") goes through this parser. It understands numbers,
// + − × ÷ ^, parentheses, a fixed list of functions and constants, and the variables the caller passes in. There is
// no eval, no property access, no strings and no way to reach anything else in the page.
//
//   compile('sqrt(a^2 + b^2)')            -> { vars: ['a','b'], evaluate({a: 3, b: 4}) === 5 }
//   evaluate('2pi/3')                      -> 2.0943951…
//   compile('alert(1)')                    -> throws ExprError('Unknown function "alert"')

export class ExprError extends Error {}

export const LIMITS = { length: 200, tokens: 120, depth: 24 };
const DEG = Math.PI / 180;
export const FUNCTIONS = Object.assign(Object.create(null), {
  sqrt: [1, Math.sqrt], cbrt: [1, Math.cbrt], abs: [1, Math.abs], exp: [1, Math.exp], ln: [1, Math.log], log: [1, Math.log10],
  sin: [1, Math.sin], cos: [1, Math.cos], tan: [1, Math.tan], asin: [1, Math.asin], acos: [1, Math.acos], atan: [1, Math.atan],
  // degrees: the projectile and triangle lessons work in degrees, as students do
  sind: [1, (x) => Math.sin(x * DEG)], cosd: [1, (x) => Math.cos(x * DEG)], tand: [1, (x) => Math.tan(x * DEG)],
  asind: [1, (x) => Math.asin(x) / DEG], acosd: [1, (x) => Math.acos(x) / DEG], atand: [1, (x) => Math.atan(x) / DEG],
  floor: [1, Math.floor], ceil: [1, Math.ceil], round: [1, Math.round], sign: [1, Math.sign],
  min: [2, Math.min], max: [2, Math.max], hypot: [2, Math.hypot], atan2: [2, Math.atan2],
});
export const CONSTANTS = Object.assign(Object.create(null), { pi: Math.PI, 'π': Math.PI, e: Math.E });
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

const isDigit = (c) => c >= '0' && c <= '9';
const isLetter = (c) => /[A-Za-z_π]/.test(c);

function tokenize(src) {
  if (typeof src !== 'string') throw new ExprError('Not a text expression');
  if (src.length > LIMITS.length) throw new ExprError(`Too long (at most ${LIMITS.length} characters)`);
  const s = src.replace(/[−–]/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/√/g, ' sqrt ').replace(/²/g, '^2').replace(/³/g, '^3');
  const out = [];
  for (let i = 0; i < s.length;) {
    const c = s[i];
    if (c === ' ' || c === '\t') { i++; continue; }
    if (isDigit(c) || (c === '.' && isDigit(s[i + 1] || ''))) {
      const m = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(s.slice(i));
      out.push({ t: 'num', v: Number(m[0]), s: m[0] }); i += m[0].length; continue;
    }
    if (isLetter(c)) {
      const m = /^[A-Za-z_π][A-Za-z_0-9]*/.exec(s.slice(i));
      out.push({ t: 'id', v: m[0] }); i += m[0].length; continue;
    }
    if ('+-*/^(),'.includes(c)) { out.push({ t: c }); i++; continue; }
    throw new ExprError(`Unexpected character "${c}"`);
  }
  if (out.length > LIMITS.tokens) throw new ExprError('Too many symbols');
  return out;
}

// Recursive descent: expr := term (('+'|'-') term)* ; term := unary (('*'|'/'|implicit) unary)* ;
// unary := '-' unary | '+' unary | power ; power := atom ('^' unary)?   (right-associative, binds tighter than unary minus on its left)
function parse(tokens, maxDepth = LIMITS.depth) {
  let i = 0;
  const peek = () => tokens[i], next = () => tokens[i++];
  const expect = (t) => { const k = next(); if (!k || k.t !== t) throw new ExprError(`Expected "${t}"`); };
  function guard(d) { if (d > maxDepth) throw new ExprError('Too deeply nested'); }
  function expr(d) {
    guard(d); let left = term(d + 1);
    while (peek() && (peek().t === '+' || peek().t === '-')) { const op = next().t; left = { k: 'bin', op, a: left, b: term(d + 1) }; }
    return left;
  }
  function startsAtom(k) { return k && (k.t === 'num' || k.t === 'id' || k.t === '('); }
  function term(d) {
    guard(d); let left = unary(d + 1);
    for (;;) {
      const k = peek();
      if (k && (k.t === '*' || k.t === '/')) { next(); left = { k: 'bin', op: k.t, a: left, b: unary(d + 1) }; continue; }
      if (startsAtom(k)) { left = { k: 'bin', op: '*', a: left, b: unary(d + 1) }; continue; }   // 2pi, 3sqrt(2), 2(a+b)
      return left;
    }
  }
  function unary(d) {
    guard(d); const k = peek();
    if (k && (k.t === '-' || k.t === '+')) { next(); const v = unary(d + 1); return k.t === '-' ? { k: 'neg', a: v } : v; }
    return power(d + 1);
  }
  function power(d) {
    guard(d); const base = atom(d + 1);
    if (peek() && peek().t === '^') { next(); return { k: 'bin', op: '^', a: base, b: unary(d + 1) }; }
    return base;
  }
  function atom(d) {
    guard(d); const k = next();
    if (!k) throw new ExprError('Incomplete expression');
    if (k.t === 'num') return { k: 'num', v: k.v, s: k.s };   // s: the digits as typed, so exact arithmetic can read 0.1 as 1/10
    if (k.t === '(') { const e = expr(d + 1); expect(')'); return e; }
    if (k.t === 'id') {
      if (peek() && peek().t === '(') {
        const fn = own(FUNCTIONS, k.v) ? FUNCTIONS[k.v] : null;
        if (!fn) throw new ExprError(`Unknown function "${k.v}"`);
        next(); const args = [expr(d + 1)];
        while (peek() && peek().t === ',') { next(); args.push(expr(d + 1)); }
        expect(')');
        if (args.length !== fn[0]) throw new ExprError(`${k.v} takes ${fn[0]} value${fn[0] > 1 ? 's' : ''}`);
        return { k: 'call', f: k.v, args };
      }
      if (Object.prototype.hasOwnProperty.call(FUNCTIONS, k.v)) {
        // "sqrt 2" and "√2": a function name followed directly by a number or name
        if (startsAtom(peek())) return { k: 'call', f: k.v, args: [power(d + 1)] };
        throw new ExprError(`${k.v} needs a value in brackets`);
      }
      if (Object.prototype.hasOwnProperty.call(CONSTANTS, k.v)) return { k: 'const', v: CONSTANTS[k.v], name: k.v === 'π' ? 'pi' : k.v };
      return { k: 'var', name: k.v };
    }
    throw new ExprError(`Unexpected "${k.t}"`);
  }
  const tree = expr(0);
  if (i < tokens.length) throw new ExprError(`Unexpected "${tokens[i].t === 'id' || tokens[i].t === 'num' ? tokens[i].v : tokens[i].t}"`);
  return tree;
}

function run(n, scope) {
  switch (n.k) {
    case 'num': case 'const': return n.v;
    case 'var': {
      if (!scope || !Object.prototype.hasOwnProperty.call(scope, n.name)) throw new ExprError(`Unknown name "${n.name}"`);
      const v = scope[n.name];
      if (typeof v === 'boolean') return v ? 1 : 0;
      if (typeof v !== 'number') throw new ExprError(`"${n.name}" is not a number`);
      return v;
    }
    case 'neg': return -run(n.a, scope);
    case 'call': return FUNCTIONS[n.f][1](...n.args.map((a) => run(a, scope)));
    case 'bin': {
      const a = run(n.a, scope), b = run(n.b, scope);
      if (n.op === '+') return a + b; if (n.op === '-') return a - b; if (n.op === '*') return a * b;
      if (n.op === '/') return a / b; return Math.pow(a, b);
    }
  }
  throw new ExprError('Bad expression');
}
function varsOf(n, set = new Set()) {
  if (n.k === 'var') set.add(n.name);
  for (const c of [n.a, n.b, ...(n.args || [])]) if (c) varsOf(c, set);
  return set;
}

export function compile(src) {
  const tree = parse(tokenize(src));
  return { source: src, vars: [...varsOf(tree)], evaluate: (scope) => run(tree, scope) };
}
export function evaluate(src, scope) { return compile(src).evaluate(scope); }

// A student's typed answer: an expression with no variables. Returns { ok, value } or { ok: false, error }.
export function readNumber(text) {
  const t = String(text == null ? '' : text).trim().replace(/,(?=\d{3}\b)/g, '');
  if (!t) return { ok: false, error: 'Type a number first.' };
  try {
    const c = compile(t);
    if (c.vars.length) return { ok: false, error: `Use numbers only (found "${c.vars[0]}").` };
    const v = c.evaluate({});
    if (!Number.isFinite(v)) return { ok: false, error: 'That does not give a finite number.' };
    return { ok: true, value: v };
  } catch (e) { return { ok: false, error: e instanceof ExprError ? e.message + '.' : 'Could not read that number.' }; }
}

// ---------------------------------------------------------------- syntax trees (Milestone 3A.0)
// parseTree() gives the tree that compile() evaluates, for code that needs the structure itself: symbolic
// derivatives, domains, exact evaluation (assets/kv/calc/). The tree is plain data, frozen:
//   { k: 'num', v, s } | { k: 'const', v, name: 'pi' | 'e' } | { k: 'var', name } | { k: 'neg', a }
//   | { k: 'bin', op: '+' | '-' | '*' | '/' | '^', a, b } | { k: 'call', f, args }
// With options.variables (for example ['x', 'y']) every name must be one of them, a constant or a function; a run of
// letters such as "xy" or "2xy" is read as a product of variables when it can be split exactly into them, as people
// write it, and anything else is refused with a message naming the variables. Greek letters may be typed as θ, φ, ρ or
// as theta, phi, rho. The limits on length, symbols and nesting are the same as for compile().
// Grammar levels, not brackets: each bracket costs about five, so 24 (the lessons' limit) allows only about five levels
// of brackets. Typed calculus needs more; 64 still bounds the recursion.
export const TREE_DEPTH = 64;
const GREEK = { 'θ': 'theta', 'φ': 'phi', 'ϕ': 'phi', 'ρ': 'rho' };
export function parseTree(src, { variables = null } = {}) {
  if (typeof src !== 'string') throw new ExprError('Not a text expression');
  if (src.length > LIMITS.length) throw new ExprError(`Too long (at most ${LIMITS.length} characters)`);
  const text = src.replace(/[θφϕρ]/g, (c) => ` ${GREEK[c]} `);
  let tokens = tokenize(text.length > LIMITS.length ? src.replace(/[θφϕρ]/g, (c) => GREEK[c]) : text);
  if (variables) tokens = splitTokens(tokens, variables);
  if (tokens.length > LIMITS.tokens) throw new ExprError('Too many symbols');
  return deepFreeze(parse(tokens, TREE_DEPTH));
}
// "xy^2" must mean x·y², so names are split into variables before parsing, where "^" can bind to the last one.
function splitTokens(tokens, variables) {
  const vars = new Set(variables);
  const names = [...vars, 'pi', 'e'].sort((a, b) => b.length - a.length);
  const list = variables.length === 1 ? variables[0] : `${variables.slice(0, -1).join(', ')} and ${variables[variables.length - 1]}`;
  function split(word) {
    if (!word) return [];
    for (const nm of names) if (word.startsWith(nm)) { const rest = split(word.slice(nm.length)); if (rest) return [nm, ...rest]; }
    return null;
  }
  const out = [];
  tokens.forEach((t, i) => {
    const isCall = tokens[i + 1] && tokens[i + 1].t === '(';
    if (t.t !== 'id' || vars.has(t.v) || own(CONSTANTS, t.v) || own(FUNCTIONS, t.v)) { out.push(t); return; }
    if (isCall) throw new ExprError(`Unknown function "${t.v}"`);
    const parts = split(t.v);
    if (!parts) throw new ExprError(`Unknown name "${t.v}"; the variables here are ${list}`);
    for (const p of parts) out.push({ t: 'id', v: p });
  });
  return out;
}
function deepFreeze(o) { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const v of Object.values(o)) deepFreeze(v); } return o; }
