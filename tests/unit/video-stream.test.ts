import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { jwtVerify } from "jose";
import { createVideoStreamUrl, VIDEO_STREAM_TOKEN_TTL_SECONDS } from "@/lib/video-stream/token";

const originalEnv = {
  secret: process.env.VIDEO_STREAM_SECRET,
  url: process.env.VIDEO_STREAM_URL,
};

afterEach(() => {
  if (originalEnv.secret === undefined) delete process.env.VIDEO_STREAM_SECRET;
  else process.env.VIDEO_STREAM_SECRET = originalEnv.secret;
  if (originalEnv.url === undefined) delete process.env.VIDEO_STREAM_URL;
  else process.env.VIDEO_STREAM_URL = originalEnv.url;
});

describe("private video stream authorization", () => {
  it("creates an expiring signed URL for the authorized lesson file", async () => {
    const secret = "a".repeat(48);
    process.env.VIDEO_STREAM_SECRET = secret;
    process.env.VIDEO_STREAM_URL = "https://media.example.com/stream.php";

    const url = new URL(
      await createVideoStreamUrl({
        fileName: "lesson-01.mp4",
        lessonId: "lesson-123",
        studentId: "student-456",
      })
    );
    const token = url.searchParams.get("token");
    assert.ok(token);
    assert.equal(url.pathname, "/stream.php");

    const { payload, protectedHeader } = await jwtVerify(token, new TextEncoder().encode(secret), {
      algorithms: ["HS256"],
      issuer: "iskillspot-lms",
      audience: "iskillspot-video-stream",
    });
    assert.equal(protectedHeader.typ, "JWT");
    assert.equal(payload.file, "lesson-01.mp4");
    assert.equal(payload.lesson, "lesson-123");
    assert.equal(payload.sub, "student-456");
    assert.equal(Number(payload.exp) - Number(payload.iat), VIDEO_STREAM_TOKEN_TTL_SECONDS);
  });

  it("rejects unsafe filenames and insecure production stream endpoints", async () => {
    process.env.VIDEO_STREAM_SECRET = "a".repeat(48);
    process.env.VIDEO_STREAM_URL = "https://media.example.com/stream.php";

    for (const fileName of ["../private.mp4", "folder\\private.mp4", "https://files.example/private.mp4"]) {
      await assert.rejects(
        createVideoStreamUrl({
          fileName,
          lessonId: "lesson-123",
          studentId: "student-456",
        }),
        /simple MP4 filename/
      );
    }

    process.env.VIDEO_STREAM_URL = "http://media.example.com/stream.php";
    await assert.rejects(
      createVideoStreamUrl({
        fileName: "lesson-01.mp4",
        lessonId: "lesson-123",
        studentId: "student-456",
      }),
      /must be HTTPS/
    );
  });
});
