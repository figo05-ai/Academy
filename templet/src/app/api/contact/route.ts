import { NextResponse, after } from "next/server";

const FORMSUBMIT_ENDPOINT =
  "https://formsubmit.co/ajax/info@landscape-tech-office.com";
const SITE_ORIGIN = "https://landscape-tech-office.com";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface ContactPayload {
  name?: string;
  email?: string;
  phone?: string;
  subject?: string;
  message?: string;
  honey?: string;
}

function clean(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

async function forwardToFormSubmit(payload: {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    const response = await fetch(FORMSUBMIT_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Origin: SITE_ORIGIN,
        Referer: `${SITE_ORIGIN}/contact`,
        "User-Agent":
          "Mozilla/5.0 (compatible; AcademyContactForm/1.0; +https://landscape-tech-office.com)",
      },
      body: JSON.stringify({
        ...payload,
        _subject: `رسالة جديدة من موقع الأكاديمية: ${payload.subject}`,
        _template: "table",
        _captcha: "false",
        _replyto: payload.email,
      }),
      signal: controller.signal,
      cache: "no-store",
    });

    if (!response.ok) {
      console.error(`FormSubmit contact forward failed with HTTP ${response.status}`);
    }
  } catch (error) {
    console.error(
      "FormSubmit contact forward failed:",
      error instanceof Error ? error.name : "unknown error"
    );
  } finally {
    clearTimeout(timeout);
  }
}

export async function POST(request: Request) {
  let body: ContactPayload;

  try {
    body = (await request.json()) as ContactPayload;
  } catch {
    return NextResponse.json(
      { success: false, message: "بيانات الرسالة غير صالحة." },
      { status: 400 }
    );
  }

  if (clean(body.honey, 100) !== "") {
    return NextResponse.json({ success: true }, { status: 202 });
  }

  const name = clean(body.name, 120);
  const email = clean(body.email, 200);
  const phone = clean(body.phone, 50);
  const subject = clean(body.subject, 200);
  const message = clean(body.message, 5000);

  if (!name || !subject || !message || name.length < 2) {
    return NextResponse.json(
      { success: false, message: "يرجى إكمال البيانات المطلوبة." },
      { status: 422 }
    );
  }

  if (!EMAIL_PATTERN.test(email)) {
    return NextResponse.json(
      { success: false, message: "يرجى إدخال بريد إلكتروني صحيح." },
      { status: 422 }
    );
  }

  after(async () => {
    await forwardToFormSubmit({ name, email, phone, subject, message });
  });

  return NextResponse.json({ success: true }, { status: 202 });
}
