import * as B from '../core/balance';
import * as G from '../core/game';
import { formatDuration, formatNumber } from '../core/format';

/**
 * 지나온 길과 지금까지의 셈. 강호 기록과 끝맺음 장면이 같은 것을 적는다.
 */

/** 그때를 적은 글. 기록이 생기기 전에 이룬 일은 때를 모른다 */
export function whenText(at: number): string {
  return at < 0 ? '때를 적기 전' : at === 0 ? '처음' : formatDuration(at);
}

/** 처음 이룬 일과 그때. 이야기의 차례다 */
export function journeyLines(s: G.GameState): { label: string; when: string }[] {
  return G.annals(s).map((e) => ({ label: e.label, when: whenText(e.at) }));
}

/** 지금까지의 셈. 열린 것만 적는다 */
export function tallyLines(s: G.GameState): [string, string][] {
  const tally: [string, string][] = [['플레이', formatDuration(s.time)]];
  if (s.rebirths > 0) tally.push(['환골탈태', `${formatNumber(s.rebirths)}번`]);
  if (s.tourBest > 0) tally.push(['무림대회 최고', `${s.tourBest}연승`]);
  if (G.sectUnlocked(s)) tally.push(['제자', `${formatNumber(G.totalDisciples(s))}명`]);
  if (G.libraryUnlocked(s)) tally.push(['비급', `${s.manuals}/${B.MANUALS.length}권`]);
  if (G.caveUnlocked(s)) tally.push(['유물', `${s.relics}/${B.RELICS.length}점`]);
  if (s.springs > 0) tally.push(['영천수', `${formatNumber(s.springs)}병`]);
  if (G.warUnlocked(s)) tally.push(['복속한 문파', `${s.rivals}/${B.RIVALS.length}곳`]);
  if (G.artifactUnlocked(s)) tally.push(['법보', `${s.artifacts + (s.guard ? 1 : 0)}/${B.ARTIFACTS.length + 1}점`]);
  if (G.furnaceUnlocked(s)) tally.push(['단약', `${formatNumber(s.pills)}알`]);
  if (G.branchUnlocked(s)) tally.push(['하계 분파', `${s.branches}/${B.BRANCHES.length}곳`]);
  if (s.kalpas > 0) tally.push(['천겁', `${formatNumber(s.kalpas)}번`]);
  if (G.sealUnlocked(s)) tally.push(['금제', `${s.seals}/${B.SEALS.length}`]);
  return tally;
}

/** 만든 이들. 설정창과 끝맺음 장면이 같은 이름을 적는다 */
export const CREDITS: { role: string; name: string; note?: string }[] = [
  { role: '기획 · 개발', name: 'codemaniaaa' },
  { role: '개발 도움', name: 'Claude', note: 'Anthropic' },
  { role: '그림', name: 'ChatGPT', note: '수묵 담채풍의 배경, 인물, 전각, 물건' },
  { role: '소리', name: 'ElevenLabs', note: '효과음 열네 가지, 환경음 넷, 음악 네 곡' },
];

/** 실은 글꼴. 셋 다 SIL Open Font License 1.1이다 */
export const FONTS: { name: string; by: string }[] = [
  { name: '송명', by: 'The Song Myung Project Authors' },
  { name: '고운돋움', by: 'The Gowun Dodum Project Authors' },
  { name: 'East Sea Dokdo', by: 'YoonDesign Inc.' },
];
