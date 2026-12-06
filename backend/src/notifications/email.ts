import { env } from '../config/env.js';
import type { CreateEnquiryInput } from '../db/store.js';

interface NotificationPayload {
  referenceNumber: string;
  duplicateDetected: boolean;
  enquiry: CreateEnquiryInput;
}

async function sendResendEmail(to: string, subject: string, text: string): Promise<void> {
  if (!env.RESEND_API_KEY) return;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: [to],
      subject,
      text,
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Resend API error (${res.status}): ${body}`);
  }
}

export async function sendEnquiryNotifications(payload: NotificationPayload): Promise<void> {
  const { referenceNumber, duplicateDetected, enquiry } = payload;

  if (!env.RESEND_API_KEY) {
    console.log(`[Enquiry ${referenceNumber}] ${enquiry.name} <${enquiry.email}> (${enquiry.formType}) — email skipped (RESEND_API_KEY not set)`);
    return;
  }

  const tasks: Array<Promise<void>> = [];

  if (env.NOTIFY_EMAIL) {
    const teamText = [
      `New ${enquiry.formType} enquiry received on Scalifts`,
      `Reference: ${referenceNumber}`,
      duplicateDetected ? 'Note: Possible duplicate (same email within 24h)' : '',
      '',
      `Name: ${enquiry.name}`,
      `Email: ${enquiry.email}`,
      enquiry.company ? `Company: ${enquiry.company}` : '',
      enquiry.phone ? `Phone: ${enquiry.phone}` : '',
      enquiry.website ? `Website: ${enquiry.website}` : '',
      enquiry.interest ? `Interest: ${enquiry.interest}` : '',
      enquiry.needs.length ? `Needs: ${enquiry.needs.join(', ')}` : '',
      enquiry.businessType ? `Business type: ${enquiry.businessType}` : '',
      enquiry.engagement ? `Engagement: ${enquiry.engagement}` : '',
      enquiry.market ? `Market: ${enquiry.market}` : '',
      enquiry.timeline ? `Timeline: ${enquiry.timeline}` : '',
      `Source page: ${enquiry.sourcePage}`,
      '',
      'Requirements:',
      enquiry.requirements,
    ]
      .filter(Boolean)
      .join('\n');

    tasks.push(
      sendResendEmail(
        env.NOTIFY_EMAIL,
        `[Scalifts] New Enquiry ${referenceNumber} — ${enquiry.name}`,
        teamText
      )
    );
  }

  const customerText = [
    `Hello ${enquiry.name},`,
    '',
    'Thank you for reaching out to Scalifts. We have received your enquiry and our team will review your requirements shortly.',
    '',
    `Reference number: ${referenceNumber}`,
    '',
    'Warm regards,',
    'Scalifts Team',
  ].join('\n');

  tasks.push(
    sendResendEmail(
      enquiry.email,
      `We received your Scalifts enquiry (${referenceNumber})`,
      customerText
    )
  );

  const results = await Promise.allSettled(tasks);
  for (const r of results) {
    if (r.status === 'rejected') {
      console.error(`[Enquiry ${referenceNumber}] Email notification failed:`, r.reason);
    }
  }
}
