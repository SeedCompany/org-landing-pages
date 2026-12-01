import { describe, expect, it, vi } from 'vitest';
import { toHTML } from '../sanity/portableText';
import { type EditorJSDoc, toPortableText } from './index';
// Output of the editorjs-to-portabletext@0.0.4 package this replaced, captured before removing it.
import legacy from './legacy-converter.fixtures.json';

interface TestBlock {
  _key: string;
  level?: number;
  children: Array<{ _key: string; text: string; marks: string[] }>;
  markDefs: Array<{ _key: string; _type: string; href?: string }>;
}
const doc = (blocks: unknown[]) => ({ blocks }) as unknown as EditorJSDoc;
const convert = (blocks: unknown[]) => toPortableText(doc(blocks)) as unknown as TestBlock[];
const paragraph = (text: string) => convert([{ type: 'paragraph', data: { text } }])[0]!;
const withoutKeys = (value: unknown): unknown =>
  JSON.parse(JSON.stringify(value, (k, v: unknown) => (k === '_key' ? undefined : v)));

describe('toPortableText', () => {
  describe('matches the previous converter', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    it.each(Object.entries(legacy))('%s', (_, { blocks, expected }) => {
      expect(withoutKeys(convert(blocks))).toEqual(expected);
    });
  });

  it('converts links to link mark definitions', () => {
    const block = paragraph('see <a href="https://example.org/?a=1&amp;b=2"><b>this</b></a> page');
    const link = block.markDefs[0]!;
    expect(link).toMatchObject({ _type: 'link', href: 'https://example.org/?a=1&b=2' });
    expect(withoutKeys(block.children)).toEqual([
      { _type: 'span', text: 'see ', marks: [] },
      { _type: 'span', text: 'this', marks: ['strong', link._key] },
      { _type: 'span', text: ' page', marks: [] },
    ]);
  });

  it('keeps line breaks', () => {
    const block = paragraph('line one<br>line two');
    expect(block.children.map((s) => s.text).join('')).toBe('line one\nline two');
  });

  it('treats <strong>/<em> like <b>/<i>', () => {
    const block = paragraph('<strong>s</strong><em>e</em>');
    expect(block.children.map((s) => s.marks)).toEqual([['strong'], ['em']]);
  });

  it('nests v2 list items', () => {
    const blocks = convert([
      {
        type: 'list',
        data: {
          style: 'unordered',
          items: [
            { content: 'a', items: [{ content: 'a.1', items: [] }] },
            { content: 'b', items: [] },
          ],
        },
      },
    ]);
    expect(blocks.map((b) => b.level)).toEqual([1, 2, 1]);
  });

  it('gives unique keys within the document', () => {
    const blocks = convert([
      { type: 'paragraph', data: { text: '<a href="/x">x</a> and <a href="/y">y</a>' } },
      { type: 'paragraph', data: { text: '<a href="/z">z</a>' } },
    ]);
    const keys = blocks.flatMap((b) => [
      b._key,
      ...b.children.map((c) => c._key),
      ...b.markDefs.map((d) => d._key),
    ]);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('renders to HTML the way the GTL pages use it', () => {
    const html = toHTML(
      toPortableText(
        doc([
          { type: 'header', data: { level: 2, text: 'About' } },
          {
            type: 'paragraph',
            data: {
              text: 'A <b>bold</b><br>see <a href="https://example.org">this</a> &amp; more',
            },
          },
          { type: 'list', data: { style: 'unordered', items: ['one', 'two'] } },
        ]),
      ),
    );
    expect(html).toContain('<h2>About</h2>');
    expect(html).toContain(
      '<strong>bold</strong><br/>see <a href="https://example.org" target="_blank">this</a> &amp; more',
    );
    expect(html).toContain('<li>one</li><li>two</li>');
  });

  it.each([null, undefined, {}, { type: 'doc', content: [] }])(
    'returns nothing for non Editor.js input %j',
    (input) => {
      expect(toPortableText(input as EditorJSDoc)).toEqual([]);
    },
  );
});
