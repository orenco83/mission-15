// Shared by the page and worker. Bump both cache versions when files change.
const mediaCache = "mission15-media-1";
const library = Object.create(null);
for (const entry of [
  {
    name: "Push-ups",
    description: "Lowering from a high plank and pressing up.",
    source: "exec-b9d9eb68-2c01-4950-89a7-e241cb9e8044.png",
    reference: "exec-b9d9eb68-2c01-4950-89a7-e241cb9e8044/push-ups",
    file: "assets/exercises/push-ups.mp4",
    seconds: 3,
    review: "pending",
    reviewer: null,
  },
  {
    name: "Shoulder taps",
    description:
      "One hand reaching across from a plank toward the other shoulder.",
    source: "exec-b309abf5-e11e-4d3e-9592-529abc406858.png",
    reference: "exec-b309abf5-e11e-4d3e-9592-529abc406858/shoulder-taps",
    file: "assets/exercises/shoulder-taps.mp4",
    seconds: 3,
    review: "pending",
    reviewer: null,
  },
  {
    name: "Prone Y-T raises",
    description: "Face down, arms sweeping from a Y shape to a T.",
    source: "exec-df2a0b65-742f-4903-adc6-151f131ef9b1.png",
    reference: "exec-df2a0b65-742f-4903-adc6-151f131ef9b1/prone-y-t-raises",
    file: "assets/exercises/prone-y-t-raises.mp4",
    seconds: 3,
    review: "pending",
    reviewer: null,
  },
  {
    name: "Wall push-ups",
    description:
      "Bending the elbows to lean toward the wall and pressing back.",
    source: "exec-5690df2e-68fc-4d55-b1dd-393f78de70ff.png",
    reference: "exec-5690df2e-68fc-4d55-b1dd-393f78de70ff/wall-push-ups",
    file: "assets/exercises/wall-push-ups.mp4",
    seconds: 3,
    review: "pending",
    reviewer: null,
  },
  {
    name: "Forearm plank",
    description: "Static hold on both forearms and toes.",
    source: "exec-2d58d556-4612-4f8f-a2b2-a1d621c60d64.png",
    reference: "exec-2d58d556-4612-4f8f-a2b2-a1d621c60d64/forearm-plank",
    file: "assets/exercises/forearm-plank.png",
    seconds: 0,
    review: "pending",
    reviewer: null,
  },
  {
    name: "Dead bugs",
    description: "On the back, extending an arm and the opposite leg.",
    source: "exec-a06491cf-dc52-4aaa-a0c5-1cef98b7f851.png",
    reference: "exec-a06491cf-dc52-4aaa-a0c5-1cef98b7f851/dead-bugs",
    file: "assets/exercises/dead-bugs.mp4",
    seconds: 3,
    review: "pending",
    reviewer: null,
  },
  {
    name: "Bird dogs",
    description:
      "From hands and knees, reaching forward with an arm and back with a leg.",
    source: "exec-286e2f0e-4184-4fad-b99d-dde7ed96451e.png",
    reference: "exec-286e2f0e-4184-4fad-b99d-dde7ed96451e/bird-dogs",
    file: "assets/exercises/bird-dogs.mp4",
    seconds: 3,
    review: "pending",
    reviewer: null,
  },
  {
    name: "Glute bridges",
    description: "Lifting and lowering the hips with both feet planted.",
    source: "exec-f70e046f-dbbe-49b8-8336-41aa95c15248.png",
    reference: "exec-f70e046f-dbbe-49b8-8336-41aa95c15248/glute-bridges",
    file: "assets/exercises/glute-bridges.mp4",
    seconds: 3,
    review: "pending",
    reviewer: null,
  },
  {
    name: "Side plank",
    description: "Side hold on one forearm with the upper hand at the hip.",
    source: "exec-e0f46d79-677b-498d-9245-a80f81d02d9d.png",
    reference: "exec-e0f46d79-677b-498d-9245-a80f81d02d9d/side-plank",
    file: "assets/exercises/side-plank.png",
    seconds: 0,
    review: "pending",
    reviewer: null,
  },
  {
    name: "Heel taps",
    description: "On the back with knees bent, reaching toward one heel.",
    source: "exec-4c4f2e65-6dfc-48f7-85c4-65b965114587.png",
    reference: "exec-4c4f2e65-6dfc-48f7-85c4-65b965114587/heel-taps",
    file: "assets/exercises/heel-taps.mp4",
    seconds: 3,
    review: "pending",
    reviewer: null,
  },
  {
    name: "Bodyweight squats",
    description: "Bending the knees and sitting the hips back before standing.",
    source: "exec-cf91ae85-80bd-441b-9656-ee930c1110de.png",
    reference: "exec-cf91ae85-80bd-441b-9656-ee930c1110de/bodyweight-squats",
    file: "assets/exercises/bodyweight-squats.mp4",
    seconds: 3,
    review: "pending",
    reviewer: null,
  },
  {
    name: "Reverse lunges",
    description:
      "One foot stepping behind, lowering and returning to standing.",
    source: "exec-e1940d7c-aeaf-4fb5-ad44-3eb15a64c685.png",
    reference: "exec-e1940d7c-aeaf-4fb5-ad44-3eb15a64c685/reverse-lunges",
    file: "assets/exercises/reverse-lunges.mp4",
    seconds: 3,
    review: "pending",
    reviewer: null,
  },
  {
    name: "Calf raises",
    description: "Standing and lifting both heels, then lowering.",
    source: "exec-67558613-b06f-4280-a3b7-b8e68233af66.png",
    reference: "exec-67558613-b06f-4280-a3b7-b8e68233af66/calf-raises",
    file: "assets/exercises/calf-raises.mp4",
    seconds: 3,
    review: "pending",
    reviewer: null,
  },
  {
    name: "Wall sit",
    description: "Static seated position against a wall.",
    source: "exec-e0f46d79-677b-498d-9245-a80f81d02d9d.png",
    reference: "exec-e0f46d79-677b-498d-9245-a80f81d02d9d/wall-sit",
    file: "assets/exercises/wall-sit.png",
    seconds: 0,
    review: "pending",
    reviewer: null,
  },
  {
    name: "High-knee march",
    description:
      "Raising one knee in place with the opposite arm moving forward.",
    source: "exec-51f4c3ed-77fa-4299-90f4-2f6645f1d474.png",
    reference: "exec-51f4c3ed-77fa-4299-90f4-2f6645f1d474/high-knee-march",
    file: "assets/exercises/high-knee-march.mp4",
    seconds: 3,
    review: "pending",
    reviewer: null,
  },
  {
    name: "Step jacks",
    description: "Stepping to the side while sweeping the arms overhead.",
    source: "exec-4904b4a7-c8d2-4563-9617-aef2ce677f19.png",
    reference: "exec-4904b4a7-c8d2-4563-9617-aef2ce677f19/step-jacks",
    file: "assets/exercises/step-jacks.mp4",
    seconds: 3,
    review: "pending",
    reviewer: null,
  },
  {
    name: "Shadow boxing",
    description: "Extending one fist from a guard position and returning.",
    source: "exec-dee483ef-7272-4e52-befa-15296fcd2dd2.png",
    reference: "exec-dee483ef-7272-4e52-befa-15296fcd2dd2/shadow-boxing",
    file: "assets/exercises/shadow-boxing.mp4",
    seconds: 3,
    review: "pending",
    reviewer: null,
  },
  {
    name: "Slow mountain climbers",
    description: "From high plank, drawing one knee forward.",
    source: "exec-56ad3436-0868-4b5a-b397-449e66eb0987.png",
    reference:
      "exec-56ad3436-0868-4b5a-b397-449e66eb0987/slow-mountain-climbers",
    file: "assets/exercises/slow-mountain-climbers.mp4",
    seconds: 3,
    review: "pending",
    reviewer: null,
  },
  {
    name: "Standing cross-body crunches",
    description: "Rotating the upper body toward a lifted knee.",
    source: "exec-9055e328-835f-419c-844d-2deba1504e36.png",
    reference:
      "exec-9055e328-835f-419c-844d-2deba1504e36/standing-cross-body-crunches",
    file: "assets/exercises/standing-cross-body-crunches.mp4",
    seconds: 3,
    review: "pending",
    reviewer: null,
  },
  {
    name: "Step-back burpees",
    description:
      "Squatting, stepping back into plank and returning to standing.",
    source: "exec-509ae673-4267-422a-a53a-a5752aa6716c.png",
    reference: "exec-509ae673-4267-422a-a53a-a5752aa6716c/step-back-burpees",
    file: "assets/exercises/step-back-burpees.mp4",
    seconds: 3,
    review: "pending",
    reviewer: null,
  },
  {
    name: "Easy walking",
    description: "Relaxed walking with arm swing.",
    source: "exec-26e8651c-3be2-44df-9761-4ca64714564b.png",
    reference: "exec-26e8651c-3be2-44df-9761-4ca64714564b/easy-walking",
    file: "assets/exercises/easy-walking.mp4",
    seconds: 3,
    review: "pending",
    reviewer: null,
  },
  {
    name: "Cat-cow",
    description: "Gently arching and rounding the spine on hands and knees.",
    source: "exec-e495bb3f-2a86-43df-b2c4-6fc161ff9626.png",
    reference: "exec-e495bb3f-2a86-43df-b2c4-6fc161ff9626/cat-cow",
    file: "assets/exercises/cat-cow.mp4",
    seconds: 3,
    review: "pending",
    reviewer: null,
  },
  {
    name: "Hip flexor stretch",
    description: "Half-kneeling stretch with one foot forward.",
    source: "exec-e0f46d79-677b-498d-9245-a80f81d02d9d.png",
    reference: "exec-e0f46d79-677b-498d-9245-a80f81d02d9d/hip-flexor-stretch",
    file: "assets/exercises/hip-flexor-stretch.png",
    seconds: 0,
    review: "pending",
    reviewer: null,
  },
  {
    name: "Hamstring stretch",
    description: "Seated stretch with one leg extended.",
    source: "exec-e0f46d79-677b-498d-9245-a80f81d02d9d.png",
    reference: "exec-e0f46d79-677b-498d-9245-a80f81d02d9d/hamstring-stretch",
    file: "assets/exercises/hamstring-stretch.png",
    seconds: 0,
    review: "pending",
    reviewer: null,
  },
  {
    name: "Thoracic rotations",
    description:
      "Rotating the chest on hands and knees, one hand behind the head.",
    source: "exec-1fc649d0-acdf-4040-89e2-0a35975e0306.png",
    reference: "exec-1fc649d0-acdf-4040-89e2-0a35975e0306/thoracic-rotations",
    file: "assets/exercises/thoracic-rotations.mp4",
    seconds: 3,
    review: "pending",
    reviewer: null,
  },
  {
    name: "Shoulder mobility",
    description: "Small movements with arms extended at shoulder level.",
    source: "exec-d1ea9210-a253-46ca-be9e-6e5c564dfc29.png",
    reference: "exec-d1ea9210-a253-46ca-be9e-6e5c564dfc29/shoulder-mobility",
    file: "assets/exercises/shoulder-mobility.mp4",
    seconds: 3,
    review: "pending",
    reviewer: null,
  },
  {
    name: "Deep breathing",
    description: "Standing with hands resting on the abdomen.",
    source: "exec-e0f46d79-677b-498d-9245-a80f81d02d9d.png",
    reference: "exec-e0f46d79-677b-498d-9245-a80f81d02d9d/deep-breathing",
    file: "assets/exercises/deep-breathing.png",
    seconds: 0,
    review: "pending",
    reviewer: null,
  },
]) {
  library[entry.name] = {
    generator: "OpenAI ImageGen",
    date: "2026-12-13",
    terms:
      "OpenAI terms for the generating account. Verify commercial rights before publication.",
    ...entry,
  };
}

