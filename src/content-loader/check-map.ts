import { PREVIOUS_BUTTON_PREFIX } from "../core/node-questions";
import type { AuthoredQuestion, MapData } from "../core/types";

/**
 * 공장 지도 교차 검사 (Design factory-map 7장).
 * 칸 id 중복(용어·문제 id 포함), 바퀴·사건이 가리키는 칸, 연결 문제 id, "누가" 이름.
 */
export function checkMap(map: MapData, questions: readonly AuthoredQuestion[], seen: Set<string>): string[] {
  const errors: string[] = [];
  const nodeIds = new Set(map.nodes.map((node) => node.id));
  const labels = new Set(map.nodes.map((node) => node.label));
  const questionIds = new Set(questions.map((question) => question.id));
  const givers = new Set(map.givers);
  const prefix = map.previousPrefix ?? PREVIOUS_BUTTON_PREFIX;

  for (const node of map.nodes) {
    const label = `[${node.id}]`;
    if (seen.has(node.id)) errors.push(`${label} id: 중복된 id (용어·문제 id 포함)`);
    seen.add(node.id);
    node.questionIds.filter((id) => !questionIds.has(id)).forEach((id) => errors.push(`${label} questionIds: 없는 문제 '${id}'`));
    for (const need of node.needs) {
      const previous = need.giver.startsWith(prefix) ? need.giver.slice(prefix.length) : null;
      if (previous === null && !givers.has(need.giver)) errors.push(`${label} needs.giver: 표준 이름이 아님 '${need.giver}'`);
      if (previous !== null && !labels.has(previous)) errors.push(`${label} needs.giver: 없는 버튼 '${previous}'`);
    }
  }
  const baseIds = new Set(map.baseIds ?? []);
  for (const lap of map.laps) {
    lap.nodeIds.filter((id) => !nodeIds.has(id)).forEach((id) => errors.push(`[map] laps.${lap.lap}: 없는 칸 '${id}'`));
    lap.nodeIds.filter((id) => baseIds.has(id)).forEach((id) => errors.push(`[map] laps.${lap.lap}: 바탕 칸 '${id}'은 사슬에 넣지 않음`));
  }
  [...baseIds].filter((id) => !nodeIds.has(id)).forEach((id) => errors.push(`[map] baseIds: 없는 칸 '${id}'`));
  (map.groups ?? []).flat().filter((id) => !nodeIds.has(id)).forEach((id) => errors.push(`[map] groups: 없는 칸 '${id}'`));
  for (const incident of map.incidents) {
    const label = `[${incident.id}]`;
    if (seen.has(incident.id)) errors.push(`${label} id: 중복된 id`);
    seen.add(incident.id);
    if (!nodeIds.has(incident.nodeId)) errors.push(`${label} nodeId: 없는 칸 '${incident.nodeId}'`);
    incident.questionIds.filter((id) => !questionIds.has(id)).forEach((id) => errors.push(`${label} questionIds: 없는 문제 '${id}'`));
  }
  return errors;
}
