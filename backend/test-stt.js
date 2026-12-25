import dotenv from "dotenv";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SarvamAIClient, SarvamAIError } from "sarvamai";

dotenv.config({ path: path.join(path.dirname(fileURLToPath(import.meta.url)), ".env") });

const apiKey = process.env.SARVAM_API_KEY;
if (!apiKey) {
  console.error("Missing SARVAM_API_KEY in backend/.env");
  process.exit(1);
}

const audioArg = process.argv[2];
if (!audioArg) {
  console.error("Usage: node test-stt.js <path-to-audio-file>");
  console.error("Example: node test-stt.js ./sample.wav");
  process.exit(1);
}

const audioPath = path.resolve(audioArg);
if (!fs.existsSync(audioPath)) {
  console.error(`Audio file not found: ${audioPath}`);
  process.exit(1);
}

const client = new SarvamAIClient({ apiSubscriptionKey: apiKey });

try {
  // POST https://api.sarvam.ai/speech-to-text (model: saaras:v4, REST max 30s)
  const response = await client.speechToText.transcribe({
    file: fs.createReadStream(audioPath),
    model: "saaras:v4",
    mode: "transcribe",
    language_code: "unknown",
  });

  console.log("Speech-to-Text result:");
  console.log(JSON.stringify(response, null, 2));
} catch (err) {
  if (err instanceof SarvamAIError) {
    console.error(`Sarvam API error (${err.statusCode}):`, err.message);
    if (err.body) console.error(err.body);
  } else {
    console.error(err);
  }
  process.exit(1);
}
