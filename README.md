# Monsoon Apex — Stage 2
Drive the Ember 07 at Koral Bend, a fictional 2.10 km closed circuit. Choose a three-lap race with seven AI rivals or dry free practice with a blue pace car. No accounts, analytics or external asset requests.

[Play on Sites](https://monsoon-apex.exuberantcream64.chatgpt.site/) · [Play on GitHub Pages](https://tousifahmed0212.github.io/monsoon-apex/)

## Race
1. Click Easy, Medium or Hard, then Start race. You start eighth. Hold W during the three-second countdown. On a controller press the right trigger to start.
2. Watch position, lap time and the live sector timer. The lap and sector clocks start at GO. The first lap includes the run from your grid slot. The three sector gates are spaced evenly around the lap and must be crossed in order.
3. Press Escape for Restart or Back to grid. R resets your car without erasing your progress. After three laps review your sector breakdown and best lap. Results show the field when you finish. Drivers still on track are ranked by distance and marked Racing.
4. Select Practice for the original single-car chase. Keyboard shortcuts on the grid include left/right for difficulty and W to start.

## First practice drive
1. Open the game in Chrome or Edge. Hold W or Up to launch. Tap A and D or Left and Right to steer. Slow down with S or Down before bends. At around 100 km/h the car can negotiate most turns.
2. Follow the blue car within 43 metres above 58 km/h. Watch for SLIPSTREAM. Pull left to pass. For a slide, hold Space while steering above 44 km/h. Release to recover.
3. At the end of the lap, take the right fork before the white wall. The pit limiter holds you below 80 km/h. Rejoin after the wall. Tyre service comes in Stage 3.
4. C switches cameras. R recentres you. M mutes. Press Escape or click Pause for help, sound, FPS, resolution or restart.
5. On touch devices use landscape and hold Gas with one thumb while steering with the other. On a standard gamepad use triggers, left stick, A to drift, X to reset, Y for camera and Start to pause.

## Development
Install Node 24. Open this folder in VS Code, choose Terminal > New Terminal, then run each line.

    npm ci
    npm test
    npm run dev

Click the local address printed by Vite. Run npm run build to type-check and generate dist. Serve dist over HTTP. For GitHub Pages upload the included docs folder and sources to main, then choose Settings > Pages > Deploy from a branch > main > /docs > Save. After rebuilding, replace docs with a copy of dist before pushing. The Vite base is relative.

Blender 4.3.2 is only needed to regenerate art. From this folder run blender -b -P car.py then blender -b -P sprites.py. Both scripts generate files in public.

## How it works
drive.ts advances a kinematic car in 1/120 second steps with speed-sensitive steering, lateral slip, drag, reduced grass grip, slipstream boost and contact correction. It samples an arc-length spline every two metres. The practice car follows a set path and does not react to impacts. The simulation caps catch-up at one second per frame.

world.ts draws the WebGL2 scene with Three.js, a Blender GLB, generated road normal map, instanced foliage and soft contact decals. lite.ts draws perspective strips with Blender renders on devices without WebGL2. Lite simplifies the camera, scenery and opposing car orientation. main.ts connects controls, HUD, resolution scaling and procedural audio. Quality controls currently adjust pixel density.

race.ts computes corner speeds from the curvature ahead and selects passing lanes based on nearby traffic. Each rival has a different pace. Cars use unwrapped distance for rankings, with separate physical proximity checks so lapped cars can be overtaken. Times are interpolated at sector crossings.

## Checks
Automated tests cover acceleration, braking, two drift directions, grass, barrier and pace-car contact, drafting, pit speed and simulated full laps on both routes. Race tests simulate every difficulty, overtaking, a stationary player, reset, a completed player race and frozen results. Manual checks for every build: launch, follow the blue car, steer onto grass, reset, switch camera, pause and restart. Check both renderers and record FPS on target hardware before claiming performance.

## Planned
Wet weather and tyre strategy, then graphics and hardware tuning. Optional friends mode would require a separate always-on WebSocket room service for shared race time, weather, position snapshots and reconnection. Static hosting alone cannot run that service. Network delay and free host sleep can disrupt play. No multiplayer server is included.
