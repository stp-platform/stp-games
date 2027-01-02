# Le pré des ballons / Balloon Meadow

A second descent in *Par les cornes*. Late morning on spring snow. A low basket skims the firs. Follow the little humps down the valley, pick a side of the wood and catch a rival in the air between two balloons.

## From the start to the flags

| Metres | What the thumb can do |
| --- | --- |
| 0–740 | Swing left then right. Read four parallel files across the snow. From the left, a steady beat, a quick one, two short and one long, then a gentle outside line. Hold low in a hollow and release on the rise. Two fields and a broad jump give time to try another file. |
| 740–1,220 | Both paths open on the first visit. Follow Tuba left onto the smooth, forgiving crest or Banquise right into a third field of banked bumps. Good timing can put the rider ahead. Both paths curl back to the same snow. |
| 1,220–1,800 | Gather speed, lift off, land on the rising back of a second mound and spring off it. The second flight passes between two swinging baskets. A last bend leads to the finish bunting. |

The skier, the snow mesh and the shadow all sample the same heights. Keep the landing broad enough for a slow skier and a rider on a blast. Allow a little guidance into the double jump for all five, with a real landing and a fresh flight. A pass needs a change in race order over the snow. A camera move cannot score one.

Keep the same five outfits, four rivals, horns, thumb and keys. Keep the lessons on the glacier. Use peach highlights and cool shadows, banks with patches of thaw, layered ridges, firs, chalets and striped envelopes rising and drifting at different depths. Let the baskets, ropes and envelopes move together. Keep the silhouettes at low quality and calm the motion on request.

## Private tryout and records

The standalone build opts in by importing `par-les-cornes/private` and mounting `PrivateSelection` with the two dossier pictures. Both choices use `src/carousel`. The catalogue still imports `index.ts`, which accepts only the glacier. La Corne bleue remains the default. Show the distance, difficulty and a picture for each. The meadow uses the chosen level even when no glacier race has been saved. Give its place and time at the finish. Leave the glacier counter, tunnel, best times and original progress text completely alone.

**Decision needed from Sentropic before saving.** V1 has one finish count and exactly three positional best times. Any extra field invalidates all three. Leave `memory.ts` unchanged. Proposed v2 is `2;C;Ct;Cv;Cf;B;Bt;Bv;Bf`. C and B count finishes on the glacier and meadow separately (0–99,999). Each triplet holds Tranquille, Vif, Féroce in hundredths (1–999,999, empty if absent). Read v1 by its existing rules into C and its triplet, with B zero and three empty times. Write v2 only on the next finish, updating just that run. Only C opens the tunnel. Validate exact field count before trusting positions, keep each valid field independently, and raise each count to at least its number of valid times. Preserve unknown versions verbatim and never overwrite them. Older readers already seal v2.

## Checks

Use Sacha and the dossier's seeds 1–48 at all three levels. Aim for medians near 80 s with a beginner steering and 65 s with a practiced thumb using figures and blasts. Compare the same practiced hand without tricks. Check both routes, all finishes, successive contacts and airborne passes. Inspect a 412 × 915 touch race every 200 m and both leaps. Compare frame times at 6× CPU slowdown against the glacier and check the existing pack limits.