// Unreviewed illustrated alternatives. Jumping jacks are gallery-only.
const studies = Object.fromEntries(Object.keys(library).map(name => [
  name, "illustrated/" + (name === "Bodyweight squats" ? "squats" :
    name.toLowerCase().replace(/ /g, "-")) + ".mp4"
]));

// Name the working limb, not its on-screen position. The supplied profile
// illustrations show the near (left) limb first, except for supine poses.
const timedSides = {
  "Side plank": ["Right", "forearm down"],
  "Hip flexor stretch": ["Right", "knee down"],
  "Hamstring stretch": ["Left", "leg extended"],
  "Thoracic rotations": ["Left", "hand behind head"],
};
const alternatingSides = {
  "Shoulder taps": "hand",
  "Dead bugs": "leg",
  "Bird dogs": "leg",
  "Heel taps": "hand",
  "Reverse lunges": "leg back",
  "High-knee march": "knee",
  "Step jacks": "foot out",
  "Shadow boxing": "hand",
  "Slow mountain climbers": "knee",
  "Standing cross-body crunches": "knee",
};
const opposite = side => side === "Right" ? "Left" : "Right";
function sideText(name, side) {
  return side.toUpperCase() + " · " + (timedSides[name]?.[1] || alternatingSides[name]);
}
function movementLabel(name, video, frame) {
  if (frame === undefined && (!video?.duration || !video.src.includes("/illustrated/"))) return "Alternate sides";
  const first = ["Shoulder taps", "Dead bugs", "Heel taps"].includes(name) ? "Right" : "Left";
  const early = frame === undefined ? video.currentTime < video.duration / 2 : Number(frame) < 20;
  return sideText(name, early ? first : opposite(first));
}

// In the gallery and exercise list the user chooses a side. The guided
// player supplies its own side from the timer, independent of video loops.
function displaySide(container, name, side) {
  const output = container.querySelector(".sideCue");
  if (!output) return;
  const text = timedSides[name] ? sideText(name, side) :
    movementLabel(name, container.querySelector("video"), container.querySelector("canvas")?.dataset.frame);
  if (output.textContent !== text) output.textContent = text;
  container.classList.toggle("mirror", !!timedSides[name] && timedSides[name][0] !== side);
}
function bindPreviewSides(container, name) {
  const button = container.querySelector(".changeSide");
  const output = container.querySelector(".sideCue");
  const video = container.querySelector("video");
  let side = "Right";
  button.hidden = !timedSides[name];
  output.hidden = !timedSides[name] && !alternatingSides[name];
  const update = () => displaySide(container, name, side);
  button.onclick = () => { side = opposite(side); update(); };
  if (video) video.ontimeupdate = alternatingSides[name] ? update : null;
  update();
}
