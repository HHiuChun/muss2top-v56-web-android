import { t, type TextKey } from '../../i18n';
/** The Season 6 quest log - `CQuestMng` (QuestMng.cpp), `CNewUIQuestProgress`
 * (NewUIQuestProgress.cpp), `CNewUIMyQuestInfoWindow` (NewUIMyQuestInfoWindow.cpp).
 * Packet map and quest key: readme.md. */
import { observable, reaction, runInAction } from 'mobx';
import { gameVersion } from '@/version';
import { GameOptions } from '@/controllers/settings';
import { itemBaseName } from '@versions/shared/items/itemsDatabase';
import { itemLevelName } from '@/controllers/item_rules';
import { ItemSerializer } from '@/controllers/item_rules';
import { monsterDisplayName } from '@versions/shared/monsters/monstersDatabase';
import {
  ActiveQuestListRequestPacket,
  CloseNpcRequestPacket,
  EventQuestStateListRequestPacket,
  QuestCancelRequestPacket,
  QuestClientActionRequestPacket,
  QuestCompletionRequestPacket,
  QuestProceedRequestPacket,
  QuestSelectRequestPacket,
  QuestStateRequestPacket,
} from '@versions/shared/packets/ClientToServerPackets';
import {
  AvailableQuestsPacket,
  ConditionTypeEnum,
  ObjectGotKilledPacket,
  QuestCancelledPacket,
  QuestCompletionResponsePacket,
  QuestEventResponsePacket,
  QuestProgressPacket,
  QuestStateListPacket,
  QuestStatePacket,
  QuestStepInfoPacket,
  RewardTypeEnum,
} from '@versions/shared/packets/ServerToClientPackets';
import type { ENUM_WORLD } from '../../core/types';
import { EventBus } from '../../core/eventBus';
import { playUiSound } from '../../controllers/sound/sfx';
import { Merchant } from '../npc_shop';
import { Hero } from '../hero';
import { Session } from '../session';
import { addNotification } from '../chat';
import { Ecs } from '../../ecs/current';
import type { QuestLayer } from './layer';
import { questDataReady, questProgressEntry, questProgressKeys, questWordLines, questWords } from './questData';
import { objectiveDone, objectiveText, type QuestObjective } from './objectives';
import { devQueryNumber } from '../../core/devSeams';

// ---- 1. tuning -------------------------------------------------------------

/** `LOWORD(dwQuestIndex) == 0x00FF` (QuestMng.cpp:270): the server's "no quest for you" step. */
const STEP_NUMBER_UNAVAILABLE = 0x00ff;

/** `QM_MAX_ANSWER`: the step dialog offers at most five answers. */
const MAX_ANSWERS = 5;

/** `ND_QUEST_INDEX_MAX_COUNT`: an NPC's quest list holds at most twenty quests. */
const MAX_QUEST_LIST = 20;

/** Wait after a matching kill before asking for the counts, so the server has counted it. */
const KILL_REFRESH_DELAY_MS = 1000;

/** GlobalText 2814 / 2816 / 2825 / 375: the messages the original prints. */
const MSG_UNAVAILABLE: TextKey = 'quest.unavailable';
const MSG_NOT_FULFILLED: TextKey = 'quest.notFulfilled';
const MSG_NO_QUESTS: TextKey = 'quest.noneInProgress';

/** `RewardTypeEnum.Random`: the "one of these" reward group. */

// ---- 2. state + readers ----------------------------------------------------

/** Whether the S6 NPC dialogue is up. npcDialogue.ts hands its reader in: it imports this file. */
let dialogueOpen: () => boolean = () => false;

export function setDialogueOpenReader(read: () => boolean): void {
  dialogueOpen = read;
}

/** `(group << 16) | number`, the original's `dwQuestIndex` (WSclient.cpp:10577), unsigned like the file's keys. */
function questKey(number: number, group: number): number {
  return (((group & 0xffff) << 16) | (number & 0xffff)) >>> 0;
}

export function questKeyNumber(key: number): number {
  return key & 0xffff;
}

export function questKeyGroup(key: number): number {
  return (key >>> 16) & 0xffff;
}

/** One line of the request / reward list (`SRequestRewardText`). */
export type QuestRequirementLine = {
  text: string;
  /** Whether this line is a requirement (`RRC_REQUEST`) or a reward. */
  kind: 'request' | 'reward' | 'header';
  /** For requirements: already satisfied (drawn in the "done" colour). */
  done?: boolean;
};

/**
 * A quest the NPC offers (`AvailableQuests`).
 *
 * `subject` is a getter, not a stored string: the title comes out of
 * `QuestWords_<lang>.bmd`, which is swapped under us when the player changes
 * language, and the list is often still open when they do.
 */
