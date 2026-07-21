// 에러 알림 유틸. RESEND_API_KEY가 설정돼 있으면 Resend(https://resend.com)로
// 이메일을 보냄. 설정 안 돼 있으면 그냥 서버 로그에만 남김(앱은 안 죽음).
export async function sendErrorAlert(subject: string, detail: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.ALERT_EMAIL_TO;

  if (!apiKey || !to) {
    console.error("[alert] RESEND_API_KEY/ALERT_EMAIL_TO 미설정 - 콘솔에만 기록:", subject, detail);
    return;
  }

  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "재고관리 알림 <alert@resend.dev>",
        to,
        subject: `[재고관리 오류] ${subject}`,
        text: detail,
      }),
    });
  } catch (e) {
    console.error("[alert] 알림 발송 실패:", e);
  }
}
