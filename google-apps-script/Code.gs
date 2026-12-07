/** Chadwick contact delivery. Deploy as a Web app: Execute as Me, access Anyone. */
const CONTACT_CONFIG = Object.freeze({
  recipient: 'rozelramos17@gmail.com', // Testing inbox. Change here for production.
  brand: 'Chadwick Tours & Charters Inc.',
  website: 'https://chadwicktours.com',
  services: {
    'niagara-falls-tour': 'Niagara Falls Tour',
    'wine-tasting': 'Wine Tasting',
    'private-charter': 'Private Charter',
    'corporate-event': 'Corporate Event',
    'special-event': 'Special Event',
    'shuttle-service': 'Shuttle Service',
    'other': 'Other / General Inquiry'
  }
});

function doGet() {
  return jsonResponse_({ ok: true, service: 'Chadwick contact delivery' });
}

function doPost(e) {
  let lock;
  try {
    if (!e || !e.postData || e.postData.length > 40000) throw new Error('Invalid request.');
    const p = e.parameter || {};
    // Never report a rejected bot submission as delivered.
    if (p._gotcha) throw new Error('Invalid request.');
    const inquiry = validateInquiry_(p);
    lock = LockService.getScriptLock();
    if (!lock.tryLock(5000)) throw new Error('Please try again shortly.');
    const cache = CacheService.getScriptCache();
    const fingerprint = digest_([inquiry.name, inquiry.email, inquiry.phone, inquiry.service,
      inquiry.message, inquiry.termsVersion, inquiry.privacyVersion].join('\n'));
    const receiptKey = 'receipt:' + inquiry.requestId;
    const savedReceipt = cache.get(receiptKey);
    const receipt = savedReceipt ? (savedReceipt.charAt(0) === '{' ? JSON.parse(savedReceipt) :
      { fingerprint: savedReceipt, confirmationSent: false }) : null;
    if (receipt && receipt.fingerprint !== fingerprint) throw new Error('Invalid request reference.');
    if (receipt && receipt.confirmationSent)
      return jsonResponse_({ ok: true, reference: inquiry.reference, confirmationSent: true });
    const rateKey = 'sender:' + digest_(inquiry.email.toLowerCase());
    if (!receipt && cache.get(rateKey)) throw new Error('Please wait a minute before sending another inquiry.');
    if (!receipt && MailApp.getRemainingDailyQuota() < 2) throw new Error('Delivery is temporarily unavailable.');
    if (!receipt) {
      MailApp.sendEmail({
      to: CONTACT_CONFIG.recipient,
      name: 'Chadwick Website Inquiries',
      replyTo: inquiry.email,
      subject: '[Chadwick Inquiry] ' + inquiry.serviceLabel + ' | ' + inquiry.name,
      body: plainEmail_(inquiry),
      htmlBody: renderEmail_(inquiry)
      });
      // Record owner acceptance before trying the client, so retries do not notify the owner twice.
      cache.put(receiptKey, JSON.stringify({ fingerprint: fingerprint, confirmationSent: false }), 21600);
      cache.put(rateKey, '1', 60);
    }
    let confirmationSent = false;
    try {
      if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Mail quota unavailable.');
      sendClientConfirmation_(inquiry);
      confirmationSent = true;
      cache.put(receiptKey, JSON.stringify({ fingerprint: fingerprint, confirmationSent: true }), 21600);
    } catch (_) {
      // Owner already received the inquiry. Do not turn a receipt failure into a failed submission.
      console.warn('Client confirmation was not accepted; owner notification was accepted.');
    }
    return jsonResponse_({ ok: true, reference: inquiry.reference, confirmationSent: confirmationSent });
  } catch (error) {
    // No names, addresses, or messages are written to execution logs.
    return jsonResponse_({ ok: false, error: error.message || 'Delivery unavailable.' });
  } finally {
    if (lock && lock.hasLock()) lock.releaseLock();
  }
}