type AvailableQuest = { number: number; group: number; key: number; subject: string };

/** What a `QuestProgress` / `QuestState` carried, kept so the lines it draws
 *  can be built again after a language change. The packet's own accessors hand
 *  back copies (`_readDataView` slices), so holding these does not pin the
 *  receive buffer. */
type RawCondition = Parameters<typeof conditionRecord>[0];
type RawReward = Parameters<typeof describeReward>[0];

/** The cached `QuestProgress` / `QuestState` of one quest. `objectives` and
 *  `lines` are derived for the same reason `subject` is. */
type QuestProgressState = {
  key: number;
  /** The conditions the packet carried, counts and all (`objectives.ts`). */
  objectives: QuestObjective[];
  lines: QuestRequirementLine[];
  /** Every condition met (`m_bRequestComplete`). */
  complete: boolean;
};

type QuestProgressMode = 'npcWords' | 'playerWords' | 'requestReward';

export type MyQuestTab = 'quest' | 'jobChange' | 'castleTemple';

const state = observable({
  /** `m_listCurQuestIndex`: running quests (`QuestStateList`). */
  active: [] as number[],
  /** Cached conditions + rewards by key. */
  progress: new Map<number, QuestProgressState>(),
  /** The NPC's list (`ProcessQuestListReceive`). */
  npcNumber: 0,
  available: [] as AvailableQuest[],
  listOpen: false,

  // ---- CNewUIQuestProgress ----
  progressOpen: false,
  /** `m_dwCurQuestIndex`. */
  currentKey: 0,
  /** `m_eLowerView`. */
  mode: 'npcWords' as QuestProgressMode,
  npcLines: [] as string[],
  playerLines: [] as string[],
  /** `GetAnswer(i)`: words of each answer, 1-based on the wire. */
  answers: [] as string[],
  /** `m_bCanClick`: a request is in flight. */
  busy: false,

  /**
   * `QuestEventResponse` (F6 03) arrived: the server answered the event
   * quest list request (only for fresh characters without a Gens). It has
   * no per-quest payload worth keeping - OpenMU always sends two fixed
   * groups - so only the fact is remembered.
   */
  eventQuestsReceived: false,
  suggested: 0,

  // ---- CNewUIMyQuestInfoWindow ----
  myQuestOpen: false,
  myQuestTab: 'quest' as MyQuestTab,
  selectedKey: 0,
});

/** Running quests, by key. */
export function activeQuests(): readonly number[] {
  return state.active;
}

/** Whether the event quest list (`QuestEventResponse`) has arrived. */
export function eventQuestListReceived(): boolean {
  return state.eventQuestsReceived;
}

/** The subject (title) of a quest from `QuestProgress.bmd` / `QuestWords`. */
export function questSubject(key: number): string {
  const entry = questProgressEntry(key);
  const subject = entry ? questWords(entry.subject) : undefined;
  if (!subject && entry?.uiType === 1 && gameVersion.protocol.serverPushesQuestList && questKeyNumber(key) === 0) {
    const next = questProgressEntry(key + 1);
    if (next?.subject && next.uiType === 1) return questWords(next.subject) || t('quest.tab.quest');
  }
  return subject ?? t('quest.subjectFallback', { number: questKeyNumber(key), group: questKeyGroup(key) });
}

/** The summary of a quest (the log's lower box). */
export function questSummaryLines(key: number): string[] {
  const entry = questProgressEntry(key);
  return entry ? questWordLines(entry.summary) : [];
}

// QuestMng.cpp:786-825. An offer is not an accepted quest.
export function suggestedQuest(): number {
  const key = state.suggested;
  return key && questProgressEntry(key)?.uiType === 1 && !state.active.includes(key) ? key : 0;
}

export function openSuggestedQuest(): void {
  const key = suggestedQuest();
  if (!key || state.busy || state.listOpen || state.progressOpen || dialogueOpen() || Session.isOffline) return;
  selectQuest(questKeyNumber(key), questKeyGroup(key), 0);
}

export function detachedQuest(key: number): boolean {
  return !!gameVersion.protocol.serverPushesQuestList && questProgressEntry(key)?.uiType === 1;
}

export function questListOpen(): boolean {
  return state.listOpen;
}

export function questListNpcNumber(): number {
  return state.npcNumber;
}

export function questListEntries(): readonly AvailableQuest[] {
  return state.available;
}

export function questProgressOpen(): boolean {
  return state.progressOpen;
}

export function questProgressKey(): number {
  return state.currentKey;
}

