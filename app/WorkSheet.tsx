"use client";

import { useEffect, useRef, useState } from "react";
import { chapterById, type Work } from "./data";
import { COMPARE } from "./notes";
import { browserName, type BrowserEnv } from "./OpenInBrowser";
import PlayerSettings, { prefs, RATES, type FontSize, type Theme } from "./PlayerSettings";

const pad = (no: string) => (/^\d+$/.test(no) ? no.padStart(2, "0") : no);

type Props = {
  work: Work;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  /** 이전·다음 작품 번호 (아래 막대에 표시) */
  prevNo?: string;
  nextNo?: string;
  /** 설정의 ‘작품 이미지 미리 저장’ 대상 */
  saveUrls: string[];
  /** 음성이 안 되는 앱 안 브라우저면 ‘Safari/Chrome으로 열기’ 안내 */
  browserEnv?: BrowserEnv | null;
  onBrowser?: () => void;
};

const tateUrl = (acc?: string) => (acc ? `https://www.tate.org.uk/art/artworks/${acc.split("–")[0]}` : undefined);

export default function WorkSheet({ work: w, onClose, onPrev, onNext, prevNo, nextNo, saveUrls, browserEnv, onBrowser }: Props) {
  const ch = chapterById(w.chapter);
  const panelRef = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);
  const cmp = COMPARE[w.no];
  const tate = tateUrl(w.acc);
  const hasDocent = w.docent.script.length > 0;

  /* 설정: 읽기 속도 · 이어 듣기 · 화면 모드 · 글자 크기 */
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsRef = useRef(false);
  settingsRef.current = settingsOpen;
  const [auto, setAuto] = useState(false);
  const [font, setFont] = useState<FontSize>("m");
  const [theme, setTheme] = useState<Theme>("system");
  useEffect(() => {
    setAuto(prefs.auto());
    setFont(prefs.font());
    setTheme(prefs.theme());
  }, []);

  /* 이어 듣기: 해설이 끝나면 다음 작품으로 넘어가 자동 재생 */
  const pendingPlay = useRef(false);
  const autoRef = useRef(auto);
  autoRef.current = auto;
  const onNextRef = useRef(onNext);
  onNextRef.current = onNext;
  const docent = useDocent(w, () => {
    if (!autoRef.current || !onNextRef.current) return;
    pendingPlay.current = true;
    onNextRef.current();
  });
  useEffect(() => {
    if (!pendingPlay.current) return;
    if (!hasDocent) {
      // 해설이 없는 작품(참고 자료 등)은 건너뜀
      if (onNextRef.current) onNextRef.current();
      else pendingPlay.current = false;
      return;
    }
    pendingPlay.current = false;
    const id = setTimeout(() => docent.play(), 400);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w.no]);

  // 읽고 있는 문단을 화면 가운데로
  useEffect(() => {
    if (!docent.active) return;
    panelRef.current?.querySelector(".speaking")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [docent.active]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (settingsRef.current) {
        if (e.key === "Escape") setSettingsOpen(false);
        return;
      }
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") onPrev?.();
      if (e.key === "ArrowRight") onNext?.();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, onPrev, onNext]);

  useEffect(() => {
    panelRef.current?.scrollTo({ top: 0 });
    panelRef.current?.focus();
  }, [w.no]);

  // 큰 제목이 맨 위 막대 밑으로 지나가면 막대에 제목을 띄움 (그 전에는 장 이름)
  const headRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [titleInHead, setTitleInHead] = useState(false);
  useEffect(() => {
    const root = panelRef.current;
    const title = titleRef.current;
    if (!root || !title || !("IntersectionObserver" in window)) return;
    const headH = headRef.current?.offsetHeight ?? 64;
    const io = new IntersectionObserver(([e]) => setTitleInHead(!e.isIntersecting && e.boundingClientRect.top < (e.rootBounds?.top ?? 0) + headH), {
      root,
      rootMargin: `-${headH}px 0px 0px 0px`,
    });
    io.observe(title);
    return () => io.disconnect();
  }, []);

  return (
    <div className="sheet-wrap" role="dialog" aria-modal="true" aria-label={`${w.no}번 ${w.titleKo}`}>
      <div className="sheet-backdrop" onClick={onClose} />
      <div
        className={`sheet t-${ch.id}`}
        ref={panelRef}
        tabIndex={-1}
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current == null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (dx > 70) onPrev?.();
          if (dx < -70) onNext?.();
        }}
      >
        {/* 맨 위: 장 이름(스크롤하면 번호·제목으로 바뀜) + 닫기 — 스크롤해도 그대로 */}
        <div className="sheet-head" ref={headRef} data-title={titleInHead || undefined}>
          <div className="sheet-grip" aria-hidden />
          <div className="sheet-head-row">
            <div className="sheet-head-text">
              <span className="sheet-crumb" aria-hidden={titleInHead}>
                <b className="crumb-mark">{ch.mark}</b>
                {ch.labelKo === ch.ko ? ch.ko : `${ch.labelKo} · ${ch.ko}`}
              </span>
              <b className="sheet-head-title" aria-hidden={!titleInHead}>
                <span>
                  {w.ref ? "Ref." : "No."} {pad(w.no)}
                </span>
                {w.titleKo}
              </b>
            </div>
            <div className="sheet-head-btns">
              <button
                className="sheet-gear"
                onClick={() => setSettingsOpen(true)}
                aria-label="설정: 읽기 속도·이어 듣기·글자 크기·이미지 저장"
                aria-haspopup="dialog"
              >
                <GearIcon />
              </button>
              <button className="sheet-close" onClick={onClose} aria-label="닫기">
                ✕
              </button>
            </div>
          </div>
        </div>

        <ArtImage w={w} tate={tate} />

        <div className="sheet-no">
          <span>{w.ref ? "Ref." : "No."}</span>
          {pad(w.no)}
          {w.highlight && <span className="sheet-hl">★ 주요작</span>}
          {w.ref && <span className="sheet-ref">참고 자료</span>}
        </div>
        <h2 className="sheet-title" ref={titleRef}>
          {w.titleKo}
        </h2>
        <p className="sheet-title-en">{w.title}</p>
        <p className="sheet-title-ja" lang="ja">
          {w.titleJa}
        </p>

        <p className="sheet-artist">
          {w.artistKo}
          <span>
            {w.artist}
            {w.life && ` · ${w.life}`}
          </span>
        </p>

        {hasDocent && <DocentBlock w={w} active={docent.active} />}

        {cmp && (
          <figure className="compare">
            <img src={cmp.src} alt="" loading="lazy" />
            <figcaption>{cmp.caption}</figcaption>
          </figure>
        )}

        <dl className="sheet-facts">
          <div>
            <dt>제작연도</dt>
            <dd>
              {w.year}
              <small>{w.yearEn}</small>
            </dd>
          </div>
          <div>
            <dt>기법·재료</dt>
            <dd>
              {w.mediumKo}
              <small>{w.medium}</small>
            </dd>
          </div>
          {(w.size || w.sizeNote) && (
            <div>
              <dt>크기</dt>
              <dd>
                {w.size ? `${w.size} cm` : w.sizeNote}
                {w.size && <small>세로 × 가로{w.sizeNote && ` · ${w.sizeNote}`}</small>}
              </dd>
            </div>
          )}
          <div>
            <dt>소장</dt>
            <dd>
              {w.collectionKo}
              <small>
                {w.collection}
                {w.acc && ` [${w.acc}]`}
              </small>
            </dd>
          </div>
        </dl>

        {w.size && !w.object && <SizeCompare size={w.size} />}

        {tate && (
          <a className="tate-link" href={tate} target="_blank" rel="noreferrer">
            테이트 소장품 페이지에서 보기 ↗
          </a>
        )}

        {/* 맨 아래 재생 막대 (modernart 방식): ⏮ 이전 · 큰 ▶ · 다음 ⏭ — 스크롤해도 그대로 */}
        <nav className="dock" aria-label="도슨트 재생">
          <button className="dock-side" onClick={onPrev} disabled={!onPrev} aria-label={prevNo ? `이전 작품 ${pad(prevNo)}` : "이전 작품"}>
            <span className="ds-btn">
              <SkipIcon dir="prev" />
            </span>
            <span className="ds-lbl">이전 {prevNo && <em>{pad(prevNo)}</em>}</span>
          </button>
          {hasDocent && !docent.canSpeak && browserEnv && !browserEnv.canSpeak ? (
            <button className="dock-play" onClick={onBrowser} aria-label={`음성은 ${browserName(browserEnv)}에서 들을 수 있어요`}>
              <span className="disc off">
                <PlayIcon />
              </span>
              <span className="lbl">{browserName(browserEnv)}에서 듣기</span>
            </button>
          ) : (
            <button
              className={`dock-play ${docent.speaking ? "on" : ""}`}
              onClick={docent.toggle}
              disabled={!hasDocent || !docent.canSpeak}
              aria-pressed={docent.speaking}
              aria-label={docent.speaking ? "도슨트 일시 정지" : "도슨트 듣기"}
            >
              <span className="disc">{docent.speaking ? <PauseIcon /> : <PlayIcon />}</span>
              <span className="lbl">
                {!hasDocent ? "해설 없음" : docent.speaking ? "일시 정지" : "도슨트 듣기"}
                {docent.rate !== 1 && hasDocent && <em>{docent.rate}×</em>}
              </span>
            </button>
          )}
          <button className="dock-side" onClick={onNext} disabled={!onNext} aria-label={nextNo ? `다음 작품 ${pad(nextNo)}` : "다음 작품"}>
            <span className="ds-btn">
              <SkipIcon dir="next" />
            </span>
            <span className="ds-lbl">다음 {nextNo && <em>{pad(nextNo)}</em>}</span>
          </button>
        </nav>
      </div>

      {settingsOpen && (
        <PlayerSettings
          rate={docent.rate}
          onRate={docent.changeRate}
          auto={auto}
          onAuto={(v) => {
            setAuto(v);
            prefs.setAuto(v);
          }}
          theme={theme}
          onTheme={(v) => {
            setTheme(v);
            prefs.setTheme(v);
          }}
          font={font}
          onFont={(v) => {
            setFont(v);
            prefs.setFont(v);
          }}
          saveUrls={saveUrls}
          browserEnv={browserEnv ?? null}
          onBrowser={() => {
            setSettingsOpen(false);
            onBrowser?.();
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}

/** 키 170cm 사람과 작품 크기를 같은 축척으로 비교 (평면 작품) */
function SizeCompare({ size }: { size: string }) {
  const [h, wd] = size.split("×").map(Number);
  const PERSON = 170;
  const bottom = Math.max(20, 150 - h / 2); // 화면 중심 150cm 높이에 건다고 가정
  const top = bottom + h;
  const sceneH = Math.max(PERSON, top) + 15;
  const personW = 46;
  const sceneW = 20 + personW + 30 + wd + 20;
  const artX = 20 + personW + 30;
  const y = (v: number) => sceneH - v;
  const small = h < 25 && wd < 30;

  return (
    <figure className="size-compare">
      <svg viewBox={`0 0 ${sceneW} ${sceneH}`} role="img" aria-label={`키 170cm 사람과 비교한 작품 크기 ${size}cm`}>
        <line x1="0" x2={sceneW} y1={y(0)} y2={y(0)} className="sc-floor" />
        <g className="sc-person" transform={`translate(20, ${y(PERSON)})`}>
          <circle cx={personW / 2} cy="12" r="11" />
          <path d="M6 30 h34 a6 6 0 0 1 6 6 v52 h-8 v-44 h-3 v126 h-11 v-74 h-2 v74 h-11 v-126 h-3 v44 h-8 v-52 a6 6 0 0 1 6 -6z" />
        </g>
        <rect x={artX} y={y(top)} width={wd} height={h} className="sc-art" />
        <text x={artX + wd / 2} y={y(top) - 5} textAnchor="middle" className="sc-label">
          {wd}cm
        </text>
      </svg>
      <figcaption>
        키 170cm 사람과의 크기 비교 (화면 중심 150cm 높이 기준)
        {small && " · 아주 작은 작품이니 가까이에서 보세요"}
      </figcaption>
    </figure>
  );
}

function ArtImage({ w, tate }: { w: Work; tate?: string }) {
  if (w.image) {
    return (
      <figure className="art">
        <div className="art-frame">
          <img src={w.image} alt={`${w.artistKo} 〈${w.titleKo}〉`} loading="lazy" />
        </div>
      </figure>
    );
  }
  const msg = w.ref
    ? "전시장에 함께 놓인 참고 자료(서적·잡지)입니다."
    : w.modern
      ? "저작권 보호 기간의 작품이라 이미지를 싣지 않았습니다. 전시장에서 직접 만나 보세요."
      : "작품 이미지 준비 중";
  return (
    <figure className="art art-empty">
      <div className="art-frame">
        <span>{w.artistKo}</span>
        <b>〈{w.titleKo}〉</b>
        <small>{msg}</small>
        {tate && !w.ref && (
          <a href={tate} target="_blank" rel="noreferrer">
            테이트 소장품 페이지 ↗
          </a>
        )}
      </div>
    </figure>
  );
}

/** 화면용 문장을 음성 합성기가 자연스럽게 읽도록 다듬기 */
function forSpeech(t: string) {
  return t
    .replace(/\s*\([^)]*[A-Za-z][^)]*\)/g, "") // 괄호 속 외국어 원제는 생략
    .replace(/\([^)]*\)(?=[가-힣])/g, "") // 조사가 바로 붙는 괄호
    .replace(/No\.\s*(\d+)\s*[–-]\s*(\d+)/g, "$1번부터 $2번")
    .replace(/No\.\s*(\d+)/g, "$1번")
    .replace(/R-(\d+)/g, "참고 자료 $1")
    .replace(/(\d+)\s*[–-]\s*(\d+)\s*(번|년)/g, "$1$3부터 $2$3")
    .replace(/(\d+(?:\.\d+)?)\s*cm/g, "$1센티미터")
    .replace(/(\d+)\s*km/g, "$1킬로미터")
    .replace(/J\.M\.W\./g, "")
    .replace(/\s*[—–]\s*/g, ", ")
    .replace(/·/g, ", ")
    .replace(/[〈〉《》‘’“”「」『』]/g, "")
    .replace(/[()]/g, ", ")
    .replace(/…/g, ". ")
    .replace(/\s*,\s*(,\s*)+/g, ", ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/** 문장 단위로 쪼개기 — 크롬의 ‘긴 문장 15초 후 끊김’ 문제를 피하고 진행 위치를 표시하기 위함 */
function sentences(t: string) {
  return t.split(/(?<=[.?!])\s+/).filter(Boolean);
}

/** 한국어 목소리 고르기 — 아이폰은 ‘유나(Yuna) 고품질’을 가장 먼저.
 *  iOS 이름·주소 예: "Yuna (Enhanced)"·"유나(고품질)" / com.apple.voice.enhanced.ko-KR.Yuna (premium > enhanced > compact).
 *  고품질은 사용자가 설정 > 손쉬운 사용 > 읽기 및 말하기 > 음성 > 한국어에서 내려받아야 목록에 나옴 */
function voiceScore(v: SpeechSynthesisVoice) {
  const id = `${v.name} ${v.voiceURI}`.toLowerCase();
  const yuna = /yuna|유나/.test(id);
  const premium = /premium|프리미엄/.test(id);
  const enhanced = /enhanced|고품질/.test(id);
  if (yuna && premium) return 100;
  if (yuna && enhanced) return 90;
  if (premium || enhanced) return 70;
  if (yuna) return 60;
  if (/sora|siri|natural|google/.test(id)) return 50;
  return v.localService ? 10 : 0;
}

function pickKoreanVoice(voices: SpeechSynthesisVoice[]) {
  const ko = voices.filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith("ko"));
  return ko.reduce<SpeechSynthesisVoice | undefined>((best, v) => (!best || voiceScore(v) > voiceScore(best) ? v : best), undefined);
}

type Seg = { key: string; text: string };

/** 음성 도슨트 상태 — 아래 재생 막대와 본문 형광펜이 함께 씀. 작품을 넘기면 멈춤. 끝까지 읽으면 onEnd */
function useDocent(w: Work, onEnd?: () => void) {
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;
  const [canSpeak, setCanSpeak] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [rate, setRate] = useState(1);
  const voiceRef = useRef<SpeechSynthesisVoice | undefined>(undefined);
  const runRef = useRef(0);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    setCanSpeak(true);
    setRate(prefs.rate()); // 작품을 넘겨도 마지막으로 고른 배속 유지
    const load = () => (voiceRef.current = pickKoreanVoice(synth.getVoices()));
    load();
    synth.addEventListener?.("voiceschanged", load);
    return () => {
      runRef.current++;
      synth.removeEventListener?.("voiceschanged", load);
      try {
        synth.cancel();
      } catch {}
    };
  }, []);

  // 다른 작품으로 넘기면 읽던 것을 멈춤
  useEffect(() => {
    return () => {
      runRef.current++;
      try {
        window.speechSynthesis?.cancel();
      } catch {}
      setActive(null);
    };
  }, [w.no]);

  const segments = (): Seg[] => {
    const head = w.ref ? `참고 자료. ${w.artistKo}, ${w.titleKo}.` : `${w.no}번. ${w.artistKo}, ${w.titleKo}.`;
    const segs: Seg[] = [{ key: "title", text: forSpeech(head) }];
    w.docent.script.forEach((p, i) => sentences(forSpeech(p)).forEach((s) => segs.push({ key: `s${i}`, text: s })));
    if (w.docent.look.length) {
      segs.push({ key: "lookhead", text: "이렇게 보세요." });
      w.docent.look.forEach((l, i) => sentences(forSpeech(l)).forEach((s) => segs.push({ key: `l${i}`, text: s })));
    }
    return segs;
  };

  const stop = () => {
    runRef.current++;
    window.speechSynthesis.cancel();
    setActive(null);
  };

  const play = (r = rate) => {
    const synth = window.speechSynthesis;
    const run = ++runRef.current;
    synth.cancel();
    const segs = segments();
    if (!voiceRef.current) voiceRef.current = pickKoreanVoice(synth.getVoices());

    const speakAt = (i: number) => {
      if (run !== runRef.current) return;
      if (i >= segs.length) {
        setActive(null);
        onEndRef.current?.();
        return;
      }
      const u = new SpeechSynthesisUtterance(segs[i].text);
      u.lang = "ko-KR";
      u.rate = r;
      if (voiceRef.current) u.voice = voiceRef.current;
      u.onstart = () => run === runRef.current && setActive(segs[i].key);
      u.onend = () => speakAt(i + 1);
      u.onerror = (e) => {
        if (e.error === "interrupted" || e.error === "canceled") return;
        speakAt(i + 1);
      };
      synth.speak(u);
    };
    setActive(segs[0].key);
    speakAt(0);
  };

  const speaking = active !== null;
  const toggle = () => (speaking ? stop() : play());
  const changeRate = (next: number) => {
    if (!RATES.includes(next)) return;
    setRate(next);
    prefs.setRate(next);
    if (speaking) play(next);
  };

  return { canSpeak, active, rate, speaking, play: () => play(), toggle, changeRate };
}

