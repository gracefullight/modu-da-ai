import { type Messages, messages } from "@/i18n";

export type Upload = { name: string; type: string; data: string };
const common = "jpg jpeg png pdf docx hwp hwpx";
const formats = [
  `${common} doc ppt pptx xls xlsx csv tsv webp bmp tif tiff`,
  `${common} doc`,
  `${common} webp pptx xlsx xls txt md`,
].map((x) => x.split(" "));
const ext = (file: File) =>
  file.name.includes(".") ? (file.name.split(".").at(-1)?.toLowerCase() ?? "") : "";
export function acceptFor(enabled: boolean[]) {
  const all = [...new Set(formats.flat())];
  return all
    .filter((e) => enabled.every((on, i) => !on || formats[i].includes(e)))
    .map((e) => `.${e}`)
    .join(",");
}
export function limits(i: number, files: File[], t: Messages = messages.ko) {
  const m = t.files;
  if (files.length > [5, 3, 1][i]) return [m.max5, m.perDay3, m.one][i];
  for (const f of files) {
    const e = ext(f);
    if (!formats[i].includes(e)) return m.unsupported(f.name);
    if (!f.size) return m.empty(f.name);
    const image = ["jpg", "jpeg", "png", "webp"].includes(e);
    if (i === 2 && f.size > (image ? 1e7 : 5e6)) return image ? m.image10 : m.doc5;
    if (i === 1 && f.size > (image ? 20 : 50) * 1048576) return image ? m.image20 : m.doc50;
  }
  if (i === 0 && files.reduce((s, f) => s + f.size, 0) >= 100 * 1048576) return m.total100;
  return "";
}
export function validation(
  files: File[],
  enabled: boolean[],
  names: string[],
  t: Messages = messages.ko,
) {
  const errors = enabled.flatMap((on, i) => {
    const reason = on && limits(i, files, t);
    return reason ? [`${names[i]}: ${reason}`] : [];
  });
  if (files.reduce((s, f) => s + f.size, 0) > 24 * 1048576) errors.push(t.files.total24);
  return errors;
}
export function pack(files: File[]): Promise<Upload[]> {
  return Promise.all(
    files.map(
      (file) =>
        new Promise<Upload>((resolve, reject) => {
          const reader = new FileReader();
          reader.onerror = reader.onabort = () => reject(Error(`Could not read ${file.name}`));
          reader.onload = () =>
            resolve({
              name: file.name,
              type: file.type,
              data: String(reader.result).split(",")[1],
            });
          reader.readAsDataURL(file);
        }),
    ),
  );
}
