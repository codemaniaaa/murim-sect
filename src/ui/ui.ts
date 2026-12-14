/**
 * 숫자, 버튼, 패널. 코어의 상태를 읽어 DOM에 그리고, 누른 버튼을 코어의 행동으로 넘긴다.
 */
import './signature.css';
import './feedback.css';
import './journey.css';
import './sect-journey.css';
import './sect-progress.css';
import './illustrations.css';
import './yard.css';
import { createYard, formNote, YARD_TEMPLATE } from './yard';
import './expedition.css';
import './heaven.css';
import './hud.css';
import './practice.css';
import './awakening.css';
import './realm-rise.css';
import './prosperity.css';
import { createProsperity, prosperityGallery, prosperityStage } from './prosperity';
import './sect-life.css';
import { createSectLife, lifeGallery } from './sect-life';
import { createRealmGallery, realmGallery } from './realm-gallery';
import { awakenings } from '../awakening';
import './campaign.css';
import { atlasHtml } from './expedition';
import './grotto.css';
import { createGrotto, grottoLandscape, grottoGallery } from './grotto';
import { treasureFile } from '../stage/grotto';
import { createCampaign } from './campaign';
import { sceneDialog } from './scene-window';
import './atelier.css';
import './folio.css';
import { createFolio, folioTemplate } from './folio-viewer';
import { createListeningPanel, listeningPanel, type AuditionPlayer } from './listening';
import { TREASURE_BEAT_MS } from '../resonance';
import type { FolioFilter } from './folio';
import { atelierTemplate, createAtelier } from './atelier';
import { bondTemplate, createBond } from './bond';
import { formOf, stewardFile, tigerFile } from '../stage/bond';
import { GUARD_INDEX, PILL_INDEX, workFile } from '../stage/atelier';
import { breakthroughArt, breakthroughEffect, hallArt, hallGain, hallOverview, manualArt, manualCover, nextManual, practiceHint, sectSeason, trainingGain } from './illustrations';
import { createImmortalLetter, immortalLetter } from './immortal-letter';
import { artifactWait, branchReward, expeditionTrail, guardPreview, homecomingLines, incenseLedger, relicReward } from './sect-progress';
import { caveDestination, caveRecruitment, climbReport, keepTraining, rebirthChoice, springSource } from './sect-journey';
import { createReturnClimb, returnClimbMarkup } from './return-climb';
import { createSectStory, storyBook, storyNote } from './sect-story';
import { createEncounters, encounterBook, encounterStrip, showOpponent } from './encounters';
import { createPeople, peopleTemplate } from './people';
import { masterFor } from '../stage/challengers';
import { conquered, type EndingGoal } from './epilogue';
import { createJourney } from './journey';
import { canCompareKalpa, canCompareRebirth, type Forecast } from './next-action';
import { createDuelBook, duelBook, duelStamp, road } from './duel-book';
import { ladderSummary } from './duel-view';
import * as B from '../core/balance';
import type { SkillId } from '../core/balance';
import * as G from '../core/game';
import { NOTATIONS, UNITS, formatDuration, formatMultiplier, formatNumber, formatRate, formatSpeed, getNotation, setNotation, type Notation } from '../core/format';
import { CALM_REVEAL_MS, MOMENT_KINDS, MOMENT_OF_EVENT, STAMP_BLEED_MS, STAMP_MS, STAMP_PRESS_MS, STAMP_SETTLE_MS, applyCalm, calmChoice, deviceCalm, prefersCalm, setCalmChoice, untilStamp, type MomentKind } from '../timing';
import type { Backdrop } from '../sound';
import { fortuneLeft, fortuneTop } from '../fortune';
import { createFlash } from './flash';
import { createGuide } from './guide';
import { cycleTab, focusOpened, lockSiblings, replaceWithFocus } from './modal-focus';
import { momentOf, MOMENTS, type MomentId } from './moment';
import { CREDITS, FONTS, realmSeal, tallyLines, whenText } from './record';
import { SCALE_CHOICES, applyScale, choiceLabel, loadChoice, saveChoice, scaleButtonLabel } from './scale';
import { SAVE_VERSION, type SavePreview } from '../core/save';
import { downloadSave, importProblem, readPicked, saveSummary, savedAgo } from './savecard';
import { attachSupport } from './support';
import { goalLine, isImminent, josa, nextUnlock } from './nextgoal';
import { attachInkScroll } from './inkscroll';
import { agoText, loadLog, pushLine, saveLog, tabColumns, type LogLine } from './logbook';
import { climbProgress, danSize, rootStage, sealSlot, standingLine, veinState } from './hero';
import { ladderProgress, tabStates, unlockProgress, type TabState } from './tabs';
import { ladderLive, ladderShape, ladderSteps } from './ladder';
import { splitNumberUnit } from './number';
import { pulseOf } from './pulse';
import sprites from '../stage/sprites.json';
import achSealInk from './textures/seal-ink.webp';
import achTitleCrimson from './textures/title-crimson.webp';
import achTitleImperial from './textures/title-imperial.webp';
import achTitleJade from './textures/title-jade.webp';
import achTitleSilver from './textures/title-silver.webp';
import achTitleWood from './textures/title-wood.webp';
import slotImmortal from './textures/slot-immortal.webp';
import slotMortal from './textures/slot-mortal.webp';
import { backgroundFor, costumeFor, foeLook } from '../stage/stage';
import { ultFormTitle } from '../stage/juice';

const BANNER_MS = 2600;
const BANNER_MINOR_MS = 1600;

/**
 * 등선한 뒤 화면 틀의 색을 붙들어 두는 시간의 여유(밀리초).
 * 색은 낙관을 찍는 타이머가 푼다. 그 타이머가 다른 순간에 밀려 지워졌을 때만 이 여유가 지난 뒤의 갱신이 푼다
 */
const WORLD_HOLD_SLACK_MS = 250;

type BannerMoment = MomentKind | 'item' | 'tour' | 'treasure';
type BannerPicture = { title: string; item: ItemKey; prize?: string };

/** 큰 순간의 알림에 찍는 낙관 한자(3-2~3-6). MOMENT_KINDS의 모든 갈래에 대응한다 */
const MOMENT_SEAL: Record<MomentKind, string | null> = {
  minor: null,
  major: null,
  rebirth: '換',
  summit: '頂',
  ascend: '仙',
  kalpa: '劫',
  gate: '門',
};

function isMomentKind(kind: BannerMoment): kind is MomentKind {
  return (MOMENT_KINDS as readonly string[]).includes(kind);
}

import { readAmount, readSkillAmount, skillBuyLimit, type BuyAmount, type SkillBuyAmount } from './amount';
import { achievementsViewHtml, codexArt, codexViewHtml } from './annals-views';
import { realmTimelineSvg, runHistoryHtml } from './charts';
import { fortuneLore } from './fortune-lore';
import { attachHoldRepeat } from './hold';
import { ascendWarning, dormantText, relicWorks } from './mortal';
import { breakQiTip } from './preview';
import { sectLines, tributeGain } from './sectcalc';
import { escapeHtml } from './escape';
import { formLadder, type FormLadder } from './forms';
import { resolveShortcut, SHORTCUT_LIST, stepTab } from './shortcuts';
import { strokeFill } from './stroke';
import { thumbOf } from './thumbs';
import { drawerArt, drawerMasks, groupFontText, keepFontText, readFontText, RESET_ART } from './warm';
import { createToaster } from './toast';
import { attachInkTooltip, setTip } from './tooltip';
import { dots, tidy } from './wrap';

const UNLOCK_TEXT: Record<Extract<G.GameEvent, { type: 'unlock' }>['what'], string> = {
  duel: '검법과 비무가 열렸다',
  footwork: '신법이 열렸다',
  bodyGuard: '호체공이 열렸다',
  autoDuel: '비무 자동 진행이 열렸다',
  fortune: '기연이 열렸다',
  sect: '첫 제자가 찾아왔다',
  weapon: '대장간이 섰다',
  halls: '약방과 연무장이 섰다',
  meridian: '이제 경맥을 뚫을 수 있다',
  escort: '표국이 섰다',
  rebirth: '환골탈태가 열렸다',
  library: '장경각이 섰다',
  seclusion: '폐관실이 섰다',
  cave: '비동 탐험이 열렸다',
  ultimate: '절초를 깨쳤다',
  tournament: '무림대회의 초청장이 왔다',
  war: '문파 대전이 열렸다',
  automation: '자동 돌파와 자동 탐험이 열렸다',
  autoWar: '문파 대전 자동 출정이 열렸다',
  deathGate: '생사현관이 보인다. 자동 타통도 열렸다',
  autoTour: '무림대회 자동 출전이 열렸다',
  finalFive: '천하오절이 모습을 드러냈다',
  spiritVein: '오행 영맥을 정화할 수 있게 됐다',
  tribulation: '천겁을 넘길 수 있게 됐다',
  autoKalpa: '이제 천겁을 자동으로 넘길 수 있다',
  seal: '금제 수련을 할 수 있게 됐다',
  artifact: '법보를 벼릴 수 있게 됐다',
  artifactRefine: '벼린 법보를 연마할 수 있게 됐다',
  furnace: '연단로에 불이 들어왔다',
  beast: `영수 ${B.BEAST_NAME}가 곁에 왔다`,
  avatar: '분신이 하계 문파를 맡았다',
  branch: '하계에 분파를 세울 수 있게 됐다',
  kalpa: '천겁에 대비해 호심경을 벼릴 수 있다',
  lightningTemper: '천겁 번개를 끌어내려 인뢰 세례를 받을 수 있게 됐다',
};

function setText(node: HTMLElement, text: string): void {
  // 줄이 넘어갈 때 가운뎃점과 값이 앞말에서 떨어지지 않게 붙여서 적는다
  const tidied = tidy(text);
  if (node.textContent !== tidied) node.textContent = tidied;
}

/** 위쪽 띠 재화의 값을 숫자와 한글 단위(협주, 4-6)로 나눠 적는다 */
function setResValue(node: HTMLElement, formatted: string): void {
  if (node.dataset.raw === formatted) return;
  node.dataset.raw = formatted;
  const { num, unit } = splitNumberUnit(formatted);
  if (!unit) {
    node.textContent = num;
    return;
  }
  node.innerHTML = `${escapeHtml(num)}<span class="res-unit">${escapeHtml(unit)}</span>`;
}

function setHidden(node: HTMLElement, hidden: boolean): void {
  if (node.hidden !== hidden) node.hidden = hidden;
}

function setMeter(node: HTMLElement, ratio: number): void {
  const width = `${Math.round(Math.max(0, Math.min(1, ratio)) * 1000) / 10}%`;
  if (node.style.width !== width) node.style.width = width;
}

/**
 * 붓으로 그은 막대(.meter.stroke)가 얼마나 찼는지 적는다. 너비를 바꾸지 않고 --fill만 넘긴다.
 * 획은 늘 막대의 길이대로 놓여 있고, 스타일이 그만큼만 드러내고 그 끝에 붓끝을 얹는다. 너비를 줄이면 획이 함께 눌린다
 */
function setStroke(node: HTMLElement, ratio: number): void {
  const fill = String(strokeFill(ratio));
  if (node.style.getPropertyValue('--fill') !== fill) node.style.setProperty('--fill', fill);
}

/** 무공 한 가지. 책등에 이름을 세로로 쓴 무공서 한 권으로 그린다 */
function skillCard(id: SkillId): string {
  const def = B.SKILLS[id];
  return `
    <div class="book" tabindex="-1" data-id="card-${id}" hidden>
      <div class="book-spine" data-id="spine-${id}">${def.name}</div>
      <div class="book-body">
        <div class="card-head">
          <img class="manual-art" data-id="cover-${id}" alt="" />
          <span class="card-role" data-id="art-${id}">${def.role}</span>
          <span class="awakening-name" data-id="awaken-${id}" aria-hidden="true"></span>
          <span class="card-level" data-id="level-${id}"></span>
          <span class="training-gain" data-id="gain-${id}" role="status" aria-atomic="true"></span>
          <span class="manual-open" aria-hidden="true">개방</span>
        </div>
        <div class="card-effect">
          <span data-id="effect-${id}"></span>
          <button class="card-forms" data-id="forms-${id}" aria-expanded="false" aria-controls="forms-pop">
            <span class="form-dots" aria-hidden="true">${'<i></i>'.repeat(B.FORM_MILESTONES.length)}</span>
            <span class="form-now" data-id="form-now-${id}" hidden><i aria-hidden="true">式</i><span data-id="form-name-${id}"></span></span>
          </button>
        </div>
        <div class="card-milestone" data-id="ms-tip-${id}">
          <div class="meter small"><div class="meter-fill" data-id="msbar-${id}"></div></div>
          <button class="card-forms by-bar" data-id="forms-bar-${id}" aria-expanded="false" aria-controls="forms-pop">
            <span class="form-dots" aria-hidden="true">${'<i></i>'.repeat(B.FORM_MILESTONES.length)}</span>
          </button>
          <span class="awakening-gain" data-id="awaken-gain-${id}" aria-hidden="true"></span>
          <span data-id="ms-${id}"></span>
        </div>
        <button class="buy" data-id="buy-${id}"><span class="buy-label" data-id="buy-label-${id}">강화</span><kbd class="keycap" aria-hidden="true">${B.SKILL_ORDER.indexOf(id) + 1}</kbd><span class="buy-cost"><i class="buy-glyph" data-id="buy-glyph-${id}" aria-hidden="true">氣</i><span data-id="buy-cost-${id}"></span></span></button>
      </div>
    </div>
    <div class="book locked-book" data-id="slot-${id}" hidden>
      <div class="book-spine" data-id="slot-spine-${id}"></div>
      <div class="locked-book-body">
        <img class="locked-book-lock" data-id="slot-lock-${id}" alt="봉인된 무공서" />
        <div class="manual-preview" data-id="slot-preview-${id}" hidden>
          <img class="manual-sketch" data-id="slot-art-${id}" alt="" />
          <span class="manual-role">${def.role}</span>
          <strong class="locked-book-cond" data-id="slot-cond-${id}"></strong>
          <span class="locked-book-bar" aria-hidden="true"><i data-id="slot-fill-${id}"></i></span>
          <span data-id="slot-left-${id}"></span>
        </div>
      </div>
    </div>`;
}

type ItemKey = keyof typeof sprites.item;

/** 주 재화의 이름. 등선한 뒤로는 영력이다 */
function qiName(s: G.GameState): string {
  return s.ascended ? '영력' : '내공';
}

/** 깊은 폐관에서 돌아왔을 때 족자에 적을 줄들. 천겁을 넘겼으면 하락 화살표 대신 천겁 횟수와 지금 경지를 한 줄에 묶는다 */
export function seclusionReturnLines(
  report: G.SeclusionReport,
  ascended: boolean,
  events: readonly G.GameEvent[] = [],
): [string, string][] {
  const energy = ascended ? '영력' : '내공';
  const lines: [string, string][] = [];
  lines.push([energy, `+${formatNumber(report.qi)}`]);
  if (report.bonusQi > 0) lines.push(['그중 폐관실 몫', `+${formatNumber(report.bonusQi)}`]);
  if (report.silver > 0) lines.push(['은자', `+${formatNumber(report.silver)}`]);
  if (ascended) lines.push(...homecomingLines(report));
  if (report.kalpas > 0) {
    lines.push(['경지', `천겁 ${report.kalpas}회 · ${G.stageName(report.stageAfter)}에서 수련 중`]);
  } else if (report.stageAfter !== report.stageBefore) {
    lines.push(['경지', `${G.stageName(report.stageBefore)} → ${G.stageName(report.stageAfter)}`]);
  }
  // 선계에서 꺾는 것은 선방의 상대다
  if (report.foes > 0) {
    lines.push([ascended ? '선방' : '강호 서열', `${report.foes}명을 꺾었다`]);
  }
  const firstWins = events.flatMap((e) => e.type === 'duelEnd' && e.firstVictory ? [G.foeTitle(e.foe)] : []);
  if (firstWins.length) lines.push(['맞수 첫 승리', firstWins.join(' · ')]);
  if (report.levels > 0) lines.push([ascended ? '공법' : '무공', `+${report.levels}레벨`]);
  if (report.tourAfter > report.tourBefore) lines.push(['무림대회', `${report.tourBefore}연승 → ${report.tourAfter}연승`]);
  if (report.manuals > 0) lines.push(['비급', `${report.manuals}권을 해독했다`]);
  if (report.relics > 0) {
    const last = report.relicBefore + report.relics - 1;
    const name = B.RELICS[last].name;
    lines.push(['유물', report.relics === 1 ? name : `${name}까지 ${report.relics}점`]);
    if (last === B.RELICS.length - 1) lines.push(['비동 심층', '영천수의 샘이 열렸다']);
  }
  if (report.springs > 0) lines.push(['영천수', `${formatNumber(report.springs)}병을 길어 왔다`]);
  if (report.pills > 0) lines.push(['단약', `${formatNumber(report.pills)}알을 구웠다`]);
  // 비운 사이에 도겁에 닿아 금제가 풀렸으면 적는다
  for (const e of events) if (e.type === 'seal') lines.push(['금제', `${B.SEALS[e.index].name} 금제를 넘겼다`]);
  if (report.rivals > 0) lines.push(['문파 대전', `${report.rivals}곳을 복속시켰다`]);
  // 그사이에 새로 열린 기능이 있으면 맨 아래에 적는다
  for (const e of events) {
    if (e.type !== 'unlock' || (e.what === 'beast' && report.beastJoined)) continue;
    lines.push(['새로 열린 것', UNLOCK_TEXT[e.what]]);
  }
  return lines;
}

/**
 * 주인공 초상의 크기(rem). 원본에서의 키에 같은 값을 곱한다. 강호의 초상은 머리 위가 낮고 선계의 초상은 관이 높아서,
 * 띠의 키에 맞춰 늘이면 얼굴 크기가 복장마다 달라진다. 원본의 같은 길이를 같은 크기로 그리면 얼굴이 같은 크기, 같은 자리에 온다
 */
const PORTRAIT_REM_PER_PX = 0.0168;

// 화첩에 있는 차림은 그 이름을 따른다. 경지 전용 차림은 수집 보상과 관계없다.
const outfitNames = new Map(G.CODEX_ENTRIES.filter((entry) => entry.category === 'dress').map(({ file, name }) => [file, name]));
outfitNames.set('portrait-8.webp', '매화 무복');
outfitNames.set('portrait-9.webp', '현학 도포');
outfitNames.set('portrait-10.webp', '천옥 법의');
outfitNames.set('portrait-11.webp', '자란 도포');
outfitNames.set('portrait-12.webp', '청송 도포');
outfitNames.set('portrait-13.webp', '월영 선의');
outfitNames.set('portrait-14.webp', '금오 선의');
outfitNames.set('portrait-15.webp', '벽련 법의');
outfitNames.set('portrait-16.webp', '창룡 법의');
outfitNames.set('portrait-17.webp', '뇌운 법의');

/** 지금 복장의 초상과 높이. 관이 잘리지 않게 윗변은 CSS에서 맞춘다. */
function portraitOf(stage: number) {
  const info = sprites.portraits[costumeFor(stage)];
  const height = info.sourceHeight * PORTRAIT_REM_PER_PX;
  return { url: `${import.meta.env.BASE_URL}assets/${info.file}`, outfit: outfitNames.get(info.file) ?? '', height };
}

function itemUrl(name: ItemKey): string {
  return `${import.meta.env.BASE_URL}assets/${sprites.item[name].file}`;
}

/** 물건의 그림. 병기, 비급, 영약, 유물처럼 손에 잡히는 것은 도장 대신 그림을 놓는다 */
function item(name: ItemKey, id?: string): string {
  return `<img class="item"${id ? ` data-id="${id}"` : ''} src="${itemUrl(name)}" alt="" />`;
}

function setItem(node: HTMLImageElement, name: ItemKey): void {
  if (node.dataset.item === name) return;
  node.dataset.item = name;
  node.src = itemUrl(name);
}

/**
 * 업적 갈래에서만 쓰는 인장과 품계 명패의 그림. 스타일시트가 쓰는 것과 같은 파일이라 여기서 받아 두면 그 갈래를 처음 열 때 다시 받지 않는다.
 * 뒤의 둘은 선계의 품계라 등선한 뒤에만 보인다
 */
const ACH_ART_MORTAL = [achSealInk, achTitleWood, achTitleSilver, achTitleCrimson];
const ACH_ART_IMMORTAL = [achTitleJade, achTitleImperial];

function assetUrl(file: string): string {
  return `${import.meta.env.BASE_URL}assets/${file}`;
}

/**
 * 경락도의 맥 하나를 가리는 그림. 요소에 바로 적는다.
 * 전에는 CSS 변수(--vein)로 넘겼는데, 변수에 담긴 상대 주소는 그 변수를 쓰는 스타일시트의 자리에서 풀린다.
 * 빌드한 판은 상대 경로(./assets/)로 나가서 스타일시트가 있는 assets/ 아래의 assets/를 찾았고, 맥이 하나도 보이지 않았다
 */
function veinMask(index: number): string {
  const url = assetUrl(sprites.meridian[`meridian-${index}` as keyof typeof sprites.meridian].file);
  return `-webkit-mask-image:url('${url}');mask-image:url('${url}')`;
}

/** 영근 칸의 액자와 금제의 봉근 칸에 놓는 그림. 영근이 오를수록 자란다(rootStage) */
function rootSprite(stage: number) {
  return sprites.root[`root-${stage}` as keyof typeof sprites.root];
}

function rootUrl(stage: number): string {
  return assetUrl(rootSprite(stage).file);
}

/** 영근 그림의 1픽셀이 몇 rem인가. 다섯째 나무가 액자 안(4rem)을 채우고 첫 새싹은 그 3분의 1쯤이다 */
const ROOT_REM_PER_PX = 0.027;

/** 금제 다섯 칸의 그림. 봉한 것의 그림을 그대로 쓴다. 영수, 법보, 단약은 그 책갈피의 그림과 같다 */
const SEAL_ART: Record<B.SealKind, string> = {
  beast: assetUrl(sprites.beast.sit.file),
  artifact: itemUrl('item-artifact-0'),
  pill: itemUrl('item-pill'),
  root: rootUrl(5),
  sbone: assetUrl(sprites.root['item-sbone'].file),
};
const TALISMAN_URL = assetUrl(sprites.root['seal-talisman'].file);

/** 혈도의 한자. 구슬 위에 적는다. 그림에 새긴 한자는 틀리기 쉬워서 받지 않았다 */
const MERIDIAN_HANJA = ['帶', '衝', '陰蹻', '陽蹻', '陰維', '陽維', '任', '督', '玄關'];
const BEAD_URL = {
  stone: assetUrl(sprites.meridian['bead-stone'].file),
  jade: assetUrl(sprites.meridian['bead-jade'].file),
  gate: assetUrl(sprites.meridian['bead-gate'].file),
};

/** 경맥 카드 오른쪽의 혈도 인장 하나. 뚫지 않은 혈도는 돌 구슬, 뚫은 혈도는 쪽빛 옥, 생사현관은 붉은 옥패다 */
function meridianBead(name: string, index: number): string {
  const gate = index === B.MERIDIANS.length;
  const hanja = MERIDIAN_HANJA[index];
  // 생사현관은 인장 목록 밖, 아래 줄의 왼쪽에 놓여서 목록의 칸(li)이 아니다
  const tag = gate ? 'div' : 'li';
  return `<${tag} class="bead${gate ? ' gate' : ''}" data-bead="${index}"${gate ? ' data-id="death-gate" hidden' : ''}><span class="bead-stone${hanja.length > 1 ? ' two' : ''}"><img src="${gate ? BEAD_URL.gate : BEAD_URL.stone}" alt="" /><span>${hanja}</span></span><span class="bead-name">${name}</span></${tag}>`;
}

/** 강호 기록의 셈 딱지에 붙이는 그림. 그 셈을 대표하는 물건이나 사람이다. 그림이 없는 셈은 글만 적는다 */
const TALLY_ICON: Record<string, string> = {
  '무림대회 최고': itemUrl('item-token'),
  제자: assetUrl(sprites.tiers[0].file),
  비급: itemUrl('item-manual'),
  유물: itemUrl('item-relic-0'),
  '길어 온 영천수': itemUrl('item-spring'),
  '복속한 문파': assetUrl(sprites.banners[0].file),
  '법보(호심경 포함)': itemUrl('item-artifact-0'),
  '법보 연마': itemUrl('item-artifact-1'),
  단약: itemUrl('item-pill'),
  '하계 분파': assetUrl(sprites.gates[0].file),
  금제: assetUrl(sprites.root['seal-talisman'].file),
};

/** 처음으로 돌아가는 줄의 머리 그림. 그 일을 처음 했을 때 보이는 큰 순간의 그림을 띠로 잘라 쓴다 */
/**
 * 처음으로 돌아가는 줄(환골탈태, 등선의 문, 천겁). 머리 그림 띠, 지금과 넘긴 뒤의 배수, 다시 올라야 하는 길,
 * 돌아가는 것과 남는 것의 딱지, 단추가 차례로 놓인다. 설명 글을 읽지 않아도 무엇을 잃고 얻는지 보이게 한다
 */
function resetCard(id: keyof typeof RESET_ART, title: string, button: string, loseLabel: string, lose: string[], keep: string[], toggle = ''): string {
  const chips = (names: string[]) => names.map((name) => `<span>${name}</span>`).join('');
  return `<div class="row sheet card reset" data-id="${id}-row" tabindex="-1" role="group" aria-label="${title} 비교" hidden>
            <div class="reset-banner" data-art="${id}"><img data-id="${id}-art" alt="" /><span class="reset-title">${title}</span></div>
            <div class="reset-cmp" data-id="${id}-cmp">
              <span class="reset-num"><small data-id="${id}-now-cap"></small><b data-id="${id}-now"></b></span>
              <span class="reset-arrow" data-id="${id}-arrow" aria-hidden="true">→</span>
              <span class="reset-num after" data-id="${id}-after-box"><small data-id="${id}-gain"></small><b data-id="${id}-after"></b></span>
              ${toggle}
            </div>
            <div class="card-line wide" data-id="${id}-line"></div>
            <div class="card-bar" data-id="${id}-wait"><i data-id="${id}-bar"></i></div>
            ${id === 'rebirth' ? `<button class="life-next" data-id="life-next" hidden>
              <span><b data-id="life-goal"></b><small data-id="life-gap"></small></span>
              <strong data-id="life-view"></strong>
            </button>
            <div class="life-report">
              <b data-id="life-kept"></b>
              <span data-id="life-climb"></span>
            </div>` : ''}
            <dl class="reset-sets"><dt>${loseLabel}</dt><dd class="lose">${chips(lose)}</dd></dl>
            <div class="reset-foot">
              <dl class="reset-sets"><dt>남음</dt><dd>${chips(keep)}</dd></dl>
              <div class="card-act">
                ${id === 'rebirth' ? '<button class="life-stay" data-id="rebirth-stay" hidden>이번 생 유지</button>' : ''}
                <button class="primary" data-id="${button}"></button>
              </div>
            </div>
          </div>`;
}

/** 금제 다섯 칸. 넘긴 것에는 풀린 도장을, 지금 건 것에는 부적을 붙인다(sealSlot) */
function sealSlots(): string {
  return B.SEALS.map(
    (seal, i) =>
      `<li class="seal-slot" data-slot="${i}"><span class="seal-box"><img class="seal-obj" data-kind="${seal.kind}" src="${SEAL_ART[seal.kind]}" alt="" /><img class="seal-talisman" src="${TALISMAN_URL}" alt="" /><span class="seal seal-done-stamp" aria-hidden="true">解</span></span><span class="seal-name">${seal.name}</span></li>`,
  ).join('');
}

const VEIN_ELEMS = ['wood', 'fire', 'earth', 'metal', 'water'] as const;

function veinSlots(): string {
  return B.SPIRIT_VEINS.map(
    (vein, i) =>
      `<li class="vein-slot" data-vein-slot="${i}" data-elem="${VEIN_ELEMS[i]}"><span class="vein-box"><span class="vein-aura" aria-hidden="true"></span><img class="vein-orb" src="${assetUrl(sprites.veins[i].file)}" alt="" /><span class="seal vein-stamp" aria-hidden="true">${vein.glyph}</span></span><span class="vein-name">${vein.name}</span></li>`,
  ).join('');
}

function hallCard(id: B.HallId): string {
  const def = B.HALLS[id];
  return `
    <div class="entry workshop" data-id="hall-${id}" hidden>
      <div class="hall-scene">
        <img data-id="hall-art-${id}" alt="" />
        <div><b>${def.name}</b> <span data-id="hall-level-${id}"></span></div>
        <span class="hall-result" data-id="hall-result-${id}" role="status" aria-atomic="true"></span>
        <i aria-hidden="true">成</i>
      </div>
      <div class="card-effect" data-id="hall-effect-${id}"></div>
      <div class="card-milestone"><span data-id="hall-note-${id}"></span><span class="hall-shape" data-id="hall-shape-${id}"></span></div>
      <button class="buy" data-id="hall-buy-${id}"></button>
    </div>`;
}

/**
 * 분파 산문의 크기(rem). 원본에서의 키에 같은 값을 곱한다. 열 장을 같은 배율로 그려서 멀고 신비로운 곤륜의 문이 조금 더 우뚝하다
 */
const GATE_REM_PER_PX = 0.0078;

function tierCard(tier: B.DiscipleTierDef, index: number): string {
  return `
    <div class="entry tier" data-id="tier-${index}" tabindex="-1" hidden>
      <div class="tier-figure"><img data-id="pupil-${index}" alt="" /></div>
      <div class="card-head">
        <span class="card-name">${tier.name}</span>
        <span class="card-level" data-id="tier-count-${index}"></span>
      </div>
      <div class="card-effect" data-id="tier-effect-${index}"></div>
      <div class="card-milestone"><span data-id="tier-note-${index}"></span></div>
      <button class="buy" data-id="recruit-${index}"></button>
    </div>`;
}

/**
 * 화면의 틀. 왼쪽에는 주인공의 몸에 딸린 것(무대, 경지, 무공, 경맥, 환골탈태)을,
 * 오른쪽에는 몸 밖의 것(비무 상대, 문파, 전각)을 둔다. 환골탈태로 돌아가는 것과 남는 것의 경계와 같다.
 */
