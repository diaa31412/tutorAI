const axios = require('axios');

const API_VERSION = process.env.WHATSAPP_API_VERSION || 'v20.0';
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
const TEMPLATE_NAME = process.env.WHATSAPP_TEMPLATE_NAME;

/**
 * Sends the activation code via WhatsApp using Meta's Cloud API directly.
 * IMPORTANT: this requires a pre-approved "authentication" template
 * (Meta requires OTP messages to use an approved template, not free-form text).
 * Register the template in Meta Business Manager > WhatsApp Manager > Message Templates
 * with category = Authentication.
 */
async function sendActivationCode(phoneNumber, code) {
  const url = `https://graph.facebook.com/${API_VERSION}/${PHONE_NUMBER_ID}/messages`;

  const payload = {
    messaging_product: 'whatsapp',
    to: phoneNumber, // E.164 format, e.g. 9639XXXXXXXX
    type: 'template',
    template: {
      name: TEMPLATE_NAME,
      language: { code: 'ar' },
      components: [
        {
          type: 'body',
          parameters: [{ type: 'text', text: code }],
        },
        {
          // Meta requires the OTP also be in the button's URL/copy-code param
          // for authentication templates with a "copy code" button
          type: 'button',
          sub_type: 'url',
          index: '0',
          parameters: [{ type: 'text', text: code }],
        },
      ],
    },
  };

  try {
    await axios.post(url, payload, {
      headers: {
        Authorization: `Bearer ${ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
    });
    return { success: true };
  } catch (err) {
    // Common failure: recipient's number falls outside Meta's currently
    // supported country list — surface this clearly instead of a generic 500.
    const metaError = err.response && err.response.data && err.response.data.error;
    return {
      success: false,
      error: metaError ? metaError.message : err.message,
    };
  }
}

module.exports = { sendActivationCode };
