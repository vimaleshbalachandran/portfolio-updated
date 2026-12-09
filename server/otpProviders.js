export function getOtpProviderStatus() {
  const emailProvider = process.env.RESEND_API_KEY
    ? 'resend'
    : process.env.BREVO_API_KEY
      ? 'brevo'
      : null;

  return {
    emailProvider,
    devConsoleAllowed: process.env.ALLOW_DEV_OTP_CONSOLE === 'true',
  };
}

async function sendViaResend({ to, code }) {
  const from = process.env.OTP_EMAIL_FROM || 'Portfolio Security <onboarding@resend.dev>';
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: 'Portfolio Admin Password Change OTP',
      text: `Your Portfolio Admin Email OTP is: ${code}\n\nThis code expires in 10 minutes. If you did not request this, ignore this email.`,
      html: `<p>Your Portfolio Admin Email OTP is:</p><h2 style="letter-spacing:4px;font-family:monospace;">${code}</h2><p>This code expires in 10 minutes.</p>`,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Resend email delivery failed (${res.status}): ${errText}`);
  }
}

async function sendViaBrevo({ to, code }) {
  const senderEmail = process.env.OTP_EMAIL_FROM || to;
  const senderName = process.env.BREVO_SENDER_NAME || 'Portfolio Security';
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': process.env.BREVO_API_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      sender: { name: senderName, email: senderEmail },
      to: [{ email: to }],
      subject: 'Portfolio Admin Password Change OTP',
      htmlContent: `<p>Your Portfolio Admin Email OTP is:</p><h2 style="letter-spacing:4px;font-family:monospace;">${code}</h2><p>This code expires in 10 minutes.</p>`,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Brevo email delivery failed (${res.status}): ${errText}`);
  }
}

export async function deliverEmailOtp({ emailTarget, emailOtp }) {
  const status = getOtpProviderStatus();

  if (!status.emailProvider && !status.devConsoleAllowed) {
    const err = new Error(
      'Email OTP provider is not configured yet. Add RESEND_API_KEY (or BREVO_API_KEY) to your .env file.'
    );
    err.statusCode = 503;
    throw err;
  }

  let usedDevConsole = false;

  if (status.emailProvider === 'resend') {
    await sendViaResend({ to: emailTarget, code: emailOtp });
  } else if (status.emailProvider === 'brevo') {
    await sendViaBrevo({ to: emailTarget, code: emailOtp });
  } else {
    usedDevConsole = true;
    console.log(`[DEV-OTP][EMAIL -> ${emailTarget}] Code: ${emailOtp}`);
  }

  return {
    emailChannel: status.emailProvider || 'dev-console',
    usedDevConsole,
  };
}
