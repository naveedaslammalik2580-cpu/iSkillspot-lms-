// Course cards render from the LMS catalog (GET /api/courses) so the homepage,
// the Courses page, and the LMS can never show different courses. The static
// cards in HTML stay as the fallback when the LMS is unreachable.

function buildCourseSubtitle(c) {
  if (!c.tagline && !c.duration) return null;
  const sub = document.createElement("div");
  sub.className = "course-sub";
  sub.textContent = c.tagline ? c.tagline + " " : "";
  if (c.tagline && c.duration) {
    const b = document.createElement("span");
    b.className = "bullet";
    b.textContent = "\u2022";
    sub.append(b, " " + c.duration);
  } else if (c.duration) {
    sub.textContent = c.duration;
  }
  return sub;
}

function homeCard(c) {
  const a = document.createElement("a");
  a.className = "course reveal in";
  a.href = "courses.html#" + c.slug;
  const top = document.createElement("div");
  top.className = "course-top";
  const dot = document.createElement("span");
  dot.className = "course-dot";
  const h = document.createElement("h3");
  h.textContent = c.name;
  top.append(dot, h);
  a.append(top);
  const sub = buildCourseSubtitle(c);
  if (sub) a.append(sub);
  return a;
}

function catalogLine(label, text) {
  if (!text) return null;
  const line = document.createElement("div");
  line.className = "course-detail-line";
  const span = document.createElement("span");
  span.className = "course-label";
  span.textContent = label;
  line.append(span, text);
  return line;
}

function detailCard(c) {
  const card = document.createElement("div");
  card.id = c.slug;
  card.className = "course-detail-card reveal in";
  const h = document.createElement("h2");
  h.className = "sec-title";
  h.textContent = c.name;
  card.append(h);
  const sub = buildCourseSubtitle(c);
  if (sub) card.append(sub);
  const body = document.createElement("div");
  body.className = "course-detail-body";
  [catalogLine("What you'll master", c.mastery),
   catalogLine("Outcome", c.outcome),
   catalogLine("Who should join", c.audience)].forEach(l => l && body.append(l));
  if (body.children.length) card.append(body);
  const a = document.createElement("a");
  a.className = "btn btn-gold";
  a.href = "enroll.html";
  a.textContent = "Enroll now";
  card.append(a);
  return card;
}

(async () => {
  try {
    const homeGrid = document.querySelector(".course-grid");
    const detailsGrid = document.querySelector(".course-details-grid");
    if (!homeGrid && !detailsGrid) return;

    const res = await fetch(LMS_BASE + "/api/courses");
    if (!res.ok) return;
    const data = await res.json();
    const courses = (data.courses || []).filter(c => c && c.slug && c.name);
    if (!courses.length) return;

    if (homeGrid) {
      homeGrid.replaceChildren(...courses.map(homeCard));
      const lead = document.querySelector("#courses .sec-lead");
      if (lead) {
        lead.textContent = courses.length + " career-focused courses. Every one is hands-on, project-based, and ends with a verified iSkillSpot certificate.";
      }
    }
    if (detailsGrid) {
      detailsGrid.replaceChildren(...courses.map(detailCard));
    }
  } catch { /* static fallback stays */ }
})();
