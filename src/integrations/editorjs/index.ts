import { Parser } from 'htmlparser2';
import type { Tagged } from 'type-fest';
import type { portableText } from '~/sanity';

export type EditorJSDoc = Tagged<{ blocks: Array<{ type: string; data: unknown }> }, 'EditorJS'>;

// not importing directly because I think we will do something different with that type soon.
type PortableText = Exclude<Parameters<typeof portableText.toHTML>[0], unknown[]> & {};

interface Span {
  _key: string;
  _type: 'span';
  text: string;
  marks: string[];
}
interface LinkDef {
  _key: string;
  _type: 'link';
  href: string;
  [other: string]: unknown;
}
interface Block {
  _key: string;
  _type: 'block';
  style: string;
  listItem?: 'bullet' | 'number';
  level?: number;
  children: Span[];
  markDefs: LinkDef[];
}

/**
 * Converts an Editor.js document to Portable Text.
 *
 * Handles the paragraph, header & list blocks with their inline bold, italic,
 * link & line break markup. Other block types are skipped.
 * Input that isn't an Editor.js document yields no blocks.
 */
export const toPortableText = (doc: EditorJSDoc | null | undefined): PortableText[] => {
  const blocks = (doc as { blocks?: unknown } | null | undefined)?.blocks;
  if (!Array.isArray(blocks)) {
    return [];
  }
  const out: Block[] = [];
  const next = (style: string, html: unknown, list?: Pick<Block, 'listItem' | 'level'>) => {
    const _key = `b${out.length}`;
    out.push({ _key, _type: 'block', style, ...list, ...parseInline(html, _key) });
  };
  for (const block of blocks as Array<EditorJsBlock | null>) {
    const data = block?.data ?? {};
    switch (block?.type) {
      case 'paragraph':
        next('normal', data.text);
        break;
      case 'header':
        next(`h${String(data.level)}`, data.text);
        break;
      case 'list': {
        const listItem = data.style === 'ordered' ? 'number' : 'bullet';
        // List v1 items are HTML strings; v2 items are { content, items } and can nest.
        const addItems = (items: unknown, level: number) => {
          for (const item of Array.isArray(items) ? (items as unknown[]) : []) {
            const nested = typeof item === 'object' && item ? (item as ListItemV2) : undefined;
            next('normal', nested ? nested.content : item, { listItem, level });
            if (nested) addItems(nested.items, level + 1);
          }
        };
        addItems(data.items, 1);
        break;
      }
      default:
        console.error(`Missing converter for type "${String(block?.type)}"`);
    }
  }
  return out as PortableText[];
};

interface EditorJsBlock {
  type?: unknown;
  data?: { text?: unknown; level?: unknown; style?: unknown; items?: unknown };
}
interface ListItemV2 {
  content?: unknown;
  items?: unknown;
}

const decorators: Record<string, string> = { b: 'strong', strong: 'strong', i: 'em', em: 'em' };

/** Parses Editor.js inline HTML into Portable Text spans & link definitions. */
const parseInline = (html: unknown, blockKey: string): Pick<Block, 'children' | 'markDefs'> => {
  const children: Span[] = [];
  const markDefs: LinkDef[] = [];
  // The mark each open element applies (or null), outermost first.
  const open: Array<string | null> = [];
  // Consecutive text callbacks belong to the same text node until a tag interrupts.
  let continueSpan = false;

  const addText = (text: string) => {
    const last = children.at(-1);
    if (continueSpan && last) {
      last.text += text;
      return;
    }
    const marks = open.filter((mark): mark is string => mark != null).reverse();
    children.push({ _key: `${blockKey}s${children.length}`, _type: 'span', text, marks });
    continueSpan = true;
  };

  const parser = new Parser(
    {
      onopentag(name, attrs) {
        continueSpan = false;
        let mark = decorators[name] ?? null;
        if (name === 'a') {
          mark = `${blockKey}l${markDefs.length}`;
          markDefs.push({ _key: mark, _type: 'link', href: attrs.href ?? '' });
        }
        open.push(mark);
        if (name === 'br') {
          addText('\n');
          continueSpan = false;
        }
      },
      ontext: addText,
      onclosetag() {
        continueSpan = false;
        open.pop();
      },
    },
    { decodeEntities: true },
  );
  parser.write(typeof html === 'string' ? html : '');
  parser.end();
  return { children, markDefs };
};
