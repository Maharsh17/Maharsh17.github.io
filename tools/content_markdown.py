"""The portfolio's documented Markdown subset and flat front matter."""
import html
import json
import re
from pathlib import Path
from urllib.parse import urlsplit


class ContentError(ValueError):
    pass


def parse(path):
    path = Path(path)
    text = path.read_text(encoding='utf-8')
    lines = text.splitlines()
    if not lines or lines[0] != '---':
        raise ContentError(f'{path}: start with a --- front matter block')
    try:
        end = lines.index('---', 1)
    except ValueError as exc:
        raise ContentError(f'{path}: close front matter with ---') from exc
    meta = {}
    for number, line in enumerate(lines[1:end], 2):
        if not line.strip() or line.lstrip().startswith('#'):
            continue
        key, separator, value = line.partition(':')
        key, value = key.strip(), value.strip()
        if not separator or not re.fullmatch(r'[a-z][a-z0-9_]*', key):
            raise ContentError(f'{path}:{number}: expected key: value')
        if key in meta:
            raise ContentError(f'{path}:{number}: duplicate field {key}')
        if value.startswith('"'):
            try:
                value = json.loads(value)
            except json.JSONDecodeError as exc:
                raise ContentError(f'{path}:{number}: invalid quoted value') from exc
            if not isinstance(value, str):
                raise ContentError(f'{path}:{number}: expected a text value')
        elif value.startswith("'") and value.endswith("'"):
            value = value[1:-1].replace("''", "'")
        elif value in ('true', 'false'):
            value = value == 'true'
        meta[key] = value
    return meta, '\n'.join(lines[end + 1:]).strip()


def safe_url(value, image=False):
    value = html.unescape(value).strip()
    if not value or re.search(r'[\x00-\x20\\]', value) or value.startswith('//'):
        raise ContentError('Use a normal relative URL or an https:// link')
    scheme = urlsplit(value).scheme.lower()
    allowed = ('http', 'https') if image else ('http', 'https', 'mailto')
    if scheme and scheme not in allowed:
        raise ContentError('Unsupported link scheme')
    return html.escape(value, quote=True)


INLINE = re.compile(r'`([^`\n]+)`|(!?)\[([^\]\n]*)\]\(([^\s)]+)\)|\*\*([^*]+)\*\*|(?<!\*)\*([^*]+)\*(?!\*)')


def inline(text):
    out, previous = [], 0
    for match in INLINE.finditer(text):
        out.append(html.escape(text[previous:match.start()]))
        code, image, label, url, strong, emphasis = match.groups()
        if code is not None:
            out.append('<code>' + html.escape(code) + '</code>')
        elif url is not None:
            href = safe_url(url, image=bool(image))
            if image:
                out.append(f'<img src="{href}" alt="{html.escape(label, quote=True)}" loading="lazy">')
            else:
                out.append(f'<a href="{href}">{inline(label)}</a>')
        elif strong is not None:
            out.append('<strong>' + inline(strong) + '</strong>')
        else:
            out.append('<em>' + inline(emphasis) + '</em>')
        previous = match.end()
    out.append(html.escape(text[previous:]))
    return ''.join(out)


BLOCK = re.compile(r'^(#{1,6}\s|[-*]\s|\d+\.\s|>\s|```|---$|\*\*\*$|___$)')


def md_to_html(markdown, heading_shift=0):
    lines, out, i = markdown.splitlines(), [], 0
    while i < len(lines):
        stripped = lines[i].strip()
        if not stripped:
            i += 1
        elif stripped.startswith('```'):
            language = stripped[3:].strip()
            if language and not re.fullmatch(r'[A-Za-z0-9_+-]+', language):
                raise ContentError('Use a single language name after a code fence')
            i += 1
            code = []
            while i < len(lines) and not lines[i].strip().startswith('```'):
                code.append(lines[i])
                i += 1
            if i == len(lines):
                raise ContentError('Close the code block with ```')
            attribute = f' class="language-{language}"' if language else ''
            out.append(f'<pre><code{attribute}>' + html.escape('\n'.join(code)) + '</code></pre>')
            i += 1
        elif stripped in ('---', '***', '___'):
            out.append('<hr>')
            i += 1
        elif match := re.match(r'^(#{1,6})\s+(.*)$', stripped):
            level = max(2, min(6, len(match[1]) + heading_shift))
            out.append(f'<h{level}>{inline(match[2])}</h{level}>')
            i += 1
        elif stripped.startswith('> '):
            quote = []
            while i < len(lines) and lines[i].strip().startswith('> '):
                quote.append(lines[i].strip()[2:])
                i += 1
            out.append('<blockquote><p>' + inline(' '.join(quote)) + '</p></blockquote>')
        elif re.match(r'^([-*]\s+|\d+\.\s+)', stripped):
            ordered = bool(re.match(r'^\d+\.\s+', stripped))
            tag = 'ol' if ordered else 'ul'
            pattern = r'^\d+\.\s+' if ordered else r'^[-*]\s+'
            items = []
            while i < len(lines) and re.match(pattern, lines[i].strip()):
                items.append('<li>' + inline(re.sub(pattern, '', lines[i].strip())) + '</li>')
                i += 1
            out.append(f'<{tag}>' + ''.join(items) + f'</{tag}>')
        else:
            paragraph = []
            while i < len(lines) and lines[i].strip() and not BLOCK.match(lines[i].strip()):
                paragraph.append(lines[i].strip())
                i += 1
            out.append('<p>' + inline(' '.join(paragraph)) + '</p>')
    return '\n'.join(out)
