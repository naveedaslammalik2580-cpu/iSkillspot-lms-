const loadingMsg = document.getElementById("loadingMsg");
const closedMsg = document.getElementById("closedMsg");
const form = document.getElementById("enrollForm");
const formError = document.getElementById("formError");
const submitBtn = document.getElementById("submitBtn");
const courseSelect = document.getElementById("courseId");
const feeLine = document.getElementById("feeLine");
const step2 = document.getElementById("step2");

let courses = [];
let currency = "PKR";
const money = (n) => currency + " " + Number(n).toLocaleString();

function showError(message) {
  formError.textContent = message;
  formError.style.display = "block";
}

function updateFeeLine() {
  const course = courses.find((c) => c.id === courseSelect.value);
  feeLine.textContent = course
    ? "Required admission payment: " + money(course.requiredPayment)
    : "";
}

async function loadCourses() {
  try {
    const res = await fetch(LMS_BASE + "/api/enroll");
    if (!res.ok) throw new Error("bad response");
    const data = await res.json();
    loadingMsg.style.display = "none";
    if (!data.admissionsOpen) {
      closedMsg.style.display = "block";
      return;
    }
    courses = data.courses || [];
    currency = data.currency || "PKR";
    if (!courses.length) {
      closedMsg.textContent = "No courses are currently accepting admissions. Please message us on WhatsApp or visit the institute for assistance.";
      closedMsg.style.display = "block";
      return;
    }
    courseSelect.replaceChildren(
      ...courses.map((c) => {
        const opt = document.createElement("option");
        opt.value = c.id;
        opt.textContent = c.name;
        return opt;
      })
    );
    updateFeeLine();
    form.style.display = "block";
  } catch (e) {
    loadingMsg.textContent = "We could not load the enrollment form. Please check your connection and refresh the page, or message us on WhatsApp to enroll.";
  }
}

courseSelect.addEventListener("change", updateFeeLine);

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  formError.style.display = "none";
  submitBtn.disabled = true;
  submitBtn.textContent = "Submitting…";
  try {
    const res = await fetch(LMS_BASE + "/api/enroll", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: document.getElementById("fullName").value,
        email: document.getElementById("email").value,
        phone: document.getElementById("phone").value,
        password: document.getElementById("password").value,
        courseId: courseSelect.value,
      }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || !data.ok) {
      showError((data && data.error) || "Unable to complete this request. Please try again.");
      return;
    }
    // Step 2: payment details returned by the LMS.
    currency = data.payment.currency || currency;
    document.getElementById("appId").textContent = data.applicationId;
    document.getElementById("appCourse").textContent = data.courseName;
    document.getElementById("appTotal").textContent = money(data.payment.totalFee);
    document.getElementById("appRequired").textContent = money(data.payment.requiredPayment);
    document.getElementById("payMethods").replaceChildren(
      ...(data.payment.methods || []).map((m) => {
        const box = document.createElement("div");
        box.className = "pay-method";
        const h3 = document.createElement("h3");
        h3.textContent = m.name;
        const p = document.createElement("p");
        p.textContent = m.account;
        box.append(h3, p);
        return box;
      })
    );
    document.getElementById("appInstructions").textContent = data.payment.instructions || "";
    document.getElementById("waNumber").textContent = data.payment.whatsapp ? " (" + data.payment.whatsapp + ")" : "";
    if (data.payment.whatsappUrl) {
      const waBtn = document.getElementById("waBtn");
      waBtn.href = data.payment.whatsappUrl;
      waBtn.style.display = "block";
    }
    form.style.display = "none";
    step2.style.display = "block";
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (e) {
    showError("We could not submit your application. Please check your connection and try again.");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Submit application";
  }
});

loadCourses();
