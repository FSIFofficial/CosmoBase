// GA4 に「成果」にあたる操作を記録する（計測タグは app/layout.tsx）。入力内容や診断の回答は送らない。
// Discord への参加は GA4 側の設定で discord_join として記録しているので、ここには書かない。
type TrackedEvent =
  | "contact_submit" // お問い合わせの送信
  | "member_contact_submit" // 参加者向けお問い合わせの送信
  | "partner_apply" // パートナー申込の送信
  | "mmx_comment_submit" // MMX 応援コメントの送信
  | "space_type_complete" // 宇宙タイプ診断に最後まで回答

export function trackEvent(name: TrackedEvent) {
  const w = window as unknown as { gtag?: (...args: unknown[]) => void }
  w.gtag?.("event", name)
}
