// Added by Mohamed Hesham: GEN-09, GEN-10
/** What the report service needs from content that lives outside the blog module. */
export interface ModerationTarget {
  /** 404 unless a user can currently see the item. */
  assertReportable(id: string): Promise<void>;
  /** The item for the admin, hidden or not; null when it no longer exists. */
  describe(id: string): Promise<Record<string, unknown> | null>;
  /** Returns the author's id. */
  setHidden(id: string): Promise<string>;
  /** Returns the author's id. */
  remove(id: string): Promise<string>;
}