export function questProgressMode(): QuestProgressMode {
  return state.mode;
}

export function questProgressNpcLines(): readonly string[] {
  return state.npcLines;
}

export function questProgressPlayerLines(): readonly string[] {
  return state.playerLines;
}

export function questProgressAnswers(): readonly string[] {
  return state.answers;
}

export function questProgressBusy(): boolean {
  return state.busy;
}

/** Conditions + rewards of a quest, if the server sent them. */
export function questProgressOf(key: number): QuestProgressState | undefined {
  return state.progress.get(key);
}

export function myQuestWindowOpen(): boolean {
  return state.myQuestOpen;
}

export function myQuestTab(): MyQuestTab {
  return state.myQuestTab;
}

export function myQuestSelectedKey(): number {
  return state.selectedKey;
}

/** `MSG_NO_QUESTS` for the empty log. */
export function myQuestEmptyMessage(): string {
  return t(MSG_NO_QUESTS);
}

// ---- commands ----------------------------------------------------------------

let questTimer: ReturnType<typeof setTimeout> | undefined;
function clearQuestWait(): void {
  if (questTimer !== undefined) clearTimeout(questTimer);
  questTimer = undefined;
}

function waitForQuestReply(group: number): void {
  clearQuestWait();
  runInAction(() => { state.busy = true; });
  const notice = gameVersion.protocol.questNoReply;
  if (!notice) return;
  const socket = Session.gsSocket;
  questTimer = setTimeout(() => {
    questTimer = undefined;
    if (!state.busy || Session.gsSocket !== socket || Session.isOffline) return;
    runInAction(() => { state.busy = false; });
    // Only ask for counters. Never replay accept, complete or cancel on a timeout.
    for (const key of state.active) if (questKeyGroup(key) === group) requestQuestState(key);
    closeQuestProgress();
    closeQuestList();
    addNotification(notice, 'error');
  }, 12000);
}

function send(buffer: DataView): boolean {
  if (Session.isOffline || Session.transferringMap) return false;
  Session.sendToGS(buffer);
  return true;
}

/** `SendActiveQuestListRequest` + `SendEventQuestStateListRequest`. */
export function requestActiveQuests(): void {
  if (gameVersion.protocol.serverPushesQuestList) return;
  send(ActiveQuestListRequestPacket.createPacket().buffer);
  send(EventQuestStateListRequestPacket.createPacket().buffer);
}

/** `SendQuestSelection`: the hero picked a quest in the NPC's list. */
export function selectQuest(number: number, group: number, choice = 0): void {
  if (state.busy) return;
  const packet = QuestSelectRequestPacket.createPacket();
  packet.QuestNumber = number;
  packet.QuestGroup = group;
  packet.SelectedTextIndex = gameVersion.protocol.questDialogSelection ? choice : 0;
  if (send(packet.buffer)) {
    waitForQuestReply(packet.QuestGroup);
  }
}

/** `SendQuestProceedRequest(number, group, answer)`: answer index is 1-based. */
export function answerQuestStep(index: number): void {
  if (state.busy || state.mode !== 'playerWords') return;
  const key = state.currentKey;
  const packet = QuestProceedRequestPacket.createPacket();
  packet.QuestNumber = questKeyNumber(key);
  packet.QuestGroup = questKeyGroup(key);
  packet.ProceedAction = index + 1;
  if (send(packet.buffer)) {
    waitForQuestReply(packet.QuestGroup);
    playUiSound('click');
  }
}

/** `SendQuestCompletionRequest`. */
export function completeQuest(key = state.currentKey): void {
  if (state.busy) return;
  const packet = QuestCompletionRequestPacket.createPacket();
  packet.QuestNumber = questKeyNumber(key);
  packet.QuestGroup = questKeyGroup(key);
  if (send(packet.buffer)) {
    waitForQuestReply(packet.QuestGroup);
  }
}

/** `SendQuestGiveUp`: the Give-up button of the quest log. */
export function cancelQuest(key = state.selectedKey): void {
  if (!key || state.busy) return;
  const packet = QuestCancelRequestPacket.createPacket();
  packet.QuestNumber = questKeyNumber(key);
  packet.QuestGroup = questKeyGroup(key);
  if (send(packet.buffer) && gameVersion.protocol.questNoReply) waitForQuestReply(packet.QuestGroup);
}

/** `SendQuestStateRequest`: fetch conditions + rewards for the log. */
function requestQuestState(key: number): void {
  const packet = QuestStateRequestPacket.createPacket();
  packet.QuestNumber = questKeyNumber(key);
  packet.QuestGroup = questKeyGroup(key);
  send(packet.buffer);
}

