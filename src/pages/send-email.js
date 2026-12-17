
export const prerender = false;

const RESEND_URL = "https://api.resend.com/emails";
const TURNSTILE_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

const MAX_PHOTOS = 10;
const MAX_ATTACHMENT_BYTES = 30 * 1024 * 1024;

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function cleanFilename(filename) {
  return String(filename || "wheel-photo.jpg")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(0, 100);
}

function validateAttachments(attachments) {
  if (!Array.isArray(attachments)) {
    throw new Error("Invalid photo attachments.");
  }

  if (attachments.length > MAX_PHOTOS) {
    throw new Error(`You can upload a maximum of ${MAX_PHOTOS} photos.`);
  }

  let totalBytes = 0;

  const cleaned = attachments.map((file) => {
    if (!file || typeof file.content !== "string") {
      throw new Error("A photo attachment is invalid.");
    }

    const content = file.content.replace(/\s/g, "");

    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(content)) {
      throw new Error("A photo has invalid attachment data.");
    }

    const estimatedBytes = Math.floor((content.length * 3) / 4);

    if (estimatedBytes > 5 * 1024 * 1024 + 2) {
      throw new Error("Each photo must be 5 MB or smaller.");
    }

    totalBytes += estimatedBytes;

    return {
      filename: cleanFilename(file.filename),
      content,
    };
  });

  if (totalBytes > MAX_ATTACHMENT_BYTES) {
    throw new Error("The total photo size is too large. Please upload fewer or smaller photos.");
  }

  return cleaned;
}

function generateEmailHTML(data) {
  const name = escapeHtml(data.name);
  const phone = escapeHtml(data.phone);
  const email = escapeHtml(data.email);
  const service = escapeHtml(data.service);
  const carModel = escapeHtml(data.carModel);
  const year = escapeHtml(data.year);
  const address = escapeHtml(data.address);
  const description = escapeHtml(data.description);

  const firstName = String(data.name || "").trim().split(/\s+/)[0] || "there";
  const phoneDigits = String(data.phone || "").replace(/\D/g, "").slice(-10);
  const phoneLink = phoneDigits ? `+1${phoneDigits}` : "";

const smsHref = phoneLink
  ? `sms:${phoneLink}?&body=${encodeURIComponent(
      `Hi ${firstName}, this is Hector from HRZ Wheel regarding your ${data.service} quote request. How can I help you?`
    )}`
  : "";

const mailtoHref = `mailto:${encodeURIComponent(data.email)}?subject=${encodeURIComponent(
  `Your ${data.service} Quote Request - HRZ Wheel`
)}&body=${encodeURIComponent(
  `Hi ${firstName},\n\nThank you for contacting HRZ Wheel. I received your quote request and would be happy to help.\n\nBest regards,\nHector\nHRZ Wheel\n(626) 863-2885`
)}`;

  const mapsLink = data.address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(data.address)}`
    : "";

  const vehicle = [year, carModel].filter(Boolean).join(" ");

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>New Quote Request - HRZ Wheel</title>
</head>
<body style="margin:0;padding:24px;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b;">
  <div style="max-width:620px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;">
    <div style="background:#eab308;padding:32px 24px;text-align:center;">
      <h1 style="margin:0;color:#111827;font-size:30px;font-weight:900;letter-spacing:2px;">
        HRZ WHEEL
      </h1>
      <p style="margin:10px 0 0;color:#292524;font-size:13px;font-weight:bold;letter-spacing:2px;">
        MOBILE WHEEL REPAIR
      </p>
    </div>

    <div style="padding:28px 24px;">
      <h2 style="margin:0 0 8px;color:#92400e;font-size:23px;">
        New Quote Request
      </h2>
      <p style="margin:0 0 24px;color:#71717a;">
        A customer submitted a request through your website.
      </p>

      <div style="background:#eff6ff;border-left:4px solid #2563eb;padding:18px;margin-bottom:22px;border-radius:6px;">
        <p style="margin:0 0 6px;color:#1e40af;font-size:12px;font-weight:bold;text-transform:uppercase;">
          Service Requested
        </p>
        <p style="margin:0;color:#1e3a8a;font-size:20px;font-weight:bold;">
          ${service}
        </p>
      </div>

      <h3 style="color:#92400e;border-bottom:2px solid #eab308;padding-bottom:8px;">
        Customer Details
      </h3>

      <p><strong>Name:</strong> ${name}</p>
      <p><strong>Phone:</strong>
        <a href="tel:${phoneLink}" style="color:#2563eb;">${phone}</a>
      </p>
      <p><strong>Email:</strong>
        <a href="mailto:${email}" style="color:#2563eb;">${email}</a>
      </p>

      ${address ? `
        <p><strong>Service Address:</strong><br>
          <a href="${mapsLink}" style="color:#2563eb;">${address}</a>
        </p>
      ` : ""}

      ${vehicle ? `
        <h3 style="color:#92400e;border-bottom:2px solid #eab308;padding-bottom:8px;">
          Vehicle Information
        </h3>
        <p>${vehicle}</p>
      ` : ""}

      ${description ? `
        <h3 style="color:#92400e;border-bottom:2px solid #eab308;padding-bottom:8px;">
          Customer Message
        </h3>
        <div style="background:#f4f4f5;padding:18px;border-radius:8px;line-height:1.6;">
          ${description.replace(/\n/g, "<br>")}
        </div>
      ` : ""}

     
<div style="margin-top:28px;text-align:center;">

  ${phoneLink ? `
    <a href="tel:${phoneLink}"
       style="display:inline-block;background:#eab308;color:#111827;padding:15px 24px;margin:6px;border-radius:8px;text-decoration:none;font-weight:bold;">
      📞 CALL CUSTOMER
    </a>
  ` : ""}

  ${smsHref ? `
    <a href="${smsHref}"
       style="display:inline-block;background:#2563eb;color:#ffffff;padding:15px 24px;margin:6px;border-radius:8px;text-decoration:none;font-weight:bold;">
      💬 TEXT CUSTOMER
    </a>
  ` : ""}

  <a href="${mailtoHref}"
     style="display:inline-block;background:#16a34a;color:#ffffff;padding:15px 24px;margin:6px;border-radius:8px;text-decoration:none;font-weight:bold;">
    ✉️ REPLY TO CUSTOMER
  </a>

</div>


      <p style="margin-top:28px;color:#71717a;font-size:13px;text-align:center;">
        You can also use Reply in your email to respond directly to ${escapeHtml(firstName)}.
      </p>
    </div>

    <div style="background:#f4f4f5;padding:20px;text-align:center;color:#71717a;font-size:12px;">
      Quote request submitted through HRZwheel.com<br>
      HRZ Wheel | Mobile Wheel Repair
    </div>
  </div>
</body>
</html>`;
}

