const STAGE_IN_LABEL = /^(S\d)\b/;

/** 칸 이름 → 실습장 단계 주소 ("S3 불출" → "lab/index.html#S3"). 실습장이 없거나 S 번호가 없으면 null (Design simulator-link 4장) */
export function labStepUrl(lab: string | undefined, label: string): string | null {
  const stage = label.match(STAGE_IN_LABEL)?.[1];
  return lab && stage ? `${lab}#${stage}` : null;
}
