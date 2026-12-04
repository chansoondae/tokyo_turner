import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter, Noto_Sans_KR, Noto_Serif_KR } from "next/font/google";
import "./globals.css";

const sans = Noto_Sans_KR({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-sans",
  display: "swap",
});

const serif = Noto_Serif_KR({
  subsets: ["latin"],
  weight: ["400", "600", "700", "900"],
  variable: "--font-serif",
  display: "swap",
});

// 포스터의 가늘고 높은 세리프 ‘TURNER’
const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

// 포스터의 날짜·영문 부제 — 단단한 그로테스크
const grotesk = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-grotesk",
  display: "swap",
});

// 사이트를 옮긴 새 주소. 접속하면 바로 이곳으로 이동합니다.
const REDIRECT_URL = "https://artdocent.co.kr/turner-2026";

// 공유 미리보기(og:image)는 절대 주소가 필요합니다. 배포 도메인을 NEXT_PUBLIC_SITE_URL 환경변수로 지정하세요.
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

export const metadata: Metadata = {
  ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
  title: "테이트 미술관 터너전 · 숭고의 회화 · 작품 목록",
  description: "국립서양미술관 「테이트 미술관 터너전 — 숭고의 회화, 현대미술과의 대화」(2026.10.24–2027.2.21) 출품작 한국어 작품 목록과 도슨트 해설",
  openGraph: {
    title: "터너전 — 숭고의 회화, 현대미술과의 대화 · 한국어 작품 목록",
    description: "테이트 미술관 소장 터너와 현대미술 — 국립서양미술관(도쿄 우에노)",
    images: ["/img/poster.jpg"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e9dcb8" },
    { media: "(prefers-color-scheme: dark)", color: "#14120e" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" suppressHydrationWarning className={`${sans.variable} ${serif.variable} ${display.variable} ${grotesk.variable}`}>
      <head>
        {/* 사이트 이전: 모든 접속을 새 주소로 보냄 (정적 내보내기라 서버 리디렉션 대신 페이지에서 처리) */}
        <script dangerouslySetInnerHTML={{ __html: `location.replace(${JSON.stringify(REDIRECT_URL)});` }} />
        <meta httpEquiv="refresh" content={`0; url=${REDIRECT_URL}`} />
        <link rel="canonical" href={REDIRECT_URL} />
      </head>
      <body>
        {/* 화면 모드(tt-theme)·글자 크기(tt-font) 설정(app/PlayerSettings.tsx)을 첫 화면 전에 적용.
            ‘기기 설정’이면 기기의 밝게/어둡게가 바뀔 때도 따라감 */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var d=document.documentElement,q=matchMedia('(prefers-color-scheme: dark)');function t(){var v=null;try{v=localStorage.getItem('tt-theme')}catch(e){}var k=(v==='dark'||(v!=='light'&&q.matches))?'dark':'light';d.dataset.theme=k;document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.setAttribute('content',k==='dark'?'#14120e':'#e9dcb8')})}t();q.addEventListener&&q.addEventListener('change',t);document.addEventListener('DOMContentLoaded',t);try{var f=localStorage.getItem('tt-font');if(f==='l'||f==='xl')d.dataset.font=f}catch(e){}})();`,
          }}
        />
        {children}
        {/* 예전에 설치된 오프라인 저장용 서비스 워커와 그 캐시를 지움 (이미지 미리 저장 기능은 없앰) */}
        <script
          dangerouslySetInnerHTML={{
            __html: `if('serviceWorker' in navigator){navigator.serviceWorker.getRegistrations().then(function(rs){rs.forEach(function(r){r.unregister()})}).catch(function(){});}if('caches' in window){caches.keys().then(function(ks){ks.forEach(function(k){if(k.indexOf('tt-')===0)caches.delete(k)})}).catch(function(){});}`,
          }}
        />
      </body>
    </html>
  );
}
