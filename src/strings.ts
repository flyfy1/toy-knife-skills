// Knife Skills: this toy's own interface text in five languages (toy-specific, not a shared file).
// The text every toy shares (names for the More menu, Share, About) lives in i18n.ts.

const en = {
  name_chop: "Knife Skills",
  hint_chop: "Slide to move the knife, tap to chop",
  chop_count: "No. {v} · {n} slices",
}

const zhCN: typeof en = {
  name_chop: "刀工",
  hint_chop: "左右滑动挪刀，点一下切",
  chop_count: "第 {v} 根 · {n} 片",
}

const es: typeof en = {
  name_chop: "Buen cuchillo",
  hint_chop: "Desliza para mover el cuchillo, toca para cortar",
  chop_count: "N.º {v} · {n} rodajas",
}

const fr: typeof en = {
  name_chop: "Coup de couteau",
  hint_chop: "Glisse pour déplacer le couteau, touche pour couper",
  chop_count: "N° {v} · {n} tranches",
}

const ja: typeof en = {
  name_chop: "包丁さばき",
  hint_chop: "スライドで包丁を動かし、タップで切る",
  chop_count: "{v} 本目 · {n} 枚",
}

export default { en, 'zh-CN': zhCN, es, fr, ja }
