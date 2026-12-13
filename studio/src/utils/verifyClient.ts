import type { RefPicture } from '../types';

const CJK = /[㐀-鿿]/;
const stripDialogue = (t: string) => t.replace(/<d>[\s\S]*?<\/d>/g, '');

const MEDIA =
  /\b(monitors?|CCTV|security (?:feed|camera|screen)|camera feed|footage|photo(?:graph)?s?|portrait|picture frame|reflections?|reflected|TV|television|tablet|phone screen|in the distance|far end|distant)\b/i;
const PERSON = /\b(figures?|silhouettes?|person|someone|somebody|stranger|man|woman|girl|boy|faces?)\b/i;
const NEG = /\b(no|without|outside|never|not|nobody|none|free of|conceals?|hides?)\b/i;

export function anonymousPeopleClient(text: string): string[] {
  return stripDialogue(text)
    .split(/(?<=[.!?])\s+/)
    .filter((s) => {
      if (NEG.test(s)) return false;
      if (
        /\b(blurred|indistinct|faceless|unrecogni[sz]able|anonymous|shadowy|unidentified|featureless)\b/i.test(s) &&
        PERSON.test(s)
      ) {
        return true;
      }
      const i = s.search(MEDIA);
      if (i < 0 || /\b(his|her|their|its)\s+$/i.test(s.slice(0, i))) return false;
      const rest = s.slice(i);
      return PERSON.test(rest) && !/<Subject \d+>/.test(rest);
    });
}

export function checkPicturesClient(text: string, refs: RefPicture[]): string[] {
  const errs: string[] = [];
  const cited = new Set([...text.matchAll(/<Picture (\d+)>/g)].map((m) => +m[1]));
  if (!cited.size) return errs;

  for (const n of cited) {
    if (n > refs.length) {
      errs.push(`<Picture ${n}> 被提示词引用，但当前仅上传 ${refs.length} 张参考图`);
    }
  }
  for (const r of refs) {
    if (!cited.has(r.n)) {
      errs.push(`参考图 <Picture ${r.n}> (${r.name} ${r.kind}) 已上传但在提示词中从未引用`);
    }
  }

  const kindMap: Record<string, string> = {
    'front face': 'face',
    'full body': 'full',
    'the location': 'location',
  };
  for (const m of text.matchAll(/defined by (.*)$/gm)) {
    for (const p of m[1].matchAll(/<Picture (\d+)> \((front face|full body|the location)\)/g)) {
      const r = refs[+p[1] - 1];
      if (
        r &&
        r.kind !== 'image' &&
        r.kind !== kindMap[p[2]] &&
        !(r.kind === 'full' && p[2] === 'the location')
      ) {
        errs.push(
          `<Picture ${p[1]}> 在提示词中标注为 "${p[2]}"，但实际上传位是 ${r.name} (${r.kind})`,
        );
      }
    }
  }
  return errs;
}

export function verifySegmentPromptClient(
  promptText: string,
  refs: RefPicture[],
  englishPrompt = true,
): string[] {
  const errors: string[] = [];
  if (!promptText.trim()) errors.push('提示词为空 (prompt is empty)');
  if (englishPrompt && CJK.test(stripDialogue(promptText))) {
    errors.push('台词 <d>…</d> 之外出现中文字符 (CJK outside dialogue block)');
  }
  if (/<d>\s*<\/d>|:\s*<\/d>/.test(promptText)) {
    errors.push('存在空台词块 (<d></d>)');
  }
  for (const e of checkPicturesClient(promptText, refs)) errors.push(e);
  for (const x of anonymousPeopleClient(promptText)) {
    errors.push(
      `屏幕/倒影/远处出现未绑定 <Subject N> 的无名人影："${x.trim().slice(0, 120)}"`,
    );
  }
  for (const r of refs) {
    if (!r.exists) {
      errors.push(`缺失参考图 <Picture ${r.n}> ${r.name} (${r.kind}) → ${r.relPath}`);
    }
  }
  return errors;
}
