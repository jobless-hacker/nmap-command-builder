/* =====================================================
   GLOBAL REFERENCES
   ===================================================== */

const targetInput = document.getElementById("target");
const generateBtn = document.getElementById("generate");
const copyBtn = document.getElementById("copyCommand");
const disclaimerCheckbox = document.getElementById("acceptDisclaimer");

const manualSection = document.getElementById("manualSection");
const manualModeBtn = document.getElementById("manualModeBtn");
const modeInfo = document.getElementById("modeInfo");

const output = document.getElementById("output");
const explanationList = document.getElementById("explanation");
const warning = document.getElementById("warning");

const scanWhy = document.getElementById("scanWhy");
const scanWhyText = document.getElementById("scanWhyText");

const intentBox = document.getElementById("intentBox");
const intentLabel = document.getElementById("intentLabel");

const recommendationBox = document.getElementById("recommendationBox");
const recommendationList = document.getElementById("recommendationList");

const flagInsight = document.getElementById("flagInsight");
const flagInsightText = document.getElementById("flagInsightText");

const riskBox = document.getElementById("riskBox");
const riskLevel = document.getElementById("riskLevel");

/* =====================================================
   INITIAL STATE (SINGLE SOURCE OF TRUTH)
   ===================================================== */

generateBtn.disabled = true;
copyBtn.disabled = true;
manualModeBtn.style.display = "none";

/* =====================================================
   ENABLE GENERATE BUTTON
   ===================================================== */

function updateGenerateState() {
  generateBtn.disabled =
    targetInput.value.trim() === "" ||
    !disclaimerCheckbox.checked;
}

targetInput.addEventListener("input", updateGenerateState);
disclaimerCheckbox.addEventListener("change", updateGenerateState);
/* =====================================================
   PHASE 5.1 — REAL-TIME TARGET VALIDATION (UX)
   ===================================================== */

targetInput.addEventListener("input", () => {
  const value = targetInput.value.trim();

  if (value === "") {
    targetInput.style.border = "";
    warning.textContent = "";
    return;
  }

  if (!validateTarget(value)) {
    targetInput.style.border = "2px solid #ef4444"; // red
    warning.textContent =
      "❌ Invalid target. Use IP, CIDR, domain, or range.";
  } else {
    targetInput.style.border = "2px solid #22c55e"; // green
    warning.textContent = "";
  }
});

/* =====================================================
   MODE CONTROL (FINAL & STABLE)
   ===================================================== */

function enterQuickMode() {
  manualSection.style.display = "none";              // 🔒 HARD HIDE
  manualModeBtn.style.display = "inline-block";
  modeInfo.textContent =
    "ℹ️ Quick Scan Profile active. Manual options are hidden.";
}

function enterManualMode() {
  manualSection.style.display = "block";             // 🔓 SHOW
  manualModeBtn.style.display = "none";
  modeInfo.textContent = "";

  // Reset state
  document.querySelectorAll("input[type='checkbox']").forEach(cb => cb.checked = false);

  scanWhy.style.display = "none";
  recommendationBox.style.display = "none";
  intentBox.style.display = "none";
  flagInsight.style.display = "none";
  riskBox.style.display = "none";

  output.textContent = "";
  explanationList.innerHTML = "";
  warning.textContent = "";
  copyBtn.disabled = true;
}

manualModeBtn.addEventListener("click", enterManualMode);

/* =====================================================
   QUICK PROFILE ENGINE (CORE FIX)
   ===================================================== */

function applyProfile(flags, key) {
  // FULL RESET
  document.querySelectorAll("input[type='checkbox']").forEach(cb => cb.checked = false);

  // APPLY FLAGS
  document.querySelectorAll("input[type='checkbox']").forEach(cb => {
    if (flags.includes(cb.dataset.flag)) cb.checked = true;
  });

  // SHOW WHY
  if (scanWhyMap[key]) {
    scanWhy.style.display = "block";
    scanWhyText.textContent = scanWhyMap[key];
  }

  // 🔒 FORCE QUICK MODE
  enterQuickMode();
}

/* =====================================================
   QUICK SCAN PROFILES
   ===================================================== */

function applyCombo(type) {
  const map = {
    basic: ["-sn"],
    quick: ["-sS", "--top-ports 1000"],
    service: ["-sS", "--top-ports 1000", "-sV"],
    full: ["-sS", "-p-"],
    stealth: ["-Pn", "-sS", "--top-ports 1000", "-T2"]
  };
  applyProfile(map[type], type);
}

function applyAdvancedCombo(type) {
  const map = {
    deep_enum: ["-Pn", "-sS", "--top-ports 1000", "-sV", "-O"],
    vuln_scan: ["-Pn", "-sS", "--top-ports 1000", "-sV", "-sC", "--script vuln"],
    stealth_adv: ["-Pn", "-sS", "--top-ports 1000", "-T2", "-f"],
    full_aggressive: ["-A"],
    report_ready: ["-Pn", "-sS", "--top-ports 1000", "-sV", "-O", "--open", "-oN scan.txt"]
  };
  applyProfile(map[type], type);
}

