import aitDevtools from "@apps-in-toss/devtools/unplugin";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

/** 배포된 사이트. 미니앱 번들은 이 주소의 공개 API 를 부른다. */
const DEFAULT_API_BASE_URL = "https://www.daiso-finder.kr";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const apiBaseUrl = (env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL).replace(
    /\/$/,
    "",
  );

  return {
    // 딥링크(intoss://daiso-finder/branch/...)로 하위 경로에서 열려도 자산을
    // 찾을 수 있게 절대 경로로 둔다.
    base: "/",
    plugins: [aitDevtools.vite(), react()],
    define: {
      __API_BASE_URL__: JSON.stringify(apiBaseUrl),
    },
    server: {
      port: 5173,
      // 개발 중에는 같은 출처로 보이게 API 를 프록시한다. 배포 번들은
      // *.apps.tossmini.com 에서 apiBaseUrl 로 직접 부르고, 서버가 그 출처에만
      // CORS 를 연다(daiso-finder 저장소의 src/middleware.ts).
      proxy: {
        "/api": { target: apiBaseUrl, changeOrigin: true },
      },
    },
    build: {
      outDir: "dist",
      emptyOutDir: true,
      // JS·CSS 를 dist 바로 아래에 둔다. ait CLI(3.12.1)는 .ait 안의 파일 이름을
      // path.relative 로 만들어서 Windows 에서 빌드하면 `sources/assets\index-….js`
      // 처럼 역슬래시가 들어간다. 하위 폴더가 없으면 어느 OS 에서 빌드해도 같다.
      assetsDir: "",
      // 토스 앱 WebView(iOS 15+, Android Chrome 최신) 기준.
      target: "es2020",
      // TDS(@toss/tds-mobile)는 미리 묶인 단일 파일(약 1.1MB)이라 트리 셰이킹이
      // 거의 되지 않는다. 공식 권장 구성이므로 경고 기준만 올린다.
      chunkSizeWarningLimit: 1600,
    },
  };
});