const TAB_ORDER: TabId[] = ['train', 'duel', 'sect', 'halls', 'cave', 'war', 'immortal', 'log'];
const TAB_NAMES: Record<TabId, string> = { train: '주인공', duel: '비무', sect: '문파', halls: '전각', cave: '비동', war: '대전', immortal: '선부', log: '기록' };
const TEMPLATE = `
  <svg class="defs" aria-hidden="true">
    <filter id="rough">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="noise" />
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.2" />
    </filter>
  </svg>
  <header class="top" data-id="top">
    <div class="brand"><span class="seal seal-brand" aria-hidden="true">武林</span><span class="brand-name" role="img" aria-label="무림 문파"></span></div>
    <div class="res res-qi"><span class="glyph" aria-hidden="true" data-id="qi-glyph">氣</span><span class="res-label" data-id="qi-label">내공</span><b data-id="qi"></b><span class="res-delta" data-id="delta-qi" aria-hidden="true"></span><span class="res-sub" data-id="rate"></span></div>
    <div class="res" data-id="fame-box"><span class="glyph" aria-hidden="true">名</span><span class="res-label">명성</span><b data-id="fame"></b><span class="res-delta" data-id="delta-fame" aria-hidden="true"></span><span class="res-sub" data-id="fame-standing"></span></div>
    <div class="res" data-id="silver-box" hidden><span class="glyph" aria-hidden="true">銀</span><span class="res-label">은자</span><b data-id="silver"></b><span class="res-delta" data-id="delta-silver" aria-hidden="true"></span><span class="res-sub" data-id="silver-rate"></span></div>
    <div class="res" data-id="bone-box" hidden><span class="glyph" aria-hidden="true">骨</span><span class="res-label">근골</span><b data-id="bone"></b><span class="res-delta" data-id="delta-bone" aria-hidden="true"></span><span class="res-sub" data-id="bone-mult"></span></div>
    <div class="res" data-id="root-box" hidden><span class="glyph" aria-hidden="true">根</span><span class="res-label">영근</span><b data-id="root"></b><span class="res-delta" data-id="delta-root" aria-hidden="true"></span><span class="res-sub" data-id="root-mult"></span></div>
    <div class="res" data-id="sbone-box" hidden><span class="glyph" aria-hidden="true">仙</span><span class="res-label">선골</span><b data-id="sbone"></b><span class="res-delta" data-id="delta-sbone" aria-hidden="true"></span><span class="res-sub" data-id="sbone-mult"></span></div>
    <div class="res" data-id="incense-box" hidden><span class="glyph" aria-hidden="true">香</span><span class="res-label">향화</span><b data-id="incense"></b><span class="res-delta" data-id="delta-incense" aria-hidden="true"></span><span class="res-sub" data-id="incense-rate"></span></div>
    <nav class="top-menu" aria-label="메뉴" data-id="top-menu"><button class="menu-btn" data-id="annals-open" aria-label="강호 기록" data-tip="강호 기록"><span class="glyph menu-annals" aria-hidden="true"></span><kbd class="keycap" aria-hidden="true">R</kbd><i class="menu-dot" data-id="annals-dot" hidden aria-hidden="true"></i></button><button class="menu-btn sound-quick" data-id="mute-quick"><span class="glyph menu-sound" aria-hidden="true"></span></button><button class="menu-btn" data-id="settings-open" aria-label="설정" data-tip="설정"><span class="glyph menu-settings" aria-hidden="true"></span><i class="menu-dot" data-id="save-dot" hidden aria-hidden="true"></i></button></nav>
  </header>
  <main class="layout">
    <section class="left">
      <div class="stage-wrap" tabindex="-1" aria-label="비무 무대" data-id="stage-wrap">
        <canvas data-id="stage"></canvas>
        ${prosperityStage}
        ${duelStamp}
        ${storyNote}
        ${encounterStrip}
        <div class="stage-seal" data-id="realm"><span class="stage-seal-base" aria-hidden="true"></span><span class="stage-seal-name" data-id="realm-name"></span><span class="stage-seal-sub" data-id="realm-sub"></span></div>
        <div class="stage-toasts" data-id="stage-toasts" aria-live="polite" aria-atomic="false"></div>
        <button class="fortune" data-id="fortune" hidden>
          <span class="fortune-body" aria-hidden="true">
            <span class="fortune-glow"></span>
            <span class="fortune-ring"></span>
            <span class="fortune-mark" data-id="fortune-mark">緣</span>
          </span>
          <span class="fortune-time" data-id="fortune-time"></span>
        </button>
        <div class="fortune-gain" data-id="fortune-gain" hidden></div>
        <div class="fortune-boost-pill" data-id="fortune-boost" hidden></div>
        <div class="banner" data-id="banner" data-moment="item" hidden>
          <div class="break-scroll" aria-hidden="true"><img data-id="break-art" alt="" /></div>
          <div class="break-label" data-id="break-origin"></div>
          <img class="treasure-art" data-id="treasure-art" alt="" />
          <i class="treasure-crown" aria-hidden="true" style="--treasure-beat:${TREASURE_BEAT_MS}ms"></i>
          <img class="banner-item" data-id="banner-item" alt="" hidden />
          <div class="treasure-label" data-id="treasure-label" hidden></div>
          <div class="banner-head">
            <div class="banner-title" data-id="banner-title"></div>
            <i class="seal banner-seal" data-id="banner-seal" aria-hidden="true" hidden></i>
          </div>
          <div class="break-effect" data-id="break-effect" hidden></div>
          <div class="break-outfit" data-id="break-outfit"></div>
          <div class="banner-sub" data-id="banner-sub"></div>
        </div>
        <div class="return" data-id="return" hidden>
          <div class="return-scroll" data-id="return-scroll">
            <div class="return-head">
              <div class="return-title" data-id="return-title"></div>
              <button data-id="return-close">확인</button>
            </div>
            <div class="return-body" data-id="return-body" tabindex="0" role="region" aria-label="폐관 수확">
              <ul class="return-lines" data-id="return-lines"></ul>
            </div>
            <div class="return-advice" data-id="return-advice" hidden>
              <img data-id="return-art" alt="" />
              <span data-id="return-text" id="return-text"></span>
              <button data-id="return-action" aria-describedby="return-text" hidden></button>
            </div>
          </div>
        </div>
        <div class="stage-notice" data-id="seclusion" role="status" hidden>
          <div class="notice-head">
            <div class="notice-title" data-id="seclusion-title"></div>
            <button class="notice-act" data-id="seclusion-act" hidden>저장 열기</button>
            <button data-id="seclusion-close">확인</button>
          </div>
          <div class="notice-text" data-id="seclusion-text"></div>
        </div>
      </div>
      <div class="realm-tools">
      <div class="row sheet" data-id="realm-row" tabindex="-1" role="group" aria-label="경지 돌파">
        <div class="realm-goal">
          <div class="row-title" data-id="realm-goal"></div>
          <button type="button" class="realm-next" data-id="realm-next"><i aria-hidden="true">新</i><span data-id="realm-next-text"></span></button>
        </div>
        <div class="realm-meters" data-id="realm-meters">
          <div class="realm-meter"><span data-id="break-qi-label">내공</span><div class="meter stroke" data-id="break-qi-bar"><div class="meter-fill"></div></div><span class="realm-val" data-id="break-qi"></span></div>
          <div class="realm-meter"><span>명성</span><div class="meter stroke ink" data-id="break-fame-bar"><div class="meter-fill"></div></div><span class="realm-val" data-id="break-fame"></span></div>
        </div>
        <label class="toggle" data-id="auto-break-box" hidden><input type="checkbox" data-id="auto-break" /> 자동 돌파</label>
        <button class="primary" data-id="break"><i class="break-emblem" aria-hidden="true"></i><span data-id="break-label">돌파</span><kbd class="keycap" aria-hidden="true">B</kbd></button>
      </div>
      ${returnClimbMarkup}
      </div>
      <div class="row actions">
        <button class="act" data-id="breath"><i class="act-emb" data-id="breath-emb" aria-hidden="true">氣</i><span class="act-text"><b>호흡 가속<kbd class="keycap" aria-hidden="true">Space</kbd></b><small data-id="breath-sub"></small></span></button>
        <button class="practice-link" data-id="practice-link" hidden>
          <b>심법 보기</b><span data-id="practice-hint"></span>
        </button>
        <button class="act" data-id="challenge" hidden><i class="act-emb" aria-hidden="true">戰</i><span class="act-text"><b><span data-id="challenge-label">도전</span><kbd class="keycap" aria-hidden="true">D</kbd></b><small data-id="challenge-sub"></small></span></button>
        <label class="toggle" data-id="auto-box" hidden><input type="checkbox" data-id="auto" /> 비무 자동 진행</label>
        <button class="act" data-id="ult" hidden><i class="act-emb" data-id="ult-emb" aria-hidden="true">絶</i><span class="act-text"><b>절초<kbd class="keycap" aria-hidden="true">F</kbd></b><small data-id="ult-sub"></small></span></button>
        <label class="toggle" data-id="auto-ult-box" hidden><input type="checkbox" data-id="auto-ult" /> 절초 자동 발동</label>
        <span class="hint" data-id="duel-hint" role="status"></span>
        <button class="battle" data-id="battle" hidden><span data-id="battle-health"></span><b>무대 보기</b></button>
      </div>
      <div class="row skills-head">
        <span class="row-title" data-id="skills-title">무공</span>
        <span class="training-funds" data-id="training-funds"></span>
        <label class="toggle" data-id="auto-upgrade-box" hidden><input type="checkbox" data-id="auto-upgrade" /> 대리 강화</label>
        <div class="segmented" data-id="amount">
          <button data-amount="1">1레벨씩</button>
          <button data-amount="10">10레벨씩</button>
          <button data-amount="next">다음 초식</button>
          <button data-amount="max">최대</button>
        </div>
      </div>
      <div class="skills" data-id="skills">
        ${B.SKILL_ORDER.map(skillCard).join('')}
        <div class="forms-pop" id="forms-pop" data-id="forms-pop" role="group" hidden></div>
      </div>
    </section>
    <aside class="right">
      <div class="ledger" data-id="ledger">
        <div class="tabs" data-id="tabs">
          ${TAB_ORDER.map((id, i) => `<button data-tab="${id}" data-name="${TAB_NAMES[id]}">
            <i class="tab-jewel" style="--tab-cell:${(i % 3) * 50}% ${Math.floor(i / 3) * 50}%" aria-hidden="true"></i>
            <img class="tab-lock" alt="" aria-hidden="true" />
            <span class="tab-progress" aria-hidden="true"><i></i></span>
            <span class="tab-name">${TAB_NAMES[id]}</span><i class="dot" hidden></i>
          </button>`).join('')}
        </div>
        <div class="tab-panel train-panel" data-panel="train" hidden>
          <div class="hero-band" data-id="hero-band">
            <img class="hero-band-portrait" data-id="hero-portrait" alt="" />
            <span class="hero-outfit" data-id="hero-outfit"></span>
            <div class="hero-band-text">
              <div class="hero-band-head">
                <div class="hero-band-name" data-id="hero-band-name"></div>
                <span class="hero-title-badge" data-id="hero-title" hidden></span>
              </div>
              <div class="hero-band-sub" data-id="hero-band-sub"></div>
              <dl class="hero-band-stats" data-id="hero-band-stats"></dl>
            </div>
          </div>
          ${road}
          <div class="row sheet card meridian" data-id="meridian-row" hidden>
            <div class="meridian-frame" aria-hidden="true">
              <div class="meridian-fig">
                <img class="meridian-body" src="${assetUrl(sprites.meridian['meridian-body'].file)}" alt="" />
                ${B.MERIDIANS.map((_, i) => `<span class="vein" data-vein="${i}"><i style="${veinMask(i)}"></i></span>`).join('')}
                <span class="meridian-dan" data-id="meridian-dan"></span>
                <span class="meridian-crown" data-id="meridian-crown" hidden></span>
              </div>
            </div>
            <div class="meridian-side">
              <div class="card-head"><span class="row-title">경맥</span><span class="card-stat">내공 생산 <b class="meridian-mult" data-id="meridian-effect"></b></span></div>
              <ol class="meridian-beads">${B.MERIDIANS.map((name, i) => meridianBead(name, i)).join('')}</ol>
            </div>
            <div class="card-act">
              ${meridianBead(B.DEATH_GATE_NAME, B.MERIDIANS.length)}
              <label class="toggle" data-id="auto-meridian-box" hidden><input type="checkbox" data-id="auto-meridian" /> 자동 타통</label>
              <button data-id="meridian-open"></button>
            </div>
          </div>
          ${resetCard('rebirth', '환골탈태', 'rebirth', '돌아감', ['내공', '무공', '경지', '경맥', '서열', '명성'], ['문파', '병기', '비급'])}
          ${resetCard('summit', '등선의 문', 'ascend', '사라짐', ['내공', '무공', '경지', '경맥', '서열', '명성', '근골'], ['문파', '병기', '비급', '유물'])}
          <div class="row sheet card grow" data-id="root-row" hidden>
            <div class="grow-frame"><img data-id="root-art" alt="" /></div>
            <div class="grow-body">
              <div class="card-head">
                <span class="row-title">영근</span>
                <button class="info" data-info="root-note" aria-label="영근이란" aria-expanded="false">i</button>
                <b class="grow-num" data-id="root-num"></b>
                <span class="card-stat" data-id="root-text"></span>
              </div>
              <div class="card-bar"><i data-id="root-bar"></i></div>
              <div class="card-line"><span data-id="root-have"></span><span data-id="root-cost"></span></div>
            </div>
            <p class="card-note" data-id="root-note" hidden>향화를 바쳐 기른다. 향화는 하계 문파가 올려 보낸다. 제자와 복속 문파가 많을수록 향화가 더 쌓인다. 영근 하나마다 영력 생산이 늘어난다</p>
            <div class="card-act"><button data-id="root-grow">영근 기르기</button></div>
          </div>
          <div class="row sheet card spirit-veins" data-id="vein-row" hidden>
            <div class="card-head">
              <span class="row-title">오행 영맥</span>
              <button class="info" data-info="vein-note" aria-label="오행 영맥이란" aria-expanded="false">i</button>
              <span class="vein-count" data-id="vein-count"></span>
              <span class="card-stat">영력 생산 <b class="vein-mult" data-id="vein-effect"></b></span>
            </div>
            <p class="card-note" data-id="vein-note" hidden>영력으로 영맥 다섯 줄기를 차례로 정화한다. 한 줄기마다 영력 생산이 ${B.SPIRIT_VEIN_MULT}배가 되며, 천겁을 넘겨도 남는다</p>
            <div class="vein-array" data-id="vein-array">
              <div class="vein-conduit" aria-hidden="true"><i class="vein-conduit-fill" data-id="vein-conduit-fill"></i></div>
              <ol class="vein-slots" data-id="vein-slots">${veinSlots()}</ol>
            </div>
            <div class="card-bar vein-bar"><i data-id="vein-bar"></i></div>
            <div class="card-line"><span data-id="vein-have"></span><span data-id="vein-cost"></span></div>
            <div class="card-act"><button class="vein-btn" data-id="vein-purify"></button></div>
          </div>
          ${resetCard('kalpa', '천겁', 'tribulate', '돌아감', ['영력', '공법', '경지', '선방', '명성'], ['법보', '단약', '영수', '영근', '하계'], '<label class="toggle" data-id="auto-kalpa-box" hidden><input type="checkbox" data-id="auto-kalpa" /> 자동</label>')}
          <div class="row sheet card" data-id="seal-row" hidden>
            <div class="card-head">
              <span class="row-title">금제</span>
              <button class="info" data-info="seal-rule" aria-label="금제란" aria-expanded="false">i</button>
              <span class="card-stat" data-id="seal-count"></span>
            </div>
            <p class="card-note" data-id="seal-rule" hidden>선계에서 얻은 것 하나를 봉한 채로 천겁을 넘기고, ${G.stageName(B.STAGE_TRIBULATION)}에 다시 오르면 풀린다. 하나 넘길 때마다 영력 생산이 ${B.SEAL_MULT}배가 된다. 중간에 풀면 넘긴 것으로 치지 않는다</p>
            <ol class="seal-slots" data-id="seal-slots">${sealSlots()}</ol>
            <div class="card-line wide" data-id="seal-text"></div>
            <div class="card-bar" data-id="seal-wait"><i data-id="seal-bar"></i></div>
            <div class="card-act">
              <button class="ghost" data-id="seal-lift" hidden></button>
              <button class="primary" data-id="seal-start"></button>
            </div>
          </div>
          <div class="done-group" data-id="done-group" hidden>
            <div class="done-label">이룬 것</div>
            <div class="done-strip" data-id="vein-done" hidden>
              <span class="row-title">오행 영맥</span>
              <ol class="vein-slots mini">${veinSlots()}</ol>
              <span class="done-text" data-id="vein-done-text"></span>
            </div>
            <div class="done-strip" data-id="seal-done" hidden>
              <span class="row-title">금제</span>
              <ol class="seal-slots mini">${sealSlots()}</ol>
              <span class="done-text" data-id="seal-done-text"></span>
            </div>
            <div class="done-strip" data-id="true-row" hidden>
              <img class="done-thumb" src="${assetUrl(sprites.gateTrue.file)}" alt="" />
              <span class="row-title">선계의 문</span>
              <span class="done-text" data-id="true-text"></span>
              <button class="ghost" data-id="ending-again">끝맺음 다시 보기</button>
            </div>
          </div>
          <div class="hero-sheet">
            <div class="hero-head"><span class="hero-realm" data-id="hero-realm"></span></div>
            <div class="hero-time" data-id="clock"></div>
            <table class="compare hero-calc" data-id="hero-calc"></table>
          </div>
        </div>
        <div class="tab-panel" data-panel="duel">
          ${duelBook}
          <div class="entry tour" data-id="tour-card" hidden>
            <div class="card-head">${item('item-token')}<span class="card-name">무림대회</span><span class="card-level" data-id="tour-best"></span></div>
            <div class="tour-line"><span data-id="tour-effect"></span><span>지금 <b data-id="tour-mult"></b></span></div>
            <div class="tour-state">
              <span class="tour-note" data-id="tour-note"></span>
              <div class="meter small tour-bar" data-id="tour-bar-box"><div class="meter-fill ink" data-id="tour-bar"></div></div>
              <button class="buy" data-id="tour-enter">출전</button>
            </div>
            <label class="toggle" data-id="auto-tour-box" hidden><input type="checkbox" data-id="auto-tour" /> 자동 출전</label>
          </div>
          <div class="ladder" data-id="ladder" hidden>
            <div class="ladder-head"><span class="ladder-title" data-id="ladder-title"></span><span class="ladder-sub" data-id="ladder-sub"></span></div>
            <button class="ladder-toggle" data-id="ladder-toggle" aria-expanded="false" aria-controls="ladder-rows" hidden>
              <span class="ladder-faces" data-id="ladder-faces" aria-hidden="true"></span>
              <b data-id="ladder-preview"></b><i aria-hidden="true"></i>
            </button>
            <div id="ladder-rows" data-id="ladder-rows" hidden></div>
          </div>
          <div class="peak" data-id="peak" hidden>
            <div class="ladder-head"><span class="ladder-title" data-id="peak-title"></span><span class="ladder-sub" data-id="peak-sub"></span></div>
            <div class="peak-main">
              <div class="peak-figure" aria-hidden="true"><img data-id="peak-img" alt="" /><span class="seal peak-seal" data-id="peak-seal"></span></div>
              <div class="peak-body">
                <div class="peak-name" data-id="peak-name"></div>
                <div class="peak-text" data-id="peak-text"></div>
              </div>
            </div>
            <div class="peak-row" data-id="peak-row"></div>
          </div>
        </div>
        <div class="tab-panel" data-panel="sect" hidden>
          <div class="cave-supply" data-id="cave-supply" hidden>
            <div><b data-id="supply-goal"></b><span data-id="supply-price"></span></div>
            <button data-id="supply-hire">영입 보기</button>
            <button data-id="supply-back">비동 보기</button>
          </div>
          <div class="chapter chapter-sect">
            <img data-id="chapter-sect" alt="" />
            <small data-id="sect-season"></small>
            <b data-id="sect-count"></b>
            <span data-id="sect-income"></span>
            <button class="yard-open" data-id="yard-from-sect" aria-haspopup="dialog">산문 둘러보기 ›</button>
          </div>
          <div class="sect-albums">
            <button class="sect-read" data-id="prosperity-read" aria-haspopup="dialog" hidden>문파의 번영 <span data-id="prosperity-next"></span></button>
            <button class="sect-read" data-id="life-read" aria-haspopup="dialog" hidden>문파의 하루 <span data-id="life-day-name"></span></button>
          </div>
          <div class="tab-note">
            <label class="toggle" data-id="auto-sect-box" hidden><input type="checkbox" data-id="auto-sect-near" /> 분신에게 문파 맡기기</label>
            <div class="recruit-amount" data-id="recruit-amount">
              <span>영입</span>
              <div class="paper-segmented">
                <button data-amount="1">1명</button>
                <button data-amount="10">10명</button>
                <button data-amount="max">최대</button>
              </div>
            </div>
          </div>
          ${B.DISCIPLE_TIERS.map(tierCard).join('')}
          <button class="sect-read" data-id="sect-read">첫 제자 소하의 수기 <span>연대기에서 읽기 ›</span></button>
          <div class="hero-sheet sect-sheet">
            <div class="hero-head"><span class="hero-realm">문파의 셈</span></div>
            <table class="compare hero-calc" data-id="sect-calc"></table>
          </div>
        </div>
        <div class="tab-panel" data-panel="halls" hidden>
          <div class="chapter chapter-halls">
            <img data-id="chapter-halls" alt="" />
            <b data-id="halls-count"></b>
            <span data-id="halls-note"></span>
            <button class="yard-open" data-id="yard-from-halls" aria-haspopup="dialog">산문 둘러보기 ›</button>
          </div>
          <div class="entry" data-id="weapon-card" hidden>
            <div class="card-head">${item('item-weapon-0', 'weapon-item')}<span class="card-name">대장간</span><span class="card-level" data-id="weapon-name"></span></div>
            <div class="card-effect" data-id="weapon-effect"></div>
            <div class="card-milestone"><span data-id="weapon-next"></span></div>
            <button class="buy" data-id="forge"></button>
          </div>
          <div class="entry" data-id="elixir-card" hidden>
            <div class="card-head">${item('item-elixir')}<span class="card-name">약방</span><span class="card-level" data-id="elixir-state"></span></div>
            <div class="card-effect" data-id="elixir-effect"></div>
            <div class="card-milestone"><span data-id="elixir-note"></span></div>
            <button class="buy" data-id="elixir"></button>
          </div>
          ${B.HALL_ORDER.map(hallCard).join('')}
          <div class="entry" data-id="library-card" hidden>
            <div class="card-head">${item('item-manual')}<span class="card-name">장경각</span><span class="card-level" data-id="library-count"></span></div>
            <div class="card-effect" data-id="library-effect"></div>
            <div class="card-milestone">
              <div class="meter small" data-id="library-meter"><div class="meter-fill" data-id="library-bar"></div></div>
              <span data-id="library-note"></span>
            </div>
            <button class="buy" data-id="study"></button>
          </div>
        </div>
        <div class="tab-panel" data-panel="cave" hidden>
          <div data-id="grotto-home">
            <section class="grotto" data-id="grotto">
              ${grottoLandscape}
              <div class="tab-note" data-id="cave-auto-note" hidden>
                <span>돌아오는 대로 다음 탐험대를 보낸다</span>
                <label class="toggle"><input type="checkbox" data-id="auto-explore" /> 자동 탐험</label>
              </div>
              <div class="entry" data-id="cave-entry" tabindex="-1">
                <div class="card-head">${item('item-relic-0', 'cave-item')}<span class="card-name" data-id="cave-prize"></span><span class="card-level" data-id="cave-count"></span></div>
                <div class="card-effect" data-id="cave-relic"></div>
                <div class="card-milestone">
                  <div class="meter small" data-id="cave-meter"><div class="meter-fill" data-id="cave-bar"></div></div>
                  <span data-id="cave-note"></span>
                </div>
                <button class="buy" data-id="explore"></button>
                <button class="buy" data-id="cave-to-sect" hidden>문파에서 충원</button>
              </div>
              ${grottoGallery}
            </section>
          </div>
          <div class="cave-trail">
            <div><b data-id="trail-title"></b><span data-id="trail-next"></span></div>
            <button data-id="trail-furnace" hidden>연단로 보기</button>
          </div>
          <div class="vault board">
            <div class="vault-title">비고<span class="vault-count" data-id="relic-count"></span><small data-id="vault-hint" hidden>보물을 눌러 다시 보기</small></div>
            ${B.RELICS.map((_, i) => `<button class="relic" disabled data-id="vault-show-${i}" data-relic="${i}" aria-haspopup="dialog">${item(`item-relic-${i}` as ItemKey, `vault-icon-${i}`)}<span class="relic-name"></span><span class="relic-effect"></span></button>`).join('')}
            <button class="relic spring" data-id="vault-show-${B.RELICS.length}" disabled aria-haspopup="dialog" hidden>${item('item-spring', `vault-icon-${B.RELICS.length}`)}<span class="relic-name" data-id="spring-count"></span><span class="relic-effect" data-id="spring-effect"></span></button>
          </div>
        </div>
        <div class="tab-panel" data-panel="war" hidden>
          <div data-id="campaign-home">
            <section class="campaign" data-id="campaign">
              ${atlasHtml()}
              <div class="tab-note">
                <span data-id="war-power"></span>
              </div>
              <div class="entry" data-id="war-entry">
                <div class="card-head">${item('item-drum')}<span class="card-name" data-id="war-rival"></span><span class="card-level" data-id="war-count"></span></div>
                <div class="card-effect" data-id="war-effect"></div>
                <div class="card-milestone">
                  <div class="meter small" data-id="war-meter"><div class="meter-fill ink" data-id="war-bar"></div></div>
                  <span data-id="war-note"></span>
                </div>
                <div class="entry-act" data-id="war-act">
                  <button class="buy" data-id="march"></button>
                  <label class="toggle" data-id="auto-war-box" hidden><input type="checkbox" data-id="auto-war" /> 자동 출정</label>
                </div>
              </div>
            </section>
          </div>
          <div class="entry" data-id="branch-entry" hidden>
            <div class="card-head">${item('item-gate', 'branch-item')}<span class="card-name" data-id="branch-name"></span><span class="card-level" data-id="branch-count"></span></div>
            <div class="card-effect" data-id="branch-effect"></div>
            <div class="card-milestone">
              <div class="meter small" data-id="branch-meter"><div class="meter-fill ink" data-id="branch-bar"></div></div>
              <span data-id="branch-note"></span>
            </div>
            <button class="buy" data-id="branch-build"></button>
          </div>
          <div class="relic" data-id="tribute-row" hidden><span class="relic-name">조공</span><span class="relic-effect" data-id="tribute-effect"></span></div>
          <div class="vault" data-id="branch-vault" hidden>
            <div class="vault-title">하계 분파<span class="vault-count" data-id="branch-vault-count"></span></div>
            <div class="relic" data-id="branch-row" hidden><span class="relic-name">향화</span><span class="relic-effect" data-id="branch-mult"></span></div>
            <div class="gate-board">${B.BRANCHES.map(
              (branch, i) => `<div class="gate-cell" data-id="branch-gate-${i}"><div class="gate-figure"><img src="${import.meta.env.BASE_URL}assets/${sprites.gates[i].file}" alt="" style="height:${(sprites.gates[i].sourceHeight * GATE_REM_PER_PX).toFixed(3)}rem" /></div><span>${branch.name.replace(/ 분파$/, '')}</span></div>`,
            ).join('')}</div>
          </div>
        </div>
        <div class="tab-panel" data-panel="immortal" hidden>
          ${atelierTemplate}
          ${immortalLetter}
          <div class="entry" data-id="artifact-entry">
            <div class="card-head">${item('item-artifact-0', 'artifact-item')}<span class="card-name" data-id="artifact-name"></span><span class="card-level" data-id="artifact-count"></span></div>
            <div class="card-effect" data-id="artifact-effect"></div>
            <div class="card-milestone"><span data-id="artifact-note"></span></div>
            <button class="buy" data-id="artifact-forge"></button>
          </div>
          <div class="entry" data-id="artifact-refine-entry" hidden>
            <div class="card-head">${item('item-artifact-0', 'artifact-refine-item')}<span class="card-name" data-id="artifact-refine-name"></span><span class="card-level" data-id="artifact-refine-count"></span></div>
            <div class="card-effect" data-id="artifact-refine-effect"></div>
            <div class="card-milestone">
              <div class="meter small" data-id="artifact-refine-meter"><div class="meter-fill" data-id="artifact-refine-bar"></div></div>
              <span data-id="artifact-refine-note"></span>
            </div>
            <button class="buy refine-btn" data-id="artifact-refine"></button>
          </div>
          <div class="entry" data-id="furnace-entry" tabindex="-1" hidden>
            <div class="card-head">${item('item-furnace', 'furnace-item')}<span class="card-name">연단로</span><span class="card-level" data-id="furnace-count"></span></div>
            <div class="card-effect" data-id="furnace-effect"></div>
            <div class="card-milestone">
              <div class="meter small" data-id="furnace-meter"><div class="meter-fill" data-id="furnace-bar"></div></div>
              <span data-id="furnace-note"></span>
            </div>
            <div class="entry-foot">
              <label class="toggle"><input type="checkbox" data-id="auto-bake" /> 이어 굽기</label>
              <span class="hint" data-id="furnace-stock"></span>
            </div>
            <button class="buy" data-id="bake"></button>
            <button class="buy" data-id="furnace-to-cave" hidden>비동 보기</button>
          </div>
          ${bondTemplate}
          <div class="entry" data-id="beast-entry" hidden>
            <div class="card-head"><img class="item" data-id="beast-item" alt="" /><span class="card-name">${B.BEAST_NAME}</span><span class="card-level" data-id="beast-level"></span></div>
            <div class="card-effect" data-id="beast-effect"></div>
            <div class="card-milestone">
              <div class="meter small"><div class="meter-fill" data-id="beast-bar"></div></div>
              <span data-id="beast-note"></span>
            </div>
            <button class="buy" data-id="beast-buy"></button>
          </div>
          <div class="entry" data-id="avatar-entry" hidden>
            <div class="card-head"><img class="item avatar-item" data-id="avatar-item" alt="" /><span class="card-name">분신</span><span class="card-level" data-id="avatar-state"></span></div>
            <div class="card-effect" data-id="avatar-effect"></div>
            <div class="card-milestone"><span data-id="avatar-note"></span></div>
            <div class="entry-foot">
              <label class="toggle"><input type="checkbox" data-id="auto-sect" /> 분신에게 문파 맡기기</label>
              <span class="hint" data-id="avatar-count"></span>
            </div>
          </div>
          <div class="entry" data-id="kalpa-entry" hidden>
            <div class="card-head">${item('item-artifact-5', 'guard-item')}<span class="card-name">${B.GUARD.name}</span><span class="card-level" data-id="guard-state"></span></div>
            <div class="card-effect" data-id="guard-effect"></div>
            <div class="card-milestone guard-forecast">
              <div class="guard-bolts" data-id="guard-bolts" aria-hidden="true">${'<i></i>'.repeat(B.KALPA_BOLTS)}</div>
              <span data-id="kalpa-note"></span>
            </div>
            <button class="buy" data-id="guard-forge"></button>
          </div>
          <div class="entry" data-id="lightning-temper-entry" hidden>
            <div class="card-head">
              <span class="temper-seal" aria-hidden="true">雷</span>
              <span class="card-name" data-id="lightning-temper-name">인뢰 세례</span>
              <span class="card-level" data-id="lightning-temper-count"></span>
            </div>
            <div class="card-effect" data-id="lightning-temper-effect"></div>
            <ol class="temper-steps" data-id="lightning-temper-steps">
              ${B.LIGHTNING_TEMPERS.map(
                (step, i) =>
                  `<li class="temper-step" data-temper="${i}" title="${step.name} · 번개 ${step.bolts}줄기 · 영력 생산 ×${B.LIGHTNING_TEMPER_MULT}"><span class="temper-glyph">${step.glyph}</span><span class="temper-bolts">${step.bolts}줄기</span></li>`,
              ).join('')}
            </ol>
            <div class="card-milestone">
              <div class="meter small" data-id="lightning-temper-meter"><div class="meter-fill" data-id="lightning-temper-bar"></div></div>
              <span data-id="lightning-temper-note"></span>
            </div>
            <button class="buy temper-btn" data-id="lightning-temper"></button>
          </div>
          <div class="vault board five">
            <div class="vault-title">법보<span class="vault-count" data-id="artifact-shelf-count"></span></div>
            ${B.ARTIFACTS.map((_, i) => `<div class="relic" data-artifact="${i}">${item(`item-artifact-${i}` as ItemKey, `artifact-icon-${i}`)}<span class="refine-stamp" aria-hidden="true">鍊</span><span class="relic-name"></span><span class="relic-effect"></span></div>`).join('')}
          </div>
        </div>
        <div class="tab-panel" data-panel="log" hidden>
          <ul class="log" data-id="log"></ul>
          <div class="hint log-empty" data-id="log-empty">아직 적힌 일이 없다</div>
        </div>
        <div class="tab-panel locked-panel" data-panel="locked" data-id="locked-panel" hidden>
          <img class="locked-art" data-id="locked-art" alt="" aria-hidden="true" />
          <div class="locked-name" data-id="locked-name" tabindex="-1"></div>
          <div class="locked-cond" data-id="locked-cond"></div>
          <div class="locked-now" data-id="locked-now"></div>
          <div class="locked-bar" data-id="locked-bar" hidden><i></i></div>
          <div class="locked-ladder" data-id="locked-ladder" hidden></div>
        </div>
      </div>
    </aside>
  </main>
  <div class="annals-modal" data-id="annals-panel" role="dialog" aria-modal="true" aria-label="강호 기록" hidden>
    <div class="sheet annals-panel" data-id="annals-sheet">
      <div class="annals-head">
        <h2 class="annals-title">강호 기록</h2>
        <span class="annals-title-badge" data-id="annals-title-badge" hidden></span>
        <span class="annals-sub" data-id="annals-count"></span>
        <button class="ghost" data-id="annals-close">닫기</button>
      </div>
      <div class="annals-tabs" role="tablist" aria-label="강호 기록 갈래">
        <button class="annals-tab on" role="tab" aria-selected="true" data-annals-tab="chronicle">연대기</button>
        <button class="annals-tab" role="tab" aria-selected="false" data-annals-tab="people">인물첩</button>
        <button class="annals-tab" role="tab" aria-selected="false" data-annals-tab="stats">통계</button>
        <button class="annals-tab" role="tab" aria-selected="false" data-annals-tab="codex">강호 화첩<i class="tab-dot" data-id="codex-dot" hidden aria-hidden="true"></i></button>
        <button class="annals-tab" role="tab" aria-selected="false" data-annals-tab="achievements">업적 · 칭호<i class="tab-dot" data-id="ach-dot" hidden aria-hidden="true"></i></button>
      </div>
      <div class="annals-body" data-id="annals-body">
        <div class="annals-pane" data-annals-pane="chronicle">
          <div class="annals-strip" data-id="annals-strip"></div>
          ${realmGallery}
          ${prosperityGallery}
          ${lifeGallery}
          ${storyBook}
          ${encounterBook}
          <ol class="annals-list" data-id="annals-list"></ol>
        </div>
        <div class="annals-pane" data-annals-pane="people" hidden>${peopleTemplate}</div>
        <div class="annals-pane" data-annals-pane="stats" hidden>
          <div class="stats-summary" data-id="stats-summary">
            <div class="stats-kpi"><span></span><b></b></div>
            <div class="stats-kpi"><span></span><b></b></div>
            <div class="stats-kpi"><span></span><b></b></div>
            <div class="stats-kpi"><span></span><b></b></div>
          </div>
          <div class="annals-stats" data-id="annals-stats"></div>
          <div class="annals-tally" data-id="annals-tally" hidden></div>
        </div>
        <div class="annals-pane" data-annals-pane="codex" hidden>
          <div class="annals-codex" data-id="annals-codex"></div>
        </div>
        <div class="annals-pane" data-annals-pane="achievements" hidden>
          <div class="annals-ach" data-id="annals-ach"></div>
        </div>
      </div>
    </div>
    ${folioTemplate}
  </div>`;

/** 스피커. 켜져 있으면 소리 물결을, 꺼져 있으면 X를 긋는다 */
const SPEAKER_ON = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15 9a4 4 0 0 1 0 6M17.5 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const SPEAKER_OFF = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;

/**
 * 소리 책갈피의 한 줄. 이름, 켜고 끄는 스피커 단추, 음량 막대다.
 * 고르는 칸(끔, 큰 순간만, 모두)과 막대가 따로 놀아 복잡하던 것을 줄마다 단추 하나와 막대 하나로 줄였다
 */
function soundRow(id: 'fx' | 'ambience' | 'music', name: string, extra = ''): string {
  return `<div class="sound-row" data-id="${id}-row">
    <span class="set-name">${name}</span>
    <button class="sound-toggle" data-id="${id}-on" aria-label="${name} 켜고 끄기"></button>
    <span class="set-range">
      <input type="range" data-id="${id}-volume" min="0" max="100" step="5" aria-label="${name} 음량" />
      <span class="volume-text" data-id="${id}-volume-text"></span>
    </span>
    ${extra}
  </div>`;
}

/** 전체 화면 단추의 그림. 네 귀퉁이를 바깥으로 벌린 꺾쇠다 */
const FULLSCREEN_ICON = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"/></svg>`;

/**
 * 설정에서 하나를 고르는 단추 줄. 펼침 목록이었을 때는 눌러 보기 전에는 무엇을 고를 수 있는지 보이지 않았고,
 * 소리 책갈피의 단추나 문파의 영입 단위와 모양이 달랐다(사용자가 고친 A안). 고른 단추는 먹으로 채운다
 */
function segments(id: string, items: (readonly [value: string, label: string, title?: string])[]): string {
  return `<div class="paper-segmented set-seg" data-id="${id}">${items
    .map(([value, label, title]) => `<button data-value="${value}" aria-pressed="false"${title ? ` data-tip="${title}"` : ''}>${label}</button>`)
    .join('')}</div>`;
}

/** 단추 줄에서 누른 값을 받고, 고른 값을 칠하는 함수를 돌려준다 */
function bindSegments(group: HTMLElement, pick: (value: string) => void): (value: string) => void {
  group.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-value]');
    if (button?.dataset.value !== undefined) pick(button.dataset.value);
  });
  return (value) => {
    for (const button of group.querySelectorAll<HTMLButtonElement>('button[data-value]')) {
      const on = button.dataset.value === value;
      button.classList.toggle('on', on);
      button.setAttribute('aria-pressed', String(on));
    }
  };
}

/**
 * 도움말의 '하는 일'. 한 문단으로 적었을 때는 무엇을 되풀이하는지 한눈에 들어오지 않아 네 칸의 흐름으로 그린다
 */
const HELP_LOOP: [string, string][] = [
  ['내공', '저절로 쌓인다'],
  ['무공', '내공으로 올린다'],
  ['비무', '명성을 얻는다'],
  ['돌파', '새 기능이 열린다'],
];

/**
 * 도움말의 '알아 둘 것'. 제목을 굵게 두고 카드로 나눠 훑어볼 수 있게 한다.
 * 화면에 보이는 표시(책갈피의 붉은 점, 기연의 금빛 도장)는 글 속에 작게 그려 넣는다
 */
const HELP_CARDS: [string, string][] = [
  ['화면 읽기', '왼쪽은 주인공의 몸(무대, 돌파, 무공), 오른쪽은 몸 밖의 일이다. 붉은 점<span class="help-dot" aria-hidden="true"></span>은 할 일이나 새 기록이 있다는 뜻이다.'],
  ['다음 해금', '무대 아래 돌파 줄의 다음 경지 밑에 다음에 열릴 것이 늘 적혀 있다. 마우스를 올리면 풀이가 보인다. 다음에 열릴 책갈피를 누르면 그 조건도 보인다.'],
  ['누르는 것', `강화는 1레벨·10레벨·다음 초식·최대에서 고르고, 단추를 꾹 누르면 연속 강화된다. 호흡 가속을 누르면 ${B.BREATH_DURATION}초간 생산이 ${B.BREATH_MULT}배가 된다. 금빛 도장<span class="help-seal" aria-hidden="true">緣</span>은 기연이다. 사라지기 전에 누른다.`],
  ['비무에서 지면', '먼저 쓰러지면 체력을, 시간이 모자라면 공격이나 속도를 높인다. 진 까닭은 기록 책갈피에서 본다.'],
  ['두 번 누르기', '환골탈태·등선·천겁·금제·처음부터는 ‘확인’을 한 번 더 눌러야 한다.'],
  ['자리를 비우면', '다른 탭을 봐도 수련은 이어진다. 마지막 저장 후 1분 이상 지나 돌아오면 그동안의 수련을 정산한다. 10분을 넘기면 결과를 보여 준다. 진행은 10초마다 저장한다.'],
];

/**
 * 되돌릴 수 없는 일(환골탈태, 등선, 천겁, 금제, 처음부터)의 단추를 한 번 누른 뒤에 적는 말. 모두 같은 말을 쓴다.
 * 전에는 '한 번 더 누르면 환골탈태'처럼 길어서, 남는 것의 줄 옆에 붙인 단추가 누르는 순간 넓어져 아래로 떨어지고 카드가 들썩였다.
 * 단추는 달아올라 한 번 더 누르라는 것이 보이므로 두 글자로 줄인다(사용자가 골랐다)
 */
const ARMED_LABEL = '확인';

/** 설정창의 책갈피 */
export type SettingsTab = 'view' | 'sound' | 'save' | 'help' | 'credits';
const SETTINGS_TABS: { id: SettingsTab; label: string }[] = [
  { id: 'view', label: '화면' },
  { id: 'sound', label: '소리' },
  { id: 'save', label: '저장' },
  { id: 'help', label: '도움말' },
  { id: 'credits', label: '만든 이들' },
];

/**
 * 설정창. 화면 틀(#app) 밖, 문서의 몸통에 따로 붙인다.
 * 틀은 너비를 재는 그릇이라서 그 안에서는 화면 전체를 덮는 자리를 잡을 수 없다.
 */
const SETTINGS_TEMPLATE = `
  <div class="modal" data-id="settings" hidden>
    <div class="modal-sheet" role="dialog" aria-modal="true" aria-label="설정" tabindex="-1" data-id="settings-sheet">
      <div class="modal-head">
        <h2>설정</h2>
        <button class="ghost" data-id="settings-close">닫기</button>
      </div>
      <div class="tabs set-tabs" data-id="set-tabs">
        ${SETTINGS_TABS.map((t) => `<button data-set="${t.id}">${t.label}</button>`).join('')}
      </div>
      <div class="set-body" data-id="set-body">
      <div class="set-panel" data-set-panel="view">
        <div class="set-row" role="group" aria-label="화면 크기">
          <span class="set-name">화면 크기</span>
          ${segments('ui-scale', SCALE_CHOICES.map((c) => [String(c), choiceLabel(c)]))}
          <span class="set-hint">자동이면 창의 크기에 맞춰 화면 전체를 키운다</span>
        </div>
        <div class="set-row" role="group" aria-label="연출">
          <span class="set-name">연출</span>
          ${segments('calm', [['0', '모두 보인다'], ['1', '줄인다']])}
          <span class="set-hint" data-id="calm-hint"></span>
        </div>
        <div class="set-row" role="group" aria-label="숫자 표기">
          <span class="set-name">숫자 표기</span>
          ${segments('notation', NOTATIONS.map((n) => [n.id, n.short, n.label]))}
          <span class="set-hint" data-id="notation-hint"></span>
        </div>
        <div class="set-row" role="group" aria-label="단축키 표시">
          <span class="set-name">단축키 표시</span>
          ${segments('key-hints', [['0', '숨긴다'], ['1', '보인다']])}
          <span class="set-hint">단추에 키보드 단축키(1~4, Space, D, F, B, R)를 작게 적는다. 꺼도 단축키는 동작한다</span>
        </div>
        <div class="set-row" data-id="fullscreen-row" hidden>
          <span class="set-name">전체 화면</span>
          <button class="sound-master-button set-power off" data-id="fullscreen" aria-pressed="false"><span class="sound-icon">${FULLSCREEN_ICON}</span><span data-id="fullscreen-text">꺼짐</span></button>
          <span class="set-hint">브라우저의 테두리 없이 화면을 가득 채운다. Esc를 누르면 나온다</span>
        </div>
      </div>
      <div class="set-panel" data-set-panel="sound" hidden>
        <div class="sound-master">
          <span class="sound-master-name">모든 소리<span class="set-hint" data-id="mute-hint"></span></span>
          <button class="sound-master-button" data-id="mute-all"><span class="sound-icon" data-id="mute-all-icon"></span><span data-id="mute-all-text"></span></button>
        </div>
        <div class="sound-rows" data-id="sound-rows">
          ${soundRow('fx', '효과음', `<label class="toggle sound-sub" data-tip="돌파, 해금, 초식처럼 큰 일이 있을 때에만 울린다"><input type="checkbox" data-id="fx-moments" /> 큰 순간에만 울린다</label>`)}
          ${soundRow('ambience', '환경음')}
          ${soundRow('music', '음악')}
        </div>
        ${listeningPanel}
      </div>
      <div class="set-panel" data-set-panel="save" hidden>
        <div class="save-now" data-id="save-now">
          <div>
            <span class="save-label">지금의 진행</span>
            <b class="save-stage" data-id="save-stage"></b>
            <span class="set-hint" data-id="save-detail"></span>
          </div>
          <div class="save-auto" data-id="save-state"></div>
        </div>
        <div class="save-cols" data-id="save-cols">
          <section class="save-col">
            <h3>간직하기</h3>
            <span class="set-hint">다른 브라우저나 기기에서 이어 간다</span>
            <button class="save-main" data-id="save-file">파일로 받기</button>
            <button data-id="save-copy">저장 내용 복사</button>
          </section>
          <section class="save-col">
            <h3>불러오기</h3>
            <span class="set-hint">파일을 열거나 내용을 붙여 넣는다</span>
            <label class="save-main file-pick"><input type="file" data-id="save-pick" accept=".txt,text/plain" />파일에서 불러오기</label>
            <textarea data-id="save-text" rows="2" spellcheck="false" placeholder="저장 내용을 여기에 붙여 넣는다" aria-label="저장 내용"></textarea>
            <button class="save-link" data-id="save-undo" hidden>직전 진행으로 되돌리기</button>
          </section>
        </div>
        <div class="save-confirm" data-id="save-confirm" role="alertdialog" aria-labelledby="save-confirm-title" tabindex="-1" hidden>
          <b class="set-name" id="save-confirm-title" data-id="save-confirm-title"></b>
          <div class="save-cmp">
            <div><span>지금</span><b data-id="cmp-now-stage"></b><span data-id="cmp-now-detail"></span></div>
            <span class="save-arrow" aria-hidden="true">→</span>
            <div><span data-id="cmp-next-from"></span><b data-id="cmp-next-stage"></b><span data-id="cmp-next-detail"></span></div>
          </div>
          <span class="set-hint">불러온 진행으로 지금 진행을 바꾼다. 바꾼 뒤에도 한 번 되돌릴 수 있다</span>
          <div class="save-acts" data-id="save-acts">
            <button class="save-main" data-id="save-adopt">바꾼다</button>
            <button data-id="save-cancel">그만둔다</button>
          </div>
        </div>
        <div class="hint save-hint" data-id="save-hint" aria-live="polite" tabindex="-1"></div>
        <div data-id="save-support"></div>
        <div class="set-danger" data-id="save-danger">
          <div>
            <div class="set-name">처음부터</div>
            <div class="set-hint">진행을 모두 지우고 삼류 초입에서 다시 시작한다. 지우기 직전의 진행은 한 번 되돌릴 수 있다</div>
          </div>
          <button data-id="reset">처음부터</button>
        </div>
      </div>
      <div class="set-panel help" data-set-panel="help" hidden>
        <div class="help-guide">
          <div>
            <b>길잡이</b>
            <span class="set-hint">처음에 보았던 쪽지 여섯 장을 차례로 다시 본다</span>
          </div>
          <button data-id="guide-again">다시 보기</button>
        </div>
        <h3 class="help-head">하는 일</h3>
        <ol class="help-loop" aria-label="장문인 한 사람을 키우는 고리">
          ${HELP_LOOP.map(([name, line], i) => `<li${i === HELP_LOOP.length - 1 ? ' class="last"' : ''}><b>${name}</b>${line}</li>`).join('')}
        </ol>
        <p class="help-note">장문인 한 사람을 키운다. 조건을 채우면 새 기능이 열린다.</p>
        <h3 class="help-head">알아 둘 것</h3>
        <div class="help-cards">
          ${HELP_CARDS.map(([title, body]) => `<div class="help-card"><b>${title}</b><p>${body}</p></div>`).join('')}
        </div>
        <h3 class="help-head">단축키</h3>
        <dl class="help-keys">${SHORTCUT_LIST.map(([k, desc]) => `<div><dt><kbd>${k}</kbd></dt><dd>${desc}</dd></div>`).join('')}</dl>
        <h3 class="help-head">큰 수의 단위</h3>
        <div class="help-units">${[...UNITS]
          .reverse()
          .map(([size, unit]) => `<span><b>${unit}</b><i>10<sup>${Math.round(Math.log10(size))}</sup></i></span>`)
          .join('')}</div>
        <p class="help-note">낯설면 설정의 ‘화면’에서 숫자 표기를 지수로 바꾼다. 1.23e24는 1.23 × 10<sup>24</sup>이다.</p>
      </div>
      <div class="set-panel credits" data-set-panel="credits" hidden>
        <div class="credits-title"><span class="seal seal-brand" aria-hidden="true">武林</span><span class="brand-name" role="img" aria-label="무림 문파"></span><span class="set-hint">${__APP_VERSION__}판</span></div>
        <dl class="credits-list">
          <div><dt>이번 판</dt><dd>상단과 강화 단추에 같은 재화 그림을 쓴다. 무공을 꾹 누르면 올린 레벨이 모여 보이고, 돌파할 때는 지난 경지와 새 경지가 함께 뜬다.</dd></div>
          ${CREDITS.map((c) => `<div><dt>${c.role}</dt><dd>${c.name}${c.note ? ` · ${c.note}` : ''}</dd></div>`).join('')}
          <div><dt>글꼴</dt><dd>${FONTS.map((f) => `${f.name} (${f.by})`).join(' · ')}<br />세 글꼴 모두 SIL Open Font License 1.1</dd></div>
          <div><dt>만든 도구</dt><dd>TypeScript · Vite · Vitest · sharp</dd></div>
          <div><dt>저장소</dt><dd><a href="https://github.com/codemaniaaa/murim-sect" target="_blank" rel="noopener">github.com/codemaniaaa/murim-sect</a></dd></div>
        </dl>
        <p class="set-hint">혼자 즐기려고 만든 게임이다.</p>
      </div>
      </div>
    </div>
  </div>`;

