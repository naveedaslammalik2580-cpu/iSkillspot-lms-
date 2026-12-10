// ============================================================
// LMS connection: base URL of the iSkillSpot LMS.
// Uses https://lms.iskillspot.com on the live iskillspot.com
// domain, and http://localhost:3000 for all local/LAN testing.
// ============================================================
const isLiveSite = /(^|\.)iskillspot\.com$/i.test(window.location.hostname);

const LMS_BASE = isLiveSite
  ? "https://lms.iskillspot.com"
  : "http://localhost:3000";
