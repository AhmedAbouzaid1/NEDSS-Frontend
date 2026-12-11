import * as ng from '@angular/compiler';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const formsDir = path.join(root, 'src/app/features/home/investigation/complete-investigation');
const routingFile = path.join(root, 'src/app/features/home/home.routing.ts');
const outFile = path.join(root, 'src/app/features/home/reports/investigation-forms-report/investigation-form-fields.generated.ts');

const MENINGITIS_LAB_FORM_KEY = 'meningitis-lab';
const FIELD_TAGS =new Set(['input', 'select', 'textarea', 'p-dropdown', 'p-multiselect', 'ng-multiselect-dropdown', 'app-date-field', 'p-calendar', 'mat-select']);
const SKIP_INPUT_TYPES = new Set(['button', 'submit', 'reset', 'hidden', 'file', 'image']);
const MAJOR_SECTION_TAGS = new Set(['h1', 'h2', 'h3', 'h4', 'legend']);
const SKIP_TEXT_TAGS = new Set(['button', 'small', 'option', 'script', 'style']);
const NOISE_KEY = /(REQUIRED|INVALID|ERROR|VALIDATION|SAVE|CANCEL|BACK|PAGE_TITLE|DOWNLOAD|PRINT|ADD_ROW|DELETE|REMOVE|عرض السجلات|^سجل$|^#$)/i;

function readRouterMap() {
  const src = fs.readFileSync(routingFile, 'utf8');
  const imports = {};
  for (const m of src.matchAll(/import\s*\{\s*(\w+)\s*\}\s*from\s*'\.\/investigation\/complete-investigation\/([^/']+)\//g)) {
    imports[m[1]] = m[2];
  }
  const start = src.indexOf("path: 'compelete-investigation'");
  const block = src.slice(start, src.indexOf("path: 'epidemiological-thresholds'", start));
  const routers = {};
  for (const m of block.matchAll(/path:\s*'([^']+)'\s*,\s*component:\s*(\w+)/g)) {
    if (imports[m[2]]) routers[m[1]] = imports[m[2]];
  }
  return routers;
}

function readConstantRefs(tsFile) {
  if (!fs.existsSync(tsFile)) return {};
  const src = fs.readFileSync(tsFile, 'utf8');
  const constants = new Set();
  for (const m of src.matchAll(/import\s*\{([^}]+)\}\s*from\s*'[^']*core\/constants'/g)) {
    m[1].split(',').map(s => s.trim()).filter(Boolean).forEach(s => constants.add(s.split(/\s+as\s+/).pop()));
  }
  const refs = {};
  for (const m of src.matchAll(/^\s*(?:public\s+|private\s+|readonly\s+)*([A-Za-z_]\w*)\s*(?::[^=;\n]+)?=\s*([A-Za-z_]\w*)(?:\s*\.\s*(?:filter|map)\s*\([\s\S]*?\))?\s*;/gm)) {
    if (constants.has(m[2])) refs[m[1]] = m[2];
  }
  return refs;
}

function parseOptionObjects(body) {
  const labels = {};
  const keys = {};
  for (const o of body.matchAll(/\{([^{}]*)\}/g)) {
    const value = o[1].match(/\b(?:id|value)\s*:\s*(?:'([^']*)'|"([^"]*)"|(-?\d+(?:\.\d+)?)|(true|false))/);
    if (!value) continue;
    const v = value[1] ?? value[2] ?? value[3] ?? value[4];
    const text = o[1].match(/\b(?:arabicName|label|name)\s*:\s*(?:'([^']*)'|"([^"]*)")/);
    const translateKey = o[1].match(/\bkey\s*:\s*(?:'([^']*)'|"([^"]*)")/);
    const label = text ? cleanText(text[1] ?? text[2]) : '';
    if (label && labels[v] === undefined) labels[v] = [label];
    else if (translateKey && keys[v] === undefined) keys[v] = translateKey[1] ?? translateKey[2];
  }
  return Object.keys(labels).length || Object.keys(keys).length ? { labels, keys } : undefined;
}

function parseStringList(body) {
  if (body.includes('{')) return undefined;
  const items = [...body.matchAll(/'([^']*)'|"([^"]*)"/g)].map(x => x[1] ?? x[2]);
  return items.length ? { labels: {}, keys: {}, strings: items } : undefined;
}

