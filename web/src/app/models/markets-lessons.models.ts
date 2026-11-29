export interface MarketsLessonDto {
  id: number;
  topic: string;
  question: string;
  summary: string;
  takeaways: string[];
  /** Names a full review page, for example "individual-deep-dive". */
  reportKey: string | null;
  lessonDate: string;
  updatedAt: string;
}

export interface MarketsLessonWriteRequest {
  topic: string;
  question: string;
  summary: string;
  takeaways: string[];
  lessonDate: string | null;
}
