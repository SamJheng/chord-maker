/**
 * ChordPro 解析結果 — 前後端共享
 */

/** 單一和弦指法定義（來自 ChordPro {define} 指令或內建字典） */
export interface ChordDefinition {
  /** 和弦名稱，例如 "E", "C#m" */
  name: string;
  /** 起始品格（1 = 開放弦區域） */
  baseFret: number;
  /**
   * 各弦按法，依序為第 1 弦（最低音 low-E）到第 6 弦（最高音 high-e）。
   * 0 = 空弦，'x' = 悶音，數字 = 相對於 baseFret 的品格位置。
   */
  frets: (number | 'x')[];
  /**
   * 各弦使用的手指編號（對應 frets 陣列）。
   * 0 = 不指定，1-4 = 食指～小指。
   */
  fingers?: number[];
}

export interface ParseResult {
  /** 歌曲標題（從 ChordPro 標頭解析） */
  title: string | null;
  /** 演唱者（從 ChordPro 標頭解析） */
  artist: string | null;
  /** 目前顯示調性（轉調後） */
  key: string | null;
  /** 原始調性（轉調前） */
  originalKey: string | null;
  /** Capo 品格；未設定時為 null */
  capo: number | null;
  /** 相對原調的半音偏移 */
  transpose: number;
  /** 速度（來自 {tempo}） */
  tempo: number | null;
  /** 純文字格式輸出 */
  text: string;
  /** HTML 格式輸出 */
  html: string;
  /** 歌譜中實際用到的和弦指法 */
  definitions: ChordDefinition[];
}

/** 解析 ChordPro 的請求 payload */
export interface ParseChordProDto {
  content: string;
  /** 相對原調的半音偏移，例如 +2、-1 */
  transpose?: number;
  /** 覆寫 capo；省略則使用譜內 {capo} */
  capo?: number | null;
  /** true 時顯示夾 capo 後的指法和弦 */
  applyCapo?: boolean;
}
