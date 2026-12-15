// Runs before first paint so a saved theme does not flash.
try {
  const saved = localStorage.getItem("hub-theme");
  if (saved === "light" || saved === "dark") document.documentElement.dataset.theme = saved;
} catch { /* storage can be blocked; the system theme still applies */ }