/**
 * 오른쪽의 책갈피. 맨 앞의 주인공은 처음부터 있다. 주인공의 셈(내공 생산과 전투)을 적고,
 * 그 아래에 몸에 남는 줄(경맥, 환골탈태, 등선, 영근, 천겁, 금제)을 모은다
 */
type TabId = 'train' | 'duel' | 'sect' | 'halls' | 'cave' | 'war' | 'immortal' | 'log';
/** 알 수 없는 책갈피의 자물쇠. 주소는 요소에 바로 적는다(빌드한 판에서 CSS의 상대 주소가 어긋난다) */
const SEAL_LOCK_URL = `${import.meta.env.BASE_URL}assets/${sprites.seal['seal-lock'].file}`;

/**
 * 다음 목표 책갈피를 펼쳤을 때 흐리게 미리 보이는 그림. 열리면 그 책갈피에서 처음 만나는 것이다.
 * 이미 있는 그림을 쓴다. 비무의 상대는 무대에서처럼 왼쪽을 보게 뒤집는다
 */
function previewArt(id: TabId): { url: string; flip: boolean } | null {
  const asset = (file: string) => `${import.meta.env.BASE_URL}assets/${file}`;
  switch (id) {
    case 'duel':
      return { url: asset(foeLook(0).info.file), flip: true };
    case 'sect':
      return { url: asset(sprites.tiers[0].file), flip: false };
    case 'halls':
      return { url: asset(sprites.hall['hall-forge'].file), flip: false };
    case 'cave':
      return { url: asset(sprites.item['item-relic-0'].file), flip: false };
    case 'war':
      return { url: asset(sprites.item['item-drum'].file), flip: false };
    case 'immortal':
      return { url: asset(sprites.item['item-artifact-0'].file), flip: false };
    default:
      return null;
  }
}
/** 아직 무엇인지 드러나지 않은 책갈피의 이름 */
const SEALED_NAME = '？？？';

/** 경지로 열리는 책갈피의 사다리 구간(4-1, 4-2). 시작 경지, 목표 경지, 끝 칸에 적는 이름 */
const TAB_LADDER: Partial<Record<TabId, { start: number; target: number; goal: string; immortal?: boolean }>> = {
  sect: { start: 0, target: B.STAGE_SECT, goal: '제자와 은자' },
  halls: { start: B.STAGE_SECT, target: B.STAGE_WEAPON, goal: '대장간과 병기' },
  cave: { start: B.STAGE_WEAPON, target: B.STAGE_CAVE, goal: '비동 탐험' },
  war: { start: B.STAGE_CAVE, target: B.STAGE_WAR, goal: '문파 대전' },
  immortal: { start: B.IMMORTAL_STAGE, target: B.STAGE_ARTIFACT, goal: '법보', immortal: true },
};

/** 잠긴 책갈피를 여는 조건과 지금 어디쯤인지. 돌파 줄의 '다음 해금'과 같은 말을 쓴다 */
function tabUnlock(id: TabId, s: G.GameState): { cond: string; now: string; progress: number } {
  const at = `최고 ${G.stageName(s.peak)}`;
  const stage = (target: number, immortal = false) => {
    if (immortal && !s.ascended) return 0;
    const base = immortal ? B.IMMORTAL_STAGE : 0;
    const total = target - base;
    const done = Math.max(0, s.peak - base);
    const req = s.stage === s.peak ? G.breakRequirement(s.stage) : null;
    return ladderProgress(done, total, req ? s.qi : 0, req ? req.qi : 1, req ? s.fame : 0, req ? req.fame : 1);
  };
  switch (id) {
    case 'duel':
      return { cond: `심법이 ${B.SWORD_UNLOCK_LEVEL}레벨에 이르면 검법과 함께 열린다. 강호의 고수들과 비무해 명성을 쌓는다`, now: `지금 심법 ${s.skills.mentalArt}레벨`, progress: unlockProgress(s.skills.mentalArt, B.SWORD_UNLOCK_LEVEL) };
    case 'sect':
      return { cond: `${G.stageName(B.STAGE_SECT)}에 오르면 제자가 찾아온다. 제자를 들여 은자를 모은다`, now: at, progress: stage(B.STAGE_SECT) };
    case 'halls':
      return { cond: `${G.stageName(B.STAGE_WEAPON)}에 오르면 대장간이 선다. 은자로 병기를 벼리고 전각을 세운다`, now: at, progress: stage(B.STAGE_WEAPON) };
    case 'cave':
      return { cond: `${G.stageName(B.STAGE_CAVE)}에 오르면 열린다. 제자들을 비동에 보내 유물을 가져온다`, now: at, progress: stage(B.STAGE_CAVE) };
    case 'war':
      return { cond: `${G.stageName(B.STAGE_WAR)}에 오르면 열린다. 문파의 전력으로 맞수 문파를 복속시킨다`, now: at, progress: stage(B.STAGE_WAR) };
    case 'immortal':
      return {
        cond: `등선의 문을 넘어 ${G.stageName(B.STAGE_ARTIFACT)}에 오르면 열린다. 향화를 바쳐 법보를 벼린다`,
        now: at,
        progress: stage(B.STAGE_ARTIFACT, true),
      };
    default:
      return { cond: '', now: '', progress: 0 };
  }
}

/** 번개의 줄기를 세는 말. '셋째 줄기'처럼 쓴다 */
const ORDINALS = ['첫', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉'];

/** 법보가 올려 주는 것을 한 줄로 적는다 */
function artifactEffect(artifact: B.ArtifactDef): string {
  return `${artifact.kind === 'atk' ? '공격' : '영력 생산'} ×${artifact.mult}`;
}

/** 병기가 올려 주는 것을 한 줄로 적는다. 선계에서는 법보가 병기의 자리를 채워서 병기가 듣지 않는다 */
function weaponEffect(weapon: B.WeaponDef, ascended: boolean): string {
  return ascended ? dormantText('병기') : `병기의 공격 ×${weapon.mult}`;
}

/** 유물이 올려 주는 것을 한 줄로 적는다. 등선한 뒤에 듣지 않는 유물은 듣지 않는다고 적는다 */
function relicEffect(relic: B.RelicDef, ascended = false): string {
  if (!relicWorks(relic.kind, ascended)) return dormantText();
  const what =
    relic.kind === 'qi'
      ? '내공 생산'
      : relic.kind === 'silver'
        ? '은자 수입'
        : relic.kind === 'elixirTime'
          ? '영약의 효과 시간'
          : relic.kind === 'bone'
            ? '환골탈태로 얻는 근골'
            : `${B.SKILLS[relic.kind].name}의 효과`;
  return `${what} ×${relic.mult}`;
}

export interface UiHandle {
  canvas: HTMLCanvasElement;
  warm(): void;
  update(): void;
  /**
   * 진행에서 난 사건을 받는다. 다음 갱신에서 푼다.
   * at은 사건이 난 때(performance.now()와 같은 시계)다. 무대에 넘기는 값과 같은 것을 넘겨야 낙관이 획의 끝에 찍힌다
   */
  onEvents(events: G.GameEvent[], at?: number): void;
  /**
   * 폐관 수련에서 돌아왔을 때 무엇이 쌓였는지 보여 준다.
   * 깊은 폐관이었으면 복귀 화면을 펼치고 true를 돌려준다. 짧았으면 한 줄로 알린다.
   */
  onSeclusion(report: G.SeclusionReport): boolean;
  /** 무대 아래에 한 줄로 알린다 */
  notify(text: string): void;
  /**
   * 저장소 두 곳에 모두 적지 못하기 시작했거나(true), 다시 적히기 시작했다(false).
   * 실패하는 동안에는 설정 단추에 점이 붙고 저장 책갈피에 그렇게 적힌다. 다시 적히면 거둔다
   */
  saveTrouble(failing: boolean | 'held'): void;
  offerBackup(): void;
  /** 설정창을 연다. 책갈피를 정하지 않으면 마지막에 보던 것이 열린다 */
  openSettings(tab?: SettingsTab): void;
  openEndingGoal(goal: EndingGoal): void;
  /** 설정창이나 강호 기록처럼 화면을 덮는 것이 열려 있는가. 그동안에는 끝맺음 장면을 띄우지 않는다 */
  busy(): boolean;
}

/** 저장을 내보내고 가져오는 일. 브라우저의 저장소를 다루는 쪽(main)이 넘겨준다 */
export interface SaveActions {
  /** 지금의 진행을 다른 곳으로 옮길 수 있는 글자 */
  exportText(): string;
  /** 저장을 읽어 보고 이전할 판이나 읽지 못한 까닭을 알린다 */
  preview(text: string): SavePreview;
  startedFromBackup: boolean;
  /** 읽어 본 진행으로 바꾼다 */
  adopt(state: G.GameState): Promise<boolean>;
  /** 처음부터 시작하거나 저장을 가져오기 직전에 떠 둔 진행. 없으면 null */
  before(): Promise<G.GameState | null>;
  /** 마지막으로 저장한 때(밀리초). 아직이면 0 */
  savedAt(): number;
}

/** 브라우저의 저장소. 막혀 있으면(사생활 보호 창 따위) 없는 것으로 본다 */
function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const NOTATION_KEY = 'murim-sect-notation';
/** 무공을 몇 레벨씩 올리는지와 제자를 몇 명씩 들이는지. 따로 고르고 따로 기억한다 */
const SKILL_AMOUNT_KEY = 'murim-sect-amount';
const RECRUIT_AMOUNT_KEY = 'murim-sect-recruit-amount';
const KEY_HINTS_KEY = 'murim-sect-keys';
/** 책갈피에서 본 글자를 글꼴별로 적어 둔다. 다음에 시작할 때 그 글꼴 조각을 미리 받는다 */
const GLYPHS_KEY = 'murim-sect-glyphs';

function loadAmount(key: string): BuyAmount {
  try {
    return readAmount(window.localStorage.getItem(key));
  } catch {
    return 1;
  }
}

function loadSkillAmount(key: string): SkillBuyAmount {
  try {
    return readSkillAmount(window.localStorage.getItem(key));
  } catch {
    return 1;
  }
}

function saveAmount(key: string, value: SkillBuyAmount): void {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    // 남기지 못하면 이 창에서만 쓴다
  }
}

function loadKeyHints(): boolean {
  try {
    return window.localStorage.getItem(KEY_HINTS_KEY) === '1';
  } catch {
    return false;
  }
}

function saveKeyHints(on: boolean): void {
  try {
    window.localStorage.setItem(KEY_HINTS_KEY, on ? '1' : '0');
  } catch {
    // 남기지 못하면 이 창에서만 쓴다
  }
}


/** 고른 숫자 표기. 없거나 읽을 수 없으면 처음의 단위 표기다 */
function loadNotation(): Notation {
  try {
    const saved = window.localStorage.getItem(NOTATION_KEY);
    return NOTATIONS.some((n) => n.id === saved) ? (saved as Notation) : 'units';
  } catch {
    return 'units';
  }
}

function saveNotation(next: Notation): void {
  try {
    window.localStorage.setItem(NOTATION_KEY, next);
  } catch {
    // 남기지 못하면 이 창에서만 쓴다
  }
}

