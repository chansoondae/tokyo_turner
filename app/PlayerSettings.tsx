"use client";

import { useEffect, useRef } from "react";
import OfflineSave from "./OfflineSave";
import type { BrowserEnv } from "./OpenInBrowser";

/** 듣기·화면 설정 (modernart의 설정 시트를 터너전에 맞게): 읽기 속도 · 이어 듣기 · 화면 모드 · 글자 크기 · 작품 이미지 미리 저장 */

export const RATES = [0.8, 1, 1.2, 1.4];
export type FontSize = "m" | "l" | "xl";
export type Theme = "system" | "light" | "dark";

/** 화면 모드 적용 — app/layout.tsx의 첫 화면 스크립트와 같은 규칙 (tt-theme) */
export const THEME_COLOR = { light: "#e9dcb8", dark: "#14120e" };
export function applyTheme(t: Theme) {
  const dark = t === "dark" || (t === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", dark ? THEME_COLOR.dark : THEME_COLOR.light));
}

const KEY = { rate: "docent-rate", auto: "tt-auto", font: "tt-font", theme: "tt-theme" };

const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {}
};

export const prefs = {
  rate: () => {
    const v = Number(read(KEY.rate));
    return RATES.includes(v) ? v : 1;
  },
  setRate: (v: number) => write(KEY.rate, String(v)),
  auto: () => read(KEY.auto) === "1",
  setAuto: (v: boolean) => write(KEY.auto, v ? "1" : "0"),
  font: (): FontSize => {
    const v = read(KEY.font);
    return v === "l" || v === "xl" ? v : "m";
  },
  setFont: (v: FontSize) => {
    write(KEY.font, v);
    document.documentElement.dataset.font = v;
  },
  theme: (): Theme => {
    const v = read(KEY.theme);
    return v === "light" || v === "dark" ? v : "system";
  },
  setTheme: (v: Theme) => {
    write(KEY.theme, v);
    applyTheme(v);
  },
};

type Props = {
  rate: number;
  onRate: (v: number) => void;
  auto: boolean;
  onAuto: (v: boolean) => void;
  theme: Theme;
  onTheme: (v: Theme) => void;
  font: FontSize;
  onFont: (v: FontSize) => void;
  saveUrls: string[];
  browserEnv: BrowserEnv | null;
  onBrowser: () => void;
  onClose: () => void;
};

export default function PlayerSettings({ rate, onRate, auto, onAuto, theme, onTheme, font, onFont, saveUrls, browserEnv, onBrowser, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="bs-wrap" role="dialog" aria-modal="true" aria-labelledby="bs-title">
      <div className="bs-backdrop" onClick={onClose} />
      <div className="bs">
        <div className="bs-top">
          <div className="sheet-grip" aria-hidden />
          <div className="bs-hd">
            <h2 id="bs-title">설정</h2>
            <button ref={closeRef} className="sheet-close" onClick={onClose} aria-label="설정 닫기">
              ✕
            </button>
          </div>
        </div>
        <div className="bs-body">
          <p className="bs-sec">듣기</p>
          <div className="bs-row">
            <div className="bs-label">
              <b>읽기 속도</b>
              <span>도슨트 해설을 읽는 빠르기예요.</span>
            </div>
            <div className="seg seg-rate" role="radiogroup" aria-label="읽기 속도">
              {RATES.map((r) => (
                <button key={r} role="radio" aria-checked={rate === r} onClick={() => onRate(r)}>
                  {r.toFixed(1)}×
                </button>
              ))}
            </div>
          </div>
          <label className="bs-row bs-switch">
            <div className="bs-label">
              <b>이어 듣기</b>
              <span>해설이 끝나면 다음 작품으로 넘어가 이어서 읽어요.</span>
            </div>
            <input type="checkbox" role="switch" checked={auto} onChange={(e) => onAuto(e.target.checked)} />
            <i aria-hidden />
          </label>

          <p className="bs-sec">화면</p>
          <div className="bs-row">
            <div className="bs-label">
              <b>화면 모드</b>
              <span>어두운 전시장에서는 ‘어둡게’가 눈이 편해요.</span>
            </div>
            <div className="seg" role="radiogroup" aria-label="화면 모드">
              {(
                [
                  ["system", "기기 설정"],
                  ["light", "밝게"],
                  ["dark", "어둡게"],
                ] as [Theme, string][]
              ).map(([v, label]) => (
                <button key={v} role="radio" aria-checked={theme === v} onClick={() => onTheme(v)}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="bs-row">
            <div className="bs-label">
              <b>글자 크기</b>
              <span>해설과 작품 정보의 글자 크기예요.</span>
            </div>
            <div className="seg seg-font" role="radiogroup" aria-label="글자 크기">
              {(
                [
                  ["m", "보통"],
                  ["l", "크게"],
                  ["xl", "아주 크게"],
                ] as [FontSize, string][]
              ).map(([v, label]) => (
                <button key={v} role="radio" aria-checked={font === v} onClick={() => onFont(v)}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <p className="bs-sec">오프라인</p>
          <OfflineSave urls={saveUrls} size="약 14MB" env={browserEnv} onBrowser={onBrowser} inSheet />
        </div>
      </div>
    </div>
  );
}
