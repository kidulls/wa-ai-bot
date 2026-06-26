require('dotenv').config();
const express = require('express');
const axios = require('axios');
const OpenAI = require('openai');

const app = express();
app.use(express.json());

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const WHATSAPP_URL = `https://graph.facebook.com/v20.0/${process.env.PHONE_NUMBER_ID}/messages`;

// VERIFIKASI META
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  if (mode === 'subscribe' && token === process.env.VERIFY_TOKEN) {
    res.status(200).send(challenge);
  } else {
    res.sendStatus(403);
  }
});

// TERIMA PESAN
app.post('/webhook', async (req, res) => {
  const entry = req.body.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
  if (entry && entry.type === 'text') {
    const from = entry.from;
    const userMsg = entry.text.body;
    const aiReply = await getAIReply(userMsg);
    await sendWhatsAppMessage(from, aiReply);
  }
  res.sendStatus(200);
});

async function getAIReply(userMsg) {
  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: "Kamu adalah CS toko. Jawab ramah, singkat, bahasa Indonesia." },
      { role: "user", content: userMsg }
    ],
  });
  return completion.choices[0].message.content;
}

async function sendWhatsAppMessage(to, text) {
  await axios.post(WHATSAPP_URL, {
    messaging_product: "whatsapp",
    to: to,
    text: { body: text }
  }, {
    headers: { 'Authorization': `Bearer ${process.env.WHATSAPP_TOKEN}` }
  });
}

app.listen(process.env.PORT || 3000, () => console.log('Server jalan'));