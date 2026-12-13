import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const version = (JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }).version;

export default defineConfig(({ mode }) => ({
  // GitHub Pages는 /저장소이름/ 아래에서 열리므로 상대 경로로 빌드한다
  base: './',
  // 검사용 산출물은 Pages에 올리는 dist와 섞이지 않게 한다.
  build: {
    outDir: mode === 'qa' ? 'node_modules/.murim-qa' : 'dist',
    // 그림 목록과 밸런스 표는 화면 코드만 바뀐 배포에서도 캐시를 그대로 쓸 수 있게 묶는다.
    rolldownOptions: {
      output: { codeSplitting: { groups: [
        { name: 'stage-fx', test: /[/\\]src[/\\]stage[/\\](?:palette|realm-aura|duel-motion|combat-art|form-cutin|showdown|technique|aftershock|atmosphere|floaters)\.ts$/ },
        { name: 'game-data', priority: 10, test: /[/\\]src[/\\](?:stage[/\\](?:sprites|challengers)\.json|core[/\\]balance\.ts)$/ },
      ] } },
    },
  },
  // 표지와 만든 이들에 적는 판의 번호. package.json의 것을 그대로 쓴다
  define: { __APP_VERSION__: JSON.stringify(version) },
}));