function DocentBlock({ w, active }: { w: Work; active: string | null }) {
  return (
    <section className={`docent ${w.highlight ? "hl" : ""}`} aria-label="도슨트 해설">
      <div className="docent-head">
        <h3>도슨트</h3>
      </div>
      {w.docent.script.map((p, i) => (
        <p key={i} className={active === `s${i}` ? "speaking" : undefined}>
          {p}
        </p>
      ))}
      {w.docent.look.length > 0 && (
        <div className="look">
          <h4>이렇게 보세요</h4>
          <ul>
            {w.docent.look.map((l, i) => (
              <li key={i} className={active === `l${i}` ? "speaking" : undefined}>
                {l}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden>
      <path d="M8 5.6v12.8a1 1 0 0 0 1.5.86l10.2-6.4a1 1 0 0 0 0-1.72L9.5 4.74A1 1 0 0 0 8 5.6Z" fill="currentColor" />
    </svg>
  );
}
function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden>
      <rect x="6.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" />
      <rect x="13.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" />
    </svg>
  );
}
function SkipIcon({ dir }: { dir: "prev" | "next" }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden style={dir === "prev" ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M6 6.5v11a.8.8 0 0 0 1.2.7l8.3-5.5a.8.8 0 0 0 0-1.4L7.2 5.8A.8.8 0 0 0 6 6.5Z" fill="currentColor" />
      <rect x="16.5" y="6" width="2.2" height="12" rx="1" fill="currentColor" />
    </svg>
  );
}
function GearIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
    </svg>
  );
}
