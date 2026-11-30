"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { browserName, ExternalIcon, openLabel, type BrowserEnv } from "./OpenInBrowser";

/** public/sw.js의 STAMP · MAX_AGE · ASSETS 이름 앞부분과 같게 */
const STAMP = "x-tt-cached-at";
const MAX_AGE = 2 * 24 * 60 * 60 * 1000;
const ASSETS_PREFIX = "tt-assets-";

/** 작품 이미지를 한 번에 받아 서비스 워커 캐시에 넣어 둠 → 신호가 약한 전시실에서도 끊김 없이.
 *  버튼 하나가 상태에 따라 바뀜: 저장하기 → 저장 중(왼쪽부터 차오름) → 저장됨(보관 기한) */
export default function OfflineSave({
  urls,
  size,
  env,
  onBrowser,
  inSheet,
}: {
  urls: string[];
  size: string;
  env: BrowserEnv | null;
  onBrowser: () => void;
  /** 설정 시트 안: 바깥 여백 없이 */
  inSheet?: boolean;
}) {
  const [supported, setSupported] = useState(true);
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState<number | null>(null);
  const [oldest, setOldest] = useState<number | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  // 서비스 워커가 이 화면을 맡은 뒤에야 저장이 됨 (처음 연 직후에는 잠시 뒤 controllerchange)
  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("caches" in window)) return setSupported(false);
    const check = () => setReady(!!navigator.serviceWorker.controller);
    check();
    navigator.serviceWorker.addEventListener("controllerchange", check);
    return () => navigator.serviceWorker.removeEventListener("controllerchange", check);
  }, []);

  const openCache = async () => {
    const name = (await caches.keys())
      .filter((k) => k.startsWith(ASSETS_PREFIX))
      .sort()
      .pop();
    return name ? caches.open(name) : null;
  };
  /** 아직 보관 기간 안에 있는 저장본만 */
  const freshAt = async (cache: Cache, u: string) => {
    const r = await cache.match(u);
    if (!r) return null;
    const at = Number(r.headers.get(STAMP) || 0);
    return Date.now() - at < MAX_AGE ? at : null;
  };

  const count = useCallback(async () => {
    if (!("caches" in window)) return;
    const cache = await openCache();
    if (!cache) return setSaved(0);
    let n = 0;
    let min = Infinity;
    for (const u of urls) {
      const at = await freshAt(cache, u);
      if (at === null) continue;
      n++;
      min = Math.min(min, at);
    }
    setSaved(n);
    setOldest(n ? min : null);
  }, [urls]);
  useEffect(() => {
    if (ready) count();
  }, [ready, count]);

  const run = async () => {
    setFailed(false);
    setBusy(0);
    // 이미 저장된 것은 건너뜀 (데이터 절약)
    const cache = await openCache();
    const queue: string[] = [];
    for (const u of urls) if (!cache || (await freshAt(cache, u)) === null) queue.push(u);
    let done = urls.length - queue.length;
    let bad = 0;
    setBusy(done);
    // 4개씩 나눠 받기
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        for (let u = queue.shift(); u; u = queue.shift()) {
          try {
            const res = await fetch(u, { cache: "no-store" });
            if (!res.ok) bad++;
            else await res.blob(); // 끝까지 받아야 서비스 워커가 저장을 마침
          } catch {
            bad++;
          }
          setBusy(++done);
        }
      }),
    );
    // 서비스 워커가 저장을 마칠 시간을 조금 둔 뒤 다시 셈
    await new Promise((r) => setTimeout(r, 400));
    setBusy(null);
    setFailed(bad > 0);
    await count();
  };

  const all = urls.length;
  const complete = saved !== null && saved >= all;
  const partial = saved !== null && saved > 0 && !complete;
  const until =
    oldest !== null ? new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", hour: "numeric" }).format(new Date(oldest + MAX_AGE)) : null;
  const info = (text: string) => (
    <p>
      <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
        <circle cx="10" cy="10" r="8" />
        <path d="M10 9v5" />
        <circle cx="10" cy="6.2" r=".4" fill="currentColor" />
      </svg>
      <span>{text}</span>
    </p>
  );

  return (
    <section className={`offline ${inSheet ? "in-sheet" : ""}`} aria-label="작품 이미지 미리 저장">
      <div className="off-label">
        <b>작품 이미지 미리 저장</b>
        <span>전시실은 신호가 약할 수 있어요. 미리 저장해 두면 끊김 없이 볼 수 있어요. 2일 동안 보관돼요.</span>
      </div>
      {supported && !ready ? (
        // 서비스 워커가 아직 이 화면을 맡기 전 (처음 연 직후 잠깐)
        <button className="off-go" disabled aria-busy>
          <span className="off-ic" aria-hidden>
            <svg className="off-spin" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <path d="M10 3a7 7 0 1 1-7 7" />
            </svg>
          </span>
          <b>저장 준비 중…</b>
          <small>{size}</small>
        </button>
      ) : !ready ? (
        <div className="off-alt" role="note">
          {env && !env.canOffline ? (
            <>
              {info(`이 브라우저에서는 미리 저장할 수 없어요. ${browserName(env)}에서 열면 저장할 수 있어요.`)}
              <button className="off-alt-btn" onClick={onBrowser}>
                {openLabel(browserName(env))}
                <ExternalIcon />
              </button>
            </>
          ) : (
            info("이 브라우저에서는 미리 저장할 수 없어요.")
          )}
        </div>
      ) : complete && busy === null ? (
        <div className="off-done" role="status">
          <span className="off-ic" aria-hidden>
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 10.5 8.5 14 15 6.5" />
            </svg>
          </span>
          <span className="off-txt">
            <b>작품 {all}점 저장됨</b>
            {until && <small>{until}까지 보관</small>}
          </span>
        </div>
      ) : (
        <>
          <button className="off-go" onClick={run} disabled={busy !== null} data-busy={busy !== null || undefined} aria-live="polite">
            {busy !== null && <i className="off-fill" style={{ width: `${(busy / all) * 100}%` }} aria-hidden />}
            <span className="off-ic" aria-hidden>
              {busy !== null ? (
                <svg className="off-spin" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                  <path d="M10 3a7 7 0 1 1-7 7" />
                </svg>
              ) : failed ? (
                <svg
                  viewBox="0 0 20 20"
                  width="16"
                  height="16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M16 10a6 6 0 1 1-1.8-4.3M16 3.5v3.2h-3.2" />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 20 20"
                  width="16"
                  height="16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M10 3.5v9M6 8.8l4 4 4-4M4 16h12" />
                </svg>
              )}
            </span>
            <b>{busy !== null ? "저장하는 중…" : failed ? "남은 이미지 다시 저장" : "작품 이미지 저장하기"}</b>
            <small>{busy !== null ? `${busy} / ${all}` : partial ? `${all - saved!}점 남음` : size}</small>
          </button>
          {failed && busy === null && <p className="off-note">일부 이미지를 받지 못했어요. 신호가 좋은 곳에서 다시 눌러 주세요.</p>}
        </>
      )}
    </section>
  );
}