/** The progress window's right arrow: next NPC page, then the hero's answers. */
export function advanceQuestWords(): void {
  if (state.mode === 'npcWords') {
    runInAction(() => {
      state.mode = state.answers.length > 0 ? 'playerWords' : 'requestReward';
    });
  }
}

/**
 * `ProcessClosing` of the list / progress windows: `SendCloseNpcRequest` (the
 * shop path when a merchant is up). Callers run it only for a window that was
 * visible, as `Hide` does, so it never ends another window's NPC session.
 */
function closeNpcTalk(): void {
  if (Merchant.npcShop) {
    Merchant.closeNpcShop();
    return;
  }
  send(CloseNpcRequestPacket.createPacket().buffer);
  Merchant.dropNpcTalk();
}

export function closeQuestList(): void {
  if (!state.listOpen) return;
  runInAction(() => {
    state.listOpen = false;
  });
  closeNpcTalk();
}

/**
 * Whether an NPC's reply opened the progress window. One the log's Open
 * button opened has no NPC session of its own, and its close must not end the
 * vault or chaos machine that may be up (the original hides those first).
 */
let progressFromNpc = false;

export function closeQuestProgress(): void {
  if (!state.progressOpen) return;
  const fromNpc = progressFromNpc;
  progressFromNpc = false;
  runInAction(() => {
    if (!fromNpc && questKeyNumber(state.currentKey) && questKeyGroup(state.suggested) === questKeyGroup(state.currentKey)) {
      state.suggested = 0;
    }
    state.progressOpen = false;
    state.busy = false;
  });
  if (fromNpc) closeNpcTalk();
}

export function showMyQuestWindow(open: boolean): void {
  runInAction(() => {
    state.myQuestOpen = open;
    // `ClosingProcess` -> `UnselectQuestList`: the first pick after a reopen asks again.
    if (!open) state.selectedKey = 0;
  });
  if (!open) return;
  requestActiveQuests();
  for (const key of state.active) requestQuestState(key);
}

export function selectMyQuestTab(tab: MyQuestTab): void {
  runInAction(() => {
    state.myQuestTab = tab;
  });
}

/**
 * `CUICurQuestListBox::DoLineMouseAction`: select a running quest and ask for
 * its counts every time, since the server never pushes them. Picking the
 * selected row again does nothing.
 */
export function selectMyQuest(key: number): void {
  if (key === state.selectedKey) return;
  runInAction(() => {
    state.selectedKey = key;
  });
  if (key) requestQuestState(key);
}

/** The log's Open button: show the selected quest's progress window (`INTERFACE_QUEST_PROGRESS_ETC`). */
export function openSelectedQuest(): void {
  const key = state.selectedKey;
  if (!key) return;
  if (!state.progressOpen) progressFromNpc = false;
  setProgressContents(key);
  runInAction(() => {
    state.mode = 'requestReward';
    state.progressOpen = true;
  });
}

// ---- packet → state ----------------------------------------------------------

/** `GetAnswer(i)` for every answer the step offers, numbered as it is drawn. */
function answerLines(entry: ReturnType<typeof questProgressEntry>): string[] {
  const answers: string[] = [];
  if (!entry) return answers;

  for (let i = 0; i < MAX_ANSWERS; i++) {
    const words = entry.answers[i] ? questWords(entry.answers[i]) : undefined;
    if (!words) break;
    answers.push(`${i + 1}.${words.replace(/;/g, ' ')}`);
  }

  return answers;
}

/** The three blocks of text the window draws, out of the current tables. */
function progressText(key: number): Pick<typeof state, 'npcLines' | 'playerLines' | 'answers'> {
  const entry = questProgressEntry(key);
  return {
    npcLines: entry ? questWordLines(entry.npcWords) : [],
    playerLines: entry ? questWordLines(entry.playerWords) : [],
    answers: answerLines(entry),
  };
}

/** `CNewUIQuestProgress::SetContents(dwQuestIndex)`. */
function setProgressContents(key: number): void {
  const text = progressText(key);

  runInAction(() => {
    state.currentKey = key;
    state.npcLines = text.npcLines;
    state.playerLines = text.playerLines;
    state.answers = text.answers;
    state.mode = text.answers.length > 0 ? 'npcWords' : 'requestReward';
    state.busy = false;
  });
}

/**
 * Same snapshot problem as the two dialogue windows: the step's words are
 * copied into `state` when the window opens, so an open window has to be
 * refilled from the tables a language change fetched. `mode` and `busy` are
 * left alone - the player is mid-conversation and did not step anywhere.
 */