export function createUi(
  root: HTMLElement,
  getState: () => G.GameState,
  onReset: () => Promise<boolean>,
  /** 버튼을 눌러 생긴 사건을 무대에도 알린다 */
  onActionEvents: (events: G.GameEvent[]) => void,
  /** 무공을 직접 강화했을 때 무대가 답하게 한다 */
  onUpgrade: () => void,
  saves: SaveActions,
  /** 소리의 설정. 모든 소리, 효과음(켬과 큰 순간에만), 환경음, 음악 */
  sound: AuditionPlayer & {
    muted(): boolean;
    setMuted(muted: boolean): void;
    effects(): { on: boolean; moments: boolean };
    setEffects(next: { on: boolean; moments: boolean }): void;
    volume(): number;
    setVolume(volume: number, preview: boolean): void;
    backdrop(): Backdrop;
    setBackdrop(next: Backdrop): void;
    ambienceVolume(): number;
    setAmbienceVolume(volume: number): void;
    musicVolume(): number;
    setMusicVolume(volume: number): void;
    /** 책갈피를 넘기는 소리 */
    turnPage(): void;
    setAfterword(print: number | null): void;
    /** 업적·화첩 보상을 받을 때 울리는 맑은 종소리 */
    chime(): void;
  },
  /** 끝맺음 장면을 다시 본다 */
  onEnding: () => void,
  /** 큰 순간의 그림을 다시 본다 */
  onMoment: (id: MomentId) => void,
  speedPrefix: string,
): UiHandle {
  // 숫자를 처음 그리기 전에 고른 표기를 알린다. 그래야 첫 화면부터 그 모양이다
  setNotation(loadNotation());
  root.innerHTML = TEMPLATE;
  // 설정창은 틀 밖에 붙인다. 다시 만들어질 때를 대비해 전에 붙인 것은 떼어 낸다
  document.querySelector('.modal-host')?.remove();
  document.querySelector('.ink-tip')?.remove();
  const modalHost = document.createElement('div');
  modalHost.className = 'modal-host';
  modalHost.innerHTML = SETTINGS_TEMPLATE + YARD_TEMPLATE + sceneDialog('campaign', '문파 대전') +
    sceneDialog('grotto', '비동 탐험') + sceneDialog('atelier', '선부') + sceneDialog('bond', '백호 동행과 분신 관리');
  document.body.appendChild(modalHost);
  const tooltip = attachInkTooltip();
  const elements = new Map<string, HTMLElement>();
  for (const host of [modalHost, root]) {
    for (const node of host.querySelectorAll<HTMLElement>('[data-id]')) elements.set(node.dataset.id!, node);
  }
  const $ = <T extends HTMLElement = HTMLElement>(id: string): T => {
    const found = elements.get(id);
    if (!found) throw new Error(`화면 요소가 없다: ${id}`);
    return found as T;
  };
  const toaster = createToaster($('stage-toasts'));
  const narrowScreen = window.matchMedia('(max-width: 640px)');

  // 무공의 단위와 제자의 단위는 따로다. 전에는 무공 제목 옆의 단위가 제자 영입에도 걸려서, 무공을 1레벨씩으로 바꾸면
  // 문파의 영입도 말없이 한 명씩이 되었고, 새로 열면 늘 1로 돌아갔다(사용자가 짚었다)
  let amount: SkillBuyAmount = loadSkillAmount(SKILL_AMOUNT_KEY);
  let recruitAmount: BuyAmount = loadAmount(RECRUIT_AMOUNT_KEY);
  let resetArmedUntil = 0;
  let rebirthArmedUntil = 0;
  let ascendArmedUntil = 0;
  let kalpaArmedUntil = 0;
  /** 금제를 걸거나 푸는 단추를 한 번 누른 때. 둘 다 두 번 눌러야 한다 */
  let sealArmedUntil = 0;
  let liftArmedUntil = 0;
  /** 강호 기록에 마지막으로 그린 내용. 달라졌을 때만 다시 그린다 */
  let annalsTab: 'chronicle' | 'people' | 'stats' | 'codex' | 'achievements' = 'chronicle';
  let annalsList = '';
  let annalsTally = '';
  let annalsStats = '';
  let annalsCodex = '';
  let annalsAch = '';
  let folioFilter: FolioFilter = 'all';
  const statsKpis = [...$('stats-summary').querySelectorAll<HTMLElement>('.stats-kpi')].map(
    (card) => [card.children[0] as HTMLElement, card.children[1] as HTMLElement] as const,
  );
  let activeTab: TabId = 'duel';
  /** 책갈피마다 지난번에 그린 상태. 자물쇠가 풀리는 순간을 알아챈다. 처음 그릴 때는 비어 있어서 풀리는 장면이 없다 */
  const shownStates = new Map<TabId, TabState>();
  /** 손으로 고른 책갈피. 바로 다음 해금될 책갈피는 눌렀을 때 해금 조건을 펼친다 */
  let pickedTab: TabId | null = null;
  /** 처음 화면을 그린 뒤인가. 그 뒤에 나타나는 것만 '새로 열린 것'으로 연출한다 */
  let booted = false;
  /** 처음 한 번이라도 화면에 그린 책갈피. 새로고침 뒤 각 책갈피를 처음 열 때 이미 해금된 요소가 번져 나오지 않게 막는다 */
  const bootedTabs = new Set<TabId>();
  let shownPanel: TabId | 'locked' = 'train';
  /** 경지가 바뀌는 순간의 알림·낙관 대기 타이머 */
  let momentTimer = 0;
  let scrollPending = false;
  /**
   * 등선한 뒤 낙관이 찍힐 때까지 화면 틀의 색(data-world)을 하계로 붙들고 있는가(3-4).
   * 낙관을 찍는 타이머가 같은 자리에서 푼다. 푸는 때를 시각으로 적어 다음 갱신에 맡겼더니 색이 낙관보다 한 박자 늦었다
   */
  let worldHeld = false;
  /** 붙든 색을 늦어도 풀어야 하는 때. 낙관의 타이머가 지워졌을 때를 위한 것이다 */
  let worldHeldUntil = 0;
  /** 사건마다 받은 때. 화면은 사건을 다음 갱신에서야 풀기 때문에, 낙관을 찍을 때를 사건이 난 때부터 세려면 적어 둬야 한다 */
  const receivedAt = new WeakMap<G.GameEvent, number>();
  /** 잠긴 패널의 사다리에 마지막으로 그린 짜임. 짜임이 같으면 틀을 다시 만들지 않고 수치만 고친다 */
  let lockedDrawn = '';
  /** 사다리의 틀에서 수치를 갈아 적는 자리. 틀을 지을 때 한 번 찾아 둔다 */
  let ladderLiveNodes: { fills: HTMLElement[]; qi: HTMLElement | null; fame: HTMLElement | null; eta: HTMLElement | null } | null = null;
  /** 위쪽 띠 재화의 직전 값(4-3 변화 피드백) */
  type ResKey = 'qi' | 'fame' | 'silver' | 'bone' | 'root' | 'sbone' | 'incense';
  const prevRes = new Map<ResKey, number>();
  /** 환골탈태·등선·천겁·폐관 복귀 직후에는 재화 변화 피드백을 내지 않는다 */
  let pulseSuppressed = false;
  function resetBoot(): void {
    for (const id of B.SKILL_ORDER) $(`card-${id}`).classList.remove('trained', 'learned', 'awakening');
    for (const id of B.HALL_ORDER) $(`hall-${id}`).classList.remove('built');
    journey.reset();
    book.reset();
    ladderDrawn = '';
    toggleLadder(false);
    campaign.reset();
    grotto.reset();
    atelier.reset();
    bond.reset();
    folio.close();
    folioFilter = 'all';
    story.reset();
    rises.reset();
    prosperity.reset();
    encounters.reset();
    people.reset();
    letters.reset();
    rebirthArmedUntil = 0;
    recruitingForCave = false;
    booted = false;
    bootedTabs.clear();
    veinsShown = -1;
    spiritVeinsShown = -1;
    cancelMoment();
    lockedDrawn = '';
    prevRes.clear();
    pulseSuppressed = true;
  }
  /** 기다리던 낙관과 알림을 거둔다. 붙들고 있던 화면 틀의 색도 풀어, 다음 갱신이 지금의 세계에 맞춘다 */
  function cancelMoment(): void {
    window.clearTimeout(momentTimer);
    momentTimer = 0;
    scrollPending = false;
    worldHeld = false;
  }
  function showingRise(): boolean {
    return scrollPending || (!$('banner').hidden && $('banner').dataset.moment === 'major');
  }
  /** 화면 틀의 색을 세계에 맞춘다. 등선한 직후 붙들고 있는 동안에는 하계의 색으로 둔다 */
  function applyWorld(s: G.GameState): void {
    const world = s.ascended && !worldHeld ? 'immortal' : 'mortal';
    if (document.documentElement.dataset.world !== world) {
      document.documentElement.dataset.world = world;
    }
    if (entered && world === 'immortal') prepareHud('resources-heaven');
  }
  function panelBooted(node: HTMLElement): boolean {
    if (!booted) return false;
    const panel = node.closest<HTMLElement>('[data-panel]')?.dataset.panel as TabId | 'locked' | undefined;
    return !panel || (panel !== 'locked' && bootedTabs.has(panel));
  }
  const journey = createJourney($, getState, {
    openCave: () => showCave(),
    art: (id) => assetUrl(RESET_ART[id]),
    openComparison(id) {
      // 족자에서는 비교 카드만 연다. 이전에 누른 확인 대기까지 거둬 둔다.
      rebirthArmedUntil = ascendArmedUntil = kalpaArmedUntil = 0;
      if (activeTab !== 'train') sound.turnPage();
      activeTab = pickedTab = 'train';
      update();
      const card = $(`${id}-row`);
      card.focus({ preventScroll: true });
      const tabs = $('tabs');
      const margin = getComputedStyle(tabs).position === 'sticky' ? tabs.offsetHeight + 8 : 8;
      const tall = card.offsetHeight + margin > Math.min(innerHeight, $('ledger').clientHeight);
      card.style.scrollMarginTop = `${margin}px`;
      card.scrollIntoView({ block: tall ? 'start' : 'center', behavior: 'instant' });
      card.style.removeProperty('scroll-margin-top');
    },
  });
  const book = createDuelBook($, setText, getState, () => {
    sound.turnPage();
    activeTab = pickedTab = 'duel';
    update();
    focusOpened($('bout-portrait'), $('ledger'), !prefersCalm());
  });
  const letters = createImmortalLetter($, getState, setText, setMeter);
  /** 기록. 창을 다시 열어도 남도록 브라우저에 따로 둔다 */
  let logLines: LogLine[] = loadLog(storage());
  /** 기록 책갈피를 열어 보지 않은 새 줄의 수. 있으면 책갈피에 점을 찍는다 */
  let unseenLog = 0;
  /** 기록 책갈피에 마지막으로 그린 것. 줄이 늘거나 '몇 분 전'이 바뀔 때만 다시 그린다 */
  let logDrawn = '';
  const pending: G.GameEvent[] = [];

  /** 기능이 열려 화면에 나타나는 요소. 처음 나타날 때 먹이 번지듯 드러난다 */
  function reveal(node: HTMLElement, hidden: boolean): void {
    if (node.hidden === hidden) return;
    node.hidden = hidden;
    if (hidden || !panelBooted(node)) return;
    playOnce(node, 'appear', 1000);
  }

  /** playOnce가 건 연출을 떼는 타이머. 요소와 연출의 이름마다 하나다 */
  const onceTimers = new WeakMap<HTMLElement, Map<string, number>>();
  /**
   * 한 번 도는 연출을 건다. 책갈피 안의 요소는 시간이 지나면 연출의 이름을 뗀다.
   * 이름을 그대로 두면 가려진 책갈피를 다시 펼칠 때마다 연출이 처음부터 돌았다(비동의 마지막 유물, 경맥의 맥과 단전)
   */
  function playOnce(node: HTMLElement, name: string, ms: number, restart = true): void {
    if (restart || !node.classList.contains(name)) {
      node.classList.remove(name);
      void node.offsetWidth;
      node.classList.add(name);
    }
    // 앞 연출의 타이머를 지운다. 남겨 두면 1초 안에 다시 건 연출을 앞 타이머가 중간에 끊는다
    const timers = onceTimers.get(node) ?? new Map<string, number>();
    onceTimers.set(node, timers);
    window.clearTimeout(timers.get(name));
    timers.set(name, window.setTimeout(() => node.classList.remove(name), ms));
  }

  /** 무대 가운데의 알림. 걷힐 때 연출의 이름을 떼는 것과 숨기는 것을 한자리에서 한다(src/ui/flash.ts) */
  const bannerFlash = createFlash($('banner'), 'show');

  // 낙관의 바탕은 받은 빈 인장 그림을 가림판으로 써서 인주색으로 칠한다. 그림을 읽은 뒤에만 바꾼다.
  // 읽기 전이나 읽지 못하면 가림판이 낙관을 통째로 지우므로, 그동안은 코드로 그린 바탕(번짐 필터를 건 단색)을 둔다
  {
    const url = assetUrl('seal-base.webp');
    const art = new Image();
    art.onload = () => {
      $('realm').querySelector<HTMLElement>('.stage-seal-base')!.style.cssText = `-webkit-mask-image:url('${url}');mask-image:url('${url}')`;
      $('realm').classList.add('inked');
    };
    art.src = url;
  }

  // timing.ts의 낙관·연출 줄이기 시간표를 CSS 변수로 넘겨 무대와 스타일이 어긋나지 않게 맞춘다
  const docStyle = document.documentElement.style;
  docStyle.setProperty('--sig-press-ms', `${STAMP_PRESS_MS}ms`);
  docStyle.setProperty('--sig-settle-ms', `${STAMP_SETTLE_MS}ms`);
  docStyle.setProperty('--sig-stamp-ms', `${STAMP_PRESS_MS + STAMP_SETTLE_MS}ms`);
  docStyle.setProperty('--sig-bleed-ms', `${STAMP_BLEED_MS}ms`);
  docStyle.setProperty('--sig-calm-ms', `${CALM_REVEAL_MS}ms`);

  /** 낙관을 다시 찍는다. 경지가 바뀐 순간에 쓴다(3-0). 한 번 도는 연출이라 끝나면 이름을 뗀다 */
  function stamp(): void {
    playOnce($('realm'), 'stamp', STAMP_MS);
  }

  /** 위쪽 띠의 재화 숫자를 협주(4-6)로 적고, 큰 획득이나 소비가 있으면 피드백(4-3)을 건다 */
  function updateRes(key: ResKey, boxId: string | null, value: number, rate: number): void {
    const node = $(key);
    setResValue(node, formatNumber(value));
    const hidden = boxId !== null && $(boxId).hidden;
    const prev = prevRes.has(key) ? prevRes.get(key)! : null;
    prevRes.set(key, value);
    if (hidden || !booted) return;
    const pulse = pulseOf(prev, value, rate, pulseSuppressed);
    if (pulse.kind === 'none' || prefersCalm()) return;
    if (pulse.kind === 'gain') {
      playOnce(node, 'res-gain', 340);
      const deltaEl = $(`delta-${key}`);
      setText(deltaEl, `+${formatNumber(pulse.delta)}`);
      playOnce(deltaEl, 'show', 620);
    } else {
      playOnce(node, 'res-spend', 200);
    }
  }

  /** 사건을 받아 다음 갱신까지 쌓아 둔다. 받은 때를 사건마다 적는다 */
  function receive(events: G.GameEvent[], at: number): void {
    for (const e of events) receivedAt.set(e, at);
    pending.push(...events);
  }

  const act = (events: G.GameEvent[]) => {
    if (events.length === 0) return;
    // 무대도 이 자리에서 사건을 받아 획을 긋기 시작한다(main.ts). 같은 때를 적어 둔다
    receive(events, performance.now());
    onActionEvents(events);
  };

  // 주요 단추를 누르면 먹물 파동이 짧게 번진다. 연출을 줄였을 때는 건너뛴다
  root.addEventListener('click', (event) => {
    if (prefersCalm()) return;
    const target = (event.target as Element | null)?.closest<HTMLButtonElement>('button.act, .book button.buy, button.primary');
    if (target && !target.disabled) playOnce(target, 'ink-pop', 420);
  });

  // ---------------------------------------------------------------- 버튼

  $('breath').addEventListener('click', () => G.boostBreath(getState()));
  $('ending-again').addEventListener('click', () => onEnding());
  $('challenge').addEventListener('click', () => act(journey.challenge()));
  $<HTMLInputElement>('auto').addEventListener('change', (e) => {
    G.setAutoDuel(getState(), (e.target as HTMLInputElement).checked);
  });
  $('break').addEventListener('click', () => act(G.breakthrough(getState())));
  const renderReturnClimb = createReturnClimb($, getState, setText, act);
  function updateReturnClimb(s: G.GameState): void {
    const strip = $('climb');
    const wasHidden = strip.hidden;
    renderReturnClimb(s);
    // 복귀 띠가 사라져도 #app은 최소 높이(100vh)를 유지할 수 있다. 무대를 그리기 전에 같은 프레임에서 빈자리를 채운다.
    if (wasHidden !== strip.hidden) showScale(false);
  }
  // 4-4: '다음 해금' 줄을 누르면 열릴 책갈피의 잠긴 패널(사다리)이 펼쳐지고, 마우스/포커스가 가면 그 책갈피 테가 놋쇠색으로 한 번 돈다
  $('realm-next').addEventListener('click', () => {
    const tab = $('realm-next').dataset.target as TabId | undefined;
    if (!tab) return;
    const button = $('tabs').querySelector<HTMLButtonElement>(`[data-tab="${tab}"]`);
    if (!button || button.classList.contains('locked-sealed')) return;
    if (tab !== activeTab) sound.turnPage();
    activeTab = tab;
    pickedTab = tab;
    update();
    // 포커스를 편 칸의 이름으로 옮긴다. 이 단추에 남겨 두면 Tab 한 번에 화면이 되돌아가 사다리가 화면 밖으로 밀려난다.
    // 굴리는 것은 책갈피 줄까지 품은 서랍을 기준으로 한다. 칸만 창 위에 맞추면 이름이 위에 붙은 책갈피 줄 밑에 가린다
    if (shownPanel === 'locked') focusOpened($('locked-name'), $('ledger'), !prefersCalm());
  });
  const beckonGoalTab = () => {
    const tab = $('realm-next').dataset.target;
    if (!tab) return;
    const button = $('tabs').querySelector<HTMLElement>(`[data-tab="${tab}"]`);
    if (button) playOnce(button, 'tab-beckon', 700);
  };
  $('realm-next').addEventListener('mouseenter', beckonGoalTab);
  $('realm-next').addEventListener('focus', beckonGoalTab);
  $('ult').addEventListener('click', () => act(G.useUltimate(getState())));
  $<HTMLInputElement>('auto-ult').addEventListener('change', (e) => {
    G.setAutoUlt(getState(), (e.target as HTMLInputElement).checked);
  });
  $('tour-enter').addEventListener('click', () => act(G.enterTour(getState())));
  for (const id of B.SKILL_ORDER) {
    const card = $(`card-${id}`);
    let gain: ReturnType<typeof trainingGain> | undefined;
    const buy = () => {
      const s = getState();
      const before = s.skills[id];
      act(G.buySkill(s, id, skillBuyLimit(amount, before)));
      if (s.skills[id] <= before) return;
      onUpgrade();
      gain = trainingGain(before, s.skills[id], card.classList.contains('trained') ? gain : undefined);
      setText($(`gain-${id}`), `+${gain.levels}`);
      card.classList.toggle('learned', gain.forms > 0);
      playOnce(card, 'trained', 1300, false);
    };
    const btn = $<HTMLButtonElement>(`buy-${id}`);
    btn.addEventListener('click', buy);
    attachHoldRepeat(btn, buy);
  }
  $('fortune').addEventListener('click', () => act(G.takeFortune(getState())));
  $<HTMLInputElement>('auto-upgrade').addEventListener('change', (e) => {
    G.setAutoUpgrade(getState(), (e.target as HTMLInputElement).checked);
  });
  B.DISCIPLE_TIERS.forEach((_, tier) => {
    const hire = () => {
      const s = getState();
      const before = sectSeason(s.disciples);
      const events = G.recruit(s, tier, recruitAmount === 'max' ? Infinity : recruitAmount);
      if (events.length && !prefersCalm()) {
        playOnce($(`tier-${tier}`), 'welcomed', 750, false);
        if (sectSeason(s.disciples) !== before) playOnce($('chapter-sect'), 'new-season', 1000);
      }
      act(events);
    };
    const btn = $<HTMLButtonElement>(`recruit-${tier}`);
    btn.addEventListener('click', hire);
    attachHoldRepeat(btn, hire);
  });
  $('forge').addEventListener('click', () => act(G.forgeWeapon(getState())));
  $('elixir').addEventListener('click', () => act(G.takeElixir(getState())));
  $('meridian-open').addEventListener('click', () => act(G.openMeridian(getState())));
  const builds = {} as Record<B.HallId, () => void>;
  for (const id of B.HALL_ORDER) {
    const row = $(`hall-${id}`);
    let before = 0;
    const build = () => {
      const s = getState();
      // 꾹 누르면 낙관은 한 번만 찍고 처음과 마지막의 차이를 갱신한다.
      if (!row.classList.contains('built')) before = s.halls[id];
      const events = G.upgradeHall(s, id);
      if (!events.length) return;
      // 직접 눌러 성공한 경우에만 현재 전각에 남긴다. 분신과 폐관 정산은 연출을 쌓지 않는다.
      row.dataset.builtLevel = String(s.halls[id]);
      setText($(`hall-result-${id}`), hallGain(s, id, before));
      playOnce(row, 'built', 2200, false);
      act(events);
    };
    const btn = $<HTMLButtonElement>(`hall-buy-${id}`);
    builds[id] = build;
    btn.addEventListener('click', build);
    attachHoldRepeat(btn, build);
  }
  const yard = createYard(modalHost, $, getState, id => builds[id](), sound.setAfterword);
  $('study').addEventListener('click', () => act(G.startStudy(getState())));
  const grotto = createGrotto(modalHost, $, getState, illustrate, (s, depth) =>
    depth === B.RELICS.length ? springDescription(s) : relicEffect(B.RELICS[depth], s.ascended));
  $('explore').addEventListener('click', () => {
    const events = G.startExplore(getState());
    if (events.length) grotto.follow();
    act(events);
  });
  // 이동 단추는 책갈피와 포커스만 바꾼다. 영입 단위와 파견 시점은 사용자가 고른다.
  let recruitingForCave = false;
  function goToDrawer(tab: 'sect' | 'cave', target: string): void {
    if (!G.caveUnlocked(getState())) return;
    if (tab !== activeTab) sound.turnPage();
    activeTab = pickedTab = tab;
    update();
    const node = $(target);
    const dest = node.hidden || node.matches(':disabled') ? $('cave-entry') : node;
    const frame = $('ledger');
    // 자동 탐험 줄까지 있는 200% 화면에서는 맨 위에 맞추면 정작 파견 단추는 화면 밖이다.
    if (dest.getBoundingClientRect().bottom - frame.getBoundingClientRect().top > window.innerHeight - 8) {
      dest.focus({ preventScroll: true });
      dest.scrollIntoView({ block: 'end', behavior: prefersCalm() ? 'instant' : 'smooth' });
    } else focusOpened(dest, frame, !prefersCalm());
  }
  $('cave-to-sect').addEventListener('click', () => {
    if (!caveRecruitment(getState())) return;
    grotto.close();
    recruitingForCave = true;
    goToDrawer('sect', 'supply-hire');
  });
  $('supply-hire').addEventListener('click', () => {
    const plan = caveRecruitment(getState());
    if (!plan) return;
    const buy = $<HTMLButtonElement>(`recruit-${plan.tier}`);
    const target = buy.disabled ? $(`tier-${plan.tier}`) : buy;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'center', behavior: prefersCalm() ? 'instant' : 'smooth' });
  });
  const showCave = () => {
    recruitingForCave = false;
    goToDrawer('cave', caveRecruitment(getState()) ? 'cave-to-sect' : 'explore');
  };
  $('supply-back').addEventListener('click', showCave);
  const atelier = createAtelier(modalHost, $, getState, illustrate);
  const bond = createBond(modalHost, $, getState, illustrate);
  $('furnace-to-cave').addEventListener('click', () => {
    atelier.close();
    showCave();
  });
  $('trail-furnace').addEventListener('click', () => {
    if (!G.furnaceUnlocked(getState())) return;
    atelier.furnace();
    sound.turnPage();
    activeTab = pickedTab = 'immortal';
    update();
    const entry = $('furnace-entry');
    entry.focus({ preventScroll: true });
    const tall = entry.offsetHeight + $('tabs').offsetHeight > window.innerHeight;
    entry.scrollIntoView({ block: tall ? 'end' : 'center', behavior: prefersCalm() ? 'instant' : 'smooth' });
  });
  const campaign = createCampaign(modalHost, $, getState);
  $('march').addEventListener('click', () => {
    campaign.follow();
    act(G.march(getState()));
  });
  $<HTMLInputElement>('auto-break').addEventListener('change', (e) => {
    G.setAutoBreak(getState(), (e.target as HTMLInputElement).checked);
  });
  $<HTMLInputElement>('auto-explore').addEventListener('change', (e) => {
    G.setAutoExplore(getState(), (e.target as HTMLInputElement).checked);
  });
  $<HTMLInputElement>('auto-war').addEventListener('change', (e) => {
    G.setAutoWar(getState(), (e.target as HTMLInputElement).checked);
  });
  $<HTMLInputElement>('auto-meridian').addEventListener('change', (e) => {
    G.setAutoMeridian(getState(), (e.target as HTMLInputElement).checked);
  });
  $<HTMLInputElement>('auto-tour').addEventListener('change', (e) => {
    G.setAutoTour(getState(), (e.target as HTMLInputElement).checked);
  });
  /**
   * 무대 위에 떠 있는 알림. 저장이 어긋났을 때 쓴다. 읽고 닫을 때까지 둔다.
   * 전에는 짧은 폐관에서 돌아왔을 때도 썼는데, 다른 탭을 보는 동안에도 수련이 이어지게 되어 알릴 것이 없어졌다.
   * 화면의 흐름 밖에 떠 있어서 나타나고 걷혀도 다른 것이 움직이지 않는다
   */
  function showNotice(): void {
    const node = $('seclusion');
    node.hidden = false;
    node.classList.remove('show');
    void node.offsetWidth;
    node.classList.add('show');
  }
  $('seclusion-close').addEventListener('click', () => {
    $('seclusion').hidden = true;
  });
  /** 저장소에 적지 못하고 있는가. 저장 책갈피의 글과 설정 단추의 점이 따라간다 */
  let saveFailing: boolean | 'held' = false;
  // 저장 실패 알림에서 곧바로 저장 책갈피를 연다. 저장소가 막혀도 파일로 받는 것은 된다
  $('seclusion-act').addEventListener('click', () => {
    $('seclusion').hidden = true;
    openSettings('save');
  });
  // 환골탈태는 되돌릴 수 없어서 두 번 눌러야 한다
  $('life-next').addEventListener('click', () => {
    const next = keepTraining(getState());
    if (!next || next.target !== $('life-next').dataset.target) return;
    rebirthArmedUntil = ascendArmedUntil = 0;
    update();
    const target = $(next.target);
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'center', behavior: prefersCalm() ? 'instant' : 'smooth' });
  });
  $('rebirth-stay').addEventListener('click', () => {
    rebirthArmedUntil = 0;
    update();
    $('rebirth').focus({ preventScroll: true });
  });
  $('rebirth').addEventListener('click', () => {
    const now = performance.now();
    if (!G.canRebirth(getState())) return;
    if (now < rebirthArmedUntil) {
      rebirthArmedUntil = 0;
      act(G.rebirth(getState()));
      // 긴 장부 아래에서 확정했을 때도 새 생의 무대와 복귀 목표가 보이게 한다.
      updateReturnClimb(getState());
      const target = $('climb');
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'center', behavior: 'instant' });
    } else {
      rebirthArmedUntil = now + 4000;
      update();
    }
  });
  // 등선도 되돌릴 수 없어서 두 번 눌러야 한다
  $('ascend').addEventListener('click', () => {
    const now = performance.now();
    if (!G.canAscend(getState())) return;
    if (now < ascendArmedUntil) {
      ascendArmedUntil = 0;
      act(G.ascend(getState()));
    } else {
      ascendArmedUntil = now + 4000;
    }
  });
  const growRootBtn = $<HTMLButtonElement>('root-grow');
  const growRoot = () => act(G.growRoot(getState()));
  growRootBtn.addEventListener('click', growRoot);
  attachHoldRepeat(growRootBtn, growRoot);
  $('vein-purify').addEventListener('click', () => act(G.purifySpiritVein(getState())));
  // 줄의 설명은 접어 두고 i를 누르면 펼친다. 늘 읽을 글이 아니라서다
  for (const button of document.querySelectorAll<HTMLButtonElement>('button.info')) {
    button.addEventListener('click', () => {
      const note = $(button.dataset.info ?? '');
      note.hidden = !note.hidden;
      button.setAttribute('aria-expanded', String(!note.hidden));
    });
  }
  // 천겁도 처음으로 돌아가는 일이라 두 번 눌러야 한다
  $('tribulate').addEventListener('click', () => {
    const now = performance.now();
    if (!G.canTribulate(getState())) return;
    if (now < kalpaArmedUntil) {
      kalpaArmedUntil = 0;
      act(G.tribulate(getState()));
    } else {
      kalpaArmedUntil = now + 4000;
    }
  });
  $<HTMLInputElement>('auto-kalpa').addEventListener('change', (e) => {
    G.setAutoKalpa(getState(), (e.target as HTMLInputElement).checked);
  });
  // 금제는 천겁을 넘기면서 건다. 처음으로 돌아가는 일이라 두 번 눌러야 한다
  $('seal-start').addEventListener('click', () => {
    const now = performance.now();
    if (!G.canStartSeal(getState())) return;
    if (now < sealArmedUntil) {
      sealArmedUntil = 0;
      act(G.startSeal(getState()));
    } else {
      sealArmedUntil = now + 4000;
    }
  });
  // 그만두면 넘긴 것으로 치지 않는다. 잘못 누르지 않게 두 번 눌러야 한다
  $('seal-lift').addEventListener('click', () => {
    const now = performance.now();
    if (!getState().sealing) return;
    if (now < liftArmedUntil) {
      liftArmedUntil = 0;
      act(G.liftSeal(getState()));
    } else {
      liftArmedUntil = now + 4000;
    }
  });
  const annalsPanel = $('annals-panel');
  const prosperity = createProsperity($, getState, illustrate, () => sound.turnPage());
  const sectLife = createSectLife($, assetUrl, () => sound.turnPage());
  const rises = createRealmGallery($, getState, stage => {
    prepareScroll(stage, 1, 'rise-art');
    return portraitOf(stage).outfit;
  }, () => sound.turnPage());
  const folio = createFolio($, getState, () => sound.turnPage(), sound.setAfterword);
  // 강호 기록의 굴림. 서랍·설정창과 같은 먹 굴림을 쓴다
  const annalsScroll = attachInkScroll($('annals-body'), $('annals-sheet'), { more: true });
  let unlockAnnals: (() => void) | undefined;
  let annalsReturn: HTMLElement | null = null;
  const closeAnnals = () => {
    folio.close();
    rises.reset();
    prosperity.close();
    sectLife.close();
    folioFilter = 'all';
    annalsPanel.hidden = true;
    unlockAnnals?.();
    unlockAnnals = undefined;
    annalsReturn?.focus({ preventScroll: true });
    if (document.activeElement === document.body || document.activeElement !== annalsReturn) $('annals-open').focus();
    annalsReturn = null;
  };
  /**
   * 뒤에 펼칠 것의 그림을 미리 받아 둔다. 강호 기록(연대기의 그림 띠, 화첩에 수집한 그림, 업적의 인장과 명패)과
   * 책갈피(경맥의 맥, 머리 그림, 영근, 칸의 틀)다. 전에는 처음 펼칠 때에야 받아서 그림과 틀이 비어 있다가 떴다(사용자가 짚었다).
   * 지금 진행에서 보일 것만 받는다. 받은 것을 쥐고 있어야 브라우저가 풀어 둔 그림을 버리지 않는다. 새로 생긴 것만 더 받는다
   */
  const warmedArt = new Map<string, HTMLImageElement>();
  const warm = (url: string, mask: boolean) => {
    if (warmedArt.has(url)) return;
    const image = new Image();
    image.decoding = 'async';
    // 가림판은 브라우저가 받는 방식에 맞춰 받는다.
    if (mask) image.crossOrigin = 'anonymous';
    image.src = url;
    warmedArt.set(url, image);
  };
  const warmArt = () => {
    const s = getState();
    const urls = [
      ...MOMENTS.map((moment) => assetUrl(thumbOf(moment.file))),
      ...codexArt(s).map(assetUrl),
      ...ACH_ART_MORTAL,
      ...(s.ascended ? ACH_ART_IMMORTAL : []),
      ...drawerArt(s).map(assetUrl),
      // 제자, 유물, 법보 칸의 틀. 스타일시트가 쓰는 것과 같은 파일이다
      s.ascended ? slotImmortal : slotMortal,
    ];
    for (const url of urls) warm(url, false);
    for (const file of drawerMasks(s)) warm(assetUrl(file), true);
  };
  /**
   * 책갈피에 적힌 글의 글꼴 조각을 미리 받는다. 글꼴이 글자 묶음으로 나뉘어 있어서, 그 책갈피에만 나오는 드문 글자는
   * 처음 펼칠 때에야 조각을 받았고 그동안 다른 글꼴로 보였다. 접힌 채로 적혀 있는 글은 훑어서 알고,
   * 펼쳐야 적히는 글은 한 번 펼쳐 본 것을 적어 두었다가 다음에 시작할 때 받는다
   */
  const warmedFonts = new Set<string>();
  const warmFonts = () => {
    const entries: { font: string; text: string }[] = [];
    for (const panel of root.querySelectorAll<HTMLElement>('.tab-panel')) {
      const walker = document.createTreeWalker(panel, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node.nodeValue ?? '';
        if (text.trim() === '' || !node.parentElement) continue;
        const style = getComputedStyle(node.parentElement);
        entries.push({ font: `${style.fontStyle} ${style.fontWeight} 16px ${style.fontFamily}`, text });
      }
    }
    const seenNow = groupFontText(entries);
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(GLYPHS_KEY);
    } catch {
      // 저장소를 못 쓰면 지금 화면의 것만 받는다
    }
    const all = keepFontText(groupFontText([...readFontText(saved), ...seenNow]), seenNow);
    for (const { font, text } of all) {
      const fresh = [...text].filter((ch) => !warmedFonts.has(`${font}|${ch}`));
      if (fresh.length === 0) continue;
      for (const ch of fresh) warmedFonts.add(`${font}|${ch}`);
      // 받지 못해도 화면은 전처럼 펼칠 때 받는다
      void document.fonts.load(font, fresh.join('')).catch(() => undefined);
    }
    const next = JSON.stringify(all);
    if (next === saved) return;
    try {
      window.localStorage.setItem(GLYPHS_KEY, next);
    } catch {
      // 적어 두지 못하면 다음에 다시 훑는다
    }
  };
  const warmAll = () => {
    warmArt();
    warmFonts();
  };
  /** 한가할 때 한다. 무대의 그림과 다투지 않는다. 한가한 때를 알려 주지 않는 브라우저(사파리)에서는 조금 기다렸다 한다 */
  const whenIdle = (work: () => void) => {
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(work, { timeout: 5000 });
    else window.setTimeout(work, 2500);
  };
  const openAnnals = (opener: HTMLElement) => {
    annalsReturn = opener;
    // 시작한 뒤에 수집한 그림을 마저 받는다
    warmArt();
    annalsPanel.hidden = false;
    unlockAnnals = lockSiblings(annalsPanel);
    updateAnnals(getState());
    annalsScroll.refresh(true);
    $('annals-close').focus();
  };
  $('annals-open').addEventListener('click', () => openAnnals($('annals-open')));
  const encounters = createEncounters($, getState);
  const people = createPeople($, getState, () => {
    sound.turnPage();
    annalsScroll.refresh(true);
  });
  $('people-open').addEventListener('click', () => {
    const s = getState();
    people.reset(G.ALBUM_FOES.filter(id => id <= s.rank && s.duelMemories[id] && G.immortalFoe(id) === s.ascended).at(-1));
    openAnnals($('people-open'));
    const tab = annalsPanel.querySelector<HTMLButtonElement>('[data-annals-tab="people"]')!;
    tab.click();
    $('annals-body').scrollTop = annalsPanel.scrollTop = 0;
    tab.focus({ preventScroll: true });
  });
  const openChronicle = (opener: HTMLElement) => {
    openAnnals(opener);
    annalsPanel.querySelector<HTMLButtonElement>('[data-annals-tab="chronicle"]')!.click();
  };
  const story = createSectStory($, getState, openChronicle);
  $('prosperity-read').addEventListener('click', () => {
    openChronicle($('prosperity-read'));
    prosperity.focus();
  });
  $('life-read').addEventListener('click', () => {
    openChronicle($('life-read'));
    sectLife.focus();
  });
  // 큰 순간의 그림 띠를 누르면 그 그림을 다시 본다
  $('annals-strip').addEventListener('click', (e) => {
    const id = momentOf((e.target as HTMLElement).closest<HTMLElement>('[data-moment]')?.dataset.moment ?? '')?.id;
    if (id) onMoment(id);
  });
  // 강호 기록 탭 전환과 화첩·업적 수령·칭호 장착
  $('annals-panel').addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const view = target.closest<HTMLElement>('[data-folio-view]')?.dataset.folioView;
    if (view) return folio.open(view);
    const filter = target.closest<HTMLElement>('[data-folio-filter]')?.dataset.folioFilter as FolioFilter | undefined;
    if (filter) {
      folioFilter = filter;
      folio.clearNotice();
      sound.turnPage();
      updateAnnals(getState());
      return;
    }
    const tabBtn = target.closest<HTMLElement>('[data-annals-tab]');
    if (tabBtn) {
      const next = tabBtn.dataset.annalsTab as typeof annalsTab | undefined;
      if (next && next !== annalsTab) {
        folio.close();
        folioFilter = 'all';
        annalsTab = next;
        for (const btn of $('annals-panel').querySelectorAll<HTMLElement>('[data-annals-tab]')) {
          const on = btn.dataset.annalsTab === annalsTab;
          btn.classList.toggle('on', on);
          btn.setAttribute('aria-selected', String(on));
        }
        for (const pane of $('annals-panel').querySelectorAll<HTMLElement>('[data-annals-pane]')) {
          pane.hidden = pane.dataset.annalsPane !== annalsTab;
        }
        $('annals-body').scrollTop = 0;
        sound.turnPage();
        updateAnnals(getState());
        annalsScroll.refresh(true);
      }
      return;
    }
    if (target.closest('[data-codex-claim]')) {
      const gained = G.claimCodex(getState());
      if (gained > 0) {
        folio.notice(`화첩 보상 · +${Math.round(gained * B.CODEX_TIER_BONUS * 100)}%`, '畫', 'jade');
        sound.chime();
        update();
      }
      return;
    }
    if (target.closest('[data-ach-claim-all]')) {
      const gained = G.claimAllAchievements(getState());
      if (gained > 0) {
        if (folioFilter === 'ready') folioFilter = 'owned';
        folio.notice(`칭호 ${gained}개 획득 · 업적 +${Math.round(gained * B.ACHIEVEMENT_BONUS * 100)}%`, '功', 'crimson');
        sound.chime();
        update();
      }
      return;
    }
    const claimBtn = target.closest<HTMLElement>('[data-ach-claim]');
    if (claimBtn?.dataset.achClaim) {
      if (G.claimAchievement(getState(), claimBtn.dataset.achClaim)) {
        const award = G.achievementById(claimBtn.dataset.achClaim)!;
        if (folioFilter === 'ready' && !G.unclaimedAchievementCount(getState())) folioFilter = 'owned';
        folio.notice(`${award.title} 획득 · 업적 +${Math.round(B.ACHIEVEMENT_BONUS * 100)}%`, award.seal, award.tier);
        sound.chime();
        update();
      }
      return;
    }
    const equipBtn = target.closest<HTMLElement>('[data-ach-equip]');
    if (equipBtn && equipBtn.dataset.achEquip !== undefined) {
      if (G.equipTitle(getState(), equipBtn.dataset.achEquip)) {
        const eq = G.equippedTitle(getState());
        folio.notice(eq ? `${eq.title} 장착` : '칭호 해제', eq?.seal ?? '名', eq?.tier ?? 'wood');
        sound.turnPage();
        update();
      }
    }
  });
  $('annals-close').addEventListener('click', closeAnnals);
  // 강호 기록은 화면을 덮는 판이다. 종이 밖의 어두운 자리를 누르거나 Esc를 누르면 닫는다
  $('annals-panel').addEventListener('pointerdown', (e) => {
    if (e.target === e.currentTarget) closeAnnals();
  });
  $('artifact-forge').addEventListener('click', () => act(G.forgeArtifact(getState())));
  $('artifact-refine').addEventListener('click', () => act(G.refineArtifact(getState())));
  $('bake').addEventListener('click', () => {
    const events = G.startBake(getState());
    if (events.length) atelier.furnace();
    act(events);
  });
  $<HTMLInputElement>('auto-bake').addEventListener('change', (e) => {
    G.setAutoBake(getState(), (e.target as HTMLInputElement).checked);
  });
  $('branch-build').addEventListener('click', () => act(G.startBranch(getState())));
  $('guard-forge').addEventListener('click', () => act(G.forgeGuard(getState())));
  $('lightning-temper').addEventListener('click', () => act(G.temperLightning(getState())));
  const beastBuyBtn = $<HTMLButtonElement>('beast-buy');
  const buyBeast = () => {
    const s = getState();
    const before = s.beast;
    act(G.buyBeast(s, skillBuyLimit(amount, before)));
    if (s.beast > before) onUpgrade();
  };
  beastBuyBtn.addEventListener('click', buyBeast);
  attachHoldRepeat(beastBuyBtn, buyBeast);
  // 분신을 끄고 켜는 칸은 선부와 문파 책갈피 두 곳에 있다. 같은 것이다
  for (const id of ['auto-sect', 'auto-sect-near']) {
    $<HTMLInputElement>(id).addEventListener('change', (e) => {
      G.setAutoSect(getState(), (e.target as HTMLInputElement).checked);
    });
  }
  // 화면 크기. 자동이면 창의 크기가 바뀔 때마다 다시 맞춘다
  let scaleChoice = loadChoice();
  const scaleGroup = $('ui-scale');
  const markScale = bindSegments(scaleGroup, (value) => {
    scaleChoice = Number(value);
    saveChoice(scaleChoice);
    showScale();
  });
  const showScale = (resized = true) => {
    const scale = applyScale(scaleChoice, root, resized);
    markScale(String(scaleChoice));
    const auto = scaleGroup.querySelector<HTMLButtonElement>('button[data-value="0"]');
    if (auto) setText(auto, scaleButtonLabel(0, scaleChoice, scale));
  };
  showScale();
  window.addEventListener('resize', () => {
    if (scaleChoice === 0) showScale();
  });
  // 서랍의 굴림. 브라우저의 막대 대신 먹 막대와 흐림을 얹고, 아래로 내리는 꺾쇠를 단다. 기록도 서랍의 책갈피라 따로 두지 않는다
  const ledgerScroll = attachInkScroll($('ledger'), root.querySelector<HTMLElement>('.right')!, {
    more: true,
    top: () => $('tabs').offsetHeight,
  });
  // 진행이 깊어지면 왼쪽 단에 줄이 늘어 화면이 길어진다. 그때마다 한 장에 들어오게 다시 맞춘다
  if (typeof ResizeObserver !== 'undefined') {
    // 배율을 직접 골랐어도 무대의 크기는 남는 키를 보고 다시 맞춘다. 처음 한 번만 재면 무대를 그리기 전의 높이로 셈해서 화면이 넘쳤다
    new ResizeObserver(() => showScale(false)).observe(root);
  }
  // 소리. 맨 위의 '모든 소리'와 머리 줄의 단추는 같은 것을 껐다 켠다. 꺼도 아래 세 줄에서 고른 것은 그대로 남는다.
  // 줄마다 스피커 단추로 켜고 끄고 막대로 크기를 고른다. 꺼진 줄의 막대를 움직이면 그 소리가 켜진다
  const fxVolume = $<HTMLInputElement>('fx-volume');
  const ambienceVolume = $<HTMLInputElement>('ambience-volume');
  const musicVolume = $<HTMLInputElement>('music-volume');
  const listening = createListeningPanel($('listening'), sound, assetUrl);
  const showSound = () => {
    const muted = sound.muted();
    const fx = sound.effects();
    listening.update(muted, fx.on, Number(fxVolume.value), fx.moments);
    const back = sound.backdrop();
    const rows: ['fx' | 'ambience' | 'music', boolean, HTMLInputElement][] = [
      ['fx', fx.on, fxVolume],
      ['ambience', back.ambience, ambienceVolume],
      ['music', back.music, musicVolume],
    ];
    for (const [id, on, range] of rows) {
      const button = $(`${id}-on`);
      button.innerHTML = on ? SPEAKER_ON : SPEAKER_OFF;
      button.classList.toggle('off', !on);
      button.setAttribute('aria-pressed', String(on));
      $(`${id}-row`).classList.toggle('off', !on);
      setText($(`${id}-volume-text`), range.value);
    }
    $<HTMLInputElement>('fx-moments').checked = fx.moments;
    $('sound-rows').classList.toggle('muted', muted);
    $('mute-all').classList.toggle('off', muted);
    $('mute-all').setAttribute('aria-pressed', String(!muted));
    $('mute-all-icon').innerHTML = muted ? SPEAKER_OFF : SPEAKER_ON;
    setText($('mute-all-text'), muted ? '꺼짐' : '켜짐');
    setText($('mute-hint'), muted ? '꺼 두었다. 아래에서 고른 것은 그대로 남는다' : '화면 위쪽의 징 단추로도 껐다 켠다');
    const quick = $('mute-quick');
    const muteLabel = muted ? '모든 소리를 켠다' : '모든 소리를 끈다';
    quick.setAttribute('aria-label', muteLabel);
    // 머리 줄의 메뉴에는 이름을 적지 않는다. 무엇을 하는 단추인지는 마우스를 올리면 보인다
    setTip(quick, muteLabel);
    quick.classList.toggle('off', muted);
  };
  fxVolume.value = String(sound.volume());
  ambienceVolume.value = String(sound.ambienceVolume());
  musicVolume.value = String(sound.musicVolume());
  showSound();
  const toggleMute = () => {
    sound.setMuted(!sound.muted());
    showSound();
  };
  $('mute-all').addEventListener('click', toggleMute);
  $('mute-quick').addEventListener('click', toggleMute);
  $('fx-on').addEventListener('click', () => {
    const fx = sound.effects();
    sound.setEffects({ ...fx, on: !fx.on });
    showSound();
  });
  $<HTMLInputElement>('fx-moments').addEventListener('change', (e) => {
    sound.setEffects({ ...sound.effects(), moments: (e.target as HTMLInputElement).checked });
    showSound();
  });
  $('ambience-on').addEventListener('click', () => {
    const back = sound.backdrop();
    sound.setBackdrop({ ...back, ambience: !back.ambience });
    showSound();
  });
  $('music-on').addEventListener('click', () => {
    const back = sound.backdrop();
    sound.setBackdrop({ ...back, music: !back.music });
    showSound();
  });
  // 막대를 끄는 동안 크기가 따라 바뀐다. 효과음은 손을 떼면 그 크기로 한 번 들려준다
  fxVolume.addEventListener('input', () => {
    if (!sound.effects().on) sound.setEffects({ ...sound.effects(), on: true });
    sound.setVolume(Number(fxVolume.value), false);
    showSound();
  });
  fxVolume.addEventListener('change', () => sound.setVolume(Number(fxVolume.value), true));
  ambienceVolume.addEventListener('input', () => {
    if (!sound.backdrop().ambience) sound.setBackdrop({ ...sound.backdrop(), ambience: true });
    sound.setAmbienceVolume(Number(ambienceVolume.value));
    showSound();
  });
  musicVolume.addEventListener('input', () => {
    if (!sound.backdrop().music) sound.setBackdrop({ ...sound.backdrop(), music: true });
    sound.setMusicVolume(Number(musicVolume.value));
    showSound();
  });

  // ---------------------------------------------------------------- 저장 관리

  /**
   * 불러오려고 읽어 둔 진행. 확인 카드에 지금 진행과 나란히 보이고, '바꾼다'를 눌러야 바뀐다.
   * 전에는 같은 단추를 6초 안에 한 번 더 눌러야 했고, 무엇을 덮어쓰는지는 작은 설명 줄에만 떠서 놓치기 쉬웠다
   */
  let toAdopt: { state: G.GameState; what: string } | null = null;
  const saveText = $<HTMLTextAreaElement>('save-text');
  let readNumber = 0;
  let replacingSave = false;
  attachSupport($('save-support'), () => {
    if (saveFailing === 'held') return 'held';
    if (saveFailing) return 'failed';
    if (saves.startedFromBackup) return 'backup';
    return saves.savedAt() ? 'saved' : 'ready';
  });
  const showSummary = (prefix: string, s: G.GameState) => {
    const summary = saveSummary(s);
    setText($(`${prefix}-stage`), summary.stage);
    setText($(`${prefix}-detail`), summary.detail);
  };
  const closeConfirm = () => {
    ++readNumber;
    resetArmedUntil = 0;
    toAdopt = null;
    $('save-confirm').hidden = true;
    $('save-now').hidden = false;
    $('save-cols').hidden = false;
    $('save-danger').hidden = false;
    $('save-support').hidden = false;
  };
  /** 읽은 진행을 확인 카드에 띄운다. 읽지 못했으면 까닭을 적는다 */
  const askAdopt = (next: G.GameState | null, what: string, failed: string) => {
    if (!next) {
      closeConfirm();
      setText($('save-hint'), failed);
      return;
    }
    toAdopt = { state: next, what };
    setText($('save-confirm-title'), what === '직전 진행' ? '직전 진행으로 되돌릴까?' : '이 진행으로 바꿀까?');
    showSummary('cmp-now', getState());
    setText($('cmp-next-from'), what);
    showSummary('cmp-next', next);
    setText($('save-hint'), '');
    $('save-now').hidden = true;
    $('save-cols').hidden = true;
    $('save-danger').hidden = true;
    $('save-support').hidden = true;
    $('save-confirm').hidden = false;
    // 카드가 창보다 길면 맨 앞에서 읽게 한다. 붙여넣기 직후 Enter로 바로 교체하지 않는다.
    const card = $('save-confirm');
    const tall = card.offsetHeight > Math.min($('set-body').clientHeight, window.innerHeight);
    (tall ? card : $('save-cancel')).focus({ preventScroll: true });
    card.scrollIntoView({ block: tall ? 'start' : 'nearest' });
    setScroll.refresh(true);
  };
  const previewSave = (text: string, what: string) => {
    const preview = saves.preview(text);
    if ('problem' in preview) {
      askAdopt(null, '', `${importProblem[preview.problem]} 지금 진행은 그대로다.`);
      $('save-hint').scrollIntoView({ block: 'nearest' });
      return;
    }
    const migration = preview.version < SAVE_VERSION ? ` · ${preview.version}판 → ${SAVE_VERSION}판` : '';
    askAdopt(preview.state, what + migration, '');
  };
  const openSaves = () => {
    closeConfirm();
    saveText.value = '';
    setText($('save-hint'), '');
    // 떠 둔 직전 진행이 있으면 되돌리는 단추를 보인다
    void saves.before().then((before) => setHidden($('save-undo'), before === null));
  };

  // ---------------------------------------------------------------- 설정창

  let settingsTab: SettingsTab = 'view';
  // 도움말처럼 긴 책갈피는 종이 안에서 굴린다. 서랍과 같은 먹 굴림이다
  const setScroll = attachInkScroll($('set-body'), $('settings-sheet'), { more: true });
  /** 설정창을 열기 전에 눌려 있던 것. 닫으면 거기로 돌아간다 */
  let settingsReturn: HTMLElement | null = null;
  const showSettingsTab = (tab: SettingsTab) => {
    if (replacingSave) return;
    if (tab === 'sound') listening.prepare();
    else if (settingsTab === 'sound') listening.close();
    if (settingsTab === 'save' && tab !== 'save') closeConfirm();
    settingsTab = tab;
    for (const button of modalHost.querySelectorAll<HTMLElement>('[data-set]')) button.classList.toggle('on', button.dataset.set === tab);
    for (const panel of modalHost.querySelectorAll<HTMLElement>('[data-set-panel]')) panel.hidden = panel.dataset.setPanel !== tab;
    if (tab === 'save') openSaves();
    // 몸통의 키는 책갈피와 상관없이 같다. 넘길 때마다 맨 위에서 보이고, 굴릴 것이 있는지 다시 잰다
    $('set-body').scrollTop = 0;
    setScroll.refresh(true);
  };
  let unlockSettings: (() => void) | undefined;
  const openSettings = (tab: SettingsTab = settingsTab) => {
    if (!$('settings').hidden) return;
    settingsReturn = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    unlockSettings = lockSiblings(modalHost);
    $('settings').hidden = false;
    showSettingsTab(tab);
    $('settings-sheet').focus();
  };
  const closeSettings = () => {
    if ($('settings').hidden || replacingSave) return;
    listening.close();
    $('settings').hidden = true;
    closeConfirm();
    unlockSettings?.();
    unlockSettings = undefined;
    settingsReturn?.focus();
    settingsReturn = null;
  };
  $('settings-open').addEventListener('click', () => openSettings());
  $('settings-close').addEventListener('click', closeSettings);
  $('set-tabs').addEventListener('click', (e) => {
    const tab = (e.target as HTMLElement).closest<HTMLElement>('[data-set]')?.dataset.set as SettingsTab | undefined;
    if (tab) showSettingsTab(tab);
  });
  // 종이 밖의 어두운 자리를 누르거나 Esc를 누르면 닫는다
  $('settings').addEventListener('pointerdown', (e) => {
    if (e.target === e.currentTarget) closeSettings();
  });
  document.addEventListener('keydown', (e) => {
    if (modalHost.inert) return;
    if (document.querySelector('.moment, .ending')) return;
    if (yard.keydown(e) || campaign.keydown(e) || grotto.keydown(e) || atelier.keydown(e) || bond.keydown(e)) return;
    if ($('settings').hidden && folio.keydown(e)) return;
    if (!$('settings').hidden) cycleTab(e, $('settings-sheet'));
    else if (!annalsPanel.hidden) cycleTab(e, annalsPanel);
    if (e.key === 'Escape') {
      // 설정창이 강호 기록보다 위에 뜨므로 설정창부터 닫는다. 펼친 초식 목록은 그 둘이 닫힌 뒤에 접는다
      if (!$('settings').hidden) closeSettings();
      else if (!annalsPanel.hidden) closeAnnals();
      else if (formsOpen !== null) {
        formsOpen = null;
        update();
      }
      return;
    }

    const activeEl = document.activeElement;
    const tag = activeEl?.tagName ?? '';
    const inputFocused = tag === 'INPUT' && (activeEl as HTMLInputElement).type !== 'checkbox' || tag === 'TEXTAREA' || tag === 'SELECT' || (activeEl as HTMLElement | null)?.isContentEditable === true;
    const controlFocused = tag === 'BUTTON' || tag === 'INPUT' || tag === 'A';
    const titleOpen = Boolean(document.querySelector('.title'));
    const blocked = !$('settings').hidden || (!$('return').hidden && Boolean(annalsPanel.hidden)) || titleOpen;
    const action = resolveShortcut(
      { code: e.code, ctrlKey: e.ctrlKey, metaKey: e.metaKey, altKey: e.altKey, repeat: e.repeat },
      { blocked, annalsOpen: !$('annals-panel').hidden, inputFocused, controlFocused },
    );
    if (!action) return;
    e.preventDefault();
    if (action.type === 'skill') {
      const btn = $<HTMLButtonElement>(`buy-${action.id}`);
      if (!btn.disabled && !$(`card-${action.id}`).hidden) btn.click();
    } else if (action.type === 'breath') {
      $('breath').click();
    } else if (action.type === 'challenge') {
      const btn = $<HTMLButtonElement>('challenge');
      if (!btn.hidden && !btn.disabled) btn.click();
    } else if (action.type === 'ult') {
      const btn = $<HTMLButtonElement>('ult');
      if (!btn.hidden && !btn.disabled) btn.click();
    } else if (action.type === 'break') {
      const btn = $<HTMLButtonElement>('break');
      if (!btn.disabled) btn.click();
    } else if (action.type === 'annals') {
      if (annalsPanel.hidden) openAnnals(activeEl instanceof HTMLElement ? activeEl : $('annals-open'));
      else closeAnnals();
    } else if (action.type === 'tab') {
      const openTabs = TAB_ORDER.filter((tab) => {
        const btn = $(`tabs`).querySelector<HTMLElement>(`[data-tab="${tab}"]`);
        return btn && !btn.classList.contains('locked-next') && !btn.classList.contains('locked-sealed');
      });
      const nextTab = stepTab(openTabs, activeTab, action.dir);
      if (nextTab !== activeTab) {
        sound.turnPage();
        activeTab = nextTab;
        pickedTab = nextTab;
        update();
      }
    }
  });
  // 길잡이. 갓 시작한 진행에서만 저절로 뜬다. 도움말에서 다시 볼 수 있다
  const guide = createGuide(root, (id) => root.querySelector<HTMLElement>(`[data-id="${id}"]`), getState());
  $('guide-again').addEventListener('click', () => {
    closeSettings();
    guide.start(true);
  });
  // 연출. 기기가 움직임을 줄이도록 설정돼 있으면 여기서 고르지 않아도 줄인다
  const markCalm = bindSegments($('calm'), (value) => {
    setCalmChoice(value === '1');
    showCalm();
  });
  const showCalm = () => {
    markCalm(calmChoice() ? '1' : '0');
    setText(
      $('calm-hint'),
      deviceCalm()
        ? '기기가 움직임을 줄이도록 설정돼 있어서 줄인 채로 보인다'
        : '줄이면 화면을 덮는 빛과 번개, 흔들림을 빼고 고리만 퍼진다',
    );
  };
  applyCalm();
  showCalm();
  // 숫자 표기. 고른 것은 이 브라우저에 남기고, 숫자는 다음 그림부터 새 모양으로 적힌다
  const markNotation = bindSegments($('notation'), (value) => {
    const next = value as Notation;
    setNotation(next);
    saveNotation(next);
    showNotation();
    update();
  });
  const showNotation = () => {
    markNotation(getNotation());
    const sample = 1.96e24;
    setText($('notation-hint'), `큰 수를 이렇게 적는다: ${formatNumber(sample)} · ${formatNumber(3.42e12)}`);
  };
  showNotation();
  // 단축키 힌트 표시. 기본은 숨김이고 켜면 단추에 작은 키캡이 붙는다
  let keyHints = loadKeyHints();
  const markKeyHints = bindSegments($('key-hints'), (value) => {
    keyHints = value === '1';
    saveKeyHints(keyHints);
    showKeyHints();
  });
  const showKeyHints = () => {
    markKeyHints(keyHints ? '1' : '0');
    document.documentElement.classList.toggle('show-keys', keyHints);
  };
  showKeyHints();
  // 전체 화면. 브라우저가 들어주지 않는 기기(아이폰의 사파리 같은)에서는 줄을 감춘다
  const fullscreenButton = $<HTMLButtonElement>('fullscreen');
  // 소리 책갈피의 '모든 소리'처럼 지금의 상태를 적고, 켜져 있으면 먹으로 채운다
  const showFullscreen = () => {
    const on = Boolean(document.fullscreenElement);
    setText($('fullscreen-text'), on ? '켜짐' : '꺼짐');
    fullscreenButton.classList.toggle('off', !on);
    fullscreenButton.setAttribute('aria-pressed', String(on));
  };
  if (document.fullscreenEnabled) {
    $('fullscreen-row').hidden = false;
    fullscreenButton.addEventListener('click', () => {
      const done = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
      // 막히면(사용자가 누른 것이 아니라고 보면) 아무것도 바뀌지 않는다. 단추의 글은 바뀐 때에만 따라간다
      void done.catch(() => undefined);
    });
    document.addEventListener('fullscreenchange', showFullscreen);
    showFullscreen();
  }
  $('save-copy').addEventListener('click', () => {
    const read = ++readNumber;
    const text = saves.exportText();
    // 클립보드를 못 쓰는 환경이면 붙여 넣는 칸에 글자를 담아 골라 둔다. 직접 복사하면 된다
    const fallback = () => {
      if (read !== readNumber) return;
      saveText.value = text;
      saveText.select();
      setText($('save-hint'), '저장 내용을 선택했다. 직접 복사한다');
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        if (read === readNumber) setText($('save-hint'), '복사했다. 메모장 같은 곳에 붙여 넣어 간직한다');
      }, fallback);
    } else fallback();
  });
  $('save-file').addEventListener('click', () => {
    ++readNumber;
    const name = downloadSave(saves.exportText());
    setText($('save-hint'), `저장 파일 · ${name}`);
  });
  // 파일을 고르면 바로 읽어 확인 카드를 띄운다. 전에는 고른 뒤 불러오기를 한 번 더 눌러야 했다
  $<HTMLInputElement>('save-pick').addEventListener('change', (e) => {
    const read = ++readNumber;
    void readPicked(e.target as HTMLInputElement).then((picked) => {
      if (!picked || read !== readNumber) return;
      // 파일을 열지 못한 것과 열었는데 저장이 아닌 것을 나눠 적는다. 어느 쪽이든 지금 진행은 그대로다
      if (picked.text === null) askAdopt(null, '', `파일을 열지 못했다. 지금 진행은 그대로다. 같은 파일을 다시 골라 본다. 파일명 · ${picked.name}`);
      else previewSave(picked.text, `파일 · ${picked.name}`);
    });
  });
  // 글자를 붙여 넣으면 바로 읽어 본다. 아직 덜 붙였으면 아무것도 띄우지 않는다
  saveText.addEventListener('input', () => {
    ++readNumber;
    const text = saveText.value.trim();
    if (!text) {
      setText($('save-hint'), '');
      return;
    }
    previewSave(text, '저장 내용');
  });
  $('save-undo').addEventListener('click', () => {
    const read = ++readNumber;
    void saves.before().then((before) => {
      if (read === readNumber) askAdopt(before, '직전 진행', '되돌릴 직전 진행이 없다');
    });
  });
  const replaceSave = async (replace: () => Promise<boolean>) => {
    replacingSave = true;
    ++readNumber;
    const targets = ['save-cols', 'save-acts', 'save-danger', 'settings-close', 'set-tabs'].map((id) => $(id));
    targets.forEach((el) => { el.inert = true; });
    try {
      return await replace();
    } finally {
      replacingSave = false;
      targets.forEach((el) => { el.inert = false; });
    }
  };
  $('save-adopt').addEventListener('click', async () => {
    if (!toAdopt || replacingSave) return;
    const { state: chosen, what } = toAdopt;
    const ok = await replaceSave(() => saves.adopt(chosen));
    if (!ok) {
      setText($('save-hint'), '진행을 보관할 수 없어 교체를 멈췄다. 저장 공간을 확인한다');
      $('save-hint').focus();
      return;
    }
    closeConfirm();
    resetBoot();
    clearLog();
    toaster.clear();
    saveText.value = '';
    const summary = saveSummary(chosen);
    setText($('save-hint'), `불러온 ${what}. ${summary.stage} · ${summary.detail}`);
    $('save-hint').focus();
    log(`불러온 ${what}`);
    void saves.before().then((before) => setHidden($('save-undo'), before === null));
  });
  $('save-cancel').addEventListener('click', () => {
    if (replacingSave) return;
    closeConfirm();
    saveText.value = '';
    setText($('save-hint'), '');
    $('save-pick').focus();
  });

  $('tabs').addEventListener('click', (e) => {
    const button = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-tab]');
    const tab = button?.dataset.tab as TabId | undefined;
    // 자물쇠로 봉인된 책갈피는 누를 수 없다. 바로 다음 해금될 책갈피는 눌러 해금 조건을 본다
    if (!button || !tab || button.classList.contains('locked-sealed')) return;
    // 펼친 책갈피를 다시 누르면 넘기는 것이 아니라서 소리를 내지 않는다
    if (tab !== activeTab) sound.turnPage();
    update(tab);
    // 시작한 뒤에 새로 열린 것(경맥, 영근의 다음 그림 같은)과 방금 적힌 글의 글꼴을 다른 책갈피 몫까지 마저 받는다
    whenIdle(warmAll);
  });
  // 무공서를 누르면 그 무공의 초식 목록을 편다. 다시 누르거나 다른 곳을 누르면 접는다. 강화 단추는 제 일만 한다
  $('skills').addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (target.closest('.buy, .forms-pop')) return;
    const card = target.closest<HTMLElement>('.book:not(.locked-book)');
    const id = B.SKILL_ORDER.find((skill) => card?.dataset.id === `card-${skill}`);
    formsOpen = id === undefined || formsOpen === id ? null : id;
    update();
    if (formsOpen) {
      const pop = $('forms-pop');
      pop.scrollTop = 0;
      pop.scrollIntoView({ block: 'nearest', behavior: prefersCalm() ? 'instant' : 'smooth' });
    }
  });
  document.addEventListener('click', (e) => {
    if (formsOpen === null || (e.target as HTMLElement).closest('[data-id="skills"]')) return;
    formsOpen = null;
    update();
  });
  $('amount').addEventListener('click', (e) => {
    const value = (e.target as HTMLElement).closest<HTMLElement>('[data-amount]')?.dataset.amount;
    if (!value) return;
    amount = readSkillAmount(value);
    saveAmount(SKILL_AMOUNT_KEY, amount);
    update();
  });
  $('recruit-amount').addEventListener('click', (e) => {
    const value = (e.target as HTMLElement).closest<HTMLElement>('[data-amount]')?.dataset.amount;
    if (!value) return;
    recruitAmount = readAmount(value);
    saveAmount(RECRUIT_AMOUNT_KEY, recruitAmount);
    update();
  });
  $('reset').addEventListener('click', async () => {
    if (toAdopt || replacingSave) return;
    const now = performance.now();
    if (now < resetArmedUntil) {
      resetArmedUntil = 0;
      if (!await replaceSave(onReset)) {
        setText($('save-hint'), '진행을 보관할 수 없어 처음부터 시작하지 못했다. 저장 공간을 확인한다');
        return;
      }
      resetBoot();
      clearLog();
      toaster.clear();
      activeTab = 'train';
      pickedTab = null;
      closeSettings();
      // 처음부터 시작했으니 길잡이도 처음부터 본다
      guide.start(false);
    } else {
      resetArmedUntil = now + 3000;
    }
  });

  // ---------------------------------------------------------------- 기록과 알림

  function log(line: string): void {
    const next = pushLine(logLines, line, Date.now());
    if (next[0] === logLines[0]) return;
    logLines = next;
    if (activeTab !== 'log') unseenLog++;
    saveLog(storage(), logLines);
  }

  /** 진행을 불러오거나 처음부터 시작하면 기록도 비운다. 다른 진행의 일이 섞이지 않게 */
  function clearLog(): void {
    logLines = [];
    unseenLog = 0;
    saveLog(storage(), logLines);
  }

  /** 기록 책갈피. 줄마다 오른쪽에 얼마 전인지 적는다. 책갈피가 열려 있을 때만 그린다 */
  function updateLog(): void {
    if (activeTab !== 'log') return;
    unseenLog = 0;
    setHidden($('log-empty'), logLines.length > 0);
    const now = Date.now();
    const rows = logLines.map((line) => [line.text, agoText((now - line.at) / 1000)] as const);
    const key = rows.map(([text, ago]) => `${text}|${ago}`).join('\n');
    if (key === logDrawn) return;
    logDrawn = key;
    // 기록에는 고른 파일의 이름처럼 바깥에서 온 글이 섞이므로 걸러서 넣는다
    $('log').innerHTML = rows.map(([text, ago]) => `<li><span class="log-text">${escapeHtml(tidy(text))}</span><span class="log-ago">${ago}</span></li>`).join('');
  }

  function banner(title: string, sub: string, kind: BannerMoment, picture: BannerPicture | null, stage?: number, steps = 1): void {
    setText($('banner-title'), title);
    setText($('banner-sub'), sub);
    const breaking = stage !== undefined && (kind === 'major' || kind === 'minor');
    setHidden($('break-effect'), !breaking);
    setText($('break-effect'), breaking ? breakthroughEffect(stage, steps) : '');
    const count = steps > 1 ? ` · ${steps}단계` : '';
    setText($('break-origin'), breaking && stage > 0 ? `${G.stageName(stage - steps)}${count} 돌파` : '');
    if (breaking && kind === 'major') {
      prepareScroll(stage, steps);
      setText($('break-outfit'), portraitOf(stage).outfit);
    }
    // 물건을 얻은 알림에는 그 물건의 그림을 이름 위에 놓는다
    const image = $<HTMLImageElement>('banner-item');
    const prize = kind === 'item' && picture?.prize;
    if (picture) {
      const file = picture.item === 'item-pill' ? workFile(PILL_INDEX)
        : prize || picture.item.startsWith('item-artifact-') ? rewardFile(picture.item) : sprites.item[picture.item].file;
      image.onerror = file.startsWith('grotto-') || file.startsWith('atelier-') ? () => {
        image.onerror = null;
        setSrc(image, assetUrl(picture.item === 'item-pill' ? 'item-pill.webp' : `reward-${picture.item}.webp`));
      } : null;
      setSrc(image, assetUrl(file));
    }
    setHidden(image, !picture);
    let away = false;
    if (prize) {
      kind = 'treasure';
      illustrate('treasure-art', 'reward-aura.webp');
      // 아래쪽 책갈피를 읽는 중이라면 화면을 끌어올리지 않고 작은 띠로 전한다.
      const stage = $('stage-wrap').getBoundingClientRect();
      away = stage.bottom < stage.height * 0.55 || stage.top > innerHeight - stage.height * 0.55;
    }
    $('banner').classList.toggle('treasure-away', away);
    setText($('treasure-label'), prize || '');
    setHidden($('treasure-label'), !prize);
    // 큰 순간에는 순간의 낙관(換·頂·仙·劫·門)을 제목 곁에 눌러 찍는다(3-2~3-6)
    const sealChar = isMomentKind(kind) ? MOMENT_SEAL[kind] : null;
    const sealNode = $('banner-seal');
    if (sealChar) {
      setText(sealNode, sealChar);
      setHidden(sealNode, false);
      playOnce(sealNode, 'stamped', STAMP_MS);
    } else {
      setHidden(sealNode, true);
      sealNode.classList.remove('stamped');
    }
    const durationMs = kind === 'minor' ? BANNER_MINOR_MS : BANNER_MS;
    $('banner').dataset.moment = kind;
    bannerFlash.show(durationMs);
  }

  function foeLabel(foe: number): string {
    return G.foeName(foe);
  }

  function handle(events: G.GameEvent[]): void {
    let title = '';
    const discoveries = awakenings(events);
    // 경지가 바뀌는 순간의 갈래(src/timing.ts의 MOMENT_TIMING으로 무대와 때를 맞춘다)
    let momentKind: MomentKind | null = null;
    let reachedStage: number | undefined;
    let steps = 0;
    // 그 순간의 사건이 난 때. 무대가 획을 긋기 시작한 때와 같다
    const handledAt = performance.now();
    if (entered && !journey.returning) prosperity.events(events, handledAt);
    let momentAt = handledAt;
    let bannerKind: BannerMoment = 'item';
    // 알림의 제목이 물건의 이름일 때 함께 보일 그림. 제목이 다른 것으로 바뀌면 쓰지 않는다
    let picture: BannerPicture | null = null;
    const subs: string[] = [];
    for (const e of events) {
      const at = receivedAt.get(e) ?? handledAt;
      if (e.type === 'rebirth' || e.type === 'ascend' || e.type === 'tribulation') {
        for (const id of B.SKILL_ORDER) {
          toaster.dismiss(`form-${id}`);
          $(`card-${id}`).classList.remove('trained', 'learned', 'awakening');
        }
      }
      if (!journey.returning) {
        campaign.event(e, at);
        grotto.event(e, at);
        atelier.event(e, at);
        story.event(e);
        encounters.event(e);
        book.event(e, at);
      }
      if (e.type === 'branch' || e.type === 'avatarRecruit' || (e.type === 'unlock' && e.what === 'beast')) letters.newest();
      if (e.type === 'breakthrough') {
        steps = reachedStage === e.stage - 1 ? steps + 1 : 1;
        reachedStage = e.stage;
        const kind = breakthroughArt(e.stage, steps) ? 'major' : 'minor';
        momentKind = kind;
        momentAt = at;
        bannerKind = kind;
        title = G.stageName(e.stage);
        log(`${G.stageName(e.stage)}에 올랐다. ${qiName(getState())} 생산과 공격·체력이 ${B.STAGE_MULT}배가 됐다`);
      } else if (e.type === 'unlock') {
        // 저장을 열거나 폐관을 정산할 때는 이미 익힌 책에 개방 낙관을 찍지 않는다.
        if (entered && !journey.returning && (e.what === 'duel' || e.what === 'footwork' || e.what === 'bodyGuard')) {
          const id = e.what === 'duel' ? 'swordArt' : e.what;
          playOnce($(`card-${id}`), 'unbound', 2000);
        }
        // 새로 열린 기능이 있는 책갈피를 펼친다
        if (e.what === 'meridian' || e.what === 'deathGate' || e.what === 'rebirth' || e.what === 'spiritVein' || e.what === 'tribulation' || e.what === 'autoKalpa' || e.what === 'seal') activeTab = 'train';
        else if (e.what === 'duel' || e.what === 'tournament' || e.what === 'autoTour' || e.what === 'finalFive') activeTab = 'duel';
        else if (e.what === 'sect') activeTab = 'sect';
        else if (e.what === 'weapon' || e.what === 'halls' || e.what === 'escort' || e.what === 'library' || e.what === 'seclusion') activeTab = 'halls';
        else if (e.what === 'cave') activeTab = 'cave';
        else if (e.what === 'war' || e.what === 'autoWar' || e.what === 'branch') activeTab = 'war';
        else if (e.what === 'artifact' || e.what === 'artifactRefine' || e.what === 'furnace' || e.what === 'beast' || e.what === 'avatar' || e.what === 'kalpa') activeTab = 'immortal';
        subs.push(UNLOCK_TEXT[e.what]);
        log(UNLOCK_TEXT[e.what]);
        if (!title && e.what === 'duel') title = '검법';
      } else if (e.type === 'milestone') {
        // 환골탈태한 뒤 다시 오르는 길의 마일스톤은 적지 않는다. 생마다 스물네 줄이 쌓인다
        if (e.first) {
          const immortal = getState().ascended;
          const cover = manualCover(e.skill, immortal, e.level);
          const art = cover.name;
          const mastery = G.milestoneCount(e.level) - B.FORM_MILESTONES.length + 1;
          const form = G.formName(e.skill, B.FORM_MILESTONES.length - 1, immortal);
          const learned = mastery > 1 ? `${josa(form, '이', '가')} ${mastery}성에 이르렀다` : `초식 ${josa(e.form, '을', '를')} 깨쳤다`;
          log(`${art} ${e.level}레벨. ${learned}. 효과가 ${B.MILESTONE_MULT}배가 됐다`);
          const discovery = discoveries.get(e.skill);
          if (entered && !journey.returning && discovery?.last === e) {
            const step = discovery.count > 1 ? `${discovery.count}단계` : mastery > 1 ? '승급' : '각성';
            const mult = formatMultiplier(B.MILESTONE_MULT ** discovery.count);
            setText($(`awaken-${e.skill}`), e.form);
            setText($(`awaken-gain-${e.skill}`), `${step} · 효과 ${mult}`);
            playOnce($(`card-${e.skill}`), 'awakening', 2600, false);
            toaster.push({
              badge: mastery > 1 ? '成' : '式',
              cover: assetUrl(cover.file),
              title: e.form,
              detail: `${art} ${step} · 효과 ${mult}`,
              tone: 'accent',
              key: `form-${e.skill}`,
            });
          }
        }
      } else if (e.type === 'fortune') {
        if (e.phase === 'appear') log(e.rare ? '희귀 기연(奇)이 나타났다. 사라지기 전에 누른다' : '기연이 나타났다. 사라지기 전에 누른다');
        else if (e.phase === 'taken') {
          const sNow = getState();
          const rare = Boolean(e.rare);
          const lore = fortuneLore(sNow.ascended, rare, sNow.fortunesTaken);
          const energy = qiName(sNow);
          const extra = rare ? ` · ${B.FORTUNE_BOOST_DURATION}초간 ×${B.FORTUNE_BOOST_MULT}` : '';
          log(`${rare ? '희귀 기연' : '기연'}: ${lore} (${energy} +${formatNumber(e.qi)}${extra})`);
          // 잡은 자리에서 얻은 내공이 떠오른다
          const gain = $('fortune-gain');
          const spot = sNow.fortuneSpot;
          gain.style.left = `${fortuneLeft(spot) * 100}%`;
          gain.style.top = `${fortuneTop(spot) * 100}%`;
          gain.classList.toggle('rare', rare);
          setText(gain, `+${formatNumber(e.qi)}`);
          gain.hidden = false;
          gain.classList.remove('rise');
          void gain.offsetWidth;
          gain.classList.add('rise');
          if (!journey.returning) {
            toaster.push({
              badge: rare ? '奇' : '緣',
              title: rare
                ? `희귀 기연 · +${formatNumber(e.qi)} (${B.FORTUNE_BOOST_DURATION}초 ×${B.FORTUNE_BOOST_MULT})`
                : `기연 · +${formatNumber(e.qi)}`,
              detail: lore,
              tone: rare ? 'gold' : 'ink',
              key: 'fortune',
              durationMs: rare ? 5200 : 4200,
            });
          }
        } else log('기연이 사라졌다');
      } else if (e.type === 'achievement') {
        const def = G.achievementById(e.id);
        if (def) {
          log(`업적 달성 · ${def.name} (칭호: ${def.title})`);
          if (!journey.returning) {
            toaster.push({
              badge: def.seal,
              medal: assetUrl(`folio-${def.tier}.webp`),
              title: `업적 · ${def.name}`,
              detail: `칭호 ‘${def.title}’ · 강호 기록에서 보상 수령`,
              tone: 'gold',
              key: `ach-${def.id}`,
            });
          }
        }
      } else if (e.type === 'tierUnlock') {
        log(`${josa(B.DISCIPLE_TIERS[e.tier].name, '을', '를')} 들일 수 있게 됐다`);
        if (!journey.returning) {
          toaster.push({
            badge: '門',
            title: B.DISCIPLE_TIERS[e.tier].name,
            detail: '새 제자를 들일 수 있다',
            tone: 'ink',
            key: `tier-${e.tier}`,
          });
        }
      } else if (e.type === 'hall') {
        log(`${josa(B.HALLS[e.hall].name, '을', '를')} ${e.level}레벨로 올렸다`);
      } else if (e.type === 'elixir') {
        log(`영약을 먹었다. ${formatDuration(G.elixirDuration(getState()))} 동안 내공 생산이 ${B.ELIXIR_MULT}배다`);
      } else if (e.type === 'meridian') {
        const gate = e.index >= B.MERIDIANS.length;
        // 생사경 직후 자동으로 열린 생사현관이 돌파 중인 주인공을 가리지 않게 한다.
        const gateBanner = gate && !title && !showingRise();
        if (gateBanner) {
          title = B.DEATH_GATE_NAME;
          subs.push(`내공 생산 ×${B.DEATH_GATE_MULT}`);
        }
        // 자동 타통이 뚫는 여덟 맥은 생마다 되풀이되므로 적지 않는다
        if (gate || !getState().autoMeridian) {
          log(`${josa(G.meridianName(e.index), '을', '를')} 뚫었다. 내공 생산이 ${gate ? B.DEATH_GATE_MULT : B.MERIDIAN_MULT}배가 됐다`);
          if (!gateBanner && !journey.returning) {
            toaster.push({
              badge: '脈',
              title: `${G.meridianName(e.index)} 타통`,
              detail: `내공 생산 ×${gate ? B.DEATH_GATE_MULT : B.MERIDIAN_MULT}`,
              tone: 'accent',
              key: 'meridian',
            });
          }
        }
      } else if (e.type === 'rebirth') {
        momentKind = MOMENT_OF_EVENT.rebirth;
        momentAt = at;
        bannerKind = momentKind;
        pulseSuppressed = true;
        title = '환골탈태';
        subs.push(`근골 +${formatNumber(e.gained)} · 내공 생산 ${formatMultiplier(1 + B.BONE_BONUS * e.bone)}`);
        log(`환골탈태했다. 근골 +${formatNumber(e.gained)}. 몸을 새로 지어 삼류 초입부터 다시 오른다`);
      } else if (e.type === 'ascend') {
        momentKind = MOMENT_OF_EVENT.ascend;
        momentAt = at;
        bannerKind = momentKind;
        pulseSuppressed = true;
        title = '등선';
        subs.push(`영근 ${e.root} · 영력 생산 ${formatMultiplier(1 + B.ROOT_MULT_PER * e.root)}`);
        log(`문을 넘어 선계에 올랐다. 근골이 굳어 영근이 됐다. 영근 +${formatNumber(e.root)}. 문파는 하계에 남아 향화를 올려 보낸다`);
      } else if (e.type === 'tribulation') {
        momentKind = MOMENT_OF_EVENT.tribulation;
        momentAt = at;
        bannerKind = momentKind;
        pulseSuppressed = true;
        title = '천겁';
        subs.length = 0;
        subs.push(`선골 +${formatNumber(e.gained)} · 영력 생산 ${formatMultiplier(1 + B.SBONE_BONUS * e.sbone)}`);
        log(`천겁을 넘겼다. 선골 +${formatNumber(e.gained)}. 연기 초입부터 다시 오른다`);
      } else if (e.type === 'sealStart') {
        // 금제는 천겁을 넘기면서 걸린다. 번개가 떨어진 뒤에 금제의 이름이 찍힌다
        pulseSuppressed = true;
        const seal = B.SEALS[e.index];
        title = `${seal.name} 금제`;
        subs.length = 0;
        subs.push(`${seal.rule} · ${G.stageName(B.STAGE_TRIBULATION)}에 오르면 풀린다`);
        log(`${seal.name} 금제를 걸었다. ${seal.rule}. ${G.stageName(B.STAGE_TRIBULATION)}에 다시 오르면 풀린다`);
      } else if (e.type === 'seal') {
        const seal = B.SEALS[e.index];
        title = `${seal.name} 금제`;
        subs.length = 0;
        subs.push(`넘겼다 · 영력 생산 ${formatMultiplier(G.sealMult(getState()))}`);
        log(`${seal.name} 금제를 넘겼다. ${formatDuration(e.seconds)} 걸렸다. 영력 생산이 ${B.SEAL_MULT}배가 됐다`);
      } else if (e.type === 'sealLift') {
        log(`${B.SEALS[e.index].name} 금제를 풀었다. 넘긴 것으로 치지 않는다`);
      } else if (e.type === 'trueSummit') {
        momentKind = MOMENT_OF_EVENT.trueSummit;
        momentAt = at;
        bannerKind = momentKind;
        title = '선계의 문';
        subs.length = 0;
        subs.push('선방 1위를 꺾었다 · 선협편의 끝');
        log(`선방 1위에 올랐다. 입문한 지 ${formatDuration(e.time)} 만이다. 선계의 문이 열렸다`);
      } else if (e.type === 'root') {
        log(`향화를 바쳐 영근을 길렀다. 영근 ${e.root}, 영력 생산 ${formatMultiplier(1 + B.ROOT_MULT_PER * e.root)}`);
        if (!journey.returning) {
          toaster.push({
            badge: '根',
            title: `영근 ${formatNumber(e.root)}`,
            detail: `영력 생산 ${formatMultiplier(1 + B.ROOT_MULT_PER * e.root)}`,
            tone: 'accent',
            key: 'root',
          });
        }
      } else if (e.type === 'spiritVein') {
        const vein = B.SPIRIT_VEINS[e.index];
        const doneAll = e.index + 1 >= B.SPIRIT_VEINS.length;
        const mult = B.SPIRIT_VEIN_MULT ** (e.index + 1);
        log(`오행 영맥 ${josa(vein.name, '을', '를')} 정화했다. 영력 생산 ${formatMultiplier(mult)}`);
        if (doneAll && !title) {
          title = '오행 영맥';
          subs.push(`다섯 줄기 정화 완료 · 영력 생산 ${formatMultiplier(mult)}`);
        } else if (!journey.returning) {
          toaster.push({
            badge: vein.glyph,
            title: `${vein.name} 정화`,
            detail: `영력 생산 ×${B.SPIRIT_VEIN_MULT} (합 ${formatMultiplier(mult)})`,
            tone: 'accent',
            key: 'spirit-vein',
          });
        }
      } else if (e.type === 'artifact') {
        const artifact = B.ARTIFACTS[e.artifact];
        if (!title) {
          title = artifact.name;
          picture = { title, item: `item-artifact-${e.artifact}` as ItemKey, prize: '법보 완성' };
        }
        subs.push(`법보 · ${artifactEffect(artifact)}`);
        log(`향화를 바쳐 ${josa(artifact.name, '을', '를')} 벼렸다. ${artifactEffect(artifact)}`);
      } else if (e.type === 'artifactRefine') {
        const artifact = B.ARTIFACTS[e.artifact];
        const mult = B.ARTIFACT_REFINE_MULT ** (e.artifact + 1);
        const doneAll = e.artifact + 1 >= B.ARTIFACTS.length;
        log(`영력을 불어넣어 ${josa(artifact.name, '을', '를')} 연마했다. 영력 생산 ×${B.ARTIFACT_REFINE_MULT} (합 ${formatMultiplier(mult)})`);
        if (doneAll && !title) {
          title = '법보 연마 대성';
          picture = { title, item: `item-artifact-${e.artifact}` as ItemKey };
          subs.push(`법보 다섯 점 연마 완료 · 영력 생산 ${formatMultiplier(mult)}`);
        } else if (!journey.returning) {
          toaster.push({
            badge: '鍊',
            title: `${artifact.name} 연마`,
            detail: `영력 생산 ×${B.ARTIFACT_REFINE_MULT} (합 ${formatMultiplier(mult)})`,
            tone: 'accent',
            key: 'artifact-refine',
          });
        }
      } else if (e.type === 'pill') {
        // 단약은 한 시간마다 나온다. 첫 알만 크게 알린다
        if (e.count === 1 && !title) {
          title = '단약';
          picture = { title, item: 'item-pill' };
          subs.push(`연단로의 첫 단약 · 한 알마다 영력 생산 +${Math.round(B.PILL_BONUS * 100)}%`);
        } else if (e.count > 1 && !journey.returning) {
          toaster.push({
            badge: '丹',
            title: `단약 ${formatNumber(e.count)}알`,
            detail: `영력 생산 ${formatMultiplier(1 + B.PILL_BONUS * e.count)}`,
            tone: 'gold',
            key: 'pill',
          });
        }
        log(`단약을 구웠다. 모두 ${formatNumber(e.count)}알, 영력 생산 ${formatMultiplier(1 + B.PILL_BONUS * e.count)}`);
      } else if (e.type === 'avatarRecruit') {
        const detail = '분신이 새 제자를 맞았다. 선부에 첫 영입 기록이 도착했다';
        log(detail);
        if (!journey.returning) toaster.push({ badge: '書', title: '하계에서 온 서신', detail, tone: 'accent', key: 'avatarRecruit' });
      } else if (e.type === 'branchStart') {
        log(`${josa(B.BRANCHES[e.branch].name, '을', '를')} 세우기 시작했다. 문파 전력이 클수록 빨리 선다`);
      } else if (e.type === 'branch') {
        const branch = B.BRANCHES[e.branch];
        if (!title) title = branch.name;
        const rate = branchReward(getState(), e.branch);
        subs.push(rate);
        log(`${josa(branch.name, '이', '가')} 섰다. ${rate}`);
      } else if (e.type === 'guard') {
        if (!title) {
          title = B.GUARD.name;
          picture = { title, item: 'item-artifact-5', prize: '호신 법보 완성' };
        }
        subs.push(`호신 법보 · 체력 ×${B.GUARD.mult}`);
        log(`향화를 바쳐 ${josa(B.GUARD.name, '을', '를')} 벼렸다. 체력이 ${B.GUARD.mult}배가 됐다`);
      } else if (e.type === 'lightningTemper') {
        const step = B.LIGHTNING_TEMPERS[e.index];
        const mult = B.LIGHTNING_TEMPER_MULT ** (e.index + 1);
        const doneAll = e.index + 1 >= B.LIGHTNING_TEMPERS.length;
        log(`천겁 번개를 끌어내려 ${josa(step.name, '을', '를')} 마쳤다. 영력 생산 ×${B.LIGHTNING_TEMPER_MULT} (합 ${formatMultiplier(mult)})`);
        if (doneAll && !title) {
          title = '인뢰 세례 대성';
          subs.push(`다섯 단계 세례 완료 · 영력 생산 ${formatMultiplier(mult)}`);
        } else if (!journey.returning) {
          toaster.push({
            badge: '雷',
            title: step.name,
            detail: `영력 생산 ×${B.LIGHTNING_TEMPER_MULT} (합 ${formatMultiplier(mult)})`,
            tone: 'gold',
            key: 'lightning-temper',
          });
        }
      } else if (e.type === 'beast') {
        // 대리 강화가 올리는 레벨은 적지 않는다. 공격이 두 배가 되는 레벨만 적는다
        if (e.milestone) {
          log(`${B.BEAST_NAME}가 ${e.level}레벨이 됐다. 수련으로 공격이 올랐다`);
          if (!journey.returning) {
            toaster.push({
              badge: '靈',
              title: `${B.BEAST_NAME} ${e.level}레벨`,
              detail: '수련으로 공격이 크게 올랐다',
              tone: 'gold',
              key: 'beast',
            });
          }
        }
      } else if (e.type === 'studyStart') {
        log(`${B.MANUALS[e.manual].name} 해독을 시작했다. ${josa(formatDuration(B.MANUALS[e.manual].seconds), '이', '가')} 걸린다`);
      } else if (e.type === 'manual') {
        const m = B.MANUALS[e.manual];
        if (!title) {
          title = m.name;
          picture = { title, item: 'item-manual' };
        }
        // 등선한 뒤에 해독을 마친 비급은 선계의 공법에 닿지 않는다
        if (getState().ascended) {
          subs.push(dormantText('비급'));
          log(`${josa(m.name, '을', '를')} 해독했다. ${dormantText('비급')}`);
        } else {
          subs.push(`${B.SKILLS[m.skill].name}의 효과 ×${m.mult}`);
          log(`${josa(m.name, '을', '를')} 해독했다. ${B.SKILLS[m.skill].name}의 효과가 ${m.mult}배가 됐다`);
        }
      } else if (e.type === 'exploreStart') {
        const relic = e.depth < B.RELICS.length ? B.RELICS[e.depth] : null;
        if (relic) log(`탐험대가 비동 ${e.depth + 1}층으로 떠났다. ${josa(formatDuration(relic.seconds), '이', '가')} 걸린다`);
        // 심층은 되풀이하는 일이라 돌아왔을 때만 적는다
      } else if (e.type === 'spring') {
        const mult = formatMultiplier(1 + B.DEEP_CAVE_BONUS * e.count);
        const ascended = getState().ascended;
        if (e.count === 1) {
          if (!title) {
            title = '영천수';
            picture = { title, item: 'item-spring', prize: '심층 첫 수확' };
          }
          subs.push(ascended ? '비동 심층의 샘물 · 단약 한 알의 재료' : `비동 심층의 샘물 · 한 병마다 내공 생산 +${Math.round(B.DEEP_CAVE_BONUS * 100)}%`);
        } else if (!ascended && !journey.returning) {
          toaster.push({
            badge: '泉',
            title: `영천수 ${formatNumber(e.count)}병`,
            detail: `내공 생산 ${mult}`,
            tone: 'accent',
            key: 'spring',
          });
        }
        log(ascended
          ? `탐험대가 영천수를 길어 왔다. 남은 영천수 ${formatNumber(G.springStock(getState()))}병`
          : `탐험대가 영천수를 길어 왔다. 모두 ${formatNumber(e.count)}병, 내공 생산 ${mult}`);
      } else if (e.type === 'summit') {
        // 등선의 문은 주인공 책갈피에 있다
        activeTab = 'train';
        momentKind = MOMENT_OF_EVENT.summit;
        momentAt = at;
        bannerKind = momentKind;
        title = '천하제일';
        subs.length = 0;
        subs.push(`서열 1위를 꺾었다 · 등선의 문이 열렸다`);
        log(`천하제일에 올랐다. 입문한 지 ${formatDuration(e.time)} 만이다. 등선의 문이 열렸다`);
      } else if (e.type === 'warStart') {
        log(`${B.RIVALS[e.rival].name} 공략에 나섰다. 전력이 클수록 빨리 끝난다`);
      } else if (e.type === 'conquest') {
        const rival = B.RIVALS[e.rival];
        if (!title) title = rival.name;
        const gain = tributeGain(getState().ascended, e.rival + 1);
        subs.push(`복속 · ${gain}`);
        log(`${josa(rival.name, '을', '를')} 복속시켰다. ${gain}`);
      } else if (e.type === 'relic') {
        const relic = B.RELICS[e.relic];
        if (!title) {
          title = relic.name;
          picture = { title, item: `item-relic-${e.relic}` as ItemKey, prize: `비동 ${e.relic + 1}층 · 유물 획득` };
        }
        const effect = relicReward(getState(), e.relic, relicEffect(relic, getState().ascended));
        subs.push(effect);
        log(`탐험대가 ${josa(relic.name, '을', '를')} 가지고 돌아왔다. ${effect}`);
      } else if (e.type === 'ultimate') {
        // 자동 발동은 자주 나와서 기록에 남기지 않는다. 무대에 보인다
        if (!e.auto) log(`절초 · ${ultFormTitle(getState())} · 피해 ${formatNumber(e.damage)}`);
      } else if (e.type === 'tourStart') {
        log('무림대회에 나섰다. 서열 100위부터 쉬지 않고 겨룬다');
      } else if (e.type === 'tourEnd') {
        if (!momentKind) bannerKind = 'tour';
        title = `${e.wins}연승`;
        subs.push(`상금 은자 +${formatNumber(e.prize)}`);
        if (e.improved) subs.push(`최고 기록 · 내공 생산 ${formatMultiplier(B.TOUR_RECORD_MULT ** e.best)}`);
        else subs.push(`최고 기록 ${e.best}연승`);
        log(
          e.improved
            ? `무림대회를 ${e.wins}연승으로 마쳤다. 최고 기록이다. 은자 +${formatNumber(e.prize)}`
            : `무림대회를 ${e.wins}연승으로 마쳤다. 은자 +${formatNumber(e.prize)}`,
        );
      } else if (e.type === 'forge') {
        const w = B.WEAPONS[e.weapon];
        if (!title) {
          title = w.name;
          picture = { title, item: `item-weapon-${e.weapon}` as ItemKey };
          subs.push(weaponEffect(w, getState().ascended));
        }
        log(`${josa(w.name, '을', '를')} 벼렸다. ${weaponEffect(w, getState().ascended)}`);
      } else if (e.type === 'duelEnd' && !e.repeat) {
        journey.finish(e);
        if (e.won) log(`${josa(foeLabel(e.foe), '을', '를')} 꺾었다. 명성 +${formatNumber(e.fame)}`);
        else if (e.reason === 'defeated') log(`${foeLabel(e.foe)}에게 졌다. 먼저 쓰러졌다`);
        else log(`${foeLabel(e.foe)}에게 졌다. 제한 시간 안에 쓰러뜨리지 못했다`);
      }
    }
    if (!title || journey.returning) return;
    if (momentKind === 'major' && reachedStage !== undefined) {
      prepareScroll(reachedStage, steps);
      playOnce($('hero-band'), 'changed-robe', 1700);
    }
    const sub = subs.join(' · ');
    const shown = picture?.title === title ? picture : null;
    // 무대는 사건이 난 때부터 획을 긋는다. 화면은 이 갱신에서야 사건을 풀었으므로, 그사이에 흐른 만큼을 빼고 기다린다.
    // 연출을 줄였으면 획이 그어진 채로 나타나므로 낙관도 기다리지 않는다
    const wait = momentKind && !prefersCalm() ? untilStamp(momentKind, momentAt, handledAt) : 0;
    if (momentKind) {
      window.clearTimeout(momentTimer);
      scrollPending = momentKind === 'major' && wait > 0;
    }
    if (momentKind && wait > 0) {
      const kind = bannerKind;
      // 3-4: 등선에서는 화면 틀의 색도 낙관이 찍히는 때에 바뀐다. 그때까지 하계의 색으로 붙든다
      if (momentKind === 'ascend') {
        worldHeld = true;
        worldHeldUntil = handledAt + wait + WORLD_HOLD_SLACK_MS;
      }
      momentTimer = window.setTimeout(() => {
        momentTimer = 0;
        scrollPending = false;
        // 색을 푸는 것과 낙관을 찍는 것을 한자리에서 한다. 색을 다음 갱신에 맡기면 낙관보다 한 박자 늦게 바뀐다
        if (worldHeld) {
          worldHeld = false;
          applyWorld(getState());
        }
        stamp();
        banner(title, sub, kind, shown, reachedStage, steps);
      }, wait);
    } else {
      if (momentKind) stamp();
      banner(title, sub, bannerKind, shown, reachedStage, steps);
    }
  }

  // ---------------------------------------------------------------- 그리기

  /** 바로 다음 권의 무공명은 책등에만 적고, 나머지는 자물쇠로 가린다. */
  function updateSkillSlot(s: G.GameState, id: SkillId, preview: ReturnType<typeof nextManual>): void {
    const slot = $(`slot-${id}`);
    setHidden(slot, s.skills[id] > 0);
    if (s.skills[id] > 0) return;
    const next = preview?.id === id;
    slot.classList.toggle('next', next);
    setHidden($(`slot-preview-${id}`), !next);
    setText($(`slot-spine-${id}`), next ? B.SKILLS[id].name : '');
    const lock = $<HTMLImageElement>(`slot-lock-${id}`);
    setHidden(lock, next);
    if (!next) {
      if (entered) prepareHud('manual-bound');
      setSrc(lock, SEAL_LOCK_URL);
      return;
    }
    illustrate(`slot-art-${id}`, manualArt[id]);
    setText($(`slot-cond-${id}`), preview.condition);
    setText($(`slot-left-${id}`), preview.remaining);
    setMeter($(`slot-fill-${id}`), preview.progress);
  }

  // 제목 뒤에서도 update가 돈다. 그림 요청은 입문하고 해당 화면을 처음 볼 때 보낸다.
  let entered = false;
  const requestedHud = new Set<string>();
  /** 작은 그림을 모두 읽은 묶음부터 도장과 교체한다. 주소는 배포 경로를 포함한다. */
  function prepareHud(key: 'resources-mortal' | 'resources-heaven' | 'actions-crest' | 'head-mountains' | 'manual-bound' | 'victory-crane' | 'tabs-jewels'): void {
    if (requestedHud.has(key)) return;
    requestedHud.add(key);
    const image = new Image();
    image.onload = () => {
      root.style.setProperty(`--${key}`, `url("${image.src}")`);
      root.classList.add(`has-${key}`);
    };
    image.src = assetUrl(`${key}.webp`);
  }
  function illustrate(id: string, file: string, fallback?: string): void {
    if (!entered) return;
    const image = $<HTMLImageElement>(id);
    paintImage(image, file, fallback);
  }
  function paintImage(image: HTMLImageElement, file: string, fallback?: string): void {
    if (image.dataset.art === file) return;
    image.dataset.art = file;
    image.classList.remove('art-fallback');
    image.onerror = fallback && fallback !== file ? () => {
      image.onerror = null;
      image.classList.add('art-fallback');
      setSrc(image, assetUrl(fallback));
    } : null;
    setSrc(image, assetUrl(file));
  }

  function prepareScroll(stage: number, steps = 1, id = 'break-art'): void {
    const file = breakthroughArt(stage, steps);
    if (file) illustrate(id, file, G.immortalStage(stage) ? 'break-moon.webp' : 'break-sun.webp');
  }

  function rewardFile(item: string): string {
    if (item.startsWith('item-artifact-')) return workFile(Number(item.slice('item-artifact-'.length)));
    if (item === 'item-spring') return treasureFile(B.RELICS.length);
    if (item.startsWith('item-relic-')) return treasureFile(Number(item.slice('item-relic-'.length)));
    return `reward-${item}.webp`;
  }

  /** 알림이 짧으므로 파견 중인 탐험대의 보물과 선부에서 벼릴 수 있는 물건만 미리 받는다. */
  function prepareReward(item: string): void {
    if (!entered) return;
    warm(assetUrl('reward-aura.webp'), false);
    warm(assetUrl(rewardFile(item)), false);
  }

  let formsOpen: SkillId | null = null;
  /** 펼친 목록에 마지막으로 그린 것. 초식을 깨치거나 성이 오를 때만 다시 그린다 */
  let formsDrawn = '';
  /** 무공서마다 마지막으로 그린 점과 이름. 달라질 때만 손댄다 */
  const formsShown: Partial<Record<SkillId, string>> = {};

  /**
   * 무공서에 깨친 초식을 그린다. 점은 여섯 가운데 깨친 만큼 차고, 그 곁에 지금 쓰는 초식을 적는다.
   * 초식 단추는 한 권에 두 자리가 있다. 넓은 화면에서는 효과 줄 끝에 점과 이름이, 좁은 화면에서는 막대 곁에 점만 보인다(스타일이 한쪽만 드러낸다)
   */
  function updateSkillForms(s: G.GameState, id: SkillId): void {
    const ladder = formLadder(id, s.skills[id], s.forms[id], s.ascended);
    const key = `${s.ascended}|${ladder.got}|${ladder.current ?? ''}`;
    if (formsShown[id] === key) return;
    formsShown[id] = key;
    const spine = $(`spine-${id}`);
    if (ladder.mastery) spine.dataset.stars = `${ladder.mastery}성`;
    else delete spine.dataset.stars;
    spine.classList.toggle('mastered', ladder.mastery === B.MASTERY_MAX);
    for (const dots of $(`card-${id}`).querySelectorAll('.form-dots')) {
      for (let i = 0; i < dots.children.length; i++) dots.children[i].classList.toggle('on', i < ladder.got);
    }
    setHidden($(`form-now-${id}`), ladder.current === null);
    setText($(`form-name-${id}`), ladder.current ?? '');
    // 성이 오른 뒤로는 이름에 '3성'이 붙어 길어지고 점은 여섯이 다 찼다. 효과 줄에서는 점을 거두고 이름만 둔다
    $(`forms-${id}`).classList.toggle('stars', ladder.mastery > 1);
    // 점은 눈으로 보는 것이라 읽어 주는 말을 따로 단다
    const name = manualCover(id, s.ascended).name;
    const label =
      ladder.current === null
        ? `${name}의 초식 목록. 아직 깨친 초식이 없다`
        : `${name}의 초식 목록. 여섯 가운데 ${ladder.got}개를 깨쳤고 지금은 ${ladder.current}`;
    for (const button of [$(`forms-${id}`), $(`forms-bar-${id}`)]) button.setAttribute('aria-label', label);
  }

  /** 펼친 초식 목록의 줄들. 깨친 것에는 곱하는 값을, 다음 것은 레벨만, 아직 모르는 것은 이름을 가린다 */
  function formsHtml(name: string, ladder: FormLadder): string {
    const line = (state: string, name: string, when: string, mult: string): string =>
      `<li class="${state}"><i aria-hidden="true"></i><b>${escapeHtml(name)}</b><span>${when}</span><em>${mult}</em></li>`;
    const each = formatMultiplier(B.MILESTONE_MULT);
    const rows = ladder.rows.map((row) => line(row.state, row.name ?? '？？？', `${row.level}레벨`, row.state === 'done' ? each : ''));
    // 여섯을 다 깨친 뒤로는 마지막 초식의 성이 오른다. 오른 성은 한 줄로 모으고 다음 성을 그 아래에 적는다
    if (ladder.masterySpan) {
      const [from, to] = ladder.masterySpan;
      rows.push(line('done', from === to ? '2성' : `2성~${ladder.mastery}성`, from === to ? `${from}레벨` : `${from}~${to}레벨`, formatMultiplier(B.MILESTONE_MULT ** (ladder.mastery - 1))));
    }
    if (ladder.masteryNext !== null) rows.push(line('next', `${ladder.mastery + 1}성`, `${ladder.masteryNext}레벨`, ''));
    const count = ladder.mastery > 1 ? `깨친 초식 ${ladder.got} · ${ladder.mastery}성` : `깨친 초식 ${ladder.got}`;
    return `
      <div class="forms-head">
        <img class="manual-art" alt="" />
        <b>${name}의 초식</b><span>초식마다 효과 ${each}</span>
      </div>
      <ol class="forms-list">${rows.join('')}</ol>
      <div class="forms-sum"><span>${count}</span><span>효과 ${formatMultiplier(ladder.mult)}</span></div>`;
  }

  /** 펼친 초식 목록. 무공서 한 권의 바로 위에 뜬다 */
  function updateFormsPop(s: G.GameState): void {
    // 환골탈태나 등선으로 그 무공서가 다시 잠기면 접는다
    if (formsOpen !== null && s.skills[formsOpen] <= 0) formsOpen = null;
    for (const id of B.SKILL_ORDER) {
      const open = String(formsOpen === id);
      for (const button of [$(`forms-${id}`), $(`forms-bar-${id}`)]) {
        if (button.getAttribute('aria-expanded') !== open) button.setAttribute('aria-expanded', open);
      }
    }
    const pop = $('forms-pop');
    setHidden(pop, formsOpen === null);
    if (formsOpen === null) {
      formsDrawn = '';
      return;
    }
    const ladder = formLadder(formsOpen, s.skills[formsOpen], s.forms[formsOpen], s.ascended);
    const key = [formsOpen, s.ascended, ladder.got, ladder.mastery, ladder.rows.map((row) => row.name ?? '').join(',')].join('|');
    if (formsDrawn === key) return;
    formsDrawn = key;
    // 몇째 권 위에 뜰지는 스타일이 정한다. 두 권씩 놓이는 좁은 화면에서는 줄도 달라진다
    pop.dataset.at = String(B.SKILL_ORDER.indexOf(formsOpen));
    const cover = manualCover(formsOpen, s.ascended, s.skills[formsOpen]);
    pop.classList.toggle('awake', cover.awake);
    pop.setAttribute('aria-label', `${cover.name}의 초식`);
    pop.innerHTML = formsHtml(cover.name, ladder);
    paintImage(pop.querySelector<HTMLImageElement>('.manual-art')!, cover.file, cover.fallback);
  }

  function updateSkill(s: G.GameState, id: SkillId): void {
    const level = s.skills[id];
    const card = $(`card-${id}`);
    reveal(card, level <= 0);
    if (level <= 0) return;

    const cover = manualCover(id, s.ascended, level);
    card.classList.toggle('awake', cover.awake);
    illustrate(`cover-${id}`, cover.file, cover.fallback);
    setText($(`spine-${id}`), cover.name);
    setText($(`level-${id}`), `${level}레벨`);
    // 비급을 해독했으면 역할 대신 그 이름을 무공 이름 옆에 적는다
    const art = G.artName(s, id);
    setText($(`art-${id}`), s.ascended ? cover.role : art ?? cover.role);
    // 초식 승급(성)과 비급 해독에 따라 무공서 표지의 장식을 한 단계씩 높인다
    const milestones = G.milestoneCount(level);
    const bookTier = milestones >= B.FORM_MILESTONES.length ? 'star' : art || milestones >= 3 ? 'manual' : '';
    if (card.dataset.tier !== bookTier) {
      if (bookTier) card.dataset.tier = bookTier;
      else delete card.dataset.tier;
    }
    const hero = G.heroStats(s);
    const effect =
      id === 'mentalArt'
        ? `초당 ${qiName(s)} ${formatNumber(B.QI_PER_LEVEL * G.skillEffect(level) * (s.ascended ? 1 : G.manualMult(s, id)) * G.realmMult(s.stage))}`
        : id === 'swordArt'
          ? // 영수가 있으면 주인공의 몫만 적는다. 영수의 몫은 선부에 적힌다
            `공격 ${formatNumber(hero.atk - G.beastAtk(s) * G.artifactMult(s, 'atk'))}`
          : id === 'footwork'
            ? `속도 ${formatSpeed(hero.spd)}`
            : `체력 ${formatNumber(hero.hp)}`;
    setText($(`effect-${id}`), effect);
    updateSkillForms(s, id);

    const next = G.nextMilestone(level);
    const tip = $(`ms-tip-${id}`);
    if (next === null) {
      setTip(tip, `${B.MASTERY_MAX}성에 이르렀다. 계속 강화하면 레벨이 오른다`);
      setText($(`ms-${id}`), `초식 효과 ${formatMultiplier(B.MILESTONE_MULT ** milestones)}`);
      setMeter($(`msbar-${id}`), 1);
    } else {
      const index = B.MILESTONES.indexOf(next);
      const action = index < B.FORM_MILESTONES.length ? '다음 초식을 깨치면' : '다음 성에 이르면';
      setTip(tip, `${action} 효과가 ${B.MILESTONE_MULT}배가 된다`);
      const prev = index > 0 ? B.MILESTONES[index - 1] : 0;
      // 초식을 깨칠 때마다 효과가 2배가 된다. 자리가 좁아서 이름과 레벨만 적고 나머지는 풍선말에 둔다
      setText($(`ms-${id}`), `${next}레벨 ${G.nextForm(id, level, s.ascended)}`);
      setMeter($(`msbar-${id}`), (level - prev) / (next - prev));
    }

    const limit = skillBuyLimit(amount, level);
    const { count, cost } = G.affordableLevels(s, id, limit);
    const button = $<HTMLButtonElement>(`buy-${id}`);
    // 단추는 이름과 값으로 나뉜다. 살 수 없으면 값이 붉어진다
    setText($(`buy-label-${id}`), count > 1 ? `강화 +${count}` : '강화');
    setText($(`buy-glyph-${id}`), s.ascended ? '靈' : '氣');
    setText($(`buy-cost-${id}`), formatNumber(count > 0 ? cost : G.skillCost(id, level)));
    button.disabled = count === 0;
  }

  function updateDuel(s: G.GameState, forecast: Forecast): void {
    $('stage-wrap').classList.toggle('dueling', s.duel !== null);
    const unlocked = G.duelUnlocked(s);
    setHidden($('practice-link'), unlocked);
    if (!unlocked) setText($('practice-hint'), practiceHint(s));
    if (entered && unlocked) prepareHud('victory-crane');
    // 명성과 경지 줄은 처음부터 둔다. 비무가 열리는 순간에 줄이 생기면 무대가 53픽셀 줄며 화면이 출렁였다.
    // 명성은 비무로 쌓이므로 그전에는 0이고 돌파 단추도 누를 수 없다(사용자가 골랐다)
    reveal($('challenge'), !unlocked);
    reveal($('auto-box'), !G.autoDuelUnlocked(s));
    // 무대 아래의 절초는 어느 책갈피에서나 보인다.
    updateUltimate(s);
    if (activeTab === 'duel') updateTour(s);
    if (!unlocked) {
      return;
    }

    const done = G.allFoesBeaten(s);
    // 정규 비무 중에는 같은 상대의 남은 시간과 체력을 보여 준다. 반복전과 대회 중에는 다음 상대를 둔다.
    // 서열의 상대를 다 꺾었어도 천하오절이 남아 있을 수 있다. 그들은 생사경 대성에 올라야 나타난다
    const summit = !s.ascended && s.rank >= B.FOE_COUNT;
    const challenge = $<HTMLButtonElement>('challenge');
    // 단추에는 하는 일과 지금의 상태를 두 줄로 적는다. 아랫줄은 짧게 둔다.
    // 온전한 이름과 까닭은 무대의 상대 위와 아래의 상대 줄에 이미 적혀 있다
    setText($('challenge-label'), summit ? '천하제일' : done && s.ascended ? '선방 1위' : '도전');
    setText(
      $('challenge-sub'),
      summit || (done && s.ascended) ? '상대가 없다' : done ? '아직 이르다' : s.duel !== null ? '겨루는 중' : G.foeShortName(s.rank),
    );
    // 선계의 상대는 이름이 길어서 단추가 더 넓다
    challenge.classList.toggle('far', s.ascended);
    challenge.disabled = done || s.duel !== null;
    $<HTMLInputElement>('auto').checked = s.autoDuel;

    if (activeTab !== 'duel') return;
    const hero = G.heroStats(s);
    book.updatePanel(s, forecast, hero);
    updateLadder(s, hero);
  }

  /** 서열표의 줄 수. 다음 상대의 뒤로 이만큼 늘어선다 */
  const LADDER_ROWS = 6;
  const LADDER_OUTCOME: Record<G.DuelOutcome, string> = { win: '이긴다', defeated: '먼저 쓰러진다', timeout: '시간이 모자란다' };
  let ladderDrawn = '';
  function toggleLadder(expand: boolean) {
    $('ladder-toggle').setAttribute('aria-expanded', String(expand));
    $('ladder-rows').hidden = !expand;
  }
  $('ladder-toggle').addEventListener('click', () => {
    const expand = !!$('ladder-rows').hidden;
    toggleLadder(expand);
    sound.turnPage();
    if (!expand) return;
    const s = getState();
    updateLadder(s, G.heroStats(s));
    const tabs = $('tabs');
    const header = $('ladder');
    const margin = getComputedStyle(tabs).position === 'sticky' ? tabs.offsetHeight + 8 : 8;
    header.style.scrollMarginTop = `${margin}px`;
    header.scrollIntoView({ block: 'start', behavior: prefersCalm() ? 'instant' : 'smooth' });
    header.style.removeProperty('scroll-margin-top');
  });

  /**
   * 서열표. 다음 상대의 뒤로 몇 명을 그림과 함께 세우고, 지금 겨루면 어떻게 되는지 적는다.
   * 예측은 비무 한 판을 틱마다 미리 돌려서 무겁다. 책갈피가 열려 있고 능력이나 서열이 바뀌었을 때만 다시 센다
   */
  function updateLadder(s: G.GameState, hero: { atk: number; spd: number; hp: number }): void {
    const foes = G.ladderAhead(s, LADDER_ROWS);
    const peak = G.peakFoes(s, PEAK_COUNT);
    // 1위만 남으면 늘어설 상대가 없어도 머리는 남겨 마지막 상대임을 알린다. 1위를 꺾으면 꼭대기가 그 자리에 선다
    reveal($('ladder'), peak.length > 0);
    updatePeak(s, peak);
    if (peak.length > 0 || activeTab !== 'duel') return;
    const limit = G.foeLimit(s);
    const rows = $('ladder-rows');
    const key = `${s.rank}|${limit}|${s.stage}|${hero.atk}|${hero.spd}|${hero.hp}|${G.ultReady(s) && s.autoUlt}|${rows.hidden}`;
    if (key === ladderDrawn) return;
    ladderDrawn = key;
    const summary = ladderSummary(s);
    setText($('ladder-title'), summary.title);
    setText($('ladder-sub'), summary.detail);
    const toggle = $('ladder-toggle');
    if (foes.length === 0 && document.activeElement === toggle) $('bout-portrait').focus({ preventScroll: true });
    setHidden(toggle, !foes.length);
    setText($('ladder-preview'), `${s.rank >= limit ? '천하오절' : '이후 상대'} ${foes.length}명 예측`);
    // 같은 여섯 명의 능력만 바뀌면 초상은 그대로 둔다.
    const faces = $('ladder-faces');
    const group = `${s.rank}/${limit}`;
    if (faces.dataset.group !== group) {
      faces.dataset.group = group;
      faces.innerHTML = foes.map(foe => `<i class="${foe >= limit ? 'sealed' : masterFor(foe) ? 'master' : ''}"><img alt=""></i>`).join('');
      faces.querySelectorAll('img').forEach((image, i) => showOpponent(image, foes[i], true));
    }
    if (rows.hidden) return;
    // 처음 지는 상대 한 줄만 벽으로 붉게 적고, 그 뒤는 흐리게 둔다.
    let walled = false;
    rows.innerHTML = foes
      .map((foe) => {
        // 아직 나타나지 않은 천하오절은 그림자만 보이고 이름과 성향 대신 천하오절이라 적는다. 나타나는 경지도 적는다
        const sealed = foe >= limit;
        const outcome = sealed ? null : G.forecast(s, foe);
        const label = outcome ? LADDER_OUTCOME[outcome] : `${G.stageName(B.STAGE_FINAL_FIVE)}에 나타난다`;
        const master = masterFor(foe);
        const after = walled;
        const wall = !walled && outcome !== null && outcome !== 'win';
        if (wall) walled = true;
        return `<div class="ladder-row${sealed ? ' sealed' : ''}${wall ? ' wall' : ''}${after ? ' after' : ''}">
          <div class="ladder-figure" aria-hidden="true"><img alt="" /></div>
          <div class="ladder-name">${sealed ? `<b>서열 ${G.foeRank(foe)}위 천하오절</b>` : `<b>${foeLabel(foe)}</b> <span>${B.FOE_KINDS[G.foeKind(foe)].label}</span>`}${master ? `<small>${master.realm} · ${master.name}</small>` : ''}</div>
          <span class="ladder-out${outcome ? ` ${outcome}` : ''}">${label}</span>
        </div>`;
      })
      .join('');
    rows.querySelectorAll('img').forEach((image, i) => showOpponent(image, foes[i], true));
  }

  /** 꼭대기에 세우는 상대의 수. 1위를 크게, 그 아래 넷을 작게 세운다 */
  const PEAK_COUNT = 5;
  let peakDrawn = '';

  /**
   * 서열의 꼭대기. 1위까지 다 꺾으면 서열표가 사라진 자리에 1위의 초상과 그 아래 넷을 세운다.
   * 전에는 아래가 통째로 비었다. 하계에서는 천하제일, 선계에서는 선방 1위이다
   */
  function updatePeak(s: G.GameState, foes: number[]): void {
    reveal($('peak'), foes.length === 0);
    const key = foes.length === 0 ? '' : `${s.ascended}|${foes[0]}`;
    if (key === peakDrawn) return;
    peakDrawn = key;
    if (foes.length === 0) return;
    const total = s.ascended ? B.IMMORTAL_FOE_COUNT : B.FOE_COUNT;
    const [first, ...rest] = foes;
    setText($('peak-title'), s.ascended ? '선방의 정상' : '강호 서열의 정상');
    setText($('peak-sub'), `${total}명을 모두 꺾었다`);
    showOpponent($<HTMLImageElement>('peak-img'), first, true);
    setText($('peak-seal'), s.ascended ? '仙榜' : '天下');
    setText($('peak-name'), s.ascended ? '선방 1위' : '천하제일');
    $('peak-text').innerHTML = `${G.foeName(first)}까지 꺾었다<br />${s.ascended ? '더 오를 서열이 없다' : '등선하면 선방이 열린다'}`;
    $('peak-row').innerHTML = rest
      .map(
        (foe) => `<div class="peak-card">
          <div class="peak-card-figure" aria-hidden="true"><img alt="" /><span class="seal">勝</span></div>
          <b>${s.ascended ? '선방' : '서열'} ${G.foeRank(foe)}위</b><span>${G.foeTitle(foe)}</span>
        </div>`,
      )
      .join('');
    $('peak-row').querySelectorAll('img').forEach((image, i) => showOpponent(image, rest[i], true));
  }

  /** 절초. 준비되면 비무 중에 누르고, 자동 발동을 켜 두면 새 상대와 맞붙는 첫머리에 알아서 쓴다 */
  function updateUltimate(s: G.GameState): void {
    const open = G.ultUnlocked(s);
    reveal($('ult'), !open);
    reveal($('auto-ult-box'), !open);
    if (!open) return;
    const button = $<HTMLButtonElement>('ult');
    const ready = G.ultReady(s);
    // 기다리는 동안에는 낙관 자리에 남은 초가 적히고 둘레가 돈다
    setText($('ult-emb'), ready ? '絶' : String(Math.ceil(s.ultCooldown)));
    setText($('ult-sub'), ready ? (s.duel ? ultFormTitle(s) : '겨룰 때 쓴다') : `${Math.ceil(s.ultCooldown)}초 뒤`);
    button.classList.toggle('waiting', !ready);
    button.style.setProperty('--left', (ready ? 0 : s.ultCooldown / B.ULT_COOLDOWN).toFixed(3));
    button.disabled = !ready || !s.duel;
    button.classList.toggle('charged', ready);
    $<HTMLInputElement>('auto-ult').checked = s.autoUlt;
  }

  /** 무림대회. 최고 기록과 그 효과, 다음 대회까지 남은 시간을 보여 준다 */
  function updateTour(s: G.GameState): void {
    const open = G.tourUnlocked(s);
    reveal($('tour-card'), !open);
    if (!open) return;
    reveal($('auto-tour-box'), !G.autoTourUnlocked(s));
    $<HTMLInputElement>('auto-tour').checked = s.autoTour;
    setText($('tour-best'), s.tourBest > 0 ? `최고 ${s.tourBest}연승` : '기록 없음');
    // 지금의 배수는 오른쪽 끝에 따로 적는다. 한 줄에 다 적으면 배수만 다음 줄로 꺾였다
    setText($('tour-effect'), `최고 연승 1승당 내공 생산 ×${B.TOUR_RECORD_MULT}`);
    setText($('tour-mult'), formatMultiplier(G.tourMult(s)));
    // 대회는 몇 분마다 열려서 대부분의 시간을 기다린다. 기다리는 동안 누를 수 없는 단추를 흐리게 남기던 것을 걷고,
    // 남은 시간을 줄어드는 막대로 보인다. 단추는 출전할 수 있을 때만 나온다
    const button = $<HTMLButtonElement>('tour-enter');
    const note = $('tour-note');
    const active = G.tourActive(s);
    const waiting = !active && s.tourCooldown > 0;
    reveal(button, active || waiting);
    reveal($('tour-bar-box'), !waiting);
    if (active) {
      const live = `<b class="tour-live">${s.tourWins > 0 ? `${s.tourWins}연승 중` : '첫 판 진행 중'}</b> · 체력은 판이 바뀌어도 회복되지 않는다`;
      if (note.innerHTML !== live) note.innerHTML = live;
    } else if (waiting) {
      setText(note, `다음 대회까지 ${formatDuration(Math.ceil(s.tourCooldown))}`);
      $('tour-bar').style.width = `${(Math.max(0, Math.min(1, 1 - s.tourCooldown / B.TOUR_COOLDOWN)) * 100).toFixed(1)}%`;
    } else {
      setText(note, dots(`서열 100위부터 쉬지 않고 겨룬다 · 이긴 판마다 은자 ${formatNumber(B.TOUR_PRIZE_SECONDS * G.silverRate(s))}`));
      button.disabled = !G.canEnterTour(s);
    }
  }

  /** 문파의 셈을 마지막으로 그린 글. 바뀔 때만 다시 그린다 */
  let sectDrawn = '';

  function updateSect(s: G.GameState): void {
    const unlocked = G.sectUnlocked(s);
    reveal($('silver-box'), !unlocked);
    reveal($('auto-upgrade-box'), !unlocked);
    if (!unlocked) return;

    updateRes('silver', 'silver-box', s.silver, G.silverRate(s));
    setText($('silver-rate'), `초당 +${formatNumber(G.silverRate(s))}`);
    $<HTMLInputElement>('auto-upgrade').checked = s.autoUpgrade;
    if (activeTab !== 'sect') return;
    const plan = caveRecruitment(s);
    if (s.exploring || !G.caveUnlocked(s)) recruitingForCave = false;
    if (plan) recruitingForCave = true;
    setHidden($('cave-supply'), !recruitingForCave);
    if (recruitingForCave) {
      setText($('supply-goal'), `${caveDestination(s)} · ${plan ? `제자 ${plan.missing}명 부족` : '파견 인원 충족'}`);
      setText($('supply-price'), plan?.note ?? '비동에서 탐험대를 보낼 수 있다');
      setHidden($('supply-hire'), !plan);
    }
    reveal($('auto-sect-box'), !G.avatarUnlocked(s));
    $<HTMLInputElement>('auto-sect-near').checked = s.autoSect;
    const season = sectSeason(s.disciples);
    illustrate('chapter-sect', season.file, 'chapter-sect.webp');
    setText($('sect-season'), $('chapter-sect').classList.contains('art-fallback') ? '문파의 뜰' : season.title);
    const disciples = G.totalDisciples(s);
    setText($('sect-count'), `제자 ${formatNumber(disciples)}명`);
    prosperity.link(disciples);
    sectLife.link(disciples);
    setText($('sect-income'), `초당 은자 +${formatNumber(G.silverRate(s))}`);
    const calc = sectLines(s, formatNumber)
      .map((l) => `<tr${l.sum ? ' class="sum"' : ''}><td>${l.label}</td><td>${l.value}${l.note ? `<small>${l.note}</small>` : ''}</td></tr>`)
      .join('');
    if (calc !== sectDrawn) {
      sectDrawn = calc;
      $('sect-calc').innerHTML = calc;
    }
    const limit = recruitAmount === 'max' ? Infinity : recruitAmount;
    B.DISCIPLE_TIERS.forEach((tier, index) => {
      const open = G.tierUnlocked(s, index);
      // 열린 계층과 바로 다음 계층만 보여 준다
      const visible = open || G.tierUnlocked(s, index - 1);
      reveal($(`tier-${index}`), !visible);
      if (!visible) return;
      illustrate(`pupil-${index}`, `pupil-${index + 1}.webp`, sprites.tiers[index].file);
      $(`tier-${index}`).classList.toggle('unavailable', !open);
      const have = s.disciples[index];
      setText($(`tier-count-${index}`), `${formatNumber(have)}명`);
      setText($(`tier-effect-${index}`), `한 명당 은자 ${formatNumber(tier.income)}/초`);
      const button = $<HTMLButtonElement>(`recruit-${index}`);
      if (!open) {
        const below = B.DISCIPLE_TIERS[index - 1];
        setText($(`tier-note-${index}`), `${below.name} ${tier.unlockAt}명이 모이면 열린다`);
        setText(button, '잠김');
        button.disabled = true;
        return;
      }
      setText(
        $(`tier-note-${index}`),
        s.ascended ? `향화 +${formatRate(G.incensePerDisciple(s))}/초` : `문파 배수 +${tier.bonus}`,
      );
      const { count, cost } = G.affordableDisciples(s, index, limit);
      if (count > 0) {
        setText(button, count > 1 ? `영입 +${formatNumber(count)} · 은자 ${formatNumber(cost)}` : `영입 · 은자 ${formatNumber(cost)}`);
        button.disabled = false;
      } else {
        setText(button, `영입 · 은자 ${formatNumber(G.discipleCost(index, have))}`);
        button.disabled = true;
      }
    });
  }

  function updateWeapon(s: G.GameState): void {
    const weaponOpen = G.weaponUnlocked(s);
    reveal($('weapon-card'), !weaponOpen);
    if (weaponOpen) {
      const current = B.WEAPONS[s.weapon];
      const next = G.nextWeapon(s);
      setText($('weapon-name'), current.name);
      setItem($<HTMLImageElement>('weapon-item'), `item-weapon-${s.weapon}` as ItemKey);
      setText($('weapon-effect'), weaponEffect(current, s.ascended));
      const forge = $<HTMLButtonElement>('forge');
      if (s.ascended) {
        // 선계에서는 병기가 듣지 않아 벼리지 못한다. 값과 다음 병기를 적으면 벼릴 수 있는 것으로 보인다
        setText($('weapon-next'), next ? '등선한 뒤에는 벼리지 못한다' : '가장 높은 등급이다');
        setText(forge, '벼리기');
        forge.disabled = true;
      } else if (next) {
        setText($('weapon-next'), `다음: ${next.name} (공격 ×${next.mult})`);
        setText(forge, `벼리기 · 은자 ${formatNumber(next.cost)}`);
        forge.disabled = !G.canForge(s);
      } else {
        setText($('weapon-next'), '가장 높은 등급이다');
        setText(forge, '벼리기');
        forge.disabled = true;
      }
    }
  }

  function updateHalls(s: G.GameState): void {
    illustrate('chapter-halls', 'chapter-halls.webp');
    const overview = hallOverview(s);
    setText($('halls-count'), `전각 ${overview.count}곳`);
    setText($('halls-note'), overview.note);
    const elixirOpen = G.elixirUnlocked(s);
    reveal($('elixir-card'), !elixirOpen);
    if (elixirOpen) {
      const active = G.elixirActive(s);
      setText($('elixir-state'), active ? '약효 지속 중' : '');
      setText($('elixir-effect'), `영약을 먹으면 내공 생산 ×${B.ELIXIR_MULT}`);
      setText($('elixir-note'), active ? `남은 시간 ${formatDuration(s.elixir)}` : `${formatDuration(G.elixirDuration(s))} 동안 이어진다`);
      const button = $<HTMLButtonElement>('elixir');
      setText(button, `복용 · 은자 ${formatNumber(B.ELIXIR_COST)}`);
      button.disabled = !G.canTakeElixir(s);
    }

    for (const id of B.HALL_ORDER) {
      const open = G.hallUnlocked(s, id);
      reveal($(`hall-${id}`), !open);
      if (!open) continue;
      const level = s.halls[id];
      illustrate(`hall-art-${id}`, hallArt[id], 'chapter-halls.webp');
      const row = $(`hall-${id}`);
      row.classList.toggle('unlit', level === 0);
      if (row.dataset.builtLevel !== String(level)) row.classList.remove('built');
      setText($(`hall-level-${id}`), `${level}레벨`);
      setText($(`hall-shape-${id}`), s.ascended && id === 'seclusionRoom' ? '' : formNote(level));
      if (id === 'trainingGround') {
        setText($(`hall-effect-${id}`), `제자의 은자 수입${G.warUnlocked(s) ? '과 전력' : ''} ${formatMultiplier(G.trainingMult(s))}`);
        setText($(`hall-note-${id}`), `레벨마다 +${Math.round(B.TRAINING_BONUS_PER_LEVEL * 100)}%`);
      } else if (id === 'seclusionRoom') {
        setText($(`hall-effect-${id}`), s.ascended ? dormantText('폐관실') : `깊은 폐관 수련의 내공 +${Math.round(G.seclusionBonus(s) * 100)}%`);
        setText(
          $(`hall-note-${id}`),
          s.ascended ? '' : `폐관 ${formatDuration(B.SECLUSION_DEEP_AFTER)} 후부터 · 레벨마다 +${Math.round(B.SECLUSION_BONUS_PER_LEVEL * 100)}%`,
        );
      } else {
        setText($(`hall-effect-${id}`), `초당 은자 ${formatNumber(G.escortIncome(s))}`);
        setText($(`hall-note-${id}`), `레벨마다 초당 은자 +${formatNumber(B.ESCORT_INCOME_PER_LEVEL)}`);
      }
      const button = $<HTMLButtonElement>(`hall-buy-${id}`);
      // 폐관실은 선계에서 듣지 않아 올리지 못한다. 값을 적으면 올릴 수 있는 것으로 보인다
      setText(button, s.ascended && id === 'seclusionRoom' ? '증축' : `증축 · 은자 ${formatNumber(G.hallCost(id, level))}`);
      button.disabled = !G.canUpgradeHall(s, id);
    }
  }

  function updateLibrary(s: G.GameState): void {
    const open = G.libraryUnlocked(s);
    reveal($('library-card'), !open);
    if (!open) return;
    setText($('library-count'), `${s.manuals}/${B.MANUALS.length}권`);
    const next = G.nextManual(s);
    const button = $<HTMLButtonElement>('study');
    if (!next) {
      setText($('library-effect'), '비급을 모두 해독했다');
      setText($('library-note'), '');
      setHidden($('library-meter'), true);
      setText(button, '해독');
      button.disabled = true;
      return;
    }
    setText($('library-effect'), `${next.name} · ${s.ascended ? dormantText('비급') : `${B.SKILLS[next.skill].name}의 효과 ×${next.mult}`}`);
    setHidden($('library-meter'), !s.studying);
    if (s.studying) {
      setMeter($('library-bar'), 1 - s.studyLeft / next.seconds);
      setText($('library-note'), `남은 시간 ${formatDuration(s.studyLeft)}`);
      setText(button, '해독하는 중');
      button.disabled = true;
    } else if (s.ascended) {
      // 선계에서는 비급이 듣지 않아 새로 해독하지 못한다. 값과 걸리는 시간을 적으면 해독할 수 있는 것으로 보인다
      setText($('library-note'), '등선한 뒤에는 해독하지 못한다');
      setText(button, '해독');
      button.disabled = true;
    } else {
      setText($('library-note'), `해독에는 ${josa(formatDuration(next.seconds), '이', '가')} 걸린다. 자리를 비워도 이어진다`);
      setText(button, `해독 · 은자 ${formatNumber(next.cost)}`);
      button.disabled = !G.canStudy(s);
    }
  }

  /**
   * 비고와 법보의 진열판. 칸은 처음부터 다 놓는다. 가진 것은 빛깔 그대로, 다음에 얻을 것은 흐린 그림과 이름으로,
   * 그 뒤의 것은 그림자와 '？？？'로 둔다(veinState). 무엇이 남았는지는 보이되 무엇인지는 하나씩 드러난다
   */
  function updateShelf(selector: string, key: 'relic' | 'artifact', owned: number, info: [string, string][]): void {
    for (const cell of root.querySelectorAll<HTMLElement>(selector)) {
      const index = Number(cell.dataset[key]);
      const state = veinState(index, owned);
      const [name, effect] = info[index];
      // 등선하면 유물의 효과 글이 바뀐다. 칸의 모습이 같아도 글이 달라졌으면 다시 적는다
      if (cell.dataset.state === state && cell.dataset.effect === effect) continue;
      // 방금 손에 넣은 칸은 빛이 번지며 드러난다. 처음 그릴 때는 그대로 놓는다
      if (panelBooted(cell) && cell.dataset.state && cell.dataset.state !== state && state === 'open') playOnce(cell, 'appear', 1000);
      cell.dataset.state = state;
      cell.dataset.effect = effect;
      setText(cell.querySelector<HTMLElement>('.relic-name')!, state === 'shut' ? '？？？' : name);
      // 칸이 좁아 효과가 늘 두 줄로 놓인다. 값을 앞말에 붙이면('은자 / 수입 ×2') 더 어색해서 여기서는 붙이지 않는다
      const effectNode = cell.querySelector<HTMLElement>('.relic-effect')!;
      const shown = state === 'shut' ? '' : effect;
      if (effectNode.textContent !== shown) effectNode.textContent = shown;
    }
  }

  function springDescription(s: G.GameState): string {
    if (!s.ascended) return `내공 생산 +${Math.round(B.DEEP_CAVE_BONUS * 100)}%`;
    return G.furnaceUnlocked(s) ? '단약 한 알의 재료' : `${B.IMMORTAL_REALM_NAMES[2]}에 오르면 단약의 재료가 된다`;
  }

  /** 비동 탐험과 비고. 다음 층 하나와 지금까지 가져온 유물을 보여 준다 */
  function updateCave(s: G.GameState): void {
    if (!G.caveUnlocked(s)) return;
    grotto.update(s);
    setHidden($('vault-hint'), s.relics === 0);
    setText($('trail-title'), s.relics ? `최근 획득 · ${B.RELICS[s.relics - 1].name}` : '첫 탐험의 보답');
    setText($('trail-next'), !s.relics && !s.ascended
      ? `${B.RELICS[0].name} 획득 시 ${relicReward(s, 0, '')}`
      : expeditionTrail(s));
    setHidden($('trail-furnace'), !G.furnaceUnlocked(s));
    setText($('cave-count'), `유물 ${s.relics}/${B.RELICS.length}점`);
    updateShelf('[data-relic]', 'relic', s.relics, B.RELICS.map((relic) => [relic.name, relicEffect(relic, s.ascended)]));
    setText($('relic-count'), `${s.relics}/${B.RELICS.length}`);

    reveal($('cave-auto-note'), !G.automationUnlocked(s));
    $<HTMLInputElement>('auto-explore').checked = s.autoExplore;
    reveal($(`vault-show-${B.RELICS.length}`), s.springs <= 0);
    // 등선한 뒤의 영천수는 단약의 재료다. 단약으로 구운 것을 뺀 나머지를 적는다
    setText($('spring-count'), `${s.ascended ? '남은 영천수' : '영천수'} ${formatNumber(s.ascended ? G.springStock(s) : s.springs)}병`);
    setText($('spring-effect'), !s.ascended ? `내공 생산 ${formatMultiplier(G.springMult(s))}` : G.furnaceUnlocked(s) ? '단약의 재료' : '금단부터 단약 재료로 쓴다');

    // 층을 다 돌면 심층의 영천에서 영천수를 길어 온다. 몇 번이든 되풀이한다
    const relic = G.nextRelic(s);
    const next = { seconds: G.exploreSeconds(s), disciples: G.exploreDisciples(s) };
    const button = $<HTMLButtonElement>('explore');
    illustrate('cave-item', treasureFile(s.relics), relic ? `item-relic-${s.relics}.webp` : 'item-spring.webp');
    if (relic) {
      setText($('cave-prize'), relic.name);
      setText($('cave-relic'), relicEffect(relic, s.ascended));
    } else {
      setText($('cave-prize'), '영천수 한 병');
      setText($('cave-relic'), springDescription(s));
    }
    setHidden($('cave-meter'), !s.exploring);
    const have = G.totalDisciples(s);
    const short = !s.exploring && have < next.disciples;
    setHidden($('cave-to-sect'), !short);
    setHidden(button, short);
    if (s.exploring) {
      setMeter($('cave-bar'), 1 - s.exploreLeft / next.seconds);
      setText($('cave-note'), `돌아오기까지 ${formatDuration(s.exploreLeft)}`);
      setText(button, '탐험하는 중');
      button.disabled = true;
    } else if (short) {
      setText($('cave-note'), `제자 ${next.disciples - have}명 부족 · 현재 ${have}/${next.disciples}명`);
      button.disabled = true;
    } else {
      setText($('cave-note'), `탐험에는 ${josa(formatDuration(next.seconds), '이', '가')} 걸린다. 자리를 비워도 이어진다`);
      setText(button, '탐험대 보내기');
      button.disabled = false;
    }
  }

  /** 하계 분파. 대전 책갈피에 놓인다. 문파 대전과 같은 전력으로 세운다 */
  function updateBranch(s: G.GameState): void {
    const open = G.branchUnlocked(s);
    const branch = G.nextBranch(s);
    // 열 곳을 모두 세웠으면 위 칸을 접고 아래 장부(하계 분파 10/10곳)만 남긴다
    reveal($('branch-entry'), !open || !branch);
    reveal($('branch-vault'), !open);
    if (!open) return;
    setText($('branch-count'), `분파 ${s.branches}/${B.BRANCHES.length}곳`);
    setText($('branch-vault-count'), `${s.branches}/${B.BRANCHES.length}곳`);
    reveal($('branch-row'), s.branches <= 0);
    const ledger = incenseLedger(s);
    setText($('branch-mult'), `${formatMultiplier(G.branchMult(s))} · 분파 몫 +${formatRate(ledger.fromBranches)}/초 · 총 ${formatRate(ledger.total)}/초`);
    // 분파 열 곳을 산문으로 세운다. 세운 곳은 빛이 들고, 세우는 곳은 반쯤 옅다.
    // 공사가 얼마나 남았는지는 위의 분파 칸에 막대와 글로 있어서 산문 아래에는 적지 않는다
    B.BRANCHES.forEach((_, i) => {
      const cell = $(`branch-gate-${i}`);
      cell.classList.toggle('built', i < s.branches);
      cell.classList.toggle('building', i === s.branches && s.building);
    });
    if (!branch) return;
    // 칸 앞에는 다음에 세울 분파의 산문을 놓는다
    const gate = sprites.gates[s.branches].file;
    const head = $<HTMLImageElement>('branch-item');
    if (head.dataset.file !== gate) {
      head.dataset.file = gate;
      head.src = `${import.meta.env.BASE_URL}assets/${gate}`;
    }
    const button = $<HTMLButtonElement>('branch-build');
    setHidden(button, false);
    setText($('branch-name'), branch.name);
    setText($('branch-effect'), dots(`공사 ${formatNumber(branch.work)} · ${branchReward(s, s.branches)}`));
    setHidden($('branch-meter'), !s.building);
    const left = formatDuration(Math.ceil(G.branchSecondsLeft(s)));
    if (s.building) {
      setMeter($('branch-bar'), s.buildProgress / branch.work);
      setText($('branch-note'), `지금 전력으로 ${left}`);
      setText(button, '세우는 중');
      button.disabled = true;
    } else {
      setText($('branch-note'), `지금 전력으로 ${left}. 분신이 맡고 있으면 이어서 세운다`);
      setText(button, '분파 세우기');
      button.disabled = !G.canBuild(s);
    }
  }

  /** 문파 대전. 다음 맞수 하나와 우리 전력, 지금까지 복속시킨 문파를 보여 준다 */
  function updateWar(s: G.GameState): void {
    if (!G.warUnlocked(s)) return;
    illustrate('atlas-art', 'war-atlas.webp');
    const rival = G.nextRival(s);
    // 모든 문파를 복속시킨 뒤에도 지도에서 지난 전적을 살펴볼 수 있다.
    setHidden($('war-entry'), !rival);
    reveal($('auto-war-box'), !G.autoWarUnlocked(s) || !rival);
    $<HTMLInputElement>('auto-war').checked = s.autoWar;
    setText(
      $('war-power'),
      `문파 전력 ${formatNumber(G.sectPower(s))} · 제자 전력 ${formatNumber(G.disciplePower(s))} × 위명 ${formatRate(G.renownMult(s))}`,
    );
    setText($('war-count'), s.warring ? '공략 중' : '다음 맞수');
    sprites.campaign.flags.forEach((flag, i) => illustrate(`rival-art-${i}`, flag.file, sprites.banners[i].file));
    campaign.update(s);
    reveal($('tribute-row'), s.rivals <= 0);
    setText(
      $('tribute-effect'),
      `은자 수입 ${formatMultiplier(G.tributeSilverMult(s))} · ${s.ascended ? `향화 생산 ×${1 + s.rivals}` : `내공 생산 ${formatMultiplier(G.tributeQiMult(s))}`}`,
    );

    updateBranch(s);
    if (!rival) return;
    const button = $<HTMLButtonElement>('march');
    setHidden($('war-act'), false);
    setHidden(button, false);
    setText($('war-rival'), rival.name);
    // 줄이 넘어가면 '복속시키면'의 뒤에서 넘어가게 한다. 가운뎃점마다 넘기면 세 줄이 된다
    setText($('war-effect'), `${dots(`병력 ${formatNumber(rival.strength)} · 복속시키면`)} ${dots(tributeGain(s.ascended, s.rivals + 1))}`);
    setHidden($('war-meter'), !s.warring);
    const seconds = G.warSecondsLeft(s);
    const left = Number.isFinite(seconds) ? formatDuration(seconds) : '제자 영입 필요';
    if (s.warring) {
      setMeter($('war-bar'), s.warProgress / rival.strength);
      setText($('war-note'), dots(`남은 병력 ${formatNumber(rival.strength - s.warProgress)} · 지금 전력으로 ${left}`));
      setText(button, '공략하는 중');
      button.disabled = true;
    } else {
      setText($('war-note'), `예상 ${left} · 자리를 비워도 공략은 이어진다`);
      setText(button, `${rival.name} 출정`);
      button.disabled = !G.canMarch(s);
    }
  }

  function setSrc(node: HTMLImageElement, url: string): void {
    if (node.getAttribute('src') !== url) node.setAttribute('src', url);
  }

  /**
   * 처음으로 돌아가는 줄 하나를 채운다. 얻을 것이 없으면 넘긴 뒤의 배수를 감추고, 아직 넘길 수 없으면 흐리게 둔다.
   * 다시 올라야 하는 길이 남았으면 막대로 보인다. 머리 그림의 주소는 줄이 보일 때 넣는다(그림은 미리 받아 둔다, warm.ts)
   */
  function fillReset(
    id: keyof typeof RESET_ART,
    o: { nowCap: string; now: string; gainCap: string | null; after: string; ready: boolean; line: string; warn?: boolean; climb: number | null },
  ): void {
    setSrc($<HTMLImageElement>(`${id}-art`), assetUrl(RESET_ART[id]));
    setText($(`${id}-now-cap`), o.nowCap);
    setText($(`${id}-now`), o.now);
    setHidden($(`${id}-arrow`), o.gainCap === null);
    setHidden($(`${id}-after-box`), o.gainCap === null);
    if (o.gainCap !== null) {
      setText($(`${id}-gain`), o.gainCap);
      setText($(`${id}-after`), o.after);
    }
    $(`${id}-cmp`).classList.toggle('off', !o.ready);
    const line = $(`${id}-line`);
    setText(line, o.line);
    setHidden(line, o.line === '');
    line.classList.toggle('warn', o.warn === true);
    setHidden($(`${id}-wait`), o.climb === null);
    if (o.climb !== null) setMeter($(`${id}-bar`), o.climb);
  }

  /**
   * 등선의 문과 영근. 천하제일이 되면 문이 생기고, 넘으면 문 자리에 영근이 놓인다.
   * 재화 줄의 내공은 영력으로 바뀌고 영근과 향화가 더해진다.
   */
  function updateAscension(s: G.GameState, now: number): void {
    setText($('qi-glyph'), s.ascended ? '靈' : '氣');
    // 선계의 무공은 공법이라 부른다
    setText($('skills-title'), s.ascended ? '공법' : '무공');
    setText($('qi-label'), qiName(s));
    setText($('break-qi-label'), qiName(s));
    reveal($('summit-row'), !(G.summitReached(s) && !s.ascended));
    reveal($('root-row'), !s.ascended);
    reveal($('root-box'), !s.ascended);
    reveal($('incense-box'), !s.ascended);
    // 천겁, 금제, 오행 영맥, 선계의 문, 이룬 것은 아래에서 일찍 빠져나가기 전에 맞춘다.
    // 뒤에 두었더니 끝까지 간 진행에서 처음부터 시작했을 때 숨기지 못하고 남았다
    updateSpiritVein(s);
    updateTribulation(s, now);
    reveal($('done-group'), $('vein-done').hidden === true && $('seal-done').hidden === true && $('true-row').hidden === true);
    if (!s.ascended) {
      if (activeTab !== 'train' || !G.summitReached(s)) return;
      fillReset('summit', {
        nowCap: '지금 근골',
        now: formatNumber(s.bone),
        gainCap: '넘으면 얻는 영근',
        after: String(G.rootFor(s.bone)),
        ready: true,
        // 다른 두 카드처럼 알릴 것이 있을 때만 적는다. 등선의 문은 생기는 순간부터 넘을 수 있어 막힌 까닭은 없다.
        // 전에는 '천하제일에 올랐다 · 플레이 … 만에. 영근은 근골의 자릿수다'가 늘 있었다. 오른 때는 강호 기록에 남고, 영근의 풀이는 숫자에 마우스를 올리면 보인다.
        // 넘으면 하계에서 더 채우지 못하는 수집이 남아 있으면 그것을 적는다. 단추를 한 번 눌러 '확인'으로 바뀐 뒤에도 그대로 보인다
        line: ascendWarning(G.mortalLeftovers(s)),
        warn: true,
        climb: null,
      });
      const after = $('summit-after-box');
      setTip(after, '등선할 때 근골의 자릿수만큼 영근을 얻는다');
      const armed = now < ascendArmedUntil;
      const button = $<HTMLButtonElement>('ascend');
      setText(button, armed ? ARMED_LABEL : '등선');
      button.classList.toggle('ready', armed);
      return;
    }
    const sealedRoot = G.sealed(s, 'root');
    updateRes('root', 'root-box', s.root, 0);
    // 선골이 생기면 재화 줄이 좁다. 배수만 적는다
    setText($('root-mult'), sealedRoot ? '봉인' : s.sbone > 0 ? formatMultiplier(G.rootMult(s)) : `영력 생산 ${formatMultiplier(G.rootMult(s))}`);
    updateRes('incense', 'incense-box', s.incense, G.incenseRate(s));
    setText($('incense-rate'), `초당 +${formatRate(G.incenseRate(s))}`);
    if (activeTab !== 'train') return;
    const art = $<HTMLImageElement>('root-art');
    const stage = rootStage(s.root);
    setSrc(art, rootUrl(stage));
    art.style.height = `${rootSprite(stage).height * ROOT_REM_PER_PX}rem`;
    art.classList.toggle('sealed', sealedRoot);
    setText($('root-num'), String(s.root));
    setText($('root-text'), sealedRoot ? '금제로 봉해져 있다' : `영력 생산 ${formatMultiplier(G.rootMult(s))}`);
    const cost = G.rootCost(s);
    setMeter($('root-bar'), s.incense / cost);
    setText($('root-have'), `향화 ${formatNumber(s.incense)}`);
    setText($('root-cost'), formatNumber(cost));
    $<HTMLButtonElement>('root-grow').disabled = !G.canGrowRoot(s);
  }

  /** 오행 영맥. 연기 숙련에 오르면 영근 아래에 놓이고, 다섯 줄기를 모두 정화하면 이룬 것으로 옮긴다 */
  function updateSpiritVein(s: G.GameState): void {
    const open = G.spiritVeinUnlocked(s);
    const next = G.nextSpiritVein(s);
    reveal($('vein-row'), !(open && next));
    reveal($('vein-done'), !(open && !next));
    if (!open || activeTab !== 'train') return;
    const total = B.SPIRIT_VEINS.length;
    const purified = booted && spiritVeinsShown >= 0 && s.spiritVeins > spiritVeinsShown;
    for (const slot of document.querySelectorAll<HTMLElement>('.vein-slot')) {
      const i = Number(slot.dataset.veinSlot);
      const state = i < s.spiritVeins ? 'done' : i === s.spiritVeins ? 'next' : 'locked';
      if (slot.dataset.state !== state) {
        slot.dataset.state = state;
        if (state === 'done' && purified) playOnce(slot, 'purified', 950);
      }
    }
    spiritVeinsShown = s.spiritVeins;
    if (!next) {
      setText($('vein-done-text'), `영력 생산 ${formatMultiplier(G.spiritVeinMult(s))}`);
      return;
    }
    const ready = G.canPurifySpiritVein(s);
    const row = $('vein-row');
    row.dataset.elem = VEIN_ELEMS[s.spiritVeins] ?? 'wood';
    row.classList.toggle('ready', ready);
    // 목→화→토→금→수 다섯 줄기를 잇는 영맥 도관. 정화한 줄기 사이로 오행 빛이 차오른다
    const conduitPct = total > 1 ? Math.min(100, (s.spiritVeins / (total - 1)) * 100) : 0;
    $('vein-conduit-fill').style.width = `${conduitPct}%`;
    setText($('vein-count'), `${s.spiritVeins}/${total}`);
    setText($('vein-effect'), formatMultiplier(G.spiritVeinMult(s)));
    setMeter($('vein-bar'), s.qi / next.cost);
    setText($('vein-have'), `영력 ${formatNumber(s.qi)}`);
    setText($('vein-cost'), `${next.name} · ${formatNumber(next.cost)}`);
    const button = $<HTMLButtonElement>('vein-purify');
    setText(button, `${next.name} 정화 · 영력 ×${B.SPIRIT_VEIN_MULT}`);
    button.disabled = !ready;
    button.classList.toggle('ready', ready);
  }

  /** 천겁과 선골, 선계의 문. 도겁에 오르면 영근 아래에 천겁의 줄이 생긴다 */
  function updateTribulation(s: G.GameState, now: number): void {
    const open = G.tribulationUnlocked(s);
    reveal($('kalpa-row'), !open);
    reveal($('sbone-box'), !(open && s.sbone > 0));
    // 선골까지 여섯 칸이 한 줄에 놓이도록 사이를 좁힌다
    $('top').classList.toggle('crowded', open && s.sbone > 0);
    reveal($('true-row'), !G.trueSummitReached(s));
    if (G.trueSummitReached(s)) {
      setText($('true-text'), `${formatDuration(s.trueAt)} 만에 열었다`);
      setText($('ending-again'), conquered(s) ? '완주 장면 다시 보기' : '끝맺음 다시 보기');
    }
    // 금제는 저마다 열렸는지 본다. 일찍 빠져나가기 전에 맞춰야 처음부터 시작했을 때 다 넘긴 금제의 띠가 남지 않는다
    if (activeTab === 'train') updateSeal(s, now);
    if (!open) return;
    updateRes('sbone', 'sbone-box', s.sbone, 0);
    setText($('sbone-mult'), G.sealed(s, 'sbone') ? '봉인' : formatMultiplier(G.sboneMult(s)));
    if (activeTab !== 'train') return;
    reveal($('auto-kalpa-box'), !G.autoKalpaUnlocked(s));
    $<HTMLInputElement>('auto-kalpa').checked = s.autoKalpa;
    const gain = G.tribulationGain(s);
    const can = G.canTribulate(s);
    const low = s.stage < B.STAGE_TRIBULATION;
    const weak = !low && !G.withstandsKalpa(s);
    fillReset('kalpa', {
      nowCap: G.sealed(s, 'sbone') ? '선골 배수 · 봉인' : '선골 배수',
      now: formatMultiplier(G.sboneMult(s)),
      gainCap: gain >= 1 ? `넘기면 · 선골 +${formatNumber(gain)}` : null,
      after: formatMultiplier(G.sboneMultAfter(s)),
      ready: can,
      line: low
        ? `${G.stageName(B.STAGE_TRIBULATION)}에 다시 오르면 넘길 수 있다`
        : weak
          ? `지금 체력으로는 ${ORDINALS[G.kalpaForecast(s).withstood]}째 줄기에서 쓰러진다. ${s.guard ? '금신결을 올린다' : '금신결을 올리거나 호심경을 벼린다'}`
          : gain < 1
            ? '아직 얻을 선골이 없다. 영력을 더 쌓는다'
            : '',
      warn: weak,
      climb: low ? climbProgress(s.stage, B.IMMORTAL_STAGE, B.STAGE_TRIBULATION) : null,
    });
    const armed = can && now < kalpaArmedUntil;
    const button = $<HTMLButtonElement>('tribulate');
    setText(button, armed ? ARMED_LABEL : '천겁');
    button.disabled = !can;
    button.classList.toggle('ready', armed);
  }

  /**
   * 금제 수련. 진선 숙련에 오르면 천겁 아래에 다섯 칸이 생긴다. 다 넘기면 아래의 '이룬 것'에 한 줄로 접힌다.
   * 봉근 칸의 그림은 지금의 영근 그림이다
   */
  function updateSeal(s: G.GameState, now: number): void {
    const open = G.sealUnlocked(s);
    const seal = G.nextSeal(s);
    reveal($('seal-row'), !(open && seal));
    reveal($('seal-done'), !(open && !seal));
    if (!open) return;
    for (const slot of document.querySelectorAll<HTMLElement>('.seal-slot')) {
      const state = sealSlot(Number(slot.dataset.slot), s.seals, s.sealing);
      if (slot.dataset.state !== state) slot.dataset.state = state;
    }
    const rootArt = rootUrl(rootStage(s.root));
    for (const img of document.querySelectorAll<HTMLImageElement>('.seal-obj[data-kind=root]')) setSrc(img, rootArt);
    if (!seal) {
      setText($('seal-done-text'), `영력 생산 ${formatMultiplier(G.sealMult(s))}`);
      return;
    }
    setText($('seal-count'), `넘긴 것 ${s.seals}/${B.SEALS.length}개${s.seals > 0 ? ` · 영력 생산 ${formatMultiplier(G.sealMult(s))}` : ''}`);
    const start = $<HTMLButtonElement>('seal-start');
    const lift = $<HTMLButtonElement>('seal-lift');
    const goal = G.stageName(B.STAGE_TRIBULATION);
    setHidden(start, s.sealing);
    setHidden(lift, !s.sealing);
    setHidden($('seal-wait'), !s.sealing);
    if (s.sealing) {
      setText($('seal-text'), `${seal.name} 금제 중 · ${seal.rule}. ${goal}에 다시 오르면 풀리고 영력 생산이 ${B.SEAL_MULT}배가 된다`);
      setMeter($('seal-bar'), climbProgress(s.stage, B.IMMORTAL_STAGE, B.STAGE_TRIBULATION));
      const armed = now < liftArmedUntil;
      setText(lift, armed ? ARMED_LABEL : '금제 풀기');
      return;
    }
    const can = G.canStartSeal(s);
    setText(
      $('seal-text'),
      `${ORDINALS[s.seals]}째는 ${seal.name} · ${seal.rule}. ${s.stage < B.STAGE_TRIBULATION ? `${goal}에 올라 있어야 건다` : G.withstandsKalpa(s) ? '금제를 걸면 천겁을 함께 넘긴다' : '번개 아홉 줄기를 버텨야 금제를 건다'}`,
    );
    const armed = can && now < sealArmedUntil;
    setText(start, armed ? ARMED_LABEL : '금제 걸기');
    start.disabled = !can;
    start.classList.toggle('ready', armed);
  }

  /** 강호 기록. 머리 줄 끝의 단추로 여는 판이다. 처음 이룬 일과 그때, 지금까지의 셈이 적힌다 */
  const momentCards = MOMENTS.map((moment) => {
    const card = document.createElement('button');
    card.className = 'annal-card';
    card.dataset.moment = moment.id;
    card.append(document.createElement('b'), document.createElement('span'));
    $('annals-strip').appendChild(card);
    return card;
  });
  /** 장착한 강호 칭호 명패를 품계와 고유 한자 인장에 맞춰 채운다 */
  function setTitleBadge(node: HTMLElement, eq: G.AchievementDef | null): void {
    setHidden(node, !eq);
    const key = eq ? `${eq.id}:${eq.tier}` : '';
    if (node.dataset.titleKey === key) return;
    node.dataset.titleKey = key;
    if (!eq) {
      node.removeAttribute('data-tier');
      node.removeAttribute('data-world');
      node.textContent = '';
      return;
    }
    node.dataset.tier = eq.tier;
    node.dataset.world = eq.world;
    node.innerHTML = `<span class="badge-seal" aria-hidden="true">${eq.seal}</span><span class="title-text">${eq.title}</span>`;
  }

  function updateAnnals(s: G.GameState): void {
    const unclaimedAch = G.unclaimedAchievementCount(s);
    const claimCodex = G.canClaimCodex(s);
    setHidden($('annals-dot'), unclaimedAch === 0 && !claimCodex);
    if ($('annals-panel').hidden) return;

    folio.syncMotion();
    setHidden($('codex-dot'), !claimCodex);
    setHidden($('ach-dot'), unclaimedAch === 0);
    const eq = G.equippedTitle(s);
    setTitleBadge($('annals-title-badge'), eq);

    const done = G.annals(s);
    const [play, ...tally] = tallyLines(s);
    const summary = annalsTab === 'achievements' ? `보유 칭호 ${s.claimedAchievements.length}개`
      : annalsTab === 'people' ? `대면 ${G.ALBUM_FOES.filter(foe => s.duelMemories[foe]).length}/${G.ALBUM_FOES.length}`
      : annalsTab === 'codex' ? `기념화 ${G.codexReachableTier(s)}/${B.CODEX_TIERS.length}`
      : `적힌 일 ${done.length}/${G.annalTotal()}`;
    const count = `${play[0]} ${play[1]} · ${summary}`;
    setText($('annals-count'), count);

    let changed = false;
    if (annalsTab === 'chronicle') {
      rises.read(s);
      prosperity.read(s);
      sectLife.read(G.totalDisciples(s));
      story.read(s);
      encounters.read(s);
      // 맨 위의 띠. 큰 순간 넷의 그림이다. 아직 겪지 않은 것은 어둡게 가리고 이름도 감춘다
      for (const [index, moment] of MOMENTS.entries()) {
        const at = s.annals[moment.id];
        const card = momentCards[index];
        if (!card.style.backgroundImage) card.style.backgroundImage = `url('${assetUrl(thumbOf(moment.file))}')`;
        card.disabled = at === undefined;
        card.classList.toggle('unknown', card.disabled);
        setTip(card, card.disabled ? '' : `${moment.title}의 그림을 다시 본다`);
        setText(card.children[0] as HTMLElement, card.disabled ? '？？？' : moment.title);
        setText(card.children[1] as HTMLElement, at === undefined ? '아직' : whenText(at));
      }
      // 이룬 일은 두 단의 연대기다. 경지에 오른 줄에는 그 경지의 낙관을 찍는다
      const list = done
        .map((e) => {
          const seal = realmSeal(e.key);
          return `<li class="${seal ? 'realm' : ''}"><span class="annal-at">${whenText(e.at)}</span>${seal ? `<i class="annal-seal">${seal}</i>` : '<i class="annal-dot"></i>'}<span class="annal-label">${e.label}</span></li>`;
        })
        .join('');
      if (annalsList !== list) {
        annalsList = list;
        $('annals-list').innerHTML = list;
        $('annals-list').classList.toggle('few', done.length < 8);
        changed = true;
      }
    } else if (annalsTab === 'people') {
      changed = people.read(s);
    } else if (annalsTab === 'stats') {
      const energy = qiName(s);
      const summary: [string, string][] = [
        ['총 수련 시간', formatDuration(s.time)],
        ['이번 생 경과', formatDuration(s.lifeTime)],
        [`초당 ${energy}`, formatNumber(G.qiRate(s))],
        ['잡은 기연', `${formatNumber(s.fortunesTaken)}회`],
      ];
      for (let i = 0; i < summary.length; i++) {
        setText(statsKpis[i][0], summary[i][0]);
        setText(statsKpis[i][1], summary[i][1]);
      }
      const chart = realmTimelineSvg(s.annals) || '<div class="annals-empty">이류에 오르면 경지 도달 흐름이 그려진다</div>';
      const runs = runHistoryHtml(s.runs) || '<div class="annals-empty">환골탈태나 천겁을 넘기면 회차별 속도 비교가 쌓인다</div>';
      const stats = `${chart}${runs}`;
      if (annalsStats !== stats) {
        annalsStats = stats;
        $('annals-stats').innerHTML = stats;
        changed = true;
      }
      const chips = tally
        .map(([k, v]) => `<span class="annal-chip">${TALLY_ICON[k] ? `<img src="${TALLY_ICON[k]}" alt="" />` : ''}${k} <b>${v}</b></span>`)
        .join('');
      const tallyBox = $('annals-tally');
      setHidden(tallyBox, !chips);
      if (annalsTally !== chips) {
        annalsTally = chips;
        tallyBox.innerHTML = chips;
        changed = true;
      }
    } else if (annalsTab === 'codex') {
      const html = codexViewHtml(s, assetUrl, folioFilter);
      if (annalsCodex !== html) {
        annalsCodex = html;
        replaceWithFocus($('annals-codex'), html, annalsPanel.querySelector<HTMLElement>('[data-annals-tab].on') ?? $('annals-close'));
        changed = true;
      }
    } else {
      const html = achievementsViewHtml(s, folioFilter);
      if (annalsAch !== html) {
        annalsAch = html;
        replaceWithFocus($('annals-ach'), html, annalsPanel.querySelector<HTMLElement>('[data-annals-tab].on') ?? $('annals-close'));
        changed = true;
      }
    }
    annalsScroll.refresh(changed);
  }

  /** 영수와 분신. 선부의 아래쪽에 놓인다 */
  function updateBeast(s: G.GameState): void {
    const beast = G.beastUnlocked(s);
    reveal($('beast-entry'), !beast);
    if (beast) {
      illustrate('beast-item', tigerFile(formOf(s.beast)), sprites.beast.sit.file);
      setText($('beast-level'), `${s.beast}레벨`);
      setText(
        $('beast-effect'),
        dots(G.sealed(s, 'beast') ? '금제로 봉해져 있다 · 기르는 것은 이어진다' : `공격 +${formatNumber(G.beastAtk(s) * G.artifactMult(s, 'atk'))} · 함께 싸운다`),
      );
      const next = G.nextMilestone(s.beast);
      if (next === null) {
        setText($('beast-note'), '');
        setMeter($('beast-bar'), 1);
      } else {
        const index = B.MILESTONES.indexOf(next);
        const prev = index > 0 ? B.MILESTONES[index - 1] : 0;
        setText($('beast-note'), `${next}레벨에 공격 ×${B.MILESTONE_MULT}`);
        setMeter($('beast-bar'), (s.beast - prev) / (next - prev));
      }
      const { count, cost } = G.affordableBeast(s, skillBuyLimit(amount, s.beast));
      const button = $<HTMLButtonElement>('beast-buy');
      if (count > 0) {
        setText(button, count > 1 ? `${formatNumber(count)}레벨 기르기 · 영력 ${formatNumber(cost)}` : `기르기 · 영력 ${formatNumber(cost)}`);
        button.disabled = false;
      } else {
        setText(button, `기르기 · 영력 ${formatNumber(G.beastCost(s.beast))}`);
        button.disabled = true;
      }
    }

    const kalpa = G.kalpaUnlocked(s);
    reveal($('kalpa-entry'), !kalpa);
    if (kalpa) {
      illustrate('guard-item', workFile(GUARD_INDEX), 'item-artifact-5.webp');
      setText($('guard-state'), s.guard ? '호신 법보 · 벼렸다' : '호신 법보');
      const forecast = G.kalpaForecast(s);
      const preview = guardPreview(s, forecast.withstood);
      setText($('guard-effect'), preview.text);
      const bolts = $('guard-bolts');
      const forecastKey = `${preview.now}/${preview.after}/${s.kalpas === 0}`;
      if (bolts.dataset.shown !== forecastKey) {
        bolts.dataset.shown = forecastKey;
        [...bolts.children].forEach((bar, i) => {
          bar.className = i < preview.now ? 'held' : i < preview.after ? 'with-guard' : '';
        });
        bolts.classList.toggle('first-ready', s.kalpas === 0 && preview.now === B.KALPA_BOLTS);
      }
      const sum = `번개 아홉 줄기의 총피해 ${formatNumber(forecast.total)} · 지금 체력 ${formatNumber(forecast.hp)}`;
      setText(
        $('kalpa-note'),
        forecast.withstood >= B.KALPA_BOLTS
          ? `${sum} · ${s.kalpas ? '아홉 줄기를 다 버틴다' : '첫 천겁의 아홉 줄기를 다 버틴다'}`
          : `${sum} · ${ORDINALS[forecast.withstood]}째 줄기에서 쓰러진다`,
      );
      const forge = $<HTMLButtonElement>('guard-forge');
      setHidden(forge, s.guard);
      setText(forge, `벼리기 · 향화 ${formatNumber(B.GUARD.cost)}`);
      forge.disabled = !G.canForgeGuard(s);
    }

    const temperOpen = G.lightningTemperUnlocked(s);
    reveal($('lightning-temper-entry'), !temperOpen);
    if (temperOpen) {
      const nextTemper = G.nextLightningTemper(s);
      const temperBtn = $<HTMLButtonElement>('lightning-temper');
      const forecast = G.kalpaForecast(s);
      const can = G.canLightningTemper(s);
      for (const node of $('lightning-temper-steps').querySelectorAll<HTMLElement>('.temper-step')) {
        const idx = Number(node.dataset.temper);
        node.dataset.state =
          idx < s.lightningTempers ? 'done' : idx === s.lightningTempers ? (can ? 'ready' : 'next') : 'locked';
      }
      if (nextTemper) {
        setText($('lightning-temper-name'), nextTemper.name);
        setText($('lightning-temper-count'), `세례 ${s.lightningTempers}/${B.LIGHTNING_TEMPERS.length}단계`);
        setText(
          $('lightning-temper-effect'),
          s.lightningTempers > 0
            ? `영력 생산 ×${B.LIGHTNING_TEMPER_MULT} · 합 ${formatMultiplier(G.lightningTemperMult(s))} · 체력은 그대로`
            : `영력 생산 ×${B.LIGHTNING_TEMPER_MULT} · 체력은 그대로`,
        );
        const hpOk = forecast.withstood >= nextTemper.bolts;
        const short = nextTemper.cost - s.qi;
        const rate = G.qiRate(s);
        const charging = hpOk && short > 0;
        setHidden($('lightning-temper-meter'), !charging);
        if (!hpOk) {
          setText(
            $('lightning-temper-note'),
            s.guard
              ? `번개 ${nextTemper.bolts}줄기를 버텨야 한다 (지금 ${forecast.withstood}/${B.KALPA_BOLTS}줄기)`
              : `호심경을 벼리거나 금신결을 올려 ${nextTemper.bolts}줄기를 버텨야 한다 (지금 ${forecast.withstood}/${B.KALPA_BOLTS}줄기)`,
          );
        } else if (charging) {
          setMeter($('lightning-temper-bar'), s.qi / nextTemper.cost);
          setText($('lightning-temper-note'), rate > 0 ? `영력까지 ${formatDuration(Math.ceil(short / rate))}` : '영력을 모은다');
        } else {
          setText($('lightning-temper-note'), `천겁 번개 ${nextTemper.bolts}줄기를 끌어내려 단련한다`);
        }
        setText(temperBtn, `인뢰 · 영력 ${formatNumber(nextTemper.cost)}`);
        temperBtn.disabled = !can;
        temperBtn.classList.toggle('ready', can);
      } else {
        setText($('lightning-temper-name'), '인뢰 세례');
        setText($('lightning-temper-count'), `${B.LIGHTNING_TEMPERS.length}단계를 모두 마쳤다`);
        setText($('lightning-temper-effect'), `영력 생산 ${formatMultiplier(G.lightningTemperMult(s))}`);
        setHidden($('lightning-temper-meter'), true);
        setText($('lightning-temper-note'), '');
      }
      setHidden(temperBtn, !nextTemper);
    }

    const avatar = G.avatarUnlocked(s);
    reveal($('avatar-entry'), !avatar);
    if (!avatar) return;
    $<HTMLInputElement>('auto-sect').checked = s.autoSect;
    const seat = sprites.heroes[costumeFor(s.stage)].meditate.file;
    illustrate('avatar-item', s.autoSect ? stewardFile(1) : seat, seat);
    setText($('avatar-state'), s.autoSect ? '하계 문파를 돌보는 중' : '쉬는 중');
    setText($('avatar-effect'), '제자 영입과 연무장·표국 증축 중 값이 싼 일부터 한다');
    setText($('avatar-note'), G.branchUnlocked(s) ? '분파도 이어서 세운다. 자리를 비워도 이어진다' : '제자가 늘면 향화가 는다. 자리를 비워도 이어진다');
    setText($('avatar-count'), `제자 ${formatNumber(G.totalDisciples(s))}명 · 초당 향화 +${formatRate(G.incenseRate(s))}`);
  }

  /** 선부. 다음에 벼릴 법보 하나와 지금까지 벼린 법보, 금단부터는 연단로를 보여 준다 */
  function updateImmortal(s: G.GameState): void {
    updateBeast(s);
    bond.update(s);
    if (!G.artifactUnlocked(s)) return;
    atelier.update(s);
    setText($('heaven-stage'), G.stageName(s.stage));
    const progress = [`법보\u00a0${s.artifacts}/${B.ARTIFACTS.length}`];
    if (G.spiritVeinUnlocked(s)) progress.push(`영맥\u00a0${s.spiritVeins}/${B.SPIRIT_VEINS.length}`);
    if (G.kalpaUnlocked(s) || s.kalpas > 0) progress.push(`천겁\u00a0${formatNumber(s.kalpas)}회`);
    setText($('heaven-progress'), progress.join(' · '));
    letters.update(s);
    setText($('artifact-count'), `법보 ${s.artifacts}/${B.ARTIFACTS.length}점`);
    updateShelf('[data-artifact]', 'artifact', s.artifacts, B.ARTIFACTS.map((artifact) => [artifact.name, artifactEffect(artifact)]));
    for (const cell of root.querySelectorAll<HTMLElement>('[data-artifact]')) {
      const index = Number(cell.dataset.artifact);
      const fallback = `item-artifact-${index}.webp`;
      illustrate(`artifact-icon-${index}`, index <= s.artifacts ? workFile(index) : fallback, fallback);
      const refined = index < s.artifactRefines ? '1' : '0';
      if (cell.dataset.refined !== refined) {
        if (panelBooted(cell) && cell.dataset.refined === '0' && refined === '1') playOnce(cell, 'refined', 900);
        cell.dataset.refined = refined;
      }
    }
    setText($('artifact-shelf-count'), s.artifactRefines > 0 ? `${s.artifacts}/${B.ARTIFACTS.length} · 연마 ${s.artifactRefines}` : `${s.artifacts}/${B.ARTIFACTS.length}`);
    const next = G.nextArtifact(s);
    const forge = $<HTMLButtonElement>('artifact-forge');
    if (G.canForgeGuard(s)) prepareReward('item-artifact-5');
    if (next) {
      prepareReward(`item-artifact-${s.artifacts}`);
      setText($('artifact-name'), next.name);
      illustrate('artifact-item', workFile(s.artifacts), `item-artifact-${s.artifacts}.webp`);
      setText($('artifact-effect'), artifactEffect(next));
      setText($('artifact-note'), artifactWait(s, next.cost));
      setText(forge, `벼리기 · 향화 ${formatNumber(next.cost)}`);
      forge.disabled = !G.canForgeArtifact(s);
    } else {
      setText($('artifact-name'), '법보');
      illustrate('artifact-item', workFile(GUARD_INDEX - 1), 'item-artifact-4.webp');
      setText($('artifact-count'), `${B.ARTIFACTS.length}점을 모두 벼렸다`);
      setText(
        $('artifact-effect'),
        G.sealed(s, 'artifact') ? '금제로 봉해져 있다' : `공격 ${formatMultiplier(G.artifactMult(s, 'atk'))} · 영력 생산 ${formatMultiplier(G.artifactMult(s, 'qi'))}`,
      );
      setText($('artifact-note'), '');
    }
    setHidden(forge, !next);

    const refineOpen = G.artifactRefineUnlocked(s);
    if (refineOpen) {
      const nextRefine = G.nextArtifactRefine(s);
      const refineBtn = $<HTMLButtonElement>('artifact-refine');
      const sealedArt = G.sealed(s, 'artifact');
      if (nextRefine) {
        setText($('artifact-refine-name'), `${nextRefine.artifact.name} 연마`);
        setText($('artifact-refine-count'), `연마 ${s.artifactRefines}/${B.ARTIFACTS.length}점`);
        illustrate('artifact-refine-item', workFile(nextRefine.index), `item-artifact-${nextRefine.index}.webp`);
        setText(
          $('artifact-refine-effect'),
          sealedArt
            ? '금제로 봉해져 있다 · 연마는 이어진다'
            : s.artifactRefines > 0
              ? `영력 생산 ×${B.ARTIFACT_REFINE_MULT} · 합 ${formatMultiplier(G.artifactRefineMult(s))}`
              : `영력 생산 ×${B.ARTIFACT_REFINE_MULT}`,
        );
        const hasArt = nextRefine.index < s.artifacts;
        const short = nextRefine.cost - s.qi;
        const rate = G.qiRate(s);
        const charging = hasArt && short > 0;
        setHidden($('artifact-refine-meter'), !charging);
        if (!hasArt) {
          setText($('artifact-refine-note'), `먼저 ${josa(nextRefine.artifact.name, '을', '를')} 벼려야 연마할 수 있다`);
        } else if (charging) {
          setMeter($('artifact-refine-bar'), s.qi / nextRefine.cost);
          setText($('artifact-refine-note'), rate > 0 ? `영력까지 ${formatDuration(Math.ceil(short / rate))}` : '영력을 모은다');
        } else {
          setText($('artifact-refine-note'), '영력을 불어넣어 연마한다');
        }
        const can = G.canRefineArtifact(s);
        setText(refineBtn, `연마 · 영력 ${formatNumber(nextRefine.cost)}`);
        refineBtn.disabled = !can;
        refineBtn.classList.toggle('ready', can);
      } else {
        setText($('artifact-refine-name'), '법보 연마');
        illustrate('artifact-refine-item', workFile(GUARD_INDEX - 1), 'item-artifact-4.webp');
        setText($('artifact-refine-count'), `${B.ARTIFACTS.length}점을 모두 연마했다`);
        setText(
          $('artifact-refine-effect'),
          sealedArt ? '금제로 봉해져 있다' : `영력 생산 ${formatMultiplier(G.artifactRefineMult(s))}`,
        );
        setHidden($('artifact-refine-meter'), true);
        setText($('artifact-refine-note'), '');
      }
      setHidden(refineBtn, !nextRefine);
    }

    const open = G.furnaceUnlocked(s);
    reveal($('furnace-entry'), !open);
    if (!open) return;
    $<HTMLInputElement>('auto-bake').checked = s.autoBake;
    const stock = G.springStock(s);
    illustrate('furnace-item', s.baking ? sprites.atelier.fires[1].file
      : s.pills ? workFile(PILL_INDEX) : sprites.atelier.fires[0].file, 'item-furnace.webp');
    setText($('furnace-count'), `단약 ${formatNumber(s.pills)}알`);
    setText(
      $('furnace-effect'),
      dots(G.sealed(s, 'pill') ? '금제로 봉해져 있다 · 굽는 것은 이어진다' : `영력 생산 ${formatMultiplier(G.pillMult(s))} · 한 알마다 +${Math.round(B.PILL_BONUS * 100)}%`),
    );
    setText($('furnace-stock'), `남은 영천수 ${formatNumber(stock)}병`);
    setHidden($('furnace-meter'), !s.baking);
    const bake = $<HTMLButtonElement>('bake');
    const needSpring = !s.baking && stock < 1 && G.caveUnlocked(s);
    setHidden($('furnace-to-cave'), !needSpring);
    setHidden(bake, needSpring);
    if (s.baking) {
      setMeter($('furnace-bar'), 1 - s.bakeLeft / B.PILL_SECONDS);
      setText($('furnace-note'), `다 구워지기까지 ${formatDuration(Math.ceil(s.bakeLeft))}`);
      setText(bake, '굽는 중');
      bake.disabled = true;
    } else if (stock < 1) {
      setText($('furnace-note'), springSource(s));
      setText(bake, '영천수 필요');
      bake.disabled = true;
    } else {
      setText($('furnace-note'), `영천수 한 병으로 한 알을 굽는다. ${josa(formatDuration(B.PILL_SECONDS), '이', '가')} 걸린다`);
      setText(bake, '단약 굽기');
      bake.disabled = false;
    }
  }

  function updateRebirth(s: G.GameState, now: number): void {
    const open = G.rebirthUnlocked(s);
    reveal($('rebirth-row'), !open);
    reveal($('bone-box'), !open);
    if (!open) return;
    updateRes('bone', 'bone-box', s.bone, 0);
    setText($('bone-mult'), `내공 생산 ${formatMultiplier(G.boneMult(s))}`);

    if (activeTab !== 'train') {
      rebirthArmedUntil = 0;
      return;
    }
    const button = $<HTMLButtonElement>('rebirth');
    const gain = G.rebirthGain(s);
    const can = G.canRebirth(s);
    const low = s.stage < B.STAGE_REBIRTH;
    fillReset('rebirth', {
      nowCap: '근골 배수',
      now: formatMultiplier(G.boneMult(s)),
      gainCap: gain >= 1 ? `하면 · 근골 +${formatNumber(gain)}` : null,
      after: formatMultiplier(G.boneMultAfter(s)),
      ready: can,
      line: low ? `${G.stageName(B.STAGE_REBIRTH)}에 다시 오르면 할 수 있다` : gain < 1 ? '아직 얻을 근골이 없다. 내공을 더 쌓는다' : '',
      climb: low ? climbProgress(s.stage, 0, B.STAGE_REBIRTH) : null,
    });
    const armed = can && now < rebirthArmedUntil;
    const next = keepTraining(s);
    const jump = $('life-next');
    setHidden(jump, !next);
    if (next) {
      if (jump.dataset.target !== next.target) jump.dataset.target = next.target;
      setText($('life-goal'), `수련 계속 · ${next.goal}`);
      setText($('life-gap'), next.detail);
      setText($('life-view'), next.target === 'summit-row' ? '등선 비교' : G.breakRequirement(s.stage) ? '돌파 보기' : '경지 보기');
    }
    setText($('life-kept'), rebirthChoice(s));
    setText($('life-climb'), climbReport(s));
    setHidden($('rebirth-stay'), !armed);
    setText(button, armed ? ARMED_LABEL : '환골탈태');
    button.disabled = !can;
    button.classList.toggle('ready', armed);
  }

  /** 마지막으로 그린 주인공의 셈. 같으면 다시 그리지 않는다 */
  let heroDrawn = '';

  /**
   * 주인공 책갈피의 셈. 내공 생산을 바탕(심법)과 배수들로 펼치고, 비무가 열리면 전투의 셈을 붙인다.
   * 배수는 1이 아닌 것만 적는다. 경지는 늘 적어서 처음에도 셈의 모양이 보인다
   */
  function updateHero(s: G.GameState): void {
    // 저장에서 비무첩으로 바로 들어와도 장부의 산수화를 현재 세계에 맞춘다.
    if (activeTab === 'train' || activeTab === 'duel') book.updateRoad(s);
    if (activeTab !== 'train') return;
    const qi = qiName(s);
    const { base, factors } = G.qiBreakdown(s);
    const rows = [
      `<tr><td>${s.ascended ? B.IMMORTAL_ARTS.mentalArt : '심법'} ${s.skills.mentalArt}레벨</td><td>초당 ${formatNumber(base)}</td></tr>`,
      ...factors.filter((f) => f.label === '경지' || Math.abs(f.mult - 1) > 1e-9).map((f) => `<tr><td>${f.label}</td><td>${formatMultiplier(f.mult)}</td></tr>`),
      `<tr class="sum"><td>초당 ${qi}</td><td>${formatNumber(G.qiRate(s))}</td></tr>`,
    ];
    const head = `${G.stageName(s.stage)}|${qi}`;
    const hero = G.heroStats(s);
    // 초상 띠. 무대의 배경을 깔고 지금 복장의 초상을 얹는다. 경지와 겨루는 자리, 셈의 끝줄을 옆에 한 단으로 적는다
    const portrait = portraitOf(s.stage);
    // 좁은 무대에는 전용 원화를 쓴다. 초상 때문에 큰 가로 그림까지 요청하지 않도록 화첩의 축소본을 쓴다.
    const index = backgroundFor(s);
    const file = sprites.backgrounds[index].file;
    const backdrop = assetUrl(index === 0 ? thumbOf(file) : file);
    const sub = standingLine(s);
    // 능력치는 이름과 숫자의 두 단으로 놓는다. 비무가 열리기 전에는 초당 생산 한 줄뿐이다
    const stat = (name: string, value: number) => `<dt>${name}</dt><dd>${formatNumber(value)}</dd>`;
    const stats = [stat(`초당 ${qi}`, G.qiRate(s)), ...(G.duelUnlocked(s) ? [stat('공격', hero.atk), stat('체력', hero.hp)] : [])].join('');
    const band = `${portrait.url}|${backdrop}|${sub}|${stats}`;
    const eq = G.equippedTitle(s);
    const drawn = head + rows.join('') + band + (eq ? eq.id : '');
    if (drawn === heroDrawn) return;
    heroDrawn = drawn;
    const img = $<HTMLImageElement>('hero-portrait');
    setText($('hero-outfit'), portrait.outfit);
    if (img.getAttribute('src') !== portrait.url) img.src = portrait.url;
    img.style.height = `${portrait.height}rem`;
    // 그림은 요소에 바로 적는다. CSS 변수에 담아 스타일시트에서 쓰면 빌드한 판에서 상대 주소가 스타일시트(assets/) 기준으로 풀려
    // assets/assets/bg-9.jpg가 되어 그림이 빠졌다. 개발 서버는 CSS를 페이지에 넣어서 드러나지 않았다
    $('hero-band').style.backgroundImage = backdrop ? `url("${backdrop}")` : 'none';
    setText($('hero-band-name'), G.stageName(s.stage));
    setTitleBadge($('hero-title'), eq);
    setText($('hero-band-sub'), sub);
    $('hero-band-stats').innerHTML = stats;
    // 경지의 이름은 띠에 있으므로 셈의 머리에는 무엇의 셈인지만 적는다
    setText($('hero-realm'), `${qi} 생산의 셈`);
    $('hero-calc').innerHTML = rows.join('');
  }

  /** 오른쪽의 책갈피. 열린 기능만 보이고, 안에 지금 살 수 있는 것이 있으면 점을 찍는다 */
  function updateTabs(s: G.GameState, nextOutcome: G.DuelOutcome | null): void {
    const open: Record<TabId, boolean> = {
      // 처음부터 있다. 서랍이 비어 있는 때가 없다
      train: true,
      duel: G.duelUnlocked(s),
      sect: G.sectUnlocked(s),
      halls: G.weaponUnlocked(s),
      cave: G.caveUnlocked(s),
      war: G.warUnlocked(s),
      immortal: G.artifactUnlocked(s),
      // 기록은 잠그지 않는다. 아직 적힌 일이 없으면 그렇다고 적는다
      log: true,
    };
    // 선부는 이름만으로 선계가 있다는 것이 드러나서, 등선의 문이 열리기 전까지는 다음 차례여도 가린다
    const states = tabStates(TAB_ORDER, (id) => open[id], (id) => id !== 'immortal' || G.summitReached(s) || s.ascended);
    // 바로 다음 해금될 책갈피만 손으로 골랐을 때 펼친다. 봉인된 책갈피는 열 수 없다
    if (!open[activeTab] && !(activeTab === pickedTab && states.get(activeTab) === 'next')) {
      activeTab = TAB_ORDER.find((id) => open[id]) ?? 'train';
    }
    const buyable: Record<TabId, boolean> = {
      // 줄들이 책갈피 안에 숨었으므로 손이 가야 할 때를 점으로 알린다.
      // 환골탈태와 천겁은 배수가 두 배 넘게 오를 때만 알린다. 그보다 이르면 하나 마나 해서 점이 늘 켜져 있게 된다
      train:
        open.train &&
        ((G.canOpenMeridian(s) && !(s.autoMeridian && G.autoMeridianUnlocked(s))) ||
          canCompareRebirth(s) ||
          G.canAscend(s) ||
          (s.ascended && G.canGrowRoot(s)) ||
          G.canPurifySpiritVein(s) ||
          canCompareKalpa(s) ||
          G.canStartSeal(s)),
      // 직접 도전해야 하는 때에만 알린다
      duel: (nextOutcome === 'win' && !s.duel && !(s.autoDuel && G.autoDuelUnlocked(s))) || G.canEnterTour(s),
      sect: open.sect && B.DISCIPLE_TIERS.some((_, tier) => G.affordableDisciples(s, tier, 1).count > 0),
      halls:
        open.halls &&
        (G.canForge(s) || G.canTakeElixir(s) || G.canStudy(s) || B.HALL_ORDER.some((id) => G.canUpgradeHall(s, id))),
      cave: G.canExplore(s),
      // 분신이 맡고 있으면 분파는 손이 가지 않는다
      war: G.canMarch(s) || (G.canBuild(s) && !(s.autoSect && G.avatarUnlocked(s))),
      // 이어 굽기를 켜 두면 연단로는 손이 가지 않는다
      immortal:
        G.canForgeArtifact(s) ||
        G.canRefineArtifact(s) ||
        G.canForgeGuard(s) ||
        G.canLightningTemper(s) ||
        (G.canBake(s) && !s.autoBake) ||
        // 대리 강화를 켜 두면 영수는 손이 가지 않는다
        (G.beastUnlocked(s) && !s.autoUpgrade && G.affordableBeast(s, 1).count > 0),
      // 열어 보지 않은 새 줄이 있다
      log: unseenLog > 0,
    };
    // 책갈피는 처음부터 모두 보인다. 여덟이라 넷씩 두 줄이다. 윗줄의 책갈피에는 아랫줄과 가르는 선을 긋는다
    const columns = tabColumns(TAB_ORDER.length);
    $('tabs').style.setProperty('--tab-cols', String(columns));
    $('tabs').classList.toggle('two-rows', TAB_ORDER.length > columns);
    for (const button of $('tabs').querySelectorAll<HTMLButtonElement>('[data-tab]')) {
      const id = button.dataset.tab as TabId;
      const index = TAB_ORDER.indexOf(id);
      const state = states.get(id) ?? 'open';
      const sealed = state === 'sealed';
      button.classList.toggle('on', id === activeTab);
      const current = String(id === activeTab);
      if (button.getAttribute('aria-current') !== current) button.setAttribute('aria-current', current);
      button.classList.toggle('upper', TAB_ORDER.length > columns && index < columns);
      button.classList.toggle('row-end', (index + 1) % columns === 0 || index === TAB_ORDER.length - 1);
      button.classList.toggle('locked', sealed);
      button.classList.toggle('locked-next', state === 'next');
      button.classList.toggle('locked-sealed', sealed);
      button.setAttribute('aria-disabled', String(sealed));
      button.tabIndex = sealed ? -1 : 0;
      setTip(button, '');
      // 봉인된 책갈피는 가운데 옅은 자물쇠, 바로 다음 목표는 글자 옆 작은 자물쇠와 진행 막대를 단다
      const lock = button.querySelector<HTMLImageElement>('.tab-lock')!;
      if ((sealed || state === 'next') && !lock.getAttribute('src')) lock.src = SEAL_LOCK_URL;
      if (state === 'next') (button.querySelector<HTMLElement>('.tab-progress i')!).style.width = `${(tabUnlock(id, s).progress * 100).toFixed(1)}%`;
      // 잠금이 풀려 열리는 순간 자물쇠가 떨어진다
      const before = shownStates.get(id);
      if ((before === 'next' || before === 'sealed') && state === 'open' && !prefersCalm()) {
        button.classList.remove('unsealing');
        void button.offsetWidth;
        button.classList.add('unsealing');
        window.setTimeout(() => button.classList.remove('unsealing'), 900);
      }
      shownStates.set(id, state);
      const name = sealed ? SEALED_NAME : (button.dataset.name ?? '');
      setText(button.querySelector<HTMLElement>('.tab-name')!, name);
      button.setAttribute('aria-label', state === 'open' ? name : state === 'next' ? `${name}, 잠김` : '아직 알 수 없는 책갈피');
      const dot = button.querySelector<HTMLElement>('.dot');
      if (dot) setHidden(dot, state !== 'open' || !buyable[id] || id === activeTab);
    }
    shownPanel = open[activeTab] ? activeTab : 'locked';
    for (const panel of root.querySelectorAll<HTMLElement>('[data-panel]')) {
      setHidden(panel, panel.dataset.panel !== shownPanel);
    }
    if (shownPanel === 'locked') updateLocked(s, activeTab);
  }

  /**
   * 바로 다음 해금될 책갈피를 펼쳤을 때.
   * 경지로 열리는 책갈피는 마디 사다리(4-1)와 끝에 미리 보기 그림을, 심법으로 열리는 비무는 미리 보기 그림과 막대를 보여 준다
   */
  function updateLocked(s: G.GameState, id: TabId): void {
    const panel = $('locked-panel');
    const art = $<HTMLImageElement>('locked-art');
    const bar = $('locked-bar');
    const ladderNode = $('locked-ladder');
    const preview = previewArt(id);
    const unlock = tabUnlock(id, s);
    setText($('locked-name'), TAB_NAMES[id]);
    setText($('locked-cond'), unlock.cond);
    setText($('locked-now'), unlock.now);

    const spec = TAB_LADDER[id];
    if (!spec) {
      delete panel.dataset.ladder;
      const want = preview?.url ?? SEAL_LOCK_URL;
      if (art.getAttribute('src') !== want) art.src = want;
      art.classList.toggle('preview', !!preview);
      art.classList.toggle('flip', !!preview?.flip);
      art.classList.toggle('sealed', !preview);
      setHidden(art, false);
      setHidden(bar, false);
      setHidden(ladderNode, true);
      (bar.firstElementChild as HTMLElement).style.width = `${(unlock.progress * 100).toFixed(1)}%`;
      return;
    }

    panel.dataset.ladder = '1';
    setHidden(art, true);
    setHidden(bar, true);
    setHidden(ladderNode, false);

    const view = ladderSteps(s, spec.start, spec.target);
    // 짜임이 달라졌을 때만 틀을 다시 짓는다. 쌓이는 수치와 막대, 남은 시간은 그 밑에서 제자리에 고쳐 적는다.
    // 수치까지 넣은 열쇠로 견줬더니 영력이 한 번 오를 때마다 틀이 통째로 갈렸다
    const shape = ladderShape(id, view);
    if (shape !== lockedDrawn) {
      lockedDrawn = shape;
      const energy = spec.immortal ? '영력' : '내공';
      const cur = view.current;
      const stepsHtml = view.steps
        .map((st) => {
          const sub = st.state === 'done' ? '돌파' : st.state === 'current' ? '진행 중' : `${energy} ${formatNumber(st.reqQi)}`;
          return `<li class="ladder-step" data-state="${st.state}">
          <span class="ladder-rail" aria-hidden="true"><span class="ladder-line"><i></i></span><span class="ladder-node"></span></span>
          <span class="ladder-label">${escapeHtml(st.label)}</span>
          <span class="ladder-req">${escapeHtml(sub)}</span>
        </li>`;
        })
        .join('');

      // 수치와 남은 시간의 자리는 비워 둔다. 남은 시간은 있을 때도 없을 때도 있어서 자리를 늘 두고 숨긴다
      const detailHtml = cur
        ? `<div class="ladder-detail">
          <div class="ladder-detail-head">
            <span>${escapeHtml(cur.fromLabel)} → ${escapeHtml(cur.toLabel)}</span>
            <span class="ladder-detail-eta" data-live="eta" hidden></span>
          </div>
          <div class="ladder-detail-row">
            <span>${energy}</span>
            <b data-live="qi"></b>
          </div>
          ${
            cur.reqFame > 0
              ? `<div class="ladder-detail-row">
                  <span>명성</span>
                  <b data-live="fame"></b>
                </div>`
              : ''
          }
        </div>`
        : '';

      const goalArtUrl = preview?.url ?? SEAL_LOCK_URL;
      const goalHtml = `<div class="ladder-goal">
      <img src="${goalArtUrl}" class="${preview?.flip ? 'flip' : ''}" alt="" aria-hidden="true" />
      <div class="ladder-goal-text">
        <span class="ladder-goal-title">${escapeHtml(G.stageName(spec.target))} · ${escapeHtml(spec.goal)}</span>
        <span class="ladder-goal-sub">${escapeHtml(TAB_NAMES[id])} 책갈피 해금</span>
      </div>
    </div>`;

      ladderNode.innerHTML = `<div class="ladder-head">
        <span class="ladder-start">${escapeHtml(view.startLabel)}</span>
        ${view.skipped > 0 ? `<span class="ladder-skip">앞 ${view.skipped}단계 생략</span>` : `<span>${view.steps.length}마디</span>`}
      </div>
      <ol class="ladder-steps" style="--steps:${view.steps.length}">${stepsHtml}</ol>
      ${detailHtml}
      ${goalHtml}`;
      ladderLiveNodes = {
        fills: [...ladderNode.querySelectorAll<HTMLElement>('.ladder-line i')],
        qi: ladderNode.querySelector<HTMLElement>('[data-live="qi"]'),
        fame: ladderNode.querySelector<HTMLElement>('[data-live="fame"]'),
        eta: ladderNode.querySelector<HTMLElement>('[data-live="eta"]'),
      };
    }

    const live = ladderLive(view);
    const nodes = ladderLiveNodes;
    if (!nodes) return;
    nodes.fills.forEach((fill, i) => {
      if (fill.style.getPropertyValue('--step-fill') !== live.fills[i]) fill.style.setProperty('--step-fill', live.fills[i]);
    });
    if (nodes.qi) setText(nodes.qi, live.qi);
    if (nodes.fame) setText(nodes.fame, live.fame);
    if (nodes.eta) {
      setText(nodes.eta, live.eta);
      setHidden(nodes.eta, live.eta === '');
    }
  }

  /** 경락도에서 지금 빛나는 맥의 수. 늘어나는 순간을 알아 그 맥이 단전에서 번져 나가게 한다 */
  let veinsShown = -1;
  /** 오행 영맥에서 지금 정화된 줄기의 수. 새로 정화하는 순간에만 인장과 빛이 번진다 */
  let spiritVeinsShown = -1;

  /**
   * 경맥. 왼쪽 경락도에서는 뚫은 맥이 단전에서 뻗어 나가 빛나고, 단전의 빛이 조금씩 자란다.
   * 생사현관을 열면 정수리에 붉은 빛이 핀다. 오른쪽 인장 판에서는 뚫은 혈도가 쪽빛 옥으로 바뀐다
   */
  function updateMeridian(s: G.GameState): void {
    const open = G.meridianUnlocked(s);
    reveal($('meridian-row'), !open);
    if (!open) return;
    const nine = G.deathGateUnlocked(s);
    const eight = B.MERIDIANS.length;
    reveal($('death-gate'), !nine);
    reveal($('auto-meridian-box'), !G.autoMeridianUnlocked(s));
    $<HTMLInputElement>('auto-meridian').checked = s.autoMeridian;
    const opened = Math.min(s.meridians, eight);
    // 처음 그릴 때와 환골탈태로 줄었을 때는 번지지 않고 바로 놓는다
    const spread = booted && veinsShown >= 0 && opened > veinsShown;
    for (const vein of document.querySelectorAll<HTMLElement>('.vein')) {
      const index = Number(vein.dataset.vein);
      const state = veinState(index, opened);
      if (vein.dataset.state !== state) {
        vein.dataset.state = state;
        if (state === 'open' && spread) playOnce(vein, 'spread', 1900);
      }
    }
    const dan = $('meridian-dan');
    const size = `${danSize(opened, eight)}rem`;
    if (dan.style.width !== size) {
      dan.style.width = size;
      dan.style.height = size;
      if (spread) playOnce(dan, 'pulse', 1300);
    }
    veinsShown = opened;
    const crown = $('meridian-crown');
    setHidden(crown, !(nine && s.meridians >= eight));
    crown.classList.toggle('lit', s.meridians > eight);
    for (const bead of document.querySelectorAll<HTMLElement>('.bead')) {
      const index = Number(bead.dataset.bead);
      const state = veinState(index, s.meridians);
      if (bead.dataset.state === state) continue;
      bead.dataset.state = state;
      if (index < eight) bead.querySelector('img')?.setAttribute('src', state === 'open' ? BEAD_URL.jade : BEAD_URL.stone);
    }
    setText($('meridian-effect'), formatMultiplier(G.meridianMult(s)));
    const cost = G.meridianCost(s);
    const button = $<HTMLButtonElement>('meridian-open');
    setHidden(button, cost === null);
    // 다 뚫었다는 글은 적지 않는다. 인장이 모두 빛나는 것이 같은 말을 한다. 전에는 '기경팔맥과 생사현관을 모두 뚫었다'가 한 줄을 차지했다.
    // 생사현관을 뚫을 차례에는 바로 옆에 그 인장이 있어 단추에 이름을 적지 않는다. 적으면 단추가 넓어져 아래로 떨어졌다
    if (cost !== null) {
      const name = s.meridians >= eight ? '' : `${G.meridianName(s.meridians)} `;
      setText(button, `${name}타통 · ${formatNumber(cost)}`);
      button.disabled = !G.canOpenMeridian(s);
    }
  }

  function updateFortune(s: G.GameState): void {
    const node = $('fortune');
    const show = G.fortuneUnlocked(s) && s.fortuneActive;
    if (node.hidden === show) {
      node.hidden = !show;
      // 나타날 때마다 빛이 번지며 드러난다
      if (show) {
        node.classList.remove('arrive');
        void node.offsetWidth;
        node.classList.add('arrive');
      }
    }
    const boostPill = $('fortune-boost');
    const boostOn = s.fortuneBoost > 0;
    setHidden(boostPill, !boostOn);
    if (boostOn) {
      setText(boostPill, `奇 기연 가속 ×${B.FORTUNE_BOOST_MULT} · ${Math.ceil(s.fortuneBoost)}초`);
    }
    if (!show) return;
    // 자리는 코어가 정한 값 하나에서 가로와 세로를 뽑는다. 무대도 같은 식을 쓴다
    const left = `${fortuneLeft(s.fortuneSpot) * 100}%`;
    const top = `${fortuneTop(s.fortuneSpot) * 100}%`;
    if (node.style.left !== left) node.style.left = left;
    if (node.style.top !== top) node.style.top = top;
    // 남은 시간은 둘레의 고리가 줄어드는 것으로 보인다. 끝이 가까우면 붉어진다
    const remain = Math.max(0, Math.min(1, s.fortuneTimer / B.FORTUNE_STAY));
    node.style.setProperty('--left', remain.toFixed(3));
    node.classList.toggle('rare', s.fortuneRare);
    node.classList.toggle('fading', s.fortuneTimer <= 5);
    setText($('fortune-mark'), s.fortuneRare ? '奇' : '緣');
    setText($('fortune-time'), String(Math.ceil(s.fortuneTimer)));
    const label = `${s.fortuneRare ? '희귀 기연' : '기연'} 보상 · ${qiName(s)} ${formatNumber(G.fortuneReward(s))}. 누르면 얻는다. ${Math.ceil(s.fortuneTimer)}초 뒤에 사라진다`;
    if (node.getAttribute('aria-label') !== label) node.setAttribute('aria-label', label);
  }

  function updateRealm(s: G.GameState): void {
    // 브라우저 탭의 제목에 지금 경지를 적는다. 다른 탭을 보다가도 어디까지 왔는지 보인다
    const tab = `${speedPrefix}${G.stageName(s.stage)} · 무림 문파`;
    if (document.title !== tab) document.title = tab;
    reveal($('auto-break-box'), !G.automationUnlocked(s));
    $<HTMLInputElement>('auto-break').checked = s.autoBreak;
    // 낙관에는 경지와 소단계를 두 줄로 찍는다. 선계의 경지도 이름이 '연기 초입'처럼 둘로 나뉜다
    const [realmName, subName] = G.stageName(s.stage).split(' ');
    setText($('realm-name'), realmName);
    setText($('realm-sub'), subName);
    const req = G.breakRequirement(s.stage);
    // 대성에서 다음 초입의 그림을 먼저 읽어 둔다. 등선·천겁은 별개의 연출이다.
    if (req && !scrollPending && $('banner').hidden) prepareScroll(s.stage + 1);
    const button = $<HTMLButtonElement>('break');
    const meters = $('realm-meters');
    if (!req) {
      meters.classList.add('maxed');
      setText($('realm-goal'), s.ascended ? '선계의 마지막 경지다' : '하계의 마지막 경지다');
      setText($('break-qi'), '');
      setTip($('break-qi-bar'), '');
      setText($('break-fame'), '');
      setStroke($('break-qi-bar'), 1);
      setStroke($('break-fame-bar'), 1);
      setText($('break-label'), '돌파');
      button.disabled = true;
      button.classList.remove('ready');
      return;
    }
    meters.classList.remove('maxed');
    setText($('realm-goal'), `다음 경지: ${G.stageName(s.stage + 1)}`);
    setText($('break-qi'), `${formatNumber(Math.min(s.qi, req.qi))} / ${formatNumber(req.qi)}`);
    setTip($('break-qi-bar'), breakQiTip(s, req.qi));
    setText($('break-fame'), `${formatNumber(Math.min(s.fame, req.fame))} / ${formatNumber(req.fame)}`);
    setStroke($('break-qi-bar'), s.qi / req.qi);
    setStroke($('break-fame-bar'), s.fame / req.fame);
    setText($('break-label'), '돌파');
    const ready = G.canBreakthrough(s);
    button.disabled = !ready;
    button.classList.toggle('ready', ready);
  }

  function update(selectedTab?: TabId): void {
    if (pending.length > 0) handle(pending.splice(0));
    // 폐관 중 열린 기능보다 복귀 직후 직접 누른 책갈피가 우선한다.
    if (selectedTab) activeTab = pickedTab = selectedTab;
    const s = getState();
    const now = performance.now();
    // 등선 여부에 따라 하계(한지)와 선계(옥지) 화면 스킨을 맞춘다. 등선 직후에는 낙관이 찍히는 때(1,070ms)에 바뀐다(3-4).
    // 그때는 낙관의 타이머가 색을 푼다. 여기서는 그 타이머가 지워져 풀리지 않은 것만 거둔다
    if (worldHeld && now >= worldHeldUntil) worldHeld = false;
    applyWorld(s);

    updateRes('qi', null, s.qi, G.qiRate(s));
    setText($('rate'), `초당 +${formatNumber(G.qiRate(s))}`);
    updateRes('fame', null, s.fame, 0);
    setText($('clock'), s.rebirths > 0 ? `입문 후 ${formatDuration(s.time)} · 이번 생 ${formatDuration(s.lifeTime)}` : `입문 후 ${formatDuration(s.time)}`);

    const breath = $('breath');
    const breathing = G.breathActive(s);
    setText($('breath-emb'), s.ascended ? '靈' : '氣');
    setText($('breath-sub'), breathing ? `${Math.ceil(s.breath)}초 남았다` : `${B.BREATH_DURATION}초간 생산 ×${B.BREATH_MULT}`);
    breath.classList.toggle('active', breathing);
    // 호흡 중에는 초당 생산량도 함께 강조한다.
    $('rate').classList.toggle('boosted', breathing);
    breath.style.setProperty('--left', (breathing ? s.breath / B.BREATH_DURATION : 0).toFixed(3));

    const forecast = journey.update(s);
    book.update(now, s);
    // 큰 돌파와 보상 효과를 가리지 않도록 족자가 걷힐 때까지 기다린다.
    const showing = $('banner').dataset.moment;
    const scrollVisible = showingRise() || (!$('banner').hidden && showing === 'treasure' && !$('banner').classList.contains('treasure-away'));
    const panorama = prosperity.update(now, scrollVisible || !$('banner').hidden || !$('encounter').hidden ||
      !$('duel-stamp').hidden || !!(s.duel && !s.duel.repeat) || journey.returning || root.inert || !annalsPanel.hidden);
    story.update(now, scrollVisible || panorama);
    encounters.update(now);
    // 비무 판정과 무공 개방에 겹치는 두루마리는 걷힌 뒤에 남은 시간만큼 읽게 한다.
    const noticeVisible = !$('banner').hidden && (showing === 'item' || showing === 'minor');
    // 좁은 화면에서는 알림 한 장만으로도 두 사람을 가린다. 자동 반복 중에는 알림이 계속 밀리지 않게 한다.
    const narrowDuel = narrowScreen.matches && !!s.duel && !s.duel.repeat;
    toaster.setPaused(narrowDuel || scrollVisible || panorama || noticeVisible || !$('encounter').hidden || !$('duel-stamp').hidden);
    updateTabs(s, forecast.outcome);
    const preview = nextManual(s);
    for (const id of B.SKILL_ORDER) {
      updateSkillSlot(s, id, preview);
      updateSkill(s, id);
    }
    updateFormsPop(s);
    updateDuel(s, forecast);
    updateRealm(s);
    if (entered) updateReturnClimb(s);
    updateSect(s);
    yard.update();
    if (s.exploring) {
      if (G.nextRelic(s)) prepareReward(`item-relic-${s.relics}`);
      else if (!s.springs) prepareReward('item-spring');
    }
    if (activeTab === 'halls') {
      updateWeapon(s);
      updateHalls(s);
      updateLibrary(s);
    }
    if (entered && (activeTab === 'cave' || grotto.expanded())) updateCave(s);
    if (entered && (activeTab === 'war' || campaign.expanded())) updateWar(s);
    updateRebirth(s, now);
    if (activeTab === 'train') updateMeridian(s);
    updateAscension(s, now);
    updateAnnals(s);
    guide.update(s, forecast);
    if (entered && (activeTab === 'immortal' || atelier.expanded() || bond.expanded())) updateImmortal(s);
    else bond.leave();
    updateFortune(s);
    updateLog();
    updateHero(s);
    ledgerScroll.refresh();

    for (const button of $('amount').querySelectorAll<HTMLButtonElement>('button')) {
      button.classList.toggle('on', button.dataset.amount === String(amount));
    }
    for (const button of $('recruit-amount').querySelectorAll<HTMLButtonElement>('button')) {
      button.classList.toggle('on', button.dataset.amount === String(recruitAmount));
    }

    // 다음 해금은 돌파 줄의 '다음 경지' 아래에 단추 한 줄로 적는다(4-4). 한 단계 남았을 때만 글자도 인주다
    const next = nextUnlock(s);
    const realmNext = $('realm-next');
    setText($('realm-next-text'), goalLine(next, s.stage));
    realmNext.dataset.imminent = isImminent(next, s.stage) ? '1' : '0';
    const targetTab = next.tab;
    const targetBtn = targetTab ? $('tabs').querySelector<HTMLButtonElement>(`[data-tab="${targetTab}"]`) : null;
    const canJump = Boolean(targetTab && targetBtn && targetBtn.classList.contains('locked-next'));
    if (canJump && targetTab) realmNext.dataset.target = targetTab;
    else delete realmNext.dataset.target;
    setTip(realmNext, `다음 해금 · ${next.name}: ${next.cond}${canJump ? ' · 누르면 사다리 열기' : ''}`);
    tooltip.refresh();

    setText($('reset'), now < resetArmedUntil ? ARMED_LABEL : '처음부터');
    const saved = saves.savedAt();
    if (!$('settings').hidden && settingsTab === 'save') {
      const ago = savedAgo(saved, Date.now());
      $('save-state').classList.toggle('failing', !!saveFailing);
      if (saveFailing === 'held') setText($('save-state'), '더 새로운 판의 진행을 찾아 저장을 멈췄다. 파일로 받은 뒤 최신 판으로 연다');
      else if (saveFailing) setText($('save-state'), `이 브라우저에 저장하지 못하고 있다${ago ? ` · 마지막 저장 ${ago}` : ''}\n‘파일로 받기’로 진행을 간직한다`);
      else setText($('save-state'), ago ? `✓ 이 브라우저에 저장됨 · ${ago}\n10초마다 저절로 저장한다` : '10초마다 저절로 저장한다');
      showSummary('save', getState());
      // 파일 비교와 문의 안내를 열고 닫아도 스크롤 버튼이 이전 높이에 남지 않게 한다.
      setScroll.refresh();
    }
    booted = true;
    pulseSuppressed = false;
    if (shownPanel !== 'locked') bootedTabs.add(shownPanel);
  }

  return {
    canvas: $<HTMLCanvasElement>('stage'),
    warm() {
      entered = true;
      // 2단 화면에서 주인공 책갈피의 빈 공간에만 그린다. 사용하지 않는 폭에서는 요청하지 않는다.
      const valley = new URL(assetUrl('practice-valley.webp'), document.baseURI);
      $('ledger').style.setProperty('--practice-valley', `url("${valley.href}")`);
      prepareHud('resources-mortal');
      prepareHud('actions-crest');
      prepareHud('tabs-jewels');
      if (getState().ascended) prepareHud('resources-heaven');
      prepareHud('head-mountains');
      book.enter();
      whenIdle(warmAll);
    },
    update,
    onEvents(events, at = performance.now()) {
      if (events.length > 0) receive(events, at);
    },
    openSettings,
    openEndingGoal(goal) {
      if (goal === 'seals') {
        activeTab = pickedTab = 'train';
        update();
        const row = $('seal-row').hidden ? $('seal-done') : $('seal-row');
        row.tabIndex = -1;
        row.focus({ preventScroll: true });
        row.style.scrollMarginTop = `${$('tabs').offsetHeight + 8}px`;
        row.scrollIntoView({ block: 'start', behavior: 'instant' });
        row.style.removeProperty('scroll-margin-top');
        return;
      }
      openAnnals($('annals-open'));
      const section = goal === 'achievements' || goal === 'title-reward' ? 'achievements' : 'codex';
      const tab = annalsPanel.querySelector<HTMLButtonElement>(`[data-annals-tab="${section}"]`)!;
      tab.click();
      // 도전과 보상은 같은 책갈피 안에서도 다른 목록이다. 이동만으로는 받지 않는다.
      folioFilter = goal === 'achievements' ? 'locked' : goal === 'title-reward' ? 'ready' :
        goal === 'codex' ? 'missing' : 'all';
      updateAnnals(getState());
      $('annals-body').scrollTop = 0;
      tab.focus({ preventScroll: true });
      if (goal === 'painting') {
        const id = `painting-${B.CODEX_TIERS.length}`;
        annalsPanel.querySelector<HTMLElement>(`[data-folio-view="${id}"]`)?.scrollIntoView({ block: 'center', behavior: 'instant' });
        folio.open(id);
      }
    },
    busy: () => !$('settings').hidden || !$('yard').hidden || campaign.expanded() || grotto.expanded() ||
      atelier.expanded() || bond.expanded() || !$('annals-panel').hidden || !$('return').hidden,
    notify(text) {
      setText($('seclusion-title'), '알림');
      setText($('seclusion-text'), text);
      $('seclusion-act').hidden = true;
      showNotice();
      log(text);
    },
    offerBackup() {
      if (saveFailing || !$('seclusion').hidden) return;
      setText($('seclusion-title'), '첫 환골탈태를 기념하며');
      setText($('seclusion-text'), '수련 기록은 이 브라우저에만 남는다. ‘저장 열기’에서 파일로 받아 두면 다른 기기에서도 이어 갈 수 있다.');
      $('seclusion-act').hidden = false;
      showNotice();
    },
    saveTrouble(failing) {
      if (saveFailing === 'held') return;
      saveFailing = failing;
      setHidden($('save-dot'), !failing);
      $('settings-open').setAttribute('aria-label', failing ? '설정 · 저장하지 못하고 있다' : '설정');
      if (failing === 'held') {
        setText($('seclusion-title'), '자동 저장 중지');
        setText($('seclusion-text'), '더 새로운 판에서 저장한 진행을 찾았다. 지금 진행은 파일로 받아 두고 최신 판으로 다시 연다.');
        $('seclusion-act').hidden = false;
        showNotice();
        return;
      }
      if (failing) {
        setText($('seclusion-title'), '저장 실패');
        setText($('seclusion-text'), '저장소 두 곳에 모두 적지 못했다. 이대로 창을 닫으면 마지막으로 저장한 뒤의 수련을 잃는다. ‘저장 열기’에서 파일로 받아 간직한다');
        $('seclusion-act').hidden = false;
        showNotice();
        log('저장소에 진행을 적지 못했다');
        return;
      }
      // 떠 있는 것이 저장 실패 알림일 때만 거둔다. 그사이에 뜬 다른 알림은 그대로 둔다
      if (!$('seclusion-act').hidden) $('seclusion').hidden = true;
      $('seclusion-act').hidden = true;
      log('다시 저장되고 있다');
    },
    onSeclusion(report) {
      // 10분이 안 되게 끊겼던 것은 알리지 않는다. 틱으로 똑같이 돌려서 켜 둔 것과 결과가 같다.
      // 다른 탭을 보는 동안에도 수련이 이어지므로, 이런 끊김은 브라우저가 가려진 탭을 1분에 한 번만 깨울 때 생긴다
      if (report.seconds <= B.SECLUSION_DEEP_AFTER) return false;
      const energy = qiName(getState());
      log(`${formatDuration(report.seconds)}간 폐관 수련을 했다. ${energy} +${formatNumber(report.qi)}`);
      // 깊은 폐관에서 돌아왔다. 쌓인 것을 족자에 한 줄씩 차례로 적는다
      const lines = seclusionReturnLines(report, getState().ascended, pending);
      if (report.beastJoined || (report.disciples && !report.avatarBefore) || report.branches) letters.newest();
      setText($('return-title'), `폐관 수련 ${formatDuration(report.seconds)}`);
      $('return-lines').innerHTML = lines
        .map(([name, value], i) => `<li style="animation-delay: ${0.5 + i * 0.22}s"><span>${name}</span><b>${value}</b></li>`)
        .join('');
      const node = $('return');
      node.classList.remove('show');
      void node.offsetWidth;
      node.classList.add('show');
      $('seclusion').hidden = true;
      bannerFlash.hide();
      prosperity.reset();
      cancelMoment();
      toaster.clear();
      journey.open();
      pulseSuppressed = true;
      return true;
    },
  };
}
