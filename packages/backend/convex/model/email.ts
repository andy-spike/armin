function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function emailLayout(input: {
  heading: string;
  body: string;
  actionLabel: string;
  url: string;
}) {
  const url = escapeHtml(input.url);
  return `<!doctype html>
<html><body style="margin:0;padding:24px;background:#eceeed;font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#141414">
<div style="max-width:480px;margin:0 auto;padding:28px;background:#ffffff">
<p style="margin:0;font-weight:700;font-size:15px;color:#4b504d">Armin</p>
<h1 style="font-size:26px;line-height:1.2;margin:16px 0 8px"><span style="background:#ff2e88;padding:2px 8px 4px">${escapeHtml(input.heading)}</span></h1>
<p style="font-size:16px;line-height:1.5">${escapeHtml(input.body)}</p>
<p style="margin:24px 0"><a href="${url}" style="display:inline-block;background:#141414;color:#ffffff;padding:13px 22px;text-decoration:none;font-weight:700">${escapeHtml(input.actionLabel)}</a></p>
<p style="margin:0;font-size:13px;color:#4b504d;word-break:break-all">Or open this link: ${url}</p>
</div></body></html>`;
}