reaction(
  () => questDataReady(),
  ready => {
    if (!ready || !state.progressOpen) return;
    const text = progressText(state.currentKey);
    runInAction(() => {
      state.npcLines = text.npcLines;
      state.playerLines = text.playerLines;
      state.answers = text.answers;
    });
  }
);

function itemName(data: DataView): string {
  try {
    const item = ItemSerializer.DeserializeItem(new Uint8Array(data.buffer));
    const name =
      itemBaseName(item.group, item.num) ||
      t('quest.itemFallback', { id: item.group * 512 + item.num });
    return itemLevelName(item.group, item.num, item.lvl, name);
  } catch {
    return t('quest.item');
  }
}

function monsterName(type: number): string {
  return monsterDisplayName(type);
}

/**
 * One condition of the packet as an objective record. The name is resolved
 * here rather than stored, so an open window follows a language change.
 */
function conditionRecord(c: {
  Type: number;
  RequirementId: number;
  RequiredCount: number;
  CurrentCount: number;
  RequiredItemData: DataView;
}): QuestObjective {
  const named =
    c.Type === ConditionTypeEnum.Item
      ? itemName(c.RequiredItemData)
      : c.Type === ConditionTypeEnum.MonsterKills || c.Type === ConditionTypeEnum.NpcTalk
        ? monsterName(c.RequirementId)
        : '';

  return {
    type: c.Type,
    id: c.RequirementId,
    required: c.RequiredCount,
    current: c.CurrentCount,
    name: named,
  };
}

/** `CQuestMng::GetRequestRewardText`: one text line per condition / reward. */
function describeCondition(objective: QuestObjective): QuestRequirementLine | null {
  const text = objectiveText(objective);
  return text === null ? null : { kind: 'request', done: objectiveDone(objective), text };
}

function describeReward(r: {
  Type: number;
  RewardId: number;
  RewardCount: number;
  RewardedItemData: DataView;
}): QuestRequirementLine | null {
  switch (r.Type) {
    case RewardTypeEnum.None:
      return null;
    case RewardTypeEnum.Experience:
      return {
        kind: 'reward',
        text: t('quest.reward.experience', { amount: r.RewardCount.toLocaleString() }),
      };
    case RewardTypeEnum.Money:
      return {
        kind: 'reward',
        text: t('quest.reward.money', { amount: r.RewardCount.toLocaleString() }),
      };
    case RewardTypeEnum.Item:
      return {
        kind: 'reward',
        text: t('quest.reward.item', {
          name: itemName(r.RewardedItemData),
          count: Math.max(1, r.RewardCount),
        }),
      };
    case RewardTypeEnum.GensContribution:
      return { kind: 'reward', text: t('quest.reward.gens', { amount: r.RewardCount }) };
    case RewardTypeEnum.Random:
      return { kind: 'header', text: t('quest.oneOf') };
    default:
      return {
        kind: 'reward',
        text: t('quest.reward.other', { type: r.Type, count: r.RewardCount }),
      };
  }
}

/** `SetQuestRequestReward`, drawn: headers through `t()`, monster names out of
 *  the language pack. Rebuilt on every read so both follow the selector. */
function requirementLines(objectives: QuestObjective[], rewardsRaw: RawReward[]): QuestRequirementLine[] {
  const lines: QuestRequirementLine[] = [];

  const conditions = objectives.map(describeCondition).filter((l): l is QuestRequirementLine => !!l);
  if (conditions.length) {
    lines.push({ kind: 'header', text: t('quest.requirements') });
    lines.push(...conditions);
  }

  const rewards = rewardsRaw.map(describeReward).filter((l): l is QuestRequirementLine => !!l);
  if (rewards.length) {
    lines.push({ kind: 'header', text: t('quest.rewards') });
    lines.push(...rewards);
  }

  return lines;
}

/** `SetQuestRequestReward`: cache what a `QuestProgress` / `QuestState` carried. */
function cacheProgress(key: number, conditions: RawCondition[], rewards: RawReward[]): void {
  const filled = conditions.filter(c => c.Type !== ConditionTypeEnum.None);
  const complete = filled.every(c => c.CurrentCount >= c.RequiredCount);
  const objectivesOf = () => filled.map(conditionRecord);

  runInAction(() => {
    state.progress.set(key, {
      key,
      complete,
      get objectives() {
        return objectivesOf();
      },
      get lines() {
        return requirementLines(objectivesOf(), rewards);
      },
    });
    if (gameVersion.protocol.serverPushesQuestList) {
      // QuestWorld has only one live index per group. A new detail replaces the old row.
      for (const old of [...state.active]) {
        if (old === key || questKeyGroup(old) !== questKeyGroup(key)) continue;
        removeActive(old);
      }
    }
    if (!state.active.includes(key)) state.active.push(key);
  });
}

