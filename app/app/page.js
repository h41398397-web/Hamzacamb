function formatTime() {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;

  const minutesText = String(m).padStart(2, "0");
  const secondsText = String(s).padStart(2, "0");

  return minutesText + ":" + secondsText;
}
