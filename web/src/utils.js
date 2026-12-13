export function computeCompositeScoreLocal({
  roiScore = 8.5,
  replicabilityScore = 8.5,
  engagementScore = 8.5,
  depthScore = 8.5,
}) {
  const clamp = (n) => Math.max(1, Math.min(10, Number(n) || 8));
  const roi = clamp(roiScore);
  const rep = clamp(replicabilityScore);
  const eng = clamp(engagementScore);
  const dep = clamp(depthScore);
  return Math.round((roi * 0.35 + rep * 0.25 + eng * 0.2 + dep * 0.2) * 10 * 10) / 10;
}

export function downloadTextFile(filename, content) {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