function storeProgress(p: QuestProgressPacket | QuestStatePacket): number {
  const key = questKey(p.QuestNumber, p.QuestGroup);
  cacheProgress(key, p.getConditions(), p.getRewards());
  rewardShown.add(key);
  return key;
}

/** `SetEPRequestRewardState(key, true)`: the quests whose request / reward the server sent (WSclient.cpp:10587, :10644). */
const rewardShown = new Set<number>();

/** The quests a window's opening completes: the character window's and the inventory's. */
export const CHARACTER_WINDOW_QUEST = 0x10009;
export const INVENTORY_QUEST = 0x1000F;

/**
 * A window opened (NewUICharacterInfoWindow.cpp:1636-1644, NewUIMyInventory.cpp:821-828): the running
 * quest whose request was shown sends `QuestClientActionRequest` once; the character window's also
 * unselects the quest list.
 */
export function questClientAction(key: number): void {
  if (!state.active.includes(key) || !state.progress.has(key) || !rewardShown.delete(key)) return;
  if (key === CHARACTER_WINDOW_QUEST) runInAction(() => (state.selectedKey = 0));
  const packet = QuestClientActionRequestPacket.createPacket();
  packet.QuestNumber = questKeyNumber(key);
  packet.QuestGroup = questKeyGroup(key);
  if(send(packet.buffer)&&gameVersion.protocol.serverPushesQuestList)scheduleKillRefresh(key);
}

/** Drop a quest from the lists only: `ReceiveQuestGiveUp` leaves the progress window up. */
function removeActive(key: number): void {
  requestedStates.delete(key);
  rewardShown.delete(key);
  cancelKillRefresh(key);
  runInAction(() => {
    const i = state.active.indexOf(key);
    if (i >= 0) state.active.splice(i, 1);
    state.progress.delete(key);
    if (state.selectedKey === key) state.selectedKey = 0;
  });
}

/** Quests whose conditions have already been asked for. */
const requestedStates = new Set<number>();

/** Count refreshes waiting after a kill, by key (a trailing throttle per quest). */
const killRefreshTimers = new Map<number, ReturnType<typeof setTimeout>>();

function cancelKillRefresh(key: number): void {
  const timer = killRefreshTimers.get(key);
  if (timer === undefined) return;
  clearTimeout(timer);
  killRefreshTimers.delete(key);
}

function cancelKillRefreshes(): void {
  for (const timer of killRefreshTimers.values()) clearTimeout(timer);
  killRefreshTimers.clear();
}

function scheduleKillRefresh(key: number): void {
  if (killRefreshTimers.has(key)) return;
  const source=Session.gsSocket;
  killRefreshTimers.set(
    key,
    setTimeout(() => {
      killRefreshTimers.delete(key);
      if (source===Session.gsSocket&&state.active.includes(key)) requestQuestState(key);
    }, KILL_REFRESH_DELAY_MS)
  );
}

/** Ask only for the affected counters. The GameServer sends no progress frame
 * when the inventory, a skill or the character level changes. */
export function refreshObjectives(type:number):void {
  if(Session.isOffline)return;
  for(const key of state.active){
    if(state.progress.get(key)?.objectives.some(o=>o.type===type))scheduleKillRefresh(key);
  }
}

function countsKillsOf(key: number, monsterType: number): boolean {
  const progress = state.progress.get(key);
  return !!progress?.objectives.some(o => o.type === ConditionTypeEnum.MonsterKills && o.id === monsterType);
}

/**
 * `ProcessQuestListReceive`, shared by this list and the dialogue's. OpenMU
 * writes one entry per definition, so a random-quest pool sends forty copies
 * of one start; keep the first of each key, then the original's twenty.
 */
export function offeredQuests(p: AvailableQuestsPacket): AvailableQuest[] {
  const seen = new Set<number>();
  const offered: AvailableQuest[] = [];

  for (const q of p.getQuests()) {
    const key = questKey(q.Number, q.Group);
    if (seen.has(key)) continue;
    seen.add(key);
    offered.push({
      number: q.Number,
      group: q.Group,
      key,
      get subject() {
        return questSubject(key);
      },
    });
    if (offered.length === MAX_QUEST_LIST) break;
  }

  return offered;
}

/**
 * `QuestStateList` names the running quests but carries no counts: the log
 * fetches those one quest at a time when a row is picked (`selectMyQuest`).
 * The tracker draws them all, so with it on the same request is sent once per
 * running quest. No new packet - it is the one the log's own list sends.
 */
