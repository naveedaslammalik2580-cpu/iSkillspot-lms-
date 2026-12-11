const PRIVATE_VIDEO_FILE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,179}\.mp4$/i;

export function isPrivateVideoFileName(value: unknown): value is string {
  return typeof value === "string" && PRIVATE_VIDEO_FILE_NAME.test(value);
}