export async function POST(context) {
  try {
    const env = context.locals?.runtime?.env;

    if (!env) {
      console.error("Cloudflare runtime environment is unavailable.");
      return jsonResponse({ message: "Server configuration error." }, 500);
    }

    const RESEND_API_KEY = env.RESEND_API_KEY;
    const TURNSTILE_SECRET_KEY = env.TURNSTILE_SECRET_KEY;

    if (!RESEND_API_KEY || !TURNSTILE_SECRET_KEY) {
      console.error("Missing RESEND_API_KEY or TURNSTILE_SECRET_KEY.");
      return jsonResponse(
        { message: "Server email or security configuration is missing." },
        500
      );
    }

    const data = await context.request.json();

    const {
      name,
      phone,
      email,
      service,
      carModel,
      year,
      address,
      description,
      turnstileToken,
    } = data;

    // Validate required customer information.
    if (
      !name?.trim() ||
      !phone?.trim() ||
      !email?.trim() ||
      !service?.trim() ||
      !carModel?.trim() ||
      !year?.trim() ||
      !address?.trim() ||
      !description?.trim()
    ) {
      return jsonResponse(
        { message: "Please complete all required fields." },
        400
      );
    }

    if (!isValidEmail(email)) {
      return jsonResponse(
        { message: "Please enter a valid email address." },
        400
      );
    }

    // Verify Cloudflare Turnstile.
    if (!turnstileToken) {
      return jsonResponse(
        { message: "Please complete the security verification." },
        400
      );
    }

    const turnstileBody = new URLSearchParams({
      secret: TURNSTILE_SECRET_KEY,
      response: turnstileToken,
    });

    const clientIP = context.request.headers.get("CF-Connecting-IP");

    if (clientIP) {
      turnstileBody.set("remoteip", clientIP);
    }

    const turnstileResponse = await fetch(TURNSTILE_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: turnstileBody,
    });

    const turnstileResult = await turnstileResponse.json();

    if (!turnstileResponse.ok || !turnstileResult.success) {
      console.error("Turnstile verification failed:", turnstileResult["error-codes"]);

      return jsonResponse(
        { message: "Security verification failed. Please refresh and try again." },
        403
      );
    }

    // Validate photo attachments.
    let attachments;

    try {
      attachments = validateAttachments(data.attachments || []);
    } catch (error) {
      return jsonResponse({ message: error.message }, 400);
    }

    // Send the quote through Resend.
    const emailResponse = await fetch(RESEND_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "HRZ Wheel Quotes <quotes@hrzwheel.com>",
        to: ["hector@hrzwheel.com"],
        reply_to: email.trim(),
        subject: `New Quote Request from ${name.trim()} - ${service.trim()}`,
        html: generateEmailHTML(data),
        attachments,
      }),
    });

    const responseData = await emailResponse.json();

    if (!emailResponse.ok) {
      console.error("Resend API error:", responseData);

      return jsonResponse(
        {
          message: "The email service could not send your request.",
          error: responseData.message || "Email delivery failed.",
        },
        502
      );
    }

    console.log("HRZ Wheel quote email accepted by Resend:", responseData.id);

    return jsonResponse({
      message: "Email sent successfully.",
      id: responseData.id,
    });
  } catch (error) {
    console.error("HRZ Wheel email endpoint error:", error);

    return jsonResponse(
      {
        message: "Unable to process your quote request. Please try again.",
      },
      500
    );
  }
}