reaction(
  () => (GameOptions.questTracker ? state.active.filter(key => !state.progress.has(key)) : []),
  keys => {
    for (const key of keys) {
      if (requestedStates.has(key)) continue;
      requestedStates.add(key);
      requestQuestState(key);
    }
  }
);

/** Registers the quest log's listeners; the quests module installs it (module.ts). */
export function installQuestLog(): void {
  /**
   * `QuestMonsterKillCountPlugIn` counts the killer's kills and never sends the
   * new counts, so a hero kill that a running quest counts asks for its state.
   */
  EventBus.on('ObjectGotKilled', packet => {
    if (!GameOptions.questTracker && !state.myQuestOpen && !state.progressOpen) return;
    const p = new ObjectGotKilledPacket(packet);
    const world = Ecs.world;
    const hero = world?.playerEntity;
    if (!world || !hero || (p.KillerId & 0x7fff) !== hero.netId) return;

    const type = world.getByNetId(p.KilledId & 0x7fff)?.npcType;
    if (type === undefined) return;
    for (const key of state.active) {
      if (countsKillsOf(key, type)) scheduleKillRefresh(key);
    }
  });

  EventBus.on('AvailableQuests', packet => {
    const p = new AvailableQuestsPacket(packet);
    const available = offeredQuests(p);

    // `ProcessQuestListReceive`: while the S6 dialogue is up the list is drawn
    // inside it (npcDialogue.ts); the stand-alone list window is the fallback.
    const inDialogue = dialogueOpen();

    runInAction(() => {
      state.npcNumber = p.QuestNpcNumber;
      state.available = available;
      state.listOpen = !inDialogue && available.length > 0;
      state.busy = false;
    });

    if (inDialogue) return;
    if (available.length === 0) {
      addNotification(t('quest.npcHasNone'), 'info');
      Merchant.dropNpcTalk();
    } else {
      playUiSound('window');
    }
  });

  // F6 03: profiles with server-pushed offers carry a source and a destination key.
  EventBus.on('QuestEventResponse', packet => {
    if (packet.byteLength < QuestEventResponsePacket.Length!) return;
    runInAction(() => {
      state.eventQuestsReceived = true;
      if (gameVersion.protocol.serverPushesQuestList && packet.byteLength === 12) {
        state.suggested = packet.getUint32(8, true);
      }
    });
  });

  EventBus.on('QuestStepInfo', packet => {
    const p = new QuestStepInfoPacket(packet);

    // `SetCurQuestProgress` hides only a visible progress window; the dialogue's list may still be up.
    if (p.QuestStepNumber === STEP_NUMBER_UNAVAILABLE) {
      if (state.progressOpen) {
        closeQuestProgress();
      } else {
        runInAction(() => {
          state.busy = false;
        });
      }
      addNotification(t(MSG_UNAVAILABLE), 'error');
      return;
    }

    const key = questKey(p.QuestStepNumber, p.QuestGroup);
    setProgressContents(key);
    progressFromNpc = !detachedQuest(key);
    runInAction(() => {
      state.listOpen = false;
      state.progressOpen = true;
    });
    playUiSound('window');
  });

  EventBus.on('QuestProgress', packet => {
    const p = new QuestProgressPacket(packet);
    const key = storeProgress(p);
    setProgressContents(key);
    progressFromNpc = !detachedQuest(key);
    runInAction(() => {
      state.mode = 'requestReward';
      state.listOpen = false;
      state.progressOpen = true;
    });
  });

  EventBus.on('QuestState', packet => {
    const p = new QuestStatePacket(packet);
    if(gameVersion.protocol.serverPushesQuestList&&!state.active.includes(questKey(p.QuestNumber,p.QuestGroup)))return;
    storeProgress(p);
  });

  EventBus.on('QuestCompletionResponse', packet => {
    const p = new QuestCompletionResponsePacket(packet);
    const key = questKey(p.QuestNumber, p.QuestGroup);

    runInAction(() => {
      state.busy = false;
    });

    if (p.IsQuestCompleted) {
      // `ReceiveQuestCompleteResult`: Hide of a visible progress window runs its `ProcessClosing`.
      const wasOpen = state.progressOpen;
      removeActive(key);
      if (wasOpen) closeQuestProgress();
      addNotification(
        t('quest.completedNamed', { subject: questSubject(key) }),
        'info'
      );
    } else {
      addNotification(t(MSG_NOT_FULFILLED), 'error');
    }
  });

  EventBus.on('QuestCancelled', packet => {
    const p = new QuestCancelledPacket(packet);
    if (gameVersion.protocol.questNoReply) runInAction(() => { state.busy = false; });
    const key=questKey(p.QuestNumber,p.QuestGroup);
    removeActive(key);
    if(gameVersion.protocol.serverPushesQuestList&&state.progressOpen&&state.currentKey===key)closeQuestProgress();
  });

  EventBus.on('QuestStateList', packet => {
    const p = new QuestStateListPacket(packet);
    const keys = p.getQuests().map(q => questKey(q.Number, q.Group));
    runInAction(() => {
      for(const old of [...state.active])if(!keys.includes(old))removeActive(old);
      state.active = keys;
      for (const key of [...state.progress.keys()]) if (!keys.includes(key)) state.progress.delete(key);
      if (!keys.includes(state.selectedKey)) state.selectedKey = 0;
      if (gameVersion.protocol.serverPushesQuestList) {
        // A fresh list may be sent after a map hand-off or a reward.
        for (const key of keys) if (state.progress.has(key)) scheduleKillRefresh(key);
      }
    });
  });

  // `ReceiveTalk` / `ReceiveQuestState` start with `HideAll`; the talk already
  // sent the close request, so the windows only hide.
  EventBus.on('npcTalkStarted', () => {
    runInAction(() => {
      state.listOpen = false;
      state.progressOpen = false;
      state.busy = false;
    });
  });

  // `UpdateSendMoveInterface`: a walk closes the NPC's list and progress windows.
  EventBus.on('heroWalked', () => {
    closeQuestList();
    closeQuestProgress();
  });

  // OpenMU resends the character information on a bulk stat add or a reset;
  // only a different hero starts from an empty log.
  let heroName: string | null = null;
  let questSocket: WebSocket | undefined;
  EventBus.on('CharacterInformation', () => {
    if (Hero.name !== heroName || (gameVersion.protocol.serverPushesQuestList && questSocket !== Session.gsSocket)) {
      questSocket = Session.gsSocket;
      clearQuestWait();
      rewardShown.clear();
      heroName = Hero.name;
      requestedStates.clear();
      cancelKillRefreshes();
      runInAction(() => {
        state.suggested = 0;
        state.active = [];
        state.progress.clear();
        state.available = [];
        state.listOpen = false;
        state.progressOpen = false;
        state.myQuestOpen = false;
        state.selectedKey = 0;
        state.busy = false;
      });
    }
    requestActiveQuests();
  });
}

