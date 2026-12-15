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
export function limits(i: number, files: File[]) {
  if (files.length > [5, 3, 1][i])
    return [
      "한 번에 5개까지 첨부할 수 있어요.",
      "하루에 3개까지 첨부할 수 있어요.",
      "한 번에 1개만 첨부할 수 있어요.",
    ][i];
  for (const f of files) {
    const e = ext(f);
    if (!formats[i].includes(e)) return `${f.name} 형식을 지원하지 않아요.`;
    if (!f.size) return `${f.name} 파일이 비어 있어요.`;
    const image = ["jpg", "jpeg", "png", "webp"].includes(e);
    if (i === 2 && f.size > (image ? 1e7 : 5e6))
      return image ? "이미지는 10 MB까지 가능해요." : "문서는 5 MB까지 가능해요.";
    if (i === 1 && f.size > (image ? 20 : 50) * 1048576)
      return image ? "이미지는 20 MiB까지 가능해요." : "문서는 50 MiB까지 가능해요.";
  }
  if (i === 0 && files.reduce((s, f) => s + f.size, 0) >= 100 * 1048576)
    return "첨부 합계가 100 MiB 미만이어야 해요.";
  return "";
}
export function validation(files: File[], enabled: boolean[], names: string[]) {
  const errors = enabled.flatMap((on, i) => {
    const reason = on && limits(i, files);
    return reason ? [`${names[i]}: ${reason}`] : [];
  });
  if (files.reduce((s, f) => s + f.size, 0) > 24 * 1048576)
    errors.push("모두다아이는 한 번에 총 24 MiB까지 전송해요.");
  return errors;
}
export function pack(files: File[]): Promise<Upload[]> {
  return Promise.all(
    files.map(
      (file) =>
        new Promise<Upload>((resolve, reject) => {
          const reader = new FileReader();
          reader.onerror = reader.onabort = () => reject(Error("파일을 읽지 못했어요."));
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
