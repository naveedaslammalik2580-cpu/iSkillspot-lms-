# Hostinger private lesson videos

This setup serves MP4 files from outside `public_html`. The LMS checks the student's enrollment before creating a signed, one-hour playback pass. The pass is a bearer URL: anyone who obtains it can use it until it expires. The student ID claim does not bind the pass to that student's browser session. Treat the full URL as a password; Hostinger access logs may record query strings, so restrict and review log access/retention. This is access control, not DRM, and cannot prevent screen recording.

## 1. Configure the LMS

Generate one random secret locally:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Set these server-side environment variables in the LMS deployment:

```text
VIDEO_STREAM_URL=https://YOUR-LMS-DOMAIN/stream.php
VIDEO_STREAM_SECRET=YOUR_GENERATED_SECRET
```

Use the same secret in the Hostinger PHP config in step 3. Do not put it in browser code, commit it, or send it in chat. HTTPS is required in production. Use the exact same origin as the LMS; its Content Security Policy permits same-origin video playback.

## 2. Create the Hostinger folders

First verify that the exact LMS domain can execute PHP at `/stream.php`. A Next.js Node app or reverse proxy may intercept requests instead of running PHP. Upload a temporary PHP file that only prints `php-ok`, visit it over HTTPS, confirm the output is executed (not displayed as source or routed to Next.js), then delete it. Do not upload the streaming script unless this works.

In Hostinger File Manager, locate the actual `public_html` directory for the domain. Create these as siblings:

```text
domain-root/
├── private-videos/
├── video-stream-config.php
└── public_html/
    └── stream.php
```

Upload `hostinger/stream.php` to `public_html/stream.php`. Upload MP4s into `private-videos/`; use simple names such as `etsy-lesson-03.mp4`. Do not put videos or the config file inside `public_html`, and do not create a public symlink to the private folder.

Create `video-stream-config.php` beside `public_html` using `hostinger/video-stream-config.example.php` as a template. Set `secret` to the same secret as `VIDEO_STREAM_SECRET`. The example sets `video_dir` to the sibling `private-videos` folder; adjust it only if your Hostinger directory layout differs. Ensure the PHP process can read the directory and files.

## 3. Add a lesson

In the LMS lesson editor, enter only the MP4 filename, not a URL or path. Existing YouTube/Vimeo/direct URLs are no longer served; replace them with files uploaded to the private folder. The database keeps its existing column name, so no database migration is needed.

## 4. Verify before adding all lectures

- Open a lesson as an enrolled student and confirm playback and forward/backward seeking work.
- Confirm an unpublished lesson and a lesson in a course the student is not enrolled in cannot produce a playback pass.
- Confirm a missing, edited, or expired token is rejected by `stream.php`.
- Confirm a `Range: bytes=0-1023` request returns `206 Partial Content`.
- Confirm attempting to open a video through a URL under `public_html` does not expose it; the private folder should have no public URL.

The lesson form accepts `.mp4` basenames only. The PHP endpoint also confines resolved paths to the configured private directory and supports single byte-range requests for normal browser seeking.

Hostinger shared resources vary by plan. Test a few simultaneous students before relying on a class-sized group; each active stream consumes server and network capacity.
