/* ===============================
   DISABLE GENERATE UNTIL TARGET IS FILLED
   =============================== */

const targetInput = document.getElementById("target");
const generateBtn = document.getElementById("generate");
const copyBtn = document.getElementById("copyCommand");

generateBtn.disabled = true;
copyBtn.disabled = true;

targetInput.addEventListener("input", () => {
  generateBtn.disabled = targetInput.value.trim() === "";
});

/* ===============================
   GENERATE NMAP COMMAND
   =============================== */

generateBtn.addEventListener("click", () => {
  const target = targetInput.value.trim();
  const checkboxes = document.querySelectorAll("input[type='checkbox']:checked");
  const output = document.getElementById("output");
  const explanationList = document.getElementById("explanation");
  const warning = document.getElementById("warning");

  output.innerText = "";
  explanationList.innerHTML = "";
  warning.innerText = "";

  let flags = [];
  let scanTechniques = [];
  let timingFlags = [];
  let hasAggressive = false;
  let hasVersionIntensity = false;
  let hasServiceScan = false;

  checkboxes.forEach(box => {
    const flag = box.dataset.flag;
    flags.push(flag);

    if (["-sS", "-sU"].includes(flag)) scanTechniques.push(flag);
    if (flag.startsWith("-T")) timingFlags.push(flag);
    if (flag === "-A") hasAggressive = true;
    if (flag === "--version-intensity 9") hasVersionIntensity = true;
    if (flag === "-sV") hasServiceScan = true;
  });

  /* ===== HARD VALIDATION RULES ===== */

  if (flags.includes("-sn") && flags.some(f => f.includes("-p") || f.includes("top-ports"))) {
    warning.innerText = "❌ Ping scan (-sn) cannot be combined with port scanning.";
    return;
  }

  if (flags.includes("-p-") && flags.includes("--top-ports 1000")) {
    warning.innerText = "❌ Choose either Top Ports or All Ports, not both.";
    return;
  }

  if (scanTechniques.length > 1) {
    warning.innerText = "❌ Select only one scan technique (TCP or UDP).";
    return;
  }

  if (timingFlags.length > 1) {
    warning.innerText = "❌ Select only one timing template (-T).";
    return;
  }

  if (hasAggressive && flags.some(f => ["-sC", "-O", "-sV"].includes(f))) {
    warning.innerText = "❌ -A already includes OS, version, and scripts.";
    return;
  }

  if (hasVersionIntensity && !hasServiceScan) {
    warning.innerText = "❌ Version intensity requires -sV.";
    return;
  }

  /* ===== WARNINGS ===== */

  if (flags.includes("-sU"))
    warning.innerText = "⚠️ UDP scans are slow and noisy.";

  if (flags.includes("-O"))
    warning.innerText = "⚠️ OS detection requires root privileges.";

  if (flags.includes("-A"))
    warning.innerText = "⚠️ Aggressive scan is very noisy.";

  /* ===== BUILD OUTPUT ===== */

  let commandParts = ["nmap"];

  checkboxes.forEach(box => {
    commandParts.push(box.dataset.flag);

    if (box.dataset.desc) {
      const li = document.createElement("li");
      li.textContent = box.dataset.desc;
      explanationList.appendChild(li);
    }
  });

  commandParts.push(target);
  output.innerText = commandParts.join(" ");

  copyBtn.disabled = false;
});

/* ===============================
   QUICK MODE / MANUAL MODE
   =============================== */

const manualSection = document.getElementById("manualSection");
const modeInfo = document.getElementById("modeInfo");
const manualModeBtn = document.getElementById("manualModeBtn");

function activateQuickMode() {
  manualSection.style.display = "none";
  manualModeBtn.style.display = "inline-block";
  modeInfo.innerText =
    "ℹ️ Quick Scan Profile active. Manual options are hidden.";
}

function activateManualMode() {
  document.querySelectorAll("input[type='checkbox']").forEach(b => b.checked = false);
  manualSection.style.display = "block";
  manualModeBtn.style.display = "none";
  modeInfo.innerText = "";
  copyBtn.disabled = true;
}

manualModeBtn.addEventListener("click", activateManualMode);

/* ===============================
   BEGINNER QUICK PROFILES
   =============================== */

function applyCombo(type) {
  const combos = {
    basic: ["-sn"],
    quick: ["-sS", "--top-ports 1000"],
    service: ["-sS", "--top-ports 1000", "-sV"],
    full: ["-sS", "-p-"],
    stealth: ["-Pn", "-sS", "--top-ports 1000", "-T2"]
  };

  selectCombo(combos[type], type);
}

