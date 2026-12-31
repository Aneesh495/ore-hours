# Blind first-shift session

Use the separate `Ore-Hours-Playtest.html` file. The ordinary game and playtest share the same engine and controls. The study opens a new mine in memory. It never loads or writes a normal checkpoint. No report is uploaded.

## Session

Give a new player the playtest file alone. Let them read the in-game task and decide how to reach the first shipment. Keep the solution and expected times private. A player can stop early. Ask them to use Finish test and choose whether to download the feedback file.

If a controller is available, record the hardware model separately with permission. Try A for a crank, X for sale, Start for pause and the D-pad to move focus. Enable sound for a separate listening pass. Check the crank under repeated presses and let the music pass the loop point at 42 seconds.

## Reading the report

The optional report contains the build, elapsed milliseconds, action and error counts, time to the first motor, shipment, upgrade and contract, whether sound or controller input was used, and four optional ratings. A missing milestone is null. A skipped answer is Skip. A report has no name, machine identifier, wall time or game save.

For a blinded sample, retain all sessions including unfinished shifts. Report the number of people, completion fraction, median time for completed tasks and the full range. Keep automated runs out of the human sample. The [automated check](../tools/playtest-check.js) verifies that the report is downloadable without changing the regular save. It supplies no human ratings.
