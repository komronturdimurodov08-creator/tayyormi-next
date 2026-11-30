// Ovozni sinash: node scripts/test-voice.mjs <voice_id> ["matn"]  ->  data/voice-test.mp3
// Turli ovozlarni o'zbekcha matnda solishtirish uchun (har sinov bir necha yuz belgi sarflaydi).
import { writeFileSync } from "node:fs";

process.loadEnvFile?.(".env");
const [
  voiceId,
  text = "Assalomu alaykum. Bojxona kodeksining yigirma ikkinchi moddasiga ko'ra, shartli chiqarib yuborilgan tovarlardan faqat belgilangan maqsadda foydalanish mumkin.",
] = process.argv.slice(2);

if (!voiceId) {
  console.error('Ishlatish: node scripts/test-voice.mjs <voice_id> ["matn"]');
  process.exit(1);
}

const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_96`, {
  method: "POST",
  headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY, "content-type": "application/json" },
  body: JSON.stringify({
    text,
    model_id: process.env.ELEVENLABS_MODEL || "eleven_v3",
    language_code: "uz",
    voice_settings: { stability: 0.5 },
  }),
});
if (!res.ok) {
  console.error(res.status, await res.text());
  process.exit(1);
}
writeFileSync("data/voice-test.mp3", Buffer.from(await res.arrayBuffer()));
console.log("Tayyor: data/voice-test.mp3");
