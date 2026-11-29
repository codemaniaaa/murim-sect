import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const version = (JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }).version;

export default defineConfig({
  // GitHub Pages는 /저장소이름/ 아래에서 열리므로 상대 경로로 빌드한다
  base: './',
  // 표지와 만든 이들에 적는 판의 번호. package.json의 것을 그대로 쓴다
  define: { __APP_VERSION__: JSON.stringify(version) },
});
