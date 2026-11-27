
(() => {
  // Clean up previous version
  if (window.prodigyBot) window.prodigyBot.stop();
  document.querySelector("#prodigy-speed-menu")?.remove();

  let running = false;
  let isTyping = false;
  let frameId = null;
  let generation = 0;

  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

  const settings = {
    thinkMin: 220,
    thinkMax: 360,
    keyMin: 35,
    keyMax: 75
  };

  // SOUNDTRACK
  const music = new Audio(
    "https://raw.githubusercontent.com/oddossososo/Prodigy/main/videoplayback.mp4"
  );

  music.loop = true;
  music.volume = 0.5;
  music.preload = "auto";

  // MENU
  const menu = document.createElement("div");
  menu.id = "prodigy-speed-menu";

  menu.innerHTML = `
    <div id="dragHeader" style="
      font-size:19px;font-weight:bold;
      margin-bottom:14px;cursor:move">
      ⚡ Prodigy Speed Menu
      <span style="float:right">⋮</span>
    </div>

    <div style="font-weight:bold;margin-bottom:6px">⚡ Speed Settings</div>

    <label>Speed Preset</label>
    <select id="speedPreset" style="width:100%;padding:8px;margin:5px 0 12px">
      <option value="slow">🐢 Slow</option>
      <option value="normal" selected>⚡ Normal</option>
      <option value="fast">🚀 Fast</option>
      <option value="insane">🔥 Insane</option>
      <option value="instant">💨 Instant</option>
    </select>

    <label>Thinking delay (ms)</label>
    <div style="margin:5px 0 12px">
      <input id="thinkMin" type="number" value="220" style="width:43%">
      -
      <input id="thinkMax" type="number" value="360" style="width:43%">
    </div>

    <label>Typing delay (ms)</label>
    <div style="margin:5px 0 12px">
      <input id="keyMin" type="number" value="35" style="width:43%">
      -
      <input id="keyMax" type="number" value="75" style="width:43%">
    </div>

    <hr style="border-color:#444;margin:14px 0">

    <div style="font-weight:bold;margin-bottom:8px">🎵 Soundtrack</div>
    <div style="font-size:12px;margin-bottom:8px">
      It's Me, It's Verity
    </div>

    <div style="display:flex;gap:6px">
      <button id="musicPlay">▶ Play</button>
      <button id="musicPause">⏸ Pause</button>
    </div>

    <label style="display:block;margin-top:12px">Volume</label>
    <input id="musicVolume" type="range"
      min="0" max="1" step="0.01" value="0.5"
      style="width:100%">

    <label style="display:block;margin:8px 0">
      <input id="musicLoop" type="checkbox" checked>
      Loop soundtrack
    </label>

    <hr style="border-color:#444;margin:14px 0">

    <div style="display:flex;gap:7px">
      <button id="startBot" style="
        flex:1;padding:10px;background:#16a34a;
        color:white;border:0;border-radius:6px">
        ▶ Start
      </button>

      <button id="stopBot" style="
        flex:1;padding:10px;background:#dc2626;
        color:white;border:0;border-radius:6px">
        ■ Stop
      </button>
    </div>

    <div id="botStatus" style="margin-top:12px;font-size:12px">
      🔴 Stopped
    </div>

    <div style="font-size:10px;color:#999;margin-top:6px">
      Scanner: requestAnimationFrame
    </div>
  `;

  Object.assign(menu.style, {
    position: "fixed",
    top: "100px",
    right: "20px",
    width: "255px",
    padding: "15px",
    background: "#18181b",
    color: "white",
    border: "1px solid #52525b",
    borderRadius: "12px",
    zIndex: "999999",
    fontFamily: "Arial",
    fontSize: "13px",
    boxShadow: "0 5px 25px #0008"
  });

  document.body.appendChild(menu);

  const get = id => menu.querySelector("#" + id);

  // PRESETS
  const presets = {
    slow: [700, 1100, 180, 260],
    normal: [220, 360, 35, 75],
    fast: [100, 180, 15, 30],
    insane: [30, 60, 5, 12],
    instant: [0, 0, 0, 0]
  };

  get("speedPreset").onchange = () => {
    const values = presets[get("speedPreset").value];

    ["thinkMin", "thinkMax", "keyMin", "keyMax"]
      .forEach((id, i) => get(id).value = values[i]);

    updateSettings();
  };

  function updateSettings() {
    settings.thinkMin = Math.max(0, Number(get("thinkMin").value) || 0);
    settings.thinkMax = Math.max(settings.thinkMin, Number(get("thinkMax").value) || 0);
    settings.keyMin = Math.max(0, Number(get("keyMin").value) || 0);
    settings.keyMax = Math.max(settings.keyMin, Number(get("keyMax").value) || 0);
  }

  function status(message) {
    get("botStatus").textContent = message;
  }

  // MUSIC CONTROLS
  get("musicPlay").onclick = () => {
    music.play().catch(error => {
      status("⚠️ Music playback failed: " + error.message);
    });
  };

  get("musicPause").onclick = () => music.pause();

  get("musicVolume").oninput = event => {
    music.volume = Number(event.target.value);
  };

  get("musicLoop").onchange = event => {
    music.loop = event.target.checked;
  };

  // BOT LOGIC
  async function solve(myGeneration) {
    if (!running || isTyping) return;

    const problemEl = document.querySelector(".problem");
    const inputEl = document.querySelector("input.answer");

    if (!problemEl || !inputEl || inputEl.value.trim() !== "") return;

    const match = problemEl.textContent.trim()
      .match(/(\d+)\s*([^\d\s]+)\s*(\d+)/);

    if (!match) return;

    const a = Number(match[1]);
    const op = match[2];
    const b = Number(match[3]);

    let answer;

    if (op === "+") answer = a + b;
    else if (["–", "−", "-"].includes(op)) answer = a - b;
    else if (["×", "*"].includes(op)) answer = a * b;
    else if (["÷", "/"].includes(op)) answer = a / b;
    else return;

    if (!Number.isFinite(answer)) return;

    isTyping = true;

    try {
      const think = settings.thinkMin +
        Math.random() * (settings.thinkMax - settings.thinkMin);

      await sleep(think);

      if (!running || myGeneration !== generation ||
          !inputEl.isConnected || inputEl.value.trim() !== "") return;

      const digits = String(answer);

      for (let i = 0; i < digits.length; i++) {
        if (!running || myGeneration !== generation ||
            !inputEl.isConnected) break;

        inputEl.value += digits[i];

        inputEl.dispatchEvent(new Event("input", {
          bubbles: true
        }));

        inputEl.dispatchEvent(new KeyboardEvent("keyup", {
          key: digits[i],
          bubbles: true
        }));

        if (i < digits.length - 1) {
          await sleep(settings.keyMin +
            Math.random() * (settings.keyMax - settings.keyMin));
        }
      }
    } finally {
      isTyping = false;
    }
  }

  // RAF SCANNER
  function scan() {
    if (!running) return;

    const currentGeneration = generation;

    solve(currentGeneration).catch(console.error);

    frameId = requestAnimationFrame(scan);
  }

  function start() {
    if (running) return;

    updateSettings();
    running = true;
    generation++;

    status("🟢 Running · RAF");
    frameId = requestAnimationFrame(scan);
  }

  function stop() {
    running = false;
    generation++;

    cancelAnimationFrame(frameId);

    status("🔴 Stopped");
  }

  get("startBot").onclick = start;
  get("stopBot").onclick = stop;

  // DRAGGABLE MENU
  const header = get("dragHeader");

  header.addEventListener("pointerdown", event => {
    const rect = menu.getBoundingClientRect();
    const offsetX = event.clientX - rect.left;
    const offsetY = event.clientY - rect.top;

    header.setPointerCapture(event.pointerId);

    const move = e => {
      menu.style.left = Math.max(0, e.clientX - offsetX) + "px";
      menu.style.top = Math.max(0, e.clientY - offsetY) + "px";
      menu.style.right = "auto";
    };

    const up = () => {
      header.removeEventListener("pointermove", move);
      header.removeEventListener("pointerup", up);
    };

    header.addEventListener("pointermove", move);
    header.addEventListener("pointerup", up);
  });

  // GLOBAL CONTROLS
  window.prodigyBot = {
    start,
    stop,
    settings,
    music
  };

  status("🔴 Stopped");
})();