function validateInquiry_(p) {
  function text(key, max) {
    const value = String(p[key] || '').trim();
    if (!value || value.length > max) throw new Error('Invalid ' + key + '.');
    return value;
  }
  const name = text('name', 120);
  const email = text('email', 254);
  const phone = text('phone', 25);
  const service = text('service', 50);
  const message = text('message', 5000);
  const requestId = text('request_id', 80);
  if (/[\r\n\x00-\x1f\x7f]/.test(name) || !/^[^\s@<>;,]+@[^\s@<>;,]+\.[^\s@<>;,]+$/.test(email))
    throw new Error('Invalid contact details.');
  if (!/^[+\d\s().-]{7,25}$/.test(phone) || phone.replace(/\D/g, '').length < 7)
    throw new Error('Invalid phone.');
  if (!Object.prototype.hasOwnProperty.call(CONTACT_CONFIG.services, service))
    throw new Error('Invalid service.');
  if (!/^[a-f0-9-]{36}$/i.test(requestId)) throw new Error('Invalid request reference.');
  if (p.termsAccepted !== 'yes' || p.privacy_acknowledged !== 'yes')
    throw new Error('Consent is required.');
  return {
    name: name, email: email, phone: phone, service: service,
    serviceLabel: CONTACT_CONFIG.services[service], message: message,
    requestId: requestId, reference: 'CT-' + requestId.slice(0, 8).toUpperCase(),
    termsVersion: text('terms_version', 80), privacyVersion: text('privacy_version', 80),
    received: Utilities.formatDate(new Date(), 'America/Toronto', "MMM d, yyyy 'at' h:mm a z")
  };
}

function digest_(text) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text));
}