function applyExtraCombo(type) {
  const map = {
    web_enum: ["-Pn", "-sS", "--top-ports 1000", "-sV", "--script http-title"],
    internal_fast: ["-sS", "--top-ports 1000", "-T4"],
    safe_vuln: ["-Pn", "-sS", "--top-ports 1000", "-sC"],
    udp_basic: ["-sU", "-p 53,67,68,123,161"],
    firewall_detect: ["-sA", "--top-ports 1000"],
    forensics_light: ["-sn", "-T2"]
  };
  applyProfile(map[type], type);
}

/* =====================================================
   PHASE 5.1 — TARGET VALIDATION ENGINE
   ===================================================== */

function isValidIP(ip) {
  return /^(\d{1,3}\.){3}\d{1,3}$/.test(ip) &&
    ip.split(".").every(octet => Number(octet) <= 255);
}

function isValidCIDR(target) {
  const parts = target.split("/");
  return isValidIP(parts[0]) && Number(parts[1]) >= 0 && Number(parts[1]) <= 32;
}

function isValidDomain(domain) {
  return /^(?!-)[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(domain);
}

function isValidRange(target) {
  return /^(\d{1,3}\.){3}\d{1,3}-\d{1,3}$/.test(target);
}

function validateTarget(target) {
  const targets = target.split(",");

  return targets.every(t =>
    isValidIP(t) ||
    isValidCIDR(t) ||
    isValidDomain(t) ||
    isValidRange(t)
  );
}

/* =====================================================
   GENERATE COMMAND
   ===================================================== */

generateBtn.addEventListener("click", () => {
  const target = targetInput.value.trim();
  if (!validateTarget(target)) {
  warning.textContent =
    "❌ Invalid target format. Use IP, CIDR, domain, or range (e.g., 192.168.1.1-50).";
  return;
}
  const checked = document.querySelectorAll("input[type='checkbox']:checked");

  output.textContent = "";
  explanationList.innerHTML = "";
  warning.textContent = "";

  const flags = [];
  const cmd = ["nmap"];

  checked.forEach(cb => {
    flags.push(cb.dataset.flag);
    cmd.push(cb.dataset.flag);

    if (cb.dataset.desc) {
      const li = document.createElement("li");
      li.textContent = cb.dataset.desc;
      explanationList.appendChild(li);
    }
  });

  cmd.push(target);
  output.textContent = cmd.join(" ");
  copyBtn.disabled = false;

  intentBox.style.display = "block";
  intentLabel.textContent = detectIntent(flags);

  calculateRisk(flags);
  generateRecommendations(flags);

generateMentorInsight(flags);
generateNextSteps(flags);

});

/* =====================================================
   INTENT DETECTION
   ===================================================== */

function detectIntent(flags) {
  if (flags.includes("-sn")) return "DISCOVERY – Host Mapping";
  if (flags.includes("--script vuln")) return "VULNERABILITY ASSESSMENT";
  if (flags.includes("-sV") && flags.includes("-O")) return "ENUMERATION";
  if (flags.includes("-T2") || flags.includes("-f")) return "STEALTH RECON";
  if (flags.includes("-A")) return "AGGRESSIVE SCAN";
  return "GENERAL RECON";
}
/* =====================================================
   PHASE 4.1 — SCAN MENTOR INSIGHT ENGINE
   ===================================================== */

const mentorBox = document.getElementById("mentorBox");
const mentorText = document.getElementById("mentorText");

function generateMentorInsight(flags) {

  let insight = "";

  if (flags.includes("-sn")) {
    insight =
      "This scan performs host discovery only. It answers: 'Which systems are alive?' "
      + "It does not identify services or vulnerabilities.";
  }

  else if (flags.includes("-sS") && !flags.includes("-sV")) {
    insight =
      "This scan identifies open ports. It helps understand the attack surface "
      + "but does not reveal what software is running yet.";
  }

  else if (flags.includes("-sV")) {
    insight =
      "This scan performs service enumeration. It helps identify running software "
      + "and versions, which is required before vulnerability analysis.";
  }

  else if (flags.includes("--script vuln")) {
    insight =
      "This scan checks for known vulnerabilities using safe scripts. "
      + "Findings should be validated manually before exploitation.";
  }

  else if (flags.includes("-A")) {
    insight =
      "This aggressive scan combines multiple detection techniques. "
      + "It is noisy and should only be used with full authorization.";
  }

  else {
    insight =
      "This scan performs general reconnaissance. Review the results "
      + "to decide whether enumeration or vulnerability scanning is next.";
  }

  mentorBox.style.display = "block";
  mentorText.textContent = insight;
}
/* =====================================================
   PHASE 4.2 — PROFESSIONAL NEXT STEPS ENGINE
   ===================================================== */

const nextStepsBox = document.getElementById("nextStepsBox");
const nextStepsList = document.getElementById("nextStepsList");

function generateNextSteps(flags) {
  nextStepsList.innerHTML = "";

  const steps = [];

  if (flags.includes("-sn")) {
    steps.push("Run a port scan (-sS) against live hosts.");
  }

  if (flags.includes("-sS") && !flags.includes("-sV")) {
    steps.push("Add service detection (-sV) to identify running software.");
  }

  if (flags.includes("-sV")) {
    steps.push("Run vulnerability scripts (--script vuln).");
    steps.push("Research CVEs for identified services.");
  }

  if (flags.includes("--script vuln")) {
    steps.push("Manually validate findings.");
    steps.push("Document results before exploitation.");
  }

  if (steps.length > 0) {
    nextStepsBox.style.display = "block";
    steps.forEach(s => {
      const li = document.createElement("li");
      li.textContent = s;
      nextStepsList.appendChild(li);
    });
  } else {
    nextStepsBox.style.display = "none";
  }
}

/* =====================================================
   PHASE 3.2 — RISK ENGINE
   ===================================================== */

function calculateRisk(flags) {
  let score = 0;

  if (flags.includes("-sn")) score += 1;
  if (flags.includes("-sS")) score += 2;
  if (flags.includes("--top-ports 1000")) score += 1;
  if (flags.includes("-p-")) score += 3;
  if (flags.includes("-sU")) score += 3;
  if (flags.includes("-sV")) score += 2;
  if (flags.includes("-O")) score += 2;
  if (flags.includes("--script vuln")) score += 4;
  if (flags.includes("-A")) score += 6;
  if (flags.includes("-T4")) score += 2;

  let level = "MEDIUM";
  let css = "risk-medium";

  if (score <= 2) { level = "LOW"; css = "risk-low"; }
  else if (score <= 6) { level = "MEDIUM"; css = "risk-medium"; }
  else if (score <= 10) { level = "HIGH"; css = "risk-high"; }
  else { level = "CRITICAL"; css = "risk-high"; }

  riskBox.className = `risk-box ${css}`;
  riskLevel.textContent = level;
  riskBox.style.display = "block";
}

/* =====================================================
   RECOMMENDATIONS
   ===================================================== */

function generateRecommendations(flags) {
  recommendationList.innerHTML = "";
  const recs = [];

  if (flags.includes("-sn")) recs.push("Add -PS443 if ICMP is blocked.");
  if (flags.includes("-sV") && !flags.includes("--version-intensity 9"))
    recs.push("Use --version-intensity 9 for deeper fingerprinting.");
  if (!flags.some(f => f.startsWith("-o")))
    recs.push("Save output using -oN or -oA.");

  if (recs.length) {
    recommendationBox.style.display = "block";
    recs.forEach(r => {
      const li = document.createElement("li");
      li.textContent = r;
      recommendationList.appendChild(li);
    });
  } else {
    recommendationBox.style.display = "none";
  }
}

/* =====================================================
   COPY TO CLIPBOARD
   ===================================================== */

copyBtn.addEventListener("click", () => {
  navigator.clipboard.writeText(output.textContent);
});

/* =====================================================
   PHASE 3.3 — FLAG LEARNING ENGINE
   ===================================================== */

const flagKnowledgeMap = {
  "-sn": "Ping-only discovery. No ports scanned.",
  "-Pn": "Skips host discovery. Useful when ICMP is blocked.",
  "-sS": "TCP SYN stealth scan (professional default).",
  "-sU": "UDP scan. Slow but reveals DNS, SNMP, NTP.",
  "--top-ports 1000": "Scans commonly exposed services.",
  "-p-": "Full port scan. High noise.",
  "-sV": "Service version detection.",
  "--version-intensity 9": "Aggressive service probing.",
  "-O": "OS fingerprinting.",
  "-A": "Aggressive scan (very noisy).",
  "-sC": "Safe default NSE scripts.",
  "--script vuln": "Known vulnerability detection.",
  "-T2": "Stealth timing.",
  "-T4": "Fast timing.",
  "-f": "Packet fragmentation.",
  "-D RND:5": "Decoy scanning.",
  "--source-port 53": "Firewall evasion via DNS port."
};

document.querySelectorAll("#manualSection input[type='checkbox']")
  .forEach(cb => {
    cb.addEventListener("change", () => {
      if (!cb.checked) return;
      const flag = cb.dataset.flag;
      if (flagKnowledgeMap[flag]) {
        flagInsight.style.display = "block";
        flagInsightText.textContent = flagKnowledgeMap[flag];
      }
    });
  });

/* =====================================================
   PROFILE EXPLANATIONS
   ===================================================== */

const scanWhyMap = {
  basic: "Checks which hosts are alive without scanning ports.",
  quick: "Fast TCP SYN scan for common ports.",
  service: "Identifies services and versions.",
  full: "Scans all TCP ports.",
  stealth: "Low-noise stealth scan.",
  deep_enum: "Professional enumeration.",
  vuln_scan: "Safe vulnerability detection.",
  stealth_adv: "Advanced IDS evasion.",
  full_aggressive: "Very noisy. Lab use only.",
  report_ready: "Clean output for reporting.",
  web_enum: "Web service discovery.",
  internal_fast: "Fast internal scan.",
  safe_vuln: "Beginner-safe vulnerability scan.",
  udp_basic: "Introductory UDP scan.",
  firewall_detect: "Firewall behavior analysis.",
  forensics_light: "Minimal-impact investigation scan."
};
