/** 판이 끝난 순간 결과 창 전에 크게 알리는 시간 (Design round-feedback 2장) */
export const END_BEAT_MS = 1000;

/** 끝 한 박자 — "🎉 S3 불출 클리어!"를 1초 보여 준 뒤 결과 창으로 */
export class EndBeat {
  text: string | null = null;
  private until = 0;

  get active(): boolean {
    return this.text !== null;
  }

  start(text: string, now: number): void {
    this.text = text;
    this.until = now + END_BEAT_MS;
  }

  done(now: number): boolean {
    return this.active && now >= this.until;
  }

  clear(): void {
    this.text = null;
  }
}
