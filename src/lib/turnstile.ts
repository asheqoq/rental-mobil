export async function verifyTurnstile(token?: string): Promise<boolean> {
  const secret = process.env.RECAPTCHA_SECRET_KEY || process.env.TURNSTILE_SECRET_KEY;

  // Mode dev lokal: jika secret key belum diisi, lewati agar mudah diuji
  if (!secret) return true;
  if (!token) return false;

  try {
    const res = await fetch("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        secret,
        response: token,
      }),
    });
    const data = await res.json();
    return Boolean(data.success);
  } catch {
    return false;
  }
}