/* ===============================
   ADVANCED QUICK PROFILES
   =============================== */

function applyAdvancedCombo(type) {
  const combos = {
    deep_enum: ["-Pn", "-sS", "--top-ports 1000", "-sV", "-O"],
    vuln_scan: ["-Pn", "-sS", "--top-ports 1000", "-sV", "-sC", "--script vuln"],
    stealth_adv: ["-Pn", "-sS", "--top-ports 1000", "-T2", "-f"],
    full_aggressive: ["-A"],
    report_ready: ["-Pn", "-sS", "--top-ports 1000", "-sV", "-O", "--open", "-oN scan.txt"]
  };

selectCombo(combos[type], type);
}

/* ===============================
   EXTRA QUICK PROFILES
   =============================== */

function applyExtraCombo(type) {
  const combos = {
    web_enum: ["-Pn", "-sS", "--top-ports 1000", "-sV", "--script http-title"],
    internal_fast: ["-sS", "--top-ports 1000", "-T4"],
    safe_vuln: ["-Pn", "-sS", "--top-ports 1000", "-sC"],
    udp_basic: ["-sU", "-p 53,67,68,123,161"],
    firewall_detect: ["-sA", "--top-ports 1000"],
    forensics_light: ["-sn", "-T2"]
  };

  selectCombo(combos[type], type);
}

/* ===============================
   SHARED COMBO HANDLER
   =============================== */

function selectCombo(flags, profileKey) {
  if (!flags) return;

  document.querySelectorAll("input[type='checkbox']").forEach(box => {
    box.checked = flags.includes(box.dataset.flag);
  });

  // Show "Why use this scan?"
  if (scanWhyMap[profileKey]) {
    scanWhy.style.display = "block";
    scanWhyText.innerText = scanWhyMap[profileKey];
  }

  activateQuickMode();
}

/* ===============================
   COPY TO CLIPBOARD
   =============================== */

copyBtn.addEventListener("click", () => {
  const text = document.getElementById("output").innerText;
  const status = document.getElementById("copyStatus");

  navigator.clipboard.writeText(text).then(() => {
    status.innerText = "✅ Copied!";
    status.style.color = "lightgreen";
    setTimeout(() => status.innerText = "", 2000);
  });
});
/* ===============================
   WHY USE THIS SCAN (EXPLANATIONS)
   =============================== */

const scanWhy = document.getElementById("scanWhy");
const scanWhyText = document.getElementById("scanWhyText");

const scanWhyMap = {
  basic:
    "This scan checks which hosts are alive without scanning any ports. It is safe, fast, and ideal as a first step in network discovery.",

  quick:
    "This is the most commonly used Nmap scan. It quickly finds open ports on a target using a stealthy TCP SYN scan.",

  service:
    "This scan identifies running services and their versions. It helps beginners understand what software is exposed and assess potential vulnerabilities.",

  full:
    "This scan checks all 65,535 TCP ports. It is slower but useful when you want a complete picture of exposed services.",

  stealth:
    "This scan avoids ping detection and runs slowly to reduce logging and alerts. Commonly used in penetration testing scenarios.",

  deep_enum:
    "This scan performs deep enumeration by identifying services and operating systems. It is a standard scan in professional penetration tests.",

  vuln_scan:
    "This scan runs safe vulnerability detection scripts to identify common security issues without exploiting the target.",

  stealth_adv:
    "This advanced stealth scan uses slow timing and packet fragmentation to bypass basic intrusion detection systems.",

  full_aggressive:
    "This scan enables all major detection features. It is very noisy and should only be used in labs or fully authorized environments.",

  report_ready:
    "This scan produces clean, structured output suitable for reports and assignments. It shows only relevant open ports.",

  web_enum:
    "This scan focuses on discovering web services and extracting HTTP information such as page titles.",

  internal_fast:
    "This scan is optimized for internal networks where speed is preferred over stealth.",

  safe_vuln:
    "This scan runs only safe default scripts and avoids aggressive checks, making it suitable for beginners.",

  udp_basic:
    "This scan introduces UDP scanning by checking common UDP services such as DNS and SNMP.",

  firewall_detect:
    "This scan helps identify firewall behavior by analyzing filtered and unfiltered ports.",

  forensics_light:
    "This scan minimizes network impact and is suitable during incident response or forensic investigations."
};
