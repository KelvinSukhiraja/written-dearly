const escape = (v: string) =>
  v.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
/** A kind request not to forward a private invitation, used in every message that carries one. */
export const PRIVATE_NOTE =
  "This invitation was made especially for you, our dear guest, and it will open only on your own devices. We would be so grateful if you kept it just for yourself and did not forward it. Thank you, with all our love.";

export function invitationEmail({
  name,
  couple,
  date,
  url,
  privateLink = false,
  qrPass = true,
}: {
  name: string;
  couple: string;
  date: string;
  url: string;
  /** The link opens only on the guest's own devices. */
  privateLink?: boolean;
  /** The couple uses QR check-in, so a reception pass waits inside. */
  qrPass?: boolean;
}) {
  const keep = privateLink ? PRIVATE_NOTE : "This link is just for your party. Please keep it private.";
  const subject = `You’re invited · ${couple}`;
  const text = `Dear ${name},\n\nTogether with our families, we would love you to join us as we celebrate our wedding.\n\n${couple}\n${date}\n\nOpen your personal invitation and RSVP: ${url}\n\n${qrPass ? "Your reception pass is inside. " : ""}${keep}\n\nWith love,\n${couple}`;
  const html = `<!doctype html><html><body style="margin:0;background:#eae6db;color:#2a1a19;font-family:Georgia,serif"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:36px 16px"><table role="presentation" width="560" style="width:100%;max-width:560px;background:#fffdf9;border:1px solid #d9d1c4"><tr><td style="padding:48px 28px;text-align:center"><p style="font:bold 15px Arial Narrow,Arial;letter-spacing:3px;text-transform:uppercase;color:#4b1b1a">Written Dearly</p><p style="font-size:20px;margin-top:42px">Dear ${escape(name)},</p><p style="font-size:15px;line-height:1.9">Together with our families, we would love you to join us as we celebrate our wedding.</p><h1 style="font-size:40px;font-weight:normal;line-height:1.2;color:#4b1b1a">${escape(couple)}</h1><p style="font:12px Arial;letter-spacing:2px">${escape(date)}</p><p style="margin:38px 0"><a href="${escape(url)}" style="display:inline-block;background:#4b1b1a;color:#fffdf9;padding:18px 26px;text-decoration:none;font:13px Arial;border-radius:30px">Open your invitation →</a></p><p style="font-size:14px;line-height:1.8">${qrPass ? "Your personal invitation, RSVP and reception pass are waiting inside." : "Your personal invitation and RSVP are waiting inside."}</p><p style="font:11px Arial;line-height:1.8;color:#655255;margin-top:36px">${escape(keep)}</p><p style="font-size:16px;font-style:italic;margin-top:32px">With love, ${escape(couple)}</p></td></tr></table></td></tr></table></body></html>`;
  return { subject, text, html };
}