function jsonResponse_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function escapeHtml_(value) {
  return String(value).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function plainEmail_(q) {
  return [CONTACT_CONFIG.brand, 'NEW WEBSITE INQUIRY', q.reference, q.received,
    'Service: ' + q.serviceLabel, 'Name: ' + q.name, 'Email: ' + q.email,
    'Phone: ' + q.phone, '', 'MESSAGE', q.message, '',
    'Reply to this email to contact the guest. This is an inquiry, not a confirmed booking.',
    'Terms accepted: Yes (' + q.termsVersion + ')',
    'Privacy acknowledged / inquiry response consent: Yes (' + q.privacyVersion + ')'].join('\n');
}

function sendClientConfirmation_(q) {
  MailApp.sendEmail({
    to: q.email,
    name: 'Chadwick Tours & Charters',
    replyTo: CONTACT_CONFIG.recipient,
    subject: 'We received your inquiry | Chadwick Tours & Charters | ' + q.reference,
    body: [
      'Hi ' + q.name + ',', '',
      'Thank you for contacting Chadwick Tours & Charters. We have received your ' + q.serviceLabel + ' inquiry.',
      'Our team will review your request and follow up using the contact details you provided.', '',
      'Inquiry reference: ' + q.reference, 'Service: ' + q.serviceLabel, 'Received: ' + q.received, '',
      'Have something to add? Reply to this email or call 647-886-4503.',
      'This email acknowledges your inquiry. Your booking, availability and pricing are subject to confirmation.', '',
      CONTACT_CONFIG.brand, 'Ontario & Quebec, Canada', CONTACT_CONFIG.website
    ].join('\n'),
    htmlBody: renderClientEmail_(q)
  });
}

function renderClientEmail_(q) {
  const h = escapeHtml_;
  const reply = 'mailto:' + CONTACT_CONFIG.recipient + '?subject=' + encodeURIComponent('Re: My Chadwick inquiry ' + q.reference);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>We received your inquiry</title></head>
<body style="margin:0;padding:0;background:#f1f0ed;font-family:Arial,Helvetica,sans-serif;color:#000a1b">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">Thank you for contacting Chadwick. Your ${h(q.serviceLabel)} inquiry has been received.</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background:#ffffff;border:1px solid #e7e6e6">
<tr><td style="background:#000a1b;padding:32px 28px;border-top:5px solid #fcaf3b">
<p style="margin:0 0 6px;color:#fcaf3b;font-size:12px;font-weight:bold;letter-spacing:3px">BEYOND THE DESTINATION</p>
<p style="margin:0;color:#ffffff;font-size:26px;font-weight:bold;line-height:32px">CHADWICK</p>
<p style="margin:4px 0 0;color:#d4d3d0;font-size:13px;letter-spacing:2px">TOURS &amp; CHARTERS INC.</p></td></tr>
<tr><td style="padding:28px">
<p style="margin:0 0 12px;font-size:11px;letter-spacing:2px;color:#60646b;font-weight:bold">INQUIRY RECEIVED</p>
<h1 style="margin:0 0 20px;font-size:28px;line-height:35px">Thank you for reaching out.</h1>
<p style="margin:0 0 12px;font-size:16px;line-height:26px">Hi ${h(q.name)},</p>
<p style="margin:0 0 12px;font-size:15px;line-height:25px;color:#60646b">Your next journey starts here. We have received your inquiry about <strong style="color:#000a1b">${h(q.serviceLabel)}</strong>.</p>
<p style="margin:0 0 24px;font-size:15px;line-height:25px;color:#60646b">Our team will review your request and follow up using the contact details you provided.</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td style="padding:20px;background:#f8f7f4;border-left:3px solid #fcaf3b">
<p style="margin:0 0 10px;font-size:11px;letter-spacing:1.5px;color:#60646b">YOUR INQUIRY DETAILS</p>
<p style="margin:0 0 8px;font-size:16px;font-weight:bold">${h(q.serviceLabel)}</p>
<p style="margin:0;font-size:13px;line-height:23px;color:#60646b">Reference: <strong>${h(q.reference)}</strong><br>Received: ${h(q.received)}</p></td></tr></table>
<h2 style="margin:24px 0 10px;font-size:18px">Have something to add?</h2>
<p style="margin:0 0 18px;font-size:15px;line-height:25px;color:#60646b">Reply with any extra travel details, such as your preferred dates, pickup location or group size.</p>
<table role="presentation" cellspacing="0" cellpadding="0"><tr><td bgcolor="#fcaf3b" style="border-radius:4px;mso-padding-alt:14px 24px"><a href="${h(reply)}" style="display:inline-block;padding:14px 24px;color:#000a1b;font-size:15px;font-weight:bold;text-decoration:none">Reply to our team &rarr;</a></td></tr></table>
<p style="margin:20px 0 0;font-size:12px;line-height:20px;color:#60646b">This email acknowledges your inquiry. Your booking, availability and pricing are subject to confirmation.</p>
</td></tr>
<tr><td style="padding:20px 28px;background:#f8f7f4;border-top:1px solid #e7e6e6"><p style="margin:0;font-size:12px;line-height:22px;color:#60646b">Chadwick Tours &amp; Charters Inc.<br>Ontario &amp; Quebec, Canada<br><a href="${CONTACT_CONFIG.website}" style="color:#000a1b">chadwicktours.com</a> &middot; <a href="tel:+16478864503" style="color:#000a1b">647-886-4503</a></p></td></tr>
</table><p style="max-width:560px;margin:16px 0 0;font-size:11px;line-height:18px;color:#60646b">You received this confirmation because this email address was entered on the Chadwick contact form. If you did not submit an inquiry, you can disregard this email.</p>
</td></tr></table></body></html>`;
}

/** Table layout and inline styles work in Gmail, Outlook and mobile email clients. */
function renderEmail_(q) {
  const h = escapeHtml_;
  const reply = 'mailto:' + q.email + '?subject=' + encodeURIComponent('Re: Your ' + q.serviceLabel + ' inquiry | Chadwick');
  const phoneLink = 'tel:' + q.phone.replace(/[^+\d]/g, '');
  function row(label, value) {
    return '<tr><td style="padding:12px 0;border-bottom:1px solid #e7e6e6">' +
      '<div style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#60646b;margin-bottom:5px">' + label + '</div>' +
      '<div style="font-size:16px;line-height:24px;color:#000a1b;overflow-wrap:anywhere">' + value + '</div></td></tr>';
  }
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>New Chadwick inquiry</title></head>
<body style="margin:0;padding:0;background:#f1f0ed;font-family:Arial,Helvetica,sans-serif;color:#000a1b">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">New ${h(q.serviceLabel)} inquiry from ${h(q.name)}. Review the details and reply to your guest.</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f1f0ed"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background:#ffffff;border:1px solid #e7e6e6">
<tr><td style="background:#000a1b;padding:32px 28px;border-top:5px solid #fcaf3b">
<p style="margin:0 0 6px;color:#fcaf3b;font-size:12px;font-weight:bold;letter-spacing:3px">BEYOND THE DESTINATION</p>
<p style="margin:0;color:#ffffff;font-size:26px;font-weight:bold;line-height:32px">CHADWICK</p>
<p style="margin:4px 0 0;color:#d4d3d0;font-size:13px;letter-spacing:2px">TOURS &amp; CHARTERS INC.</p></td></tr>
<tr><td style="padding:28px 28px 12px">
<p style="margin:0 0 10px;font-size:11px;letter-spacing:2px;color:#60646b;font-weight:bold">NEW WEBSITE INQUIRY</p>
<h1 style="margin:0 0 12px;font-size:28px;line-height:34px">A new journey starts here.</h1>
<p style="margin:0 0 18px;font-size:15px;line-height:24px;color:#60646b">${h(q.name)} is interested in <strong style="color:#000a1b">${h(q.serviceLabel)}</strong>. Review their plans and get in touch to discuss the next steps.</p>
<span style="display:inline-block;background:#fff2dc;color:#694000;padding:8px 12px;font-size:13px;font-weight:bold;border-radius:4px">${h(q.serviceLabel)}</span>
<p style="margin:16px 0 0;color:#60646b;font-size:12px;line-height:20px">${h(q.reference)} &nbsp; / &nbsp; ${h(q.received)}</p></td></tr>
<tr><td style="padding:8px 28px 24px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0">
${row('Guest name', h(q.name))}
${row('Email address', '<a href="mailto:' + h(q.email) + '" style="color:#000a1b;text-decoration:underline">' + h(q.email) + '</a>')}
${row('Phone number', '<a href="' + h(phoneLink) + '" style="color:#000a1b;text-decoration:underline">' + h(q.phone) + '</a>')}
</table></td></tr>
<tr><td style="padding:0 28px 24px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td style="background:#f8f7f4;border-left:3px solid #fcaf3b;padding:20px">
<h2 style="margin:0 0 12px;font-size:16px">Their travel plans</h2>
<div style="font-size:15px;line-height:25px;overflow-wrap:anywhere;word-break:break-word">${h(q.message).replace(/\r\n|\r|\n/g, '<br>')}</div>
</td></tr></table></td></tr>
<tr><td style="padding:0 28px 28px">
<table role="presentation" cellspacing="0" cellpadding="0"><tr><td bgcolor="#fcaf3b" style="border-radius:4px;mso-padding-alt:14px 24px"><a href="${h(reply)}" style="display:inline-block;padding:14px 24px;color:#000a1b;font-size:15px;font-weight:bold;text-decoration:none">Reply to ${h(q.name)} &rarr;</a></td></tr></table>
<p style="margin:14px 0 0;color:#60646b;font-size:12px;line-height:20px">You can also use your email app's Reply button to contact the guest directly. This inquiry does not confirm a booking.</p></td></tr>
<tr><td style="padding:20px 28px;background:#f8f7f4;border-top:1px solid #e7e6e6">
<p style="margin:0 0 8px;font-size:12px;line-height:20px;color:#60646b">Terms accepted: Yes &middot; ${h(q.termsVersion)}<br>Privacy acknowledged and inquiry response consent: Yes &middot; ${h(q.privacyVersion)}</p>
<p style="margin:0;font-size:12px;line-height:20px;color:#60646b">Chadwick Tours &amp; Charters Inc. &middot; Ontario &amp; Quebec, Canada<br><a href="${CONTACT_CONFIG.website}" style="color:#000a1b">chadwicktours.com</a> &middot; 647-886-4503</p>
</td></tr></table>
<p style="max-width:560px;margin:16px 0 0;font-size:11px;line-height:18px;color:#60646b">Sent from the Chadwick website contact form. Guest details are provided for responding to this inquiry.</p>
</td></tr></table></body></html>`;
}

/** Run manually to authorize MailApp and send one clearly marked sample to the testing inbox. */
function sendTestEmail() {
  const q = validateInquiry_({
    name: 'Sample Guest', email: CONTACT_CONFIG.recipient, phone: '+1 647 555 0123',
    service: 'niagara-falls-tour',
    message: 'TEST INQUIRY ONLY — not a real booking.\n\nWe are planning a Niagara Falls day trip for 8 guests. Could you share pickup options from Toronto, vehicle availability and a quote?\n\nPreferred date: to be confirmed.',
    request_id: Utilities.getUuid(), termsAccepted: 'yes', privacy_acknowledged: 'yes',
    terms_version: 'test-preview', privacy_version: 'test-preview'
  });
  MailApp.sendEmail({ to: CONTACT_CONFIG.recipient, name: 'Chadwick Website Inquiries',
    replyTo: q.email, subject: '[TEST ONLY] Chadwick contact email design',
    body: plainEmail_(q), htmlBody: renderEmail_(q) });
}

/** Sends a client receipt preview only to the configured testing inbox. */
function sendTestClientEmail() {
  sendClientConfirmation_(validateInquiry_({
    name: 'Sample Guest', email: CONTACT_CONFIG.recipient, phone: '+1 647 555 0123',
    service: 'niagara-falls-tour', message: 'TEST ONLY: client confirmation preview.',
    request_id: Utilities.getUuid(), termsAccepted: 'yes', privacy_acknowledged: 'yes',
    terms_version: 'test-preview', privacy_version: 'test-preview'
  }));
}
