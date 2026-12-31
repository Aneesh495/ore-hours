import assert from "node:assert/strict";

// Measure embedded bytes by decoding the actual game page. Use an offline
// context so this diagnostic never opens the host audio device.
export async function measureAudio(page) {
  const tracks = await page.evaluate(async () => {
    const context = new OfflineAudioContext(2, 48000, 48000);
    const results = {};
    for (const id of ["music", "effect"]) {
      const src = document.getElementById(id).src;
      const data = await (await fetch(src)).arrayBuffer();
      const audio = await context.decodeAudioData(data);
      let peak = 0,
        squares = 0,
        seam = 0,
        nonFinite = 0,
        clipped = 0;
      let longestQuiet = 0;
      for (let channel = 0; channel < audio.numberOfChannels; channel++) {
        const samples = audio.getChannelData(channel);
        seam = Math.max(seam, Math.abs(samples[0] - samples.at(-1)));
        let quiet = 0;
        for (const value of samples) {
          if (!Number.isFinite(value)) nonFinite++;
          const magnitude = Math.abs(value);
          peak = Math.max(peak, magnitude);
          squares += value * value;
          if (magnitude >= 1) clipped++;
          quiet = magnitude < 0.0001 ? quiet + 1 : 0;
          longestQuiet = Math.max(longestQuiet, quiet);
        }
      }
      results[id] = {
        seconds: audio.duration,
        channels: audio.numberOfChannels,
        sampleRate: audio.sampleRate,
        peak,
        rms: Math.sqrt(squares / (audio.length * audio.numberOfChannels)),
        seam,
        nonFinite,
        clipped,
        longestQuietSeconds: longestQuiet / audio.sampleRate,
      };
    }
    return results;
  });
  for (const [id, seconds] of [
    ["music", 42],
    ["effect", 1.1],
  ]) {
    const track = tracks[id];
    assert.ok(Math.abs(track.seconds - seconds) < 0.12, id + " duration");
    assert.equal(track.nonFinite, 0);
    assert.equal(track.clipped, 0);
    assert.ok(track.peak > 0.01 && track.rms > 0.001, id + " signal");
    assert.ok(track.longestQuietSeconds < 0.8, id + " silence");
  }
  assert.ok(tracks.music.seam < 0.05, "Music loop has a sample discontinuity.");
  return tracks;
}
