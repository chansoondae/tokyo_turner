/* 터너전 — 예전 오프라인 저장용 서비스 워커를 거두는 빈 워커.
 * 이미 설치된 기기에서 업데이트 확인 때 이 파일을 받으면, 저장해 둔 캐시를 지우고 스스로 등록을 해제합니다.
 * 몇 주 뒤(기존 방문자가 정리된 뒤)에는 이 파일을 지워도 됩니다. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key.startsWith("tt-")) await caches.delete(key);
      await self.registration.unregister();
    })(),
  );
});