function reset(): void {
  clearQuestWait();
  runInAction(() => {
    state.suggested = 0;
    state.listOpen = false;
    state.progressOpen = false;
    state.busy = false;
  });
}

// ---- the offline dev seam ----------------------------------------------------

/** `?quests=<n>`: how many staged quests the offline client pretends to run. */
const DEV_STAGED_MAX = 4;

/** Kills staged per quest: enough, one short, and the last one finished. */
const DEV_STAGED_KILLS: readonly { monster: number; current: number; required: number }[][] = [
  [
    { monster: 3, current: 7, required: 10 },
    { monster: 6, current: 3, required: 5 },
  ],
  [{ monster: 14, current: 15, required: 15 }],
  [{ monster: 2, current: 0, required: 20 }],
  [{ monster: 20, current: 4, required: 8 }],
];

let devStaged = false;

/**
 * Offline only (`?quests=<n>`): fill the log with running quests taken from
 * `QuestProgress.bmd`, so the tracker and the quest window can be looked at
 * without a server. `devQueryNumber` answers null in a production build, so
 * this can never stage anything a player would see.
 */
function stageDevQuests(): void {
  if (devStaged) return;

  const count = devQueryNumber('quests');
  if (count === null || count <= 0 || !questDataReady()) return;
  devStaged = true;

  const named = questProgressKeys().filter(key => {
    const entry = questProgressEntry(key);
    return !!entry && !!questWords(entry.subject);
  });

  named.slice(0, Math.min(count, DEV_STAGED_MAX)).forEach((key, i) => {
    const conditions = (DEV_STAGED_KILLS[i] ?? []).map(kill => ({
      Type: ConditionTypeEnum.MonsterKills as number,
      RequirementId: kill.monster,
      RequiredCount: kill.required,
      CurrentCount: kill.current,
      RequiredItemData: new DataView(new ArrayBuffer(0)),
    }));
    cacheProgress(key, conditions, []);
  });
}

function update(_map: ENUM_WORLD, _dt: number): void {
  // Titles resolve lazily once the tables are in; nothing ticks here.
  stageDevQuests();
}

// ---- 3. the layer ----------------------------------------------------------

export const questLogLayer: QuestLayer = { name: 'questLog', update, reset };