function blockAfter(src, openIndex) {
  let depth = 0;
  for (let i = openIndex; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) return src.slice(openIndex + 1, i);
  }
  return '';
}

function readLocalOptions(tsFile) {
  if (!tsFile || !fs.existsSync(tsFile)) return {};
  const src = fs.readFileSync(tsFile, 'utf8');
  const lists = {};
  for (const m of src.matchAll(/^\s*(?:public\s+|private\s+|readonly\s+)*([A-Za-z_]\w*)\s*(?::[^=;\n]+)?=\s*\[([\s\S]*?)\]\s*;/gm)) {
    const parsed = parseOptionObjects(m[2]) ?? parseStringList(m[2]);
    if (parsed) lists[m[1]] = parsed;
  }
  const siblingLists = {};
  for (const f of fs.readdirSync(path.dirname(tsFile)).filter(f => f.endsWith('.ts') && !f.endsWith('.spec.ts') && path.join(path.dirname(tsFile), f) !== tsFile)) {
    const sib = fs.readFileSync(path.join(path.dirname(tsFile), f), 'utf8');
    for (const m of sib.matchAll(/export\s+const\s+([A-Za-z_]\w*)\s*(?::[^=\n]+)?=\s*\[([\s\S]*?)\]/g)) {
      const parsed = parseStringList(m[2]);
      if (parsed) siblingLists[m[1]] = parsed;
    }
  }
  for (const m of src.matchAll(/^\s*(?:public\s+|private\s+|readonly\s+)*([A-Za-z_]\w*)\s*(?::[^=;\n]+)?=\s*([A-Za-z_]\w*)\s*;/gm)) {
    if (!lists[m[1]] && siblingLists[m[2]]) lists[m[1]] = siblingLists[m[2]];
  }
  for (const m of src.matchAll(/this\.([A-Za-z_]\w*)\s*=\s*this\.([A-Za-z_]\w*)\.([A-Za-z_]\w*)\.map\(\(\s*\w+\s*,\s*\w+\s*\)\s*=>\s*\(\{[\s\S]*?value:\s*\w+\s*\+\s*1/g)) {
    const holder = src.match(new RegExp(`\\b${m[2]}\\s*=\\s*\\{`));
    if (!holder) continue;
    const arr = blockAfter(src, holder.index + holder[0].length - 1).match(new RegExp(`\\b${m[3]}\\s*:\\s*\\[([\\s\\S]*?)\\]`));
    const prefix = [...src.slice(0, m.index).matchAll(/=\s*'(NEDSS\.[^']+)'/g)].pop()?.[1];
    if (!arr || !prefix) continue;
    const items = [...arr[1].matchAll(/'([^']+)'|"([^"]+)"/g)].map(x => x[1] ?? x[2]);
    lists[m[1]] = { labels: Object.fromEntries(items.map((k, i) => [String(i + 1), [`${prefix}.${k}`]])), keys: {} };
  }
  for (const m of src.matchAll(/^\s*(?:public\s+|private\s+|readonly\s+)*([A-Za-z_]\w*)\s*(?::[^=\n]+)?=\s*\{/gm)) {
    if (lists[m[1]]) continue;
    const parsed = parseOptionObjects(blockAfter(src, m.index + m[0].length - 1));
    if (parsed) lists[m[1]] = parsed;
  }
  for (const m of src.matchAll(/^\s*(?:public\s+|private\s+)?(?:get\s+)?([A-Za-z_]\w*)\s*\([^)]*\)\s*(?::[^\n]*)?\{[ \t]*$/gm)) {
    if (lists[m[1]] || /^(if|for|while|switch|catch|function|constructor)$/.test(m[1])) continue;
    const body = blockAfter(src, m.index + m[0].length - 1);
    const merged = { labels: {}, keys: {} };
    for (const ref of body.matchAll(/this\.([A-Za-z_]\w*)/g)) {
      const list = lists[ref[1]];
      if (!list) continue;
      merged.labels = { ...list.labels, ...merged.labels };
      merged.keys = { ...list.keys, ...merged.keys };
    }
    if (Object.keys(merged.labels).length || Object.keys(merged.keys).length) lists[m[1]] = merged;
  }
  return lists;
}

function optionKeyPrefix(nodes) {
  for (const n of nodes) {
    if (n instanceof ng.TmplAstBoundText) {
      const m = (n.value?.source || '').match(/['"]([^'"]+)['"]\s*\+\s*[A-Za-z_]\w*(\.key\b)?/);
      if (m) return { prefix: m[1], bare: !m[2] };
    } else if (n instanceof ng.TmplAstElement || n instanceof ng.TmplAstTemplate) {
      const nested = optionKeyPrefix(n.children || []);
      if (nested) return nested;
    }
  }
  return undefined;
}

function localOptionsFor(list, binding) {
  const options = { ...list.labels };
  if (binding && !binding.bare) {
    for (const [v, key] of Object.entries(list.keys)) {
      if (options[v] === undefined) options[v] = [binding.prefix + key];
    }
  }
  if (binding?.bare) {
    for (const s of list.strings || []) {
      if (options[s] === undefined) options[s] = [binding.prefix + s];
    }
  }
  return Object.keys(options).length ? options : undefined;
}

function radioKeyIn(nodes) {
  for (const n of nodes) {
    if (n instanceof ng.TmplAstElement) {
      if (n.name.toLowerCase() === 'input' && (attr(n, 'type') || '').toLowerCase() === 'radio') {
        const key = fieldKey(n);
        if (key) return key;
      }
      const nested = radioKeyIn(n.children);
      if (nested) return nested;
    } else if (n instanceof ng.TmplAstTemplate) {
      const nested = radioKeyIn(n.children);
      if (nested) return nested;
    }
  }
  return undefined;
}

function readJsonAliases(tsFile) {
  if (!tsFile || !fs.existsSync(tsFile)) return {};
  const src = fs.readFileSync(tsFile, 'utf8');
  const aliases = {};
  const skip = new Set(['this', 'payload', 'value', 'raw', 'data', 'form', 'getRawValue', 'controls']);
  for (const m of src.matchAll(/\.(\w+Json)\s*=\s*JSON\.stringify\(\s*([\w.?!]+)/g)) {
    const segments = m[2].split('.').map(x => x.replace(/[?!]/g, '')).filter(x => x && !skip.has(x));
    const target = segments.pop();
    if (target && target.toLowerCase() !== m[1].replace(/Json$/, '').toLowerCase()) {
      (aliases[target] = aliases[target] || new Set()).add(m[1]);
    }
  }
  return aliases;
}

function evalExpr(ast, scope) {
  if (!ast) return undefined;
  if (ast instanceof ng.ASTWithSource) return evalExpr(ast.ast, scope);
  if (ng.ParenthesizedExpression && ast instanceof ng.ParenthesizedExpression) return evalExpr(ast.expression, scope);
  if (ast instanceof ng.LiteralPrimitive) return ast.value;
  if (ast instanceof ng.Binary && ast.operation === '+') {
    const l = evalExpr(ast.left, scope), r = evalExpr(ast.right, scope);
    return l === undefined || r === undefined ? undefined : l + r;
  }
  if (ast instanceof ng.PropertyRead && ast.receiver instanceof ng.ImplicitReceiver) return scope?.[ast.name];
  if (ast instanceof ng.Call && ast.receiver instanceof ng.PropertyRead && !ast.args.length) {
    const target = evalExpr(ast.receiver.receiver, scope);
    if (typeof target !== 'string') return undefined;
    if (ast.receiver.name === 'toUpperCase') return target.toUpperCase();
    if (ast.receiver.name === 'toLowerCase') return target.toLowerCase();
  }
  return undefined;
}

function scopedTokens(nodes, scope) {
  const tokens = [];
  const walk = (list) => list.forEach(n => {
    if (n instanceof ng.TmplAstText) {
      const t = cleanText(n.value);
      if (t) tokens.push(t);
    } else if (n instanceof ng.TmplAstBoundText) {
      const ast = n.value instanceof ng.ASTWithSource ? n.value.ast : n.value;
      (ast instanceof ng.Interpolation ? ast.expressions : [ast]).forEach(e => {
        if (e instanceof ng.BindingPipe && e.name === 'translate') {
          const key = evalExpr(e.exp, scope);
          if (typeof key === 'string' && key.trim()) tokens.push(key.trim());
        }
      });
    } else if (n instanceof ng.TmplAstElement) {
      walk(n.children);
    }
  });
  walk(nodes);
  return tokens.filter(t => !NOISE_KEY.test(t));
}

function multiCheckboxKey(el) {
  const checked = input(el, 'checked');
  const ast = checked?.value instanceof ng.ASTWithSource ? checked.value.ast : checked?.value;
  if (!(ast instanceof ng.Call) || !(ast.receiver instanceof ng.PropertyRead) || ast.receiver.name !== 'isSelected') return undefined;
  const first = ast.args[0];
  return first instanceof ng.LiteralPrimitive && typeof first.value === 'string' ? first.value : undefined;
}

function literalForOf(tpl) {
  const bound = (tpl.templateAttrs || []).find(a => a.name === 'ngForOf');
  const ast = bound?.value instanceof ng.ASTWithSource ? bound.value.ast : bound?.value;
  if (!(ast instanceof ng.LiteralArray)) return undefined;
  const values = ast.expressions.map(e => (e instanceof ng.LiteralPrimitive ? e.value : undefined));
  if (values.some(v => v === undefined)) return undefined;
  const variable = (tpl.variables || []).find(v => v.value === '$implicit');
  return variable ? { name: variable.name, values } : undefined;
}

function translateKeysOf(ast, out) {
  if (!ast) return;
  if (ast instanceof ng.ASTWithSource) return translateKeysOf(ast.ast, out);
  if (ast instanceof ng.Interpolation) return ast.expressions.forEach(e => translateKeysOf(e, out));
  if (ast instanceof ng.BindingPipe) {
    if (ast.name === 'translate' && ast.exp instanceof ng.LiteralPrimitive && typeof ast.exp.value === 'string') out.push(ast.exp.value.trim());
    return;
  }
  if (ast instanceof ng.Conditional) {
    translateKeysOf(ast.trueExp, out);
    return;
  }
}

function cleanText(value) {
  const text = (value || '').replace(/\s+/g, ' ').replace(/[:*]+\s*$/, '').trim();
  return /[\p{L}]/u.test(text) ? text : '';
}

function directTokens(node) {
  const tokens = [];
  for (const child of node.children || []) {
    if (child instanceof ng.TmplAstText) {
      const t = cleanText(child.value);
      if (t) tokens.push(t);
    } else if (child instanceof ng.TmplAstBoundText) {
      translateKeysOf(child.value, tokens);
    }
  }
  return tokens.filter(t => !NOISE_KEY.test(t));
}

function deepTokens(node, stopAtFields = true, includeButtons = false) {
  const tokens = [...directTokens(node)];
  for (const child of node.children || []) {
    if (child instanceof ng.TmplAstElement || child instanceof ng.TmplAstTemplate) {
      if (stopAtFields && child instanceof ng.TmplAstElement && isField(child)) continue;
      const childTag = child instanceof ng.TmplAstElement ? child.name.toLowerCase() : '';
      if (SKIP_TEXT_TAGS.has(childTag) && !(includeButtons && childTag === 'button')) continue;
      tokens.push(...deepTokens(child, stopAtFields, includeButtons));
    }
  }
  return tokens;
}

function attr(el, name) {
  const a = el.attributes.find(x => x.name.toLowerCase() === name.toLowerCase());
  return a ? a.value : undefined;
}

function input(el, name) {
  return el.inputs.find(x => x.name.toLowerCase() === name.toLowerCase());
}

function literalOf(boundAttr) {
  if (!boundAttr) return undefined;
  const ast = boundAttr.value instanceof ng.ASTWithSource ? boundAttr.value.ast : boundAttr.value;
  if (ast instanceof ng.LiteralPrimitive) return ast.value;
  return undefined;
}

function isField(el) {
  const tag = el.name.toLowerCase();
  const type = (attr(el, 'type') || '').toLowerCase();
  if (tag === 'input' && SKIP_INPUT_TYPES.has(type)) return false;
  return FIELD_TAGS.has(tag) || !!attr(el, 'formControlName') || !!input(el, 'formControlName') || !!input(el, 'ngModel');
}

function fieldKey(el) {
  const fcn = attr(el, 'formControlName') ?? literalOf(input(el, 'formControlName'));
  if (fcn) return String(fcn);
  const model = input(el, 'ngModel');
  if (model) {
    const source = (model.value.source || '').replace(/[?!]/g, '').trim();
    const segment = source.split('.').pop();
    if (segment && /^[A-Za-z_]\w*$/.test(segment)) return segment;
  }
  return attr(el, 'name') || undefined;
}

function classOf(el) {
  return ` ${(attr(el, 'class') || '').toLowerCase()} `;
}

function isTitleElement(el) {
  const cls = classOf(el);
  return cls.includes(' title ') || cls.includes(' titles ') || cls.includes(' card-header ') || cls.includes(' section-title ') || cls.includes(' section-bar ');
}

function templateForOf(tpl) {
  const bound = (tpl.templateAttrs || []).find(a => a.name === 'ngForOf');
  if (!bound) return undefined;
  const src = (bound.value?.source || '').trim();
  const m = src.match(/of\s+(?:this\.)?([A-Za-z_]\w*)/) || src.match(/^(?:this\.)?([A-Za-z_]\w*)/);
  return m ? m[1] : undefined;
}

function extractForm(htmlFile, constantRefs, localOptions = {}, jsonAliases = {}) {
  const html = fs.readFileSync(htmlFile, 'utf8');
  const parsed = ng.parseTemplate(html, htmlFile, { preserveWhitespaces: false });
  const fields = new Map();
  const state = { major: [], minor: [], label: [] };

  const ensure = (key) => {
    if (!fields.has(key)) {
      fields.set(key, {
        key,
        label: state.label.length ? state.label.slice() : state.minor.slice(),
        section: [...state.major, ...state.minor],
      });
    }
    return fields.get(key);
  };

  const addOption = (field, value, tokens) => {
    if (value === undefined || value === null || !tokens.length) return;
    field.options = field.options || {};
    const k = String(value);
    if (!field.options[k]) field.options[k] = tokens;
  };

  const collectSelectOptions = (field, el) => {
    const walkOptions = (nodes) => {
      for (const n of nodes) {
        if (n instanceof ng.TmplAstTemplate) {
          const ref = templateForOf(n);
          if (ref && constantRefs[ref]) field.optionsRef = constantRefs[ref];
          else if (ref && localOptions[ref] && localOptionsFor(localOptions[ref], optionKeyPrefix(n.children))) {
            field.options = { ...localOptionsFor(localOptions[ref], optionKeyPrefix(n.children)), ...(field.options || {}) };
          }
          else walkOptions(n.children);
        } else if (n instanceof ng.TmplAstElement) {
          if (n.name.toLowerCase() === 'option') {
            const value = attr(n, 'value') ?? literalOf(input(n, 'value')) ?? literalOf(input(n, 'ngValue'));
            const tokens = deepTokens(n, false);
            const symbol = n.children.filter(c => c instanceof ng.TmplAstText).map(c => c.value).join('').trim();
            addOption(field, value, tokens.length ? tokens : (/^[\s()✓✗✔✘]+$/.test(symbol) && symbol ? [symbol] : tokens));
          } else {
            walkOptions(n.children);
          }
        }
      }
    };
    walkOptions(el.children);
    const optionsInput = input(el, 'options') || input(el, 'data');
    if (optionsInput) {
      const ref = (optionsInput.value?.source || '').trim();
      if (constantRefs[ref]) field.optionsRef = constantRefs[ref];
      else if (localOptions[ref] && localOptionsFor(localOptions[ref])) field.options = { ...localOptionsFor(localOptions[ref]), ...(field.options || {}) };
    }
  };

  const visit = (nodes, ctx) => {
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      if (node instanceof ng.TmplAstTemplate) {
        const forItem = literalForOf(node);
        visit(node.children, forItem ? { ...ctx, forItem } : ctx);
        const ref = templateForOf(node);
        const radioKey = ref && localOptions[ref] ? radioKeyIn(node.children) : undefined;
        const radioOptions = radioKey && fields.has(radioKey) ? localOptionsFor(localOptions[ref], optionKeyPrefix(node.children)) : undefined;
        if (radioOptions) {
          const field = fields.get(radioKey);
          field.options = { ...radioOptions, ...(field.options || {}) };
        }
        continue;
      }
      if (!(node instanceof ng.TmplAstElement)) continue;

      const tag = node.name.toLowerCase();

      if (MAJOR_SECTION_TAGS.has(tag)) {
        const tokens = deepTokens(node, true, true);
        if (tokens.length) {
          state.major = tokens.slice(0, 1);
          state.minor = [];
          state.label = [];
        }
        continue;
      }

      if (isTitleElement(node) && !node.children.some(c => c instanceof ng.TmplAstElement && isField(c))) {
        const tokens = deepTokens(node);
        if (tokens.length) {
          state.minor = tokens.slice(0, 1);
          state.label = [];
          continue;
        }
      }

      if (isField(node)) {
        const type = (attr(node, 'type') || '').toLowerCase();
        const multiKey = type === 'checkbox' ? multiCheckboxKey(node) : undefined;
        if (multiKey) {
          const saved = state.label;
          if (!state.label.length) state.label = state.minor.slice();
          const field = ensure(multiKey);
          state.label = saved;
          field.options = field.options || {};
          const siblings = nodes.slice(i + 1).filter(n => n instanceof ng.TmplAstElement && !containsField(n));
          for (const value of ctx.forItem ? ctx.forItem.values : []) {
            addOption(field, value, scopedTokens(siblings, { [ctx.forItem.name]: value }));
          }
          siblings.forEach(n => ctx.consumed.add(n));
          continue;
        }

        const key = fieldKey(node);
        if (!key) continue;

        if (type === 'radio') {
          if (ctx.rowLabel && !state.label.length) state.label = ctx.rowLabel;
          const field = ensure(key);
          const value = attr(node, 'value') ?? literalOf(input(node, 'value'));
          let tokens = ctx.wrappingLabel ? directTokens(ctx.wrappingLabel) : followingTokens(nodes, i, ctx);
          if (!tokens.length && ctx.colHeader) tokens = ctx.colHeader;
          addOption(field, value, tokens);
          continue;
        }

        if (type === 'checkbox') {
          const ariaLabel = cleanText(attr(node, 'aria-label'));
          let tokens = ariaLabel ? [ariaLabel] : ctx.wrappingLabel ? directTokens(ctx.wrappingLabel) : followingTokens(nodes, i, ctx);
          if (!tokens.length && ctx.rowLabel) tokens = [...ctx.rowLabel, ...(ctx.colHeader || [])];
          const saved = state.label;
          if (tokens.length) state.label = tokens;
          const field = ensure(key);
          field.options = field.options || { true: ['NEDSS.COMMON.YES'], false: ['NEDSS.COMMON.NO'] };
          state.label = saved;
          continue;
        }

        const labelInput = input(node, 'label');
        const labelAttr = attr(node, 'label');
        const ownLabel = [];
        if (labelInput) translateKeysOf(labelInput.value, ownLabel);
        if (labelAttr && cleanText(labelAttr)) ownLabel.push(cleanText(labelAttr));
        if (!ownLabel.length && !state.label.length && !ctx.rowLabel) {
          const placeholderInput = input(node, 'placeholder');
          const placeholderAttr = attr(node, 'placeholder');
          if (placeholderInput) translateKeysOf(placeholderInput.value, ownLabel);
          else if (placeholderAttr && cleanText(placeholderAttr)) ownLabel.push(cleanText(placeholderAttr));
        }

        if (ctx.rowLabel && !state.label.length) state.label = [...ctx.rowLabel, ...(ctx.colHeader || [])];
        const saved = state.label;
        if (ownLabel.length) state.label = ownLabel;
        const field = ensure(key);
        state.label = saved;
        const nameAttr = attr(node, 'name');
        const modelSource = (input(node, 'ngModel')?.value?.source || '').trim();
        if (nameAttr && nameAttr !== key && /^[A-Za-z_]\w*$/.test(nameAttr) && /^[A-Za-z_]\w*$/.test(modelSource)) {
          field.aliases = [...new Set([...(field.aliases || []), nameAttr])];
        }
        if (tag === 'select' || tag === 'p-dropdown' || tag === 'p-multiselect' || tag === 'ng-multiselect-dropdown' || tag === 'mat-select') {
          collectSelectOptions(field, node);
        }
        continue;
      }

      if (ctx.consumed.has(node)) continue;

      const arrayName = attr(node, 'formArrayName') ?? literalOf(input(node, 'formArrayName'));
      if (arrayName && !fields.has(String(arrayName))) {
        const own = deepTokens(node).slice(0, 1);
        const saved = state.label;
        state.label = state.minor.length ? state.minor : (state.label.length ? state.label : own);
        ensure(String(arrayName)).array = true;
        state.label = saved;
      }

      if (tag === 'table') {
        visitTable(node, ctx);
        continue;
      }

      if (!SKIP_TEXT_TAGS.has(tag)) {
        const own = directTokens(node);
        const wrapsChoice = node.children.some(c => c instanceof ng.TmplAstElement && ['radio', 'checkbox'].includes((attr(c, 'type') || '').toLowerCase()));
        if (own.length && !(tag === 'label' && wrapsChoice)) state.label = own;
      }

      visit(node.children, { ...ctx, wrappingLabel: tag === 'label' ? node : ctx.wrappingLabel });
    }
  };

  const visitTable = (table, ctx) => {
    const findArrayName = (nodes) => {
      for (const n of nodes) {
        if (!(n instanceof ng.TmplAstElement || n instanceof ng.TmplAstTemplate)) continue;
        if (n instanceof ng.TmplAstElement) {
          const name = attr(n, 'formArrayName') ?? literalOf(input(n, 'formArrayName'));
          if (name) return String(name);
        }
        const nested = findArrayName(n.children || []);
        if (nested) return nested;
      }
      return undefined;
    };
    const tableArray = findArrayName(table.children);
    if (tableArray && !fields.has(tableArray)) {
      const saved = state.label;
      state.label = state.minor.length ? state.minor : state.label;
      ensure(tableArray).array = true;
      state.label = saved;
    }
    const rows = [];
    const theadRows = new Set();
    const collectRows = (nodes, inThead) => {
      for (const n of nodes) {
        if (n instanceof ng.TmplAstTemplate) collectRows(n.children, inThead);
        else if (n instanceof ng.TmplAstElement) {
          if (n.name.toLowerCase() === 'tr') {
            rows.push(n);
            if (inThead) theadRows.add(n);
          }
          else collectRows(n.children, inThead || n.name.toLowerCase() === 'thead');
        }
      }
    };
    collectRows(table.children, false);
    const cellsOf = (tr) => {
      const cells = [];
      const walk = (nodes) => nodes.forEach(n => {
        if (n instanceof ng.TmplAstTemplate) {
          const strings = localOptions[templateForOf(n)]?.strings;
          const forVar = (n.variables || []).find(v => v.value === '$implicit')?.name;
          const td = n.children.find(c => c instanceof ng.TmplAstElement && ['td', 'th'].includes(c.name.toLowerCase()));
          if (strings && forVar && td && containsField(td)) {
            strings.forEach(s => cells.push(Object.assign(Object.create(td), { forVar, forValue: s })));
          } else {
            walk(n.children);
          }
        }
        else if (n instanceof ng.TmplAstElement && ['td', 'th'].includes(n.name.toLowerCase())) cells.push(n);
      });
      walk(tr.children);
      return cells;
    };
    const span = (cell, name) => Math.max(1, parseInt(attr(cell, name) || '1', 10) || 1);

    let headerGrid = [];
    let occupied = [];
    let inHeader = false;
    let headerRow = 0;
    for (const tr of rows) {
      const cells = cellsOf(tr);
      const hasField = cells.some(c => containsField(c));
      if (!hasField) {
        if (theadRows.size && !theadRows.has(tr)) continue;
        if (!inHeader) { headerGrid = []; occupied = []; headerRow = 0; inHeader = true; }
        const rowIdx = headerRow++;
        occupied[rowIdx] = occupied[rowIdx] || [];
        let col = 0;
        for (const cell of cells) {
          while (occupied[rowIdx][col]) col++;
          const tokens = deepTokens(cell);
          const cs = span(cell, 'colspan'), rs = span(cell, 'rowspan');
          for (let r = 0; r < rs; r++) {
            occupied[rowIdx + r] = occupied[rowIdx + r] || [];
            for (let c = 0; c < cs; c++) {
              occupied[rowIdx + r][col + c] = true;
              headerGrid[col + c] = headerGrid[col + c] || [];
              if (r === 0) headerGrid[col + c].push(...tokens);
            }
          }
          col += cs;
        }
        continue;
      }
      inHeader = false;
      const rowLabel = deepTokens(cells[0]);
      let col = 0;
      cells.forEach((cell, idx) => {
        const cs = span(cell, 'colspan');
        if (cell.forVar) {
          const colHeader = [...new Set(headerGrid[col] || [])];
          const indexed = new RegExp(`\\[\\s*${cell.forVar}\\s*\\]\\s*$`);
          const bindIndexed = (nodes) => nodes.forEach(n => {
            if (n instanceof ng.TmplAstElement) {
              if (isField(n) && indexed.test((input(n, 'ngModel')?.value?.source || '').trim())) {
                const saved = state.label;
                state.label = colHeader;
                const field = ensure(cell.forValue);
                state.label = saved;
                if (n.name.toLowerCase() === 'select') collectSelectOptions(field, n);
              } else {
                bindIndexed(n.children);
              }
            } else if (n instanceof ng.TmplAstTemplate) bindIndexed(n.children);
          });
          bindIndexed(cell.children);
        } else if (containsField(cell)) {
          const colHeader = [...new Set(headerGrid[col] || [])];
          state.label = [];
          visit(cell.children, { ...ctx, rowLabel: idx === 0 ? [] : rowLabel, colHeader });
        }
        col += cs;
      });
    }
  };

  const followingTokens = (nodes, i, ctx) => {
    const tokens = [];
    for (let j = i + 1; j < nodes.length; j++) {
      const n = nodes[j];
      if (n instanceof ng.TmplAstText) {
        const t = cleanText(n.value);
        if (t) tokens.push(t);
      } else if (n instanceof ng.TmplAstBoundText) {
        translateKeysOf(n.value, tokens);
      } else if (n instanceof ng.TmplAstElement) {
        if (containsField(n)) break;
        if (['label', 'span'].includes(n.name.toLowerCase())) {
          tokens.push(...deepTokens(n));
          ctx.consumed.add(n);
          break;
        }
        if (tokens.length) break;
      }
    }
    return tokens.filter(t => !NOISE_KEY.test(t));
  };

  const containsField = (node) => {
    if (node instanceof ng.TmplAstElement && isField(node)) return true;
    return (node.children || []).some(c => (c instanceof ng.TmplAstElement || c instanceof ng.TmplAstTemplate) && containsField(c));
  };

  visit(parsed.nodes, { consumed: new Set(), wrappingLabel: undefined, rowLabel: undefined, colHeader: undefined, forItem: undefined });
  for (const [target, names] of Object.entries(jsonAliases)) {
    const field = fields.get(target);
    if (field) field.aliases = [...new Set([...(field.aliases || []), ...names])];
  }
  return [...fields.values()];
}

function main() {
  const routers = readRouterMap();
  const folders = [...new Set(Object.values(routers))].sort();
  const forms = {};
  for (const folder of folders) {
    const dir = path.join(formsDir, folder);
    const html = fs.readdirSync(dir).find(f => f.endsWith('.component.html'));
    const ts = fs.readdirSync(dir).find(f => f.endsWith('.component.ts'));
    if (!html) continue;
    const tsPath = ts ? path.join(dir, ts) : '';
    forms[folder] = extractForm(path.join(dir, html), tsPath ? readConstantRefs(tsPath) : {}, readLocalOptions(tsPath), readJsonAliases(tsPath));
  }
  const menLabDir = path.join(root, 'src/app/features/lab/components/add-lab-test/meningitis-checks-form');
  const menLabTs = path.join(menLabDir, 'meningitis-checks-form.component.ts');
  forms[MENINGITIS_LAB_FORM_KEY] = extractForm(path.join(menLabDir, 'meningitis-checks-form.component.html'), readConstantRefs(menLabTs), readLocalOptions(menLabTs), readJsonAliases(menLabTs));

  const routerToForm = Object.fromEntries(Object.entries(routers).sort(([a], [b]) => a.localeCompare(b)));
  const out = [
    '/* Generated by scripts/generate-investigation-form-fields.mjs - do not edit by hand. */',
    "import { InvestigationFormField } from './investigation-form-field.model';",
    '',
    `export const INVESTIGATION_FORM_BY_ROUTER: Record<string, string> = ${JSON.stringify(routerToForm, null, 2)};`,
    '',
    `export const INVESTIGATION_FORM_FIELDS: Record<string, InvestigationFormField[]> = ${JSON.stringify(forms, null, 2)};`,
    '',
  ].join('\n');
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, out, 'utf8');
  const summary = Object.entries(forms).map(([k, v]) => `${k}: ${v.length} fields, ${v.filter(f => !f.label.length).length} unlabeled`).join('\n');
  console.log(summary);
}

main();
