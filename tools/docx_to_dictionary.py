"""Convert rows.jsonl (table rows from TOEIC_Dictionary.docx) into Wordcraft dictionary.json.
Usage: python3 -I convert.py rows.jsonl old_dictionary.json out.json
"""
import sys, json, re, hashlib

rows_path, old_path, out_path = sys.argv[1:4]
rows = [json.loads(l) for l in open(rows_path, encoding='utf-8')]
old = json.load(open(old_path, encoding='utf-8'))
old_ids = {w['term']: w['id'] for w in old}

NUM = re.compile(r'^\s*(\d+)\.\s*$')
errors = []

def text(p):
    return ''.join(t for t, b, i in p).strip()

def split_numbered(paras):
    """Group paragraphs into blocks, each starting at a paragraph whose first run is 'N.  '."""
    blocks = []
    for p in paras:
        if p and NUM.match(p[0][0]):
            blocks.append([p])
        elif blocks:
            blocks[-1].append(p)
        else:
            blocks.append([p])
    return blocks

def parse_header(p, numbered):
    runs = list(p)
    if numbered:
        runs = runs[1:]  # drop "N.  "
    label = pos = ''
    # (label) bold-italic
    if runs and runs[0][1] and runs[0][2]:
        label = runs[0][0].strip()
        runs = runs[1:]
    # pos italic, not bold
    if numbered and runs and runs[0][2] and not runs[0][1]:
        pos = runs[0][0].strip()
        runs = runs[1:]
    definition = ''.join(t for t, b, i in runs).strip()
    label = re.sub(r'^\((.*)\)$', r'\1', label).strip()
    return label, pos, definition

def parse_sense(block, numbered):
    label, pos, definition = parse_header(block[0], numbered)
    zh = text(block[1]) if len(block) > 1 else ''
    syn = []
    for p in block[2:]:
        t = text(p)
        if t.startswith('Syn:'):
            syn = [s.strip() for s in t[4:].split(',') if s.strip()]
        elif t:
            errors.append(('extra def para', t))
    return label, pos, definition, zh, syn

def parse_examples(paras, numbered):
    if numbered:
        out = []
        for b in split_numbered(paras):
            en = ''.join(t for t, _, _ in b[0][1:]).strip()
            zh = text(b[1]) if len(b) > 1 else ''
            out.append((en, zh))
        return out
    return [(text(paras[0]) if paras else '', text(paras[1]) if len(paras) > 1 else '')]

def split_pron(raw, n):
    parts = re.findall(r'(\d+)\.\s*(\[[^\]]*\])', raw)
    if parts:
        m = {int(k): v for k, v in parts}
        return [m.get(i + 1, parts[0][1]) for i in range(n)]
    return [raw] * n

words, seen_ids, seen_terms = [], set(), set()
reused = 0
for idx, row in enumerate(rows[1:], 1):  # row 0 is the header
    term_cell, def_cell, ex_cell = row
    term = text(term_cell[0])
    raw_pron = text(term_cell[1]) if len(term_cell) > 1 else ''
    numbered = bool(def_cell and def_cell[0] and NUM.match(def_cell[0][0][0]))
    if numbered:
        blocks = split_numbered(def_cell)
    else:
        blocks = [def_cell]
    examples = parse_examples(ex_cell, numbered)
    if len(examples) != len(blocks):
        errors.append((term, f'{len(blocks)} senses vs {len(examples)} examples'))
    prons = split_pron(raw_pron, len(blocks))
    single_pos = text(term_cell[2]) if len(term_cell) > 2 else ''
    senses = []
    for i, b in enumerate(blocks):
        label, pos, definition, zh, syn = parse_sense(b, numbered)
        if not numbered:
            pos = single_pos
        en, exzh = examples[i] if i < len(examples) else ('', '')
        senses.append({
            'id': i + 1, 'pronunciation': prons[i], 'label': label, 'partOfSpeech': pos,
            'definitionEN': definition, 'meaningZH': zh, 'synonyms': syn,
            'exampleEN': en, 'exampleZH': exzh,
        })
    if term in seen_terms:
        errors.append((term, 'duplicate term'))
    seen_terms.add(term)
    wid = old_ids.get(term)
    if wid:
        reused += 1
    else:
        wid = hashlib.sha1(('wordcraft:' + term).encode('utf-8')).hexdigest()[:20]
    if wid in seen_ids:
        errors.append((term, 'id collision'))
    seen_ids.add(wid)
    words.append({'id': wid, 'term': term, 'pronunciation': raw_pron, 'senses': senses})

def write_dictionary(words, path):
    # One word per line so git diffs of a rebuild show exactly which entries changed.
    with open(path, 'w', encoding='utf-8') as f:
        f.write('[\n')
        f.write(',\n'.join(json.dumps(w, ensure_ascii=False, separators=(',', ':')) for w in words))
        f.write('\n]\n')

write_dictionary(words, out_path)
print(f'words={len(words)} senses={sum(len(w["senses"]) for w in words)} reused_ids={reused} errors={len(errors)}')
for e in errors[:40]:
    print('  ', e)
