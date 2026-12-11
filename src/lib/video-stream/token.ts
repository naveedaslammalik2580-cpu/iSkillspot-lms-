import { SignJWT } from "jose";
import { isPrivateVideoFileName } from "./file-name";

export const VIDEO_STREAM_TOKEN_TTL_SECONDS = 60 * 60;

export async function createVideoStreamUrl({
  fileName,
  lessonId,
  studentId,
}: {
  fileName: string;
  lessonId: string;
  studentId: string;
}): Promise<string> {
  if (!isPrivateVideoFileName(fileName)) {
    throw new Error("The lesson video must be a simple MP4 filename.");
  }
  if (!lessonId || !studentId) {
    throw new Error("Lesson and student are required to authorize video playback.");
  }

  const secret = process.env.VIDEO_STREAM_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("VIDEO_STREAM_SECRET must be set and at least 32 characters long.");
  }

  const streamUrlValue = process.env.VIDEO_STREAM_URL;
  if (!streamUrlValue) {
    throw new Error("VIDEO_STREAM_URL must point to the Hostinger stream.php endpoint.");
  }

  let streamUrl: URL;
  try {
    streamUrl = new URL(streamUrlValue);
  } catch {
    throw new Error("VIDEO_STREAM_URL must be an absolute HTTP(S) URL.");
  }
  const allowLocalHttp =
    process.env.NODE_ENV !== "production" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(streamUrl.hostname);
  if (
    (streamUrl.protocol !== "https:" && !(streamUrl.protocol === "http:" && allowLocalHttp)) ||
    streamUrl.username ||
    streamUrl.password ||
    streamUrl.search ||
    streamUrl.hash
  ) {
    throw new Error("VIDEO_STREAM_URL must be HTTPS, except for localhost development.");
  }

  const token = await new SignJWT({ file: fileName, lesson: lessonId })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer("iskillspot-lms")
    .setAudience("iskillspot-video-stream")
    .setSubject(studentId)
    .setIssuedAt()
    .setExpirationTime(`${VIDEO_STREAM_TOKEN_TTL_SECONDS}s`)
    .sign(new TextEncoder().encode(secret));

  streamUrl.searchParams.set("token", token);
  return streamUrl.toString();
}
