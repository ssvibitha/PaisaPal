import dotenv from "dotenv";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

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

try {
  const form = new FormData();
  form.append(
    "file",
    new Blob([fs.readFileSync(audioPath)]),
    path.basename(audioPath),
  );
  form.append("model", "saaras:v4");
  form.append("mode", "transcribe");
  form.append("language_code", "unknown");

  const response = await fetch("https://api.sarvam.ai/speech-to-text", {
    method: "POST",
    headers: { "api-subscription-key": apiKey },
    body: form,
  });
  const responseText = await response.text();
  if (!response.ok) {
    throw new Error(`Sarvam API error (${response.status}): ${responseText}`);
  }

  console.log("Speech-to-Text result:");
  console.log(JSON.stringify(JSON.parse(responseText), null, 2));
} catch (err) {
  console.error(err);
  process.exit(1);
}
