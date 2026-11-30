"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";

/** 첫 방문 3단계 사용법 안내 — 화면을 어둡게 하고 하나씩 밝혀 말풍선으로 설명 (modernart의 Tour를 터너전 화면에 맞게 옮김)
 *  작품 목록 머리에 맞춰 스크롤해 두면 도구 막대(위) · 첫 작품(가운데) · 안내도 버튼(오른쪽 아래)이 한 화면에 모두 보임 */

type Step = { target: string; pad: number; title: string; body: string };

const STEPS: Step[] = [
  {
    target: "toolbar",
    pad: 0,
    title: "작품 찾기",
    body: "작가·작품 이름이나 번호로 검색할 수 있어요. 아래 장 버튼을 누르면 그 장으로 바로 가고, ★ 주요작만 골라 볼 수도 있어요.",
  },
  {
    target: "row",
    pad: 4,
    title: "작품 보기",
    body: "작품을 누르면 도슨트 해설과 상세 정보가 열려요. 아래 ▶로 해설을 듣고, 오른쪽 위 ⚙ 설정에서 읽기 속도·이어 듣기·작품 이미지 미리 저장을 고를 수 있어요.",
  },
  {
    target: "map",
    pad: 6,
    title: "전시장 안내도",
    body: "방 배치와 사진 촬영이 되는 구역을 볼 수 있어요. 방을 누르면 그 방의 작품 목록으로 바로 이동해요.",
  },
];

type Box = { x: number; y: number; w: number; h: number };

export default function Tour({ start = 0, onDone }: { start?: number; onDone: () => void }) {
  const [i, setI] = useState(Math.min(Math.max(start, 0), STEPS.length - 1));
  const [box, setBox] = useState<Box | null>(null);
  const [anim, setAnim] = useState(false); // 단계 사이 이동할 때만 부드럽게
  const [vw, setVw] = useState(390);
  const [vh, setVh] = useState(844);
  const step = STEPS[i];

  const measure = useCallback(() => {
    const el = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`);
    setVw(document.documentElement.clientWidth);
    setVh(window.innerHeight);
    if (!el) return setBox(null);
    const r = el.getBoundingClientRect();
    setBox({ x: r.left - step.pad, y: r.top - step.pad, w: r.width + step.pad * 2, h: r.height + step.pad * 2 });
  }, [step]);

  // 안내 중에는 작품 목록 머리(도구 막대가 맨 위에 붙는 자리)에 두고 스크롤 잠금
  useEffect(() => {
    const bar = document.querySelector<HTMLElement>('[data-tour="toolbar"]');
    const list = document.getElementById("list");
    if (bar && list) window.scrollTo({ top: list.getBoundingClientRect().top + window.scrollY - bar.offsetHeight });
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useLayoutEffect(() => {
    measure();
    const t = setTimeout(measure, 150); // 글꼴·레이아웃이 자리 잡은 뒤 한 번 더
    window.addEventListener("resize", measure);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  const last = i === STEPS.length - 1;
  const next = () => {
    if (last) return onDone();
    setAnim(true);
    setI(i + 1);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onDone();
      if (e.key === "Enter" || e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // 말풍선 위치: 대상이 화면 아래쪽이면 위에, 위쪽이면 아래에
  const bw = Math.min(320, vw - 32);
  let bubble: React.CSSProperties = { width: bw, left: (vw - bw) / 2, top: vh / 2 - 80 };
  let arrowX = bw / 2;
  let below = true;
  if (box) {
    const cx = box.x + box.w / 2;
    const left = Math.max(16, Math.min(cx - bw / 2, vw - bw - 16));
    arrowX = Math.max(18, Math.min(cx - left, bw - 18));
    below = box.y + box.h / 2 < vh / 2;
    bubble = below ? { width: bw, left, top: box.y + box.h + 14 } : { width: bw, left, bottom: vh - box.y + 14 };
  }

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label={`사용법 안내: ${step.title}`} onClick={next}>
      {box ? (
        <div className={`tour-hole ${anim ? "anim" : ""}`} style={{ left: box.x, top: box.y, width: box.w, height: box.h }} />
      ) : (
        <div className="tour-dim" />
      )}
      <div className={`tour-bubble ${below ? "below" : "above"}`} style={bubble} onClick={(e) => e.stopPropagation()}>
        <span className="tour-arrow" style={{ left: arrowX }} aria-hidden />
        <div className="tour-step">
          {i + 1} / {STEPS.length}
        </div>
        <h2>{step.title}</h2>
        <p>{step.body}</p>
        <div className="tour-actions">
          <button className="tour-skip" onClick={onDone}>
            건너뛰기
          </button>
          <div className="tour-dots" aria-hidden>
            {STEPS.map((_, k) => (
              <i key={k} data-on={k === i} />
            ))}
          </div>
          <button className="tour-next" onClick={next} autoFocus>
            {last ? "시작하기" : "다음"}
          </button>
        </div>
      </div>
    </div>
  );
}
