/**
 * Gemini Astral Neko Desktop Pet UI Controller (app.js)
 * Supports both Web Development Workbench (`localhost:3300`) and
 * Electron Native Transparent Windows Desktop Pet Mode (`window.electronPet`).
 */
(function () {
  "use strict";

  const V = window.VOICE_LINES || {};
  const fmtV =
    window.formatVoiceLine ||
    function (id, vars = {}) {
      let s = V[id] || "";
      for (const [k, val] of Object.entries(vars)) {
        s = s.replaceAll(`{${k}}`, String(val));
      }
      return s;
    };

  const params = new URLSearchParams(window.location.search);
  const electronBridge = window.electronPet || null;
  const isElectronPet = Boolean(
    (electronBridge && electronBridge.isElectron) || params.get("electron") === "1"
  );

  const canvas = document.getElementById("petCanvas");
  const topBarEl = document.getElementById("topBar");
  const bottomDockEl = document.getElementById("bottomDock");
  const speechBubble = document.getElementById("speechBubble");
  const bubbleText = document.getElementById("bubbleText");

  const petHaloBar = document.getElementById("petHaloBar");
  const btnPeekStatus = document.getElementById("btnPeekStatus");
  const btnQuickPanel = document.getElementById("btnQuickPanel");
  const btnCollapseDock = document.getElementById("btnCollapseDock");
  const btnDragPeelMode = document.getElementById("btnDragPeelMode");

  const petContextMenu = document.getElementById("petContextMenu");
  const ctxTogglePanel = document.getElementById("ctxTogglePanel");
  const ctxQuickChat = document.getElementById("ctxQuickChat");
  const ctxToggleTop = document.getElementById("ctxToggleTop");
  const ctxToggleRoam = document.getElementById("ctxToggleRoam");
  const ctxResetPos = document.getElementById("ctxResetPos");
  const ctxQuitPet = document.getElementById("ctxQuitPet");

  const barMood = document.getElementById("barMood");
  const valMood = document.getElementById("valMood");
  const barHunger = document.getElementById("barHunger");
  const valHunger = document.getElementById("valHunger");
  const barEnergy = document.getElementById("barEnergy");
  const valEnergy = document.getElementById("valEnergy");
  const levelPill = document.getElementById("levelPill");

  const btnPomodoro = document.getElementById("btnPomodoro");
  const pomodoroText = document.getElementById("pomodoroText");
  const btnAutoPickup = document.getElementById("btnAutoPickup");
  const btnVoice = document.getElementById("btnVoice");
  const btnBgMode = document.getElementById("btnBgMode");
  const btnSettings = document.getElementById("btnSettings");
  const btnExitTransparent = document.getElementById("btnExitTransparent");

  const settingsModal = document.getElementById("settingsModal");
  const btnCloseSettings = document.getElementById("btnCloseSettings");
  const btnSaveSettings = document.getElementById("btnSaveSettings");
  const inputApiKey = document.getElementById("inputApiKey");
  const inputScale = document.getElementById("inputScale");
  const scaleLabel = document.getElementById("scaleLabel");

  const chatForm = document.getElementById("chatForm");
  const chatInput = document.getElementById("chatInput");
  const actRoam = document.getElementById("actRoam");
  const actSleep = document.getElementById("actSleep");

  const btnClothHairclip = document.getElementById("btnClothHairclip");
  const btnClothSleeves = document.getElementById("btnClothSleeves");
  const btnClothOverskirt = document.getElementById("btnClothOverskirt");
  const btnClothInnerDress = document.getElementById("btnClothInnerDress");
  const btnClothStarWrap = document.getElementById("btnClothStarWrap");
  const btnClothStockings = document.getElementById("btnClothStockings");
  const btnClothBoots = document.getElementById("btnClothBoots");
  const btnClothHoodie = document.getElementById("btnClothHoodie");

  let pokeCount = 0;
  let lastPokeAt = 0;

  // Read locally persisted desktop pet position
  let savedPos = null;
  try {
    const rawPos = localStorage.getItem("gemini_pet_desktop_pos");
    if (rawPos) {
      const parsed = JSON.parse(rawPos);
      if (typeof parsed.x === "number" && typeof parsed.y === "number") {
        savedPos = parsed;
      }
    }
  } catch {
    // ignore
  }

  const state = {
    mood: 92,
    hunger: 85,
    energy: 96,
    affection: Number(localStorage.getItem("gemini_pet_affection") || 20),
    voiceEnabled: localStorage.getItem("gemini_pet_voice") !== "0",
    apiKey: localStorage.getItem("gemini_pet_api_key") || "",
    scale: Number(localStorage.getItem("gemini_pet_scale") || 1.0),
    bgIndex: 0, // 0: galaxy, 1: desktop, 2: transparent
    alwaysOnTop: true,
    dockOpen: false,
    hudPinned: false,
    hudHovering: false,
    chatHistory: [],
    pomodoroSec: 0,
    pomodoroTimer: null,
  };

  const BG_MODES = [
    { cls: "bg-galaxy", label: "🌌 星空背景" },
    { cls: "bg-desktop", label: "🖥️ 模拟桌面" },
    { cls: "bg-transparent", label: "✨ 透明桌面" },
  ];

  // Configure Electron Native Transparent Desktop Pet Mode
  if (isElectronPet) {
    state.bgIndex = 2;
    document.documentElement.classList.add("electron-pet");
    document.body.classList.remove("bg-galaxy", "bg-desktop");
    document.body.classList.add("electron-pet", "bg-transparent");
    btnBgMode.textContent = BG_MODES[2].label;
  } else if (params.get("transparent") === "1") {
    state.bgIndex = 2;
    document.body.classList.remove("bg-galaxy", "bg-desktop");
    document.body.classList.add("bg-transparent", "ui-collapsed");
    btnBgMode.textContent = BG_MODES[2].label;
  }

  if (V[1]) {
    bubbleText.textContent = V[1];
  }

  if (!state.voiceEnabled) {
    btnVoice.classList.remove("active");
    btnVoice.textContent = "🔇 静音";
  }

  function updateStatsUI() {
    state.mood = Math.max(5, Math.min(100, Math.round(state.mood)));
    state.hunger = Math.max(5, Math.min(100, Math.round(state.hunger)));
    state.energy = Math.max(5, Math.min(100, Math.round(state.energy)));

    barMood.style.width = `${state.mood}%`;
    valMood.textContent = `${state.mood}%`;
    barHunger.style.width = `${state.hunger}%`;
    valHunger.textContent = `${state.hunger}%`;
    barEnergy.style.width = `${state.energy}%`;
    valEnergy.textContent = `${state.energy}%`;

    const lv = Math.floor(state.affection / 100) + 1;
    const rem = state.affection % 100;
    levelPill.textContent = `Lv.${lv} · 亲密 ${rem}/100`;
    localStorage.setItem("gemini_pet_affection", String(state.affection));
  }
  updateStatsUI();

  let bubbleHideTimer = null;
  let typewriterTimer = null;

  function say(text, durationMs = 6200, speakAloud = true) {
    if (!text) return;
    clearTimeout(bubbleHideTimer);
    clearInterval(typewriterTimer);

    speechBubble.classList.remove("bubble-hidden");
    speechBubble.style.opacity = "1";
    bubbleText.textContent = "";

    const chars = Array.from(text);
    let idx = 0;
    pet.setSpeaking(true, Math.max(1.8, Math.min(5.5, chars.length * 0.09)));

    typewriterTimer = setInterval(() => {
      if (idx < chars.length) {
        bubbleText.textContent += chars[idx++];
      } else {
        clearInterval(typewriterTimer);
      }
    }, 24);

    if (speakAloud && state.voiceEnabled && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(
          text.replace(/[✦🐾💜🐟🍪🧺🍅👑👘👗🥼🌸🧦👢🧥💢😳💦😭👋💤]/g, "")
        );
        utter.lang = "zh-CN";
        utter.pitch = 1.35;
        utter.rate = 1.08;
        utter.volume = 0.85;
        window.speechSynthesis.speak(utter);
      } catch {
        // Ignore TTS failure
      }
    }

    bubbleHideTimer = setTimeout(() => {
      if (isElectronPet) {
        // Temporary dialogue bubble fades out completely in desktop pet mode so it doesn't block the desktop
        speechBubble.classList.add("bubble-hidden");
      } else {
        speechBubble.style.opacity = "0.88";
      }
    }, durationMs);
  }

  function persistDesktopPosition(x, y) {
    const payload = { x: Math.round(x), y: Math.round(y) };
    localStorage.setItem("gemini_pet_desktop_pos", JSON.stringify(payload));
    if (electronBridge && typeof electronBridge.saveConfig === "function") {
      electronBridge.saveConfig(payload);
    }
  }

  // Controls for Electron floating Dock & Status HUD
  function setDockOpen(open, focusInput = false) {
    state.dockOpen = Boolean(open);
    bottomDockEl.classList.toggle("dock-open", state.dockOpen);
    if (btnQuickPanel) {
      btnQuickPanel.classList.toggle("active", state.dockOpen);
    }
    syncContextMenuLabels();
    if (state.dockOpen) {
      syncFloatingPositions();
      if (focusInput) {
        setTimeout(() => chatInput.focus(), 40);
      }
    }
  }

  function syncHudOpenState() {
    if (!isElectronPet) return;
    const isOpen = Boolean(state.hudPinned || state.hudHovering);
    topBarEl.classList.toggle("hud-open", isOpen);
    if (btnPeekStatus) {
      btnPeekStatus.classList.toggle("active", state.hudPinned);
    }
    if (isOpen) {
      syncFloatingPositions();
    }
  }

  function syncContextMenuLabels() {
    if (ctxTogglePanel) {
      ctxTogglePanel.innerHTML = state.dockOpen
        ? "<span>🎛️ 收起控制面板</span>"
        : "<span>🎛️ 展开控制面板</span>";
    }
    if (ctxToggleTop) {
      ctxToggleTop.innerHTML = state.alwaysOnTop
        ? "<span>📌 切换置顶（已置顶 ✓）</span>"
        : "<span>📌 切换置顶（未置顶）</span>";
    }
    if (ctxToggleRoam && typeof pet !== "undefined") {
      ctxToggleRoam.innerHTML = pet.autoRoam
        ? "<span>🐾 关闭自由散步</span>"
        : "<span>🐾 开启自由散步</span>";
    }
  }

  function openContextMenuAt(clientX, clientY) {
    syncContextMenuLabels();
    petContextMenu.classList.remove("hidden");
    const rect = petContextMenu.getBoundingClientRect();
    const menuW = rect.width || 205;
    const menuH = rect.height || 230;
    const left = Math.max(8, Math.min(window.innerWidth - menuW - 8, clientX));
    const top = Math.max(8, Math.min(window.innerHeight - menuH - 8, clientY));
    petContextMenu.style.left = `${left}px`;
    petContextMenu.style.top = `${top}px`;
    setElectronMouseCapture(true);
  }

  function closeContextMenu() {
    if (!petContextMenu.classList.contains("hidden")) {
      petContextMenu.classList.add("hidden");
    }
  }

  // Instantiate Pet Engine
  const pet = new window.GeminiPetEngine(canvas, {
    desktopMode: isElectronPet,
    initialX: savedPos ? savedPos.x : null,
    initialY: savedPos ? savedPos.y : null,

    onPositionChange(x, y) {
      persistDesktopPosition(x, y);
    },

    onContextMenu(clientX, clientY) {
      openContextMenuAt(clientX, clientY);
    },

    onPartClick(zone, px, py, hit, wState) {
      closeContextMenu();

      // In Electron desktop pet mode, clicking central neutral torso toggles the floating compact panel
      if (isElectronPet && zone === "body" && !state.dockOpen) {
        setDockOpen(true);
      }

      const now = Date.now();
      if (now - lastPokeAt > 8000) pokeCount = 0;
      lastPokeAt = now;
      const outfitBase = (wState && wState.outfitBase) || "idle";

      if (pet.emotion === "back_angry") {
        if (zone === "head" || zone === "hairclip") {
          pet.turnBackToFront("shy", 4.0);
          pet.spawnBurst(px, py, "heart", 7);
          say(wState && wState.removedCount > 0 ? V[2] : V[3]);
        } else {
          pet.dodgeFromPoke(px);
          pet.spawnBurst(px, py, "anger", 4);
          say(wState && wState.removedCount > 0 ? V[4] : V[5]);
        }
        return;
      }

      if (zone === "hairclip") {
        pet.toggleClothingItem("hairclip");
      } else if (zone === "head") {
        state.affection += 4;
        state.mood = Math.min(100, state.mood + 4);
        pet.setEmotion(wState && wState.removedCount > 0 ? outfitBase : "eat", 3.5);
        pet.spawnBurst(px, py, "heart", 6);
        const lines = [V[6], V[7]];
        say(lines[Math.floor(Math.random() * lines.length)]);
      } else if (zone === "chest" || zone === "face" || zone === "skirt") {
        pokeCount++;
        pet.dodgeFromPoke(px);
        if (pokeCount >= 3) {
          pokeCount = 0;
          pet.turnAngryBack();
          pet.spawnBurst(px, py, "anger", 6);
          say(
            outfitBase === "base_wrapped" || outfitBase === "inner_dress"
              ? V[8]
              : V[9]
          );
        } else {
          pet.setEmotion(
            outfitBase === "base_wrapped" || outfitBase === "inner_dress"
              ? "part_poke"
              : "shy",
            3.5
          );
          pet.spawnBurst(px, py, "heart", 6);
          if (
            outfitBase === "side_cover" ||
            outfitBase === "side_cover_stockings" ||
            outfitBase === "side_cover_boots" ||
            outfitBase === "side_cover_stockings_boots"
          ) {
            say(V[10]);
          } else if (
            outfitBase === "base_wrapped" ||
            outfitBase === "stockings_only" ||
            outfitBase === "boots_only" ||
            outfitBase === "wrapped_stockings_boots"
          ) {
            say(V[11]);
          } else if (
            outfitBase === "inner_dress" ||
            outfitBase === "inner_with_stockings" ||
            outfitBase === "inner_stockings_only" ||
            outfitBase === "inner_boots_only"
          ) {
            say(V[12]);
          } else {
            say(zone === "chest" ? V[13] : V[14]);
          }
        }
      } else if (zone === "boots") {
        if (!wState || !wState.boots) {
          pet.toggleClothingItem("boots");
        } else {
          pet.dodgeFromPoke(px);
          pet.setEmotion("part_poke", 2.6);
          pet.spawnBurst(px, py, "star", 5);
          say(V[15]);
        }
      } else if (zone === "stockings") {
        if (!wState || !wState.stockings) {
          pet.toggleClothingItem("stockings");
        } else {
          pet.dodgeFromPoke(px);
          pet.setEmotion("part_poke", 2.6);
          pet.spawnBurst(px, py, "heart", 5);
          say(V[16]);
        }
      } else if (zone === "hands") {
        state.affection += 3;
        state.mood = Math.min(100, state.mood + 3);
        if (wState && wState.sleeves) {
          pet.dodgeFromPoke(px);
          pet.setEmotion("part_poke", 2.8);
          pet.spawnBurst(px, py, "heart", 5);
          say(V[17]);
        } else {
          pet.setEmotion("wave", 3.4);
          pet.spawnBurst(px, py, "paw", 5);
          say(V[18]);
        }
      } else if (zone === "tail") {
        pokeCount++;
        pet.dodgeFromPoke(px);
        if (pokeCount >= 2) {
          pokeCount = 0;
          pet.turnAngryBack();
          pet.spawnBurst(px, py, "anger", 5);
          say(V[19]);
        } else {
          pet.setEmotion("cry", 3.5);
          pet.spawnBurst(px, py, "tear", 6);
          say(V[20]);
        }
      } else {
        state.affection += 2;
        pet.dodgeFromPoke(px);
        pet.setEmotion("shy", 3.2);
        pet.spawnBurst(px, py, "star", 5);
        say(V[21]);
      }
      updateStatsUI();
    },

    onPetStroke() {
      state.affection += 5;
      state.mood = Math.min(100, state.mood + 5);
      updateStatsUI();
      if (pet.emotion === "back_angry") {
        pet.turnBackToFront("shy", 4.0);
      }
      say(V[22], 5000, false);
    },

    onDragStateChange(dragging, wState) {
      closeContextMenu();
      const outfitBase = (wState && wState.outfitBase) || "idle";
      if (dragging) {
        if (
          outfitBase === "side_cover" ||
          outfitBase === "side_cover_stockings" ||
          outfitBase === "side_cover_boots" ||
          outfitBase === "side_cover_stockings_boots"
        ) {
          say(V[23], 4500, false);
        } else if (outfitBase === "base_wrapped") {
          say(V[24], 4500, false);
        } else if (outfitBase === "inner_dress" || (wState && wState.removedCount >= 2)) {
          say(V[25], 4200, false);
        } else {
          say(V[26], 3500, false);
        }
      } else {
        if (outfitBase === "base_wrapped") {
          say(V[27], 4500, false);
        } else if (outfitBase === "inner_dress") {
          say(V[28], 4200, false);
        } else {
          say(V[29], 4000, false);
        }
      }
    },

    onWardrobeChange(itemId, removed, wState, meta) {
      if (btnClothHairclip) {
        btnClothHairclip.classList.toggle("active", Boolean(wState.hairclip));
        btnClothHairclip.innerHTML = wState.hairclip
          ? "<span>👑 戴星发饰</span>"
          : "<span>👑 摘星发饰</span>";
      }
      if (btnClothSleeves) {
        btnClothSleeves.classList.toggle("active", Boolean(wState.sleeves));
        btnClothSleeves.innerHTML = wState.sleeves
          ? "<span>👘 穿上宽袖</span>"
          : "<span>👘 脱下宽袖</span>";
      }
      if (btnClothOverskirt) {
        btnClothOverskirt.classList.toggle("active", Boolean(wState.overskirt));
        btnClothOverskirt.innerHTML = wState.overskirt
          ? "<span>👗 穿上外裙</span>"
          : "<span>👗 脱下外裙</span>";
      }
      if (btnClothInnerDress) {
        btnClothInnerDress.classList.toggle("active", Boolean(wState.inner_dress));
        btnClothInnerDress.innerHTML = wState.inner_dress
          ? "<span>🥼 穿内衬裙</span>"
          : "<span>🥼 脱内衬裙</span>";
      }
      if (btnClothStarWrap) {
        btnClothStarWrap.classList.toggle("active", Boolean(wState.star_wrap));
        btnClothStarWrap.innerHTML = wState.star_wrap
          ? "<span>🌸 穿星纱衬</span>"
          : "<span>🌸 脱星纱衬</span>";
      }
      if (btnClothStockings) {
        btnClothStockings.classList.toggle("active", Boolean(wState.stockings));
        btnClothStockings.innerHTML = wState.stockings
          ? "<span>🧦 穿上长袜</span>"
          : "<span>🧦 脱下长袜</span>";
      }
      if (btnClothBoots) {
        btnClothBoots.classList.toggle("active", Boolean(wState.boots));
        btnClothBoots.innerHTML = wState.boots
          ? "<span>👢 穿上短靴</span>"
          : "<span>👢 脱下短靴</span>";
      }
      if (btnClothHoodie) {
        btnClothHoodie.classList.toggle("active", Boolean(wState.hoodieMode));
        btnClothHoodie.innerHTML = wState.hoodieMode
          ? "<span>🧥 换回星裙</span>"
          : "<span>🧥 星空卫衣</span>";
      }

      if (itemId === "hoodie") {
        say(wState.hoodieMode ? V[30] : V[31]);
        return;
      }

      if (itemId === "all") {
        say(V[32]);
        return;
      }

      if (meta && meta.autoPickedUp) {
        return;
      }

      if (removed) {
        if (
          wState.outfitBase === "side_cover" ||
          wState.outfitBase === "side_cover_stockings" ||
          wState.outfitBase === "side_cover_boots" ||
          wState.outfitBase === "side_cover_stockings_boots"
        ) {
          say(V[33]);
        } else if (wState.outfitBase === "stockings_only") {
          say(V[34]);
        } else if (wState.outfitBase === "boots_only") {
          say(V[35]);
        } else if (wState.outfitBase === "base_wrapped") {
          say(V[36]);
        } else if (wState.outfitBase === "inner_with_stockings") {
          say(V[37]);
        } else if (wState.outfitBase === "inner_dress") {
          say(V[38]);
        } else if (itemId === "stockings") {
          say(V[39]);
        } else if (itemId === "sleeves" || itemId === "hairclip") {
          say(itemId === "hairclip" ? V[40] : V[41]);
        } else if (itemId === "boots") {
          say(V[42]);
        }
      } else {
        const pieceNames = {
          hairclip: "👑 双子星发饰",
          sleeves: "👘 荷叶宽袖",
          overskirt: "👗 星空外裙",
          inner_dress: "🥼 荷叶内衬裙",
          star_wrap: "🌸 星纱裹衬",
          stockings: "🧦 星纹长袜",
          boots: "👢 蝴蝶结短靴",
        };
        const pName = pieceNames[itemId] || "衣物";
        if (wState.removedCount === 0) {
          say(fmtV(43, { piece: pName }));
        } else if (
          (wState.outfitBase === "stockings_only" ||
            wState.outfitBase === "side_cover_stockings") &&
          itemId === "stockings"
        ) {
          say(V[44]);
        } else if (
          (wState.outfitBase === "boots_only" ||
            wState.outfitBase === "side_cover_boots") &&
          itemId === "boots"
        ) {
          say(V[45]);
        } else {
          say(fmtV(46, { piece: pName, count: wState.removedCount }));
        }
      }
    },

    onAutoPickup(itemId, label, wState) {
      if (wState.removedCount === 0) {
        say(fmtV(47, { label }), 5500, false);
      } else {
        const lines = [
          fmtV(48, { label, count: wState.removedCount }),
          fmtV(49, { label }),
        ];
        say(lines[Math.floor(Math.random() * lines.length)], 5000, false);
      }
    },
  });

  pet.scale = state.scale;
  inputScale.value = String(state.scale);
  scaleLabel.textContent = `${Math.round(state.scale * 100)}%`;

  // Sync persisted Electron config on startup
  if (electronBridge && typeof electronBridge.getConfig === "function") {
    electronBridge
      .getConfig()
      .then((cfg) => {
        if (!cfg) return;
        state.alwaysOnTop = cfg.alwaysOnTop !== false;
        syncContextMenuLabels();
        if (typeof cfg.x === "number" && typeof cfg.y === "number") {
          pet.setDesktopPosition(cfg.x, cfg.y, false);
        }
      })
      .catch(() => {});
  }

  pet.loadAllAssets().then(() => {
    pet.start();
    if (isElectronPet) {
      say(V[1], 6500, false);
    }
  });

  // ============================================================================
  // Dynamic Mouse Click-Through (`setIgnoreMouseEvents`) for Electron Pet Mode
  // ============================================================================
  let lastIgnoreMouse = true;
  let pointerHoveringPetOrHalo = false;
  let haloHideTimer = null;
  let hudHoverTimer = null;

  function setElectronMouseCapture(shouldCapture) {
    if (!electronBridge || typeof electronBridge.setIgnoreMouseEvents !== "function") {
      return;
    }
    const nextIgnore = !shouldCapture;
    if (nextIgnore !== lastIgnoreMouse) {
      lastIgnoreMouse = nextIgnore;
      electronBridge.setIgnoreMouseEvents(nextIgnore, true);
    }
  }

  function isClientPointInsideVisibleElement(el, clientX, clientY) {
    if (!el) return false;
    if (
      el.classList.contains("hidden") ||
      el.classList.contains("bubble-hidden")
    ) {
      return false;
    }
    const style = window.getComputedStyle(el);
    if (
      style.display === "none" ||
      style.visibility === "hidden" ||
      style.pointerEvents === "none" ||
      Number(style.opacity) < 0.05
    ) {
      return false;
    }
    const r = el.getBoundingClientRect();
    return (
      clientX >= r.left - 4 &&
      clientX <= r.right + 4 &&
      clientY >= r.top - 4 &&
      clientY <= r.bottom + 4
    );
  }

  function evaluateInteractiveAt(clientX, clientY) {
    if (pet.isDragging || Boolean(pet.activeDraggingClothId)) return true;
    if (!settingsModal.classList.contains("hidden")) return true;
    if (!petContextMenu.classList.contains("hidden")) return true;

    if (isClientPointInsideVisibleElement(speechBubble, clientX, clientY)) return true;
    if (isClientPointInsideVisibleElement(petHaloBar, clientX, clientY)) return true;
    if (
      state.dockOpen &&
      isClientPointInsideVisibleElement(bottomDockEl, clientX, clientY)
    ) {
      return true;
    }
    if (
      (state.hudPinned || state.hudHovering) &&
      isClientPointInsideVisibleElement(topBarEl, clientX, clientY)
    ) {
      return true;
    }

    if (pet.hitTestClothingProp(clientX, clientY)) return true;
    if (pet.hitTest(clientX, clientY)) return true;

    return false;
  }

  function handleGlobalPointerMove(e) {
    if (!isElectronPet) return;
    const cx = e.clientX;
    const cy = e.clientY;

    const overPet = Boolean(pet.hitTest(cx, cy));
    const overHalo = isClientPointInsideVisibleElement(petHaloBar, cx, cy);

    if (overPet || overHalo || state.dockOpen || state.hudPinned || state.hudHovering) {
      clearTimeout(haloHideTimer);
      pointerHoveringPetOrHalo = true;
      petHaloBar.classList.add("halo-visible");
    } else if (pointerHoveringPetOrHalo) {
      clearTimeout(haloHideTimer);
      haloHideTimer = setTimeout(() => {
        pointerHoveringPetOrHalo = false;
        if (!state.dockOpen && !state.hudPinned && !state.hudHovering) {
          petHaloBar.classList.remove("halo-visible");
        }
      }, 450);
    }

    const interactive = evaluateInteractiveAt(cx, cy);
    setElectronMouseCapture(interactive);
  }

  window.addEventListener("mousemove", handleGlobalPointerMove, { passive: true });
  window.addEventListener("pointermove", handleGlobalPointerMove, { passive: true });

  // Close context menu when clicking outside
  window.addEventListener("pointerdown", (e) => {
    if (
      !petContextMenu.classList.contains("hidden") &&
      !petContextMenu.contains(e.target)
    ) {
      closeContextMenu();
      if (isElectronPet) {
        setElectronMouseCapture(evaluateInteractiveAt(e.clientX, e.clientY));
      }
    }
  });

  // Clicking speech bubble opens quick chat input; double-clicking pet toggles floating panel
  speechBubble.addEventListener("click", () => {
    if (isElectronPet) {
      setDockOpen(true, true);
    } else {
      chatInput.focus();
    }
  });

  canvas.addEventListener("dblclick", (e) => {
    if (isElectronPet && pet.hitTest(e.clientX, e.clientY)) {
      setDockOpen(!state.dockOpen);
    }
  });

  // Halo Mini Trigger Bar: Peek/Pin Status HUD & Toggle Floating Control Panel
  if (btnPeekStatus) {
    btnPeekStatus.addEventListener("mouseenter", () => {
      if (!isElectronPet) return;
      clearTimeout(hudHoverTimer);
      state.hudHovering = true;
      syncHudOpenState();
    });
    btnPeekStatus.addEventListener("mouseleave", () => {
      if (!isElectronPet) return;
      clearTimeout(hudHoverTimer);
      hudHoverTimer = setTimeout(() => {
        state.hudHovering = false;
        syncHudOpenState();
      }, 360);
    });
    btnPeekStatus.addEventListener("click", () => {
      state.hudPinned = !state.hudPinned;
      syncHudOpenState();
    });
  }

  if (isElectronPet && topBarEl) {
    topBarEl.addEventListener("mouseenter", () => {
      clearTimeout(hudHoverTimer);
      state.hudHovering = true;
      syncHudOpenState();
    });
    topBarEl.addEventListener("mouseleave", () => {
      clearTimeout(hudHoverTimer);
      hudHoverTimer = setTimeout(() => {
        state.hudHovering = false;
        syncHudOpenState();
      }, 320);
    });
  }

  if (btnQuickPanel) {
    btnQuickPanel.addEventListener("click", () => {
      setDockOpen(!state.dockOpen);
    });
  }

  if (btnCollapseDock) {
    btnCollapseDock.addEventListener("click", () => {
      setDockOpen(false);
    });
  }

  if (btnDragPeelMode) {
    btnDragPeelMode.addEventListener("click", () => {
      pet.dragPeelMode = !pet.dragPeelMode;
      btnDragPeelMode.classList.toggle("active", pet.dragPeelMode);
      btnDragPeelMode.textContent = pet.dragPeelMode
        ? "👗 拖衣脱穿"
        : "✋ 左键移宠";
    });
  }

  // ============================================================================
  // Smart Edge-Clamped Floating Positions (Bubble, Halo, Status HUD, Control Dock)
  // ============================================================================
  function syncFloatingPositions() {
    if (!pet.loaded) return;

    const drawH = pet.getDrawHeight();
    const drawW = pet.getDrawWidth();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // 1. Halo mini icon bar right above pet's head
    if (isElectronPet && petHaloBar) {
      const hx = Math.max(85, Math.min(vw - 85, pet.x));
      const hy = Math.max(14, pet.y - drawH - 26);
      petHaloBar.style.left = `${hx}px`;
      petHaloBar.style.top = `${hy}px`;
    }

    // 2. Speech bubble above pet's head (shifts above halo bar in Electron mode)
    const bubbleW = speechBubble.offsetWidth || 260;
    const halfBW = bubbleW * 0.5 + 12;
    const bx = Math.max(halfBW, Math.min(vw - halfBW, pet.x));
    const bubbleH = speechBubble.offsetHeight || 78;
    const topSafe =
      !isElectronPet &&
      topBarEl &&
      !document.body.classList.contains("ui-collapsed")
        ? topBarEl.getBoundingClientRect().bottom + 12
        : 12;
    const headOffset = isElectronPet ? 34 : 6;
    const by = Math.max(topSafe + bubbleH, pet.y - drawH - headOffset);
    speechBubble.style.left = `${bx}px`;
    speechBubble.style.top = `${by}px`;

    if (!isElectronPet) return;

    // 3. Compact Floating Control Panel (`#bottomDock`) placed to right or left of pet, clamped to screen
    const petRight = pet.x + drawW * 0.46;
    const petLeft = pet.x - drawW * 0.46;
    const dockW = bottomDockEl.offsetWidth || 344;
    const dockH = bottomDockEl.offsetHeight || 285;
    const preferLeft = vw - petRight < dockW + 20 && petLeft > vw - petRight;

    if (state.dockOpen) {
      let dockLeft = preferLeft ? petLeft - dockW - 12 : petRight + 12;
      dockLeft = Math.max(10, Math.min(vw - dockW - 10, dockLeft));
      let dockTop = pet.y - dockH + 6;
      dockTop = Math.max(10, Math.min(vh - dockH - 10, dockTop));
      bottomDockEl.style.left = `${Math.round(dockLeft)}px`;
      bottomDockEl.style.top = `${Math.round(dockTop)}px`;
    }

    // 4. Lightweight Floating Status Card (`#topBar`) placed above/beside pet without overlapping dock
    if (state.hudPinned || state.hudHovering) {
      const hudW = topBarEl.offsetWidth || 332;
      const hudH = topBarEl.offsetHeight || 156;
      let hudLeft = preferLeft ? petLeft - hudW - 12 : petRight + 12;
      hudLeft = Math.max(10, Math.min(vw - hudW - 10, hudLeft));

      let hudTop = state.dockOpen
        ? parseFloat(bottomDockEl.style.top || "16") - hudH - 10
        : pet.y - drawH;
      if (hudTop < 10) {
        hudTop = state.dockOpen
          ? Math.min(
              vh - hudH - 10,
              parseFloat(bottomDockEl.style.top || "16") + dockH + 10
            )
          : 10;
      }
      hudTop = Math.max(10, Math.min(vh - hudH - 10, hudTop));
      topBarEl.style.left = `${Math.round(hudLeft)}px`;
      topBarEl.style.top = `${Math.round(hudTop)}px`;
    }
  }

  function frameSyncLoop() {
    syncFloatingPositions();
    requestAnimationFrame(frameSyncLoop);
  }
  requestAnimationFrame(frameSyncLoop);

  // ============================================================================
  // Right-Click Context Menu Actions & System Tray IPC Command Listener
  // ============================================================================
  function toggleRoamState() {
    pet.autoRoam = !pet.autoRoam;
    actRoam.classList.toggle("active", pet.autoRoam);
    syncContextMenuLabels();
    const wState = pet.getWardrobeState();
    const isUndressed = wState.removedCount > 0;
    const topY = pet.y - pet.getDrawHeight() * 0.72;
    if (pet.autoRoam) {
      pet.roamState = "walk";
      pet.roamTimer = 5.0;
      pet.turnBackToFront("walk", 5.0);
      pet.spawnBurst(pet.x, topY + 40, "paw", 5);
      say(
        wState.outfitBase === "base_wrapped"
          ? V[60]
          : isUndressed
            ? V[61]
            : V[62]
      );
    } else {
      pet.roamState = "idle";
      pet.setEmotion("idle", 3.0);
      say(V[63]);
    }
  }

  function resetToDefaultPosition() {
    localStorage.removeItem("gemini_pet_desktop_pos");
    if (electronBridge && typeof electronBridge.resetSavedPosition === "function") {
      electronBridge.resetSavedPosition();
    }
    pet.resetDesktopPosition();
    pet.spawnBurst(pet.x, pet.y - pet.getDrawHeight() * 0.6, "star", 10);
    say(V[84], 4500, false);
  }

  if (ctxTogglePanel) {
    ctxTogglePanel.addEventListener("click", () => {
      closeContextMenu();
      if (isElectronPet) {
        setDockOpen(!state.dockOpen);
      } else {
        document.body.classList.toggle("ui-collapsed");
      }
    });
  }

  if (ctxQuickChat) {
    ctxQuickChat.addEventListener("click", () => {
      closeContextMenu();
      if (isElectronPet) {
        setDockOpen(true, true);
      } else {
        document.body.classList.remove("ui-collapsed");
        chatInput.focus();
      }
    });
  }

  if (ctxToggleTop) {
    ctxToggleTop.addEventListener("click", async () => {
      closeContextMenu();
      if (electronBridge && typeof electronBridge.toggleAlwaysOnTop === "function") {
        state.alwaysOnTop = await electronBridge.toggleAlwaysOnTop();
      } else {
        state.alwaysOnTop = !state.alwaysOnTop;
      }
      syncContextMenuLabels();
    });
  }

  if (ctxToggleRoam) {
    ctxToggleRoam.addEventListener("click", () => {
      closeContextMenu();
      toggleRoamState();
    });
  }

  if (ctxResetPos) {
    ctxResetPos.addEventListener("click", () => {
      closeContextMenu();
      resetToDefaultPosition();
    });
  }

  if (ctxQuitPet) {
    ctxQuitPet.addEventListener("click", () => {
      closeContextMenu();
      if (electronBridge && typeof electronBridge.quitApp === "function") {
        electronBridge.quitApp();
      } else {
        window.close();
      }
    });
  }

  if (electronBridge && typeof electronBridge.onCommand === "function") {
    electronBridge.onCommand((payload) => {
      if (!payload || !payload.action) return;
      if (payload.action === "toggle-panel") {
        const next =
          typeof payload.forceOpen === "boolean"
            ? payload.forceOpen
            : !state.dockOpen;
        setDockOpen(next, next);
      } else if (payload.action === "reset-position") {
        resetToDefaultPosition();
      } else if (payload.action === "always-on-top-changed") {
        state.alwaysOnTop = Boolean(payload.alwaysOnTop);
        syncContextMenuLabels();
      }
    });
  }

  // ============================================================================
  // Full-Body State Action Buttons
  // ============================================================================
  document.querySelectorAll(".act-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const act = btn.getAttribute("data-action");
      const topY = pet.y - pet.getDrawHeight() * 0.72;
      actSleep.classList.remove("active");

      const wState = pet.getWardrobeState();
      const isUndressed = wState.removedCount > 0;

      if (act === "idle") {
        pet.autoRoam = false;
        actRoam.classList.remove("active");
        pet.turnBackToFront("idle", 999);
        pet.spawnBurst(pet.x, topY, "star", 6);
        say(isUndressed ? V[50] : V[51]);
      } else if (act === "wave") {
        state.affection += 3;
        state.mood = Math.min(100, state.mood + 4);
        pet.turnBackToFront(isUndressed ? "part_poke" : "wave", 4.5);
        pet.spawnBurst(pet.x, topY + 20, "heart", 8);
        say(
          wState.outfitBase === "base_wrapped"
            ? V[52]
            : isUndressed
              ? V[53]
              : V[54]
        );
      } else if (act === "shy") {
        pet.turnBackToFront("shy", 4.8);
        pet.spawnBurst(pet.x, topY + 10, "heart", 7);
        say(wState.outfitBase === "base_wrapped" ? V[55] : V[56]);
      } else if (act === "angry_back") {
        actRoam.classList.remove("active");
        pet.turnAngryBack();
        pet.spawnBurst(pet.x, topY, "anger", 6);
        say(isUndressed ? V[57] : V[58]);
      } else if (act === "feed") {
        state.affection += 5;
        state.hunger = Math.min(100, state.hunger + 15);
        state.energy = Math.min(100, state.energy + 8);
        pet.turnBackToFront("eat", 5.0);
        pet.spawnBurst(pet.x, topY + 30, "star", 8);
        say(V[59]);
      } else if (act === "roam") {
        toggleRoamState();
      } else if (act === "sleep") {
        const sleeping = pet.emotion !== "sleep";
        actSleep.classList.toggle("active", sleeping);
        if (sleeping) {
          pet.autoRoam = false;
          actRoam.classList.remove("active");
          pet.turnBackToFront("sleep", 9999);
          state.energy = Math.min(100, state.energy + 12);
          say(V[64], 6000, false);
        } else {
          pet.setEmotion("idle", 2.5);
          say(V[65]);
        }
      } else if (act === "cry") {
        pet.turnBackToFront("cry", 4.8);
        pet.spawnBurst(pet.x, topY + 20, "tear", 7);
        say(
          wState.outfitBase === "base_wrapped"
            ? V[66]
            : isUndressed
              ? V[67]
              : V[68]
        );
      }
      syncContextMenuLabels();
      updateStatsUI();
    });
  });

  // Multi-Piece Draggable Wardrobe & Clothing Buttons
  document.querySelectorAll(".cloth-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const clothId = btn.getAttribute("data-cloth");
      actSleep.classList.remove("active");
      if (clothId === "hoodie") {
        pet.toggleHoodieOutfit();
      } else if (clothId === "wear_all") {
        pet.wearAllClothes();
      } else if (clothId) {
        pet.toggleClothingItem(clothId);
      }
    });
  });

  // Quick Prompt Chips & Chat Form
  async function sendChatMessage(rawText) {
    const message = String(rawText || "").trim();
    if (!message) return;
    chatInput.value = "";
    actSleep.classList.remove("active");
    pet.setEmotion("happy", 2.5);
    say(V[69], 10000, false);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          apiKey: state.apiKey,
          history: state.chatHistory,
          stats: {
            mood: state.mood,
            hunger: state.hunger,
            energy: state.energy,
          },
        }),
      });
      const data = await res.json();
      const reply = data.reply || V[70];
      state.chatHistory.push(
        { role: "user", text: message },
        { role: "assistant", text: reply }
      );
      if (state.chatHistory.length > 12) {
        state.chatHistory = state.chatHistory.slice(-12);
      }
      state.affection += 3;
      state.mood = Math.min(100, state.mood + 3);
      updateStatsUI();

      pet.setEmotion(data.emotion || "happy", 3.6);
      pet.spawnBurst(
        pet.x,
        pet.y - pet.getDrawHeight() * 0.65,
        data.emotion === "shy" || data.emotion === "love" ? "heart" : "star",
        6
      );
      say(reply);
    } catch {
      say(V[71]);
    }
  }

  chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    sendChatMessage(chatInput.value);
  });

  document.querySelectorAll(".chip-btn").forEach((chip) => {
    chip.addEventListener("click", () => {
      const promptText = chip.getAttribute("data-prompt") || "";
      if (promptText.includes("哄哄转身") && pet.emotion === "back_angry") {
        pet.turnBackToFront("eat", 4.5);
        pet.spawnBurst(pet.x, pet.y - pet.getDrawHeight() * 0.7, "heart", 8);
        say(V[72]);
        return;
      }
      sendChatMessage(promptText);
    });
  });

  // Pomodoro 25-minute Focus Companion Timer
  btnPomodoro.addEventListener("click", () => {
    if (state.pomodoroTimer) {
      clearInterval(state.pomodoroTimer);
      state.pomodoroTimer = null;
      btnPomodoro.classList.remove("active");
      pomodoroText.textContent = "专注 25:00";
      say(V[73]);
      return;
    }

    state.pomodoroSec = 25 * 60;
    btnPomodoro.classList.add("active");
    say(V[74]);
    pet.setEmotion("cheer", 3.0);

    state.pomodoroTimer = setInterval(() => {
      state.pomodoroSec--;
      const m = String(Math.floor(state.pomodoroSec / 60)).padStart(2, "0");
      const s = String(state.pomodoroSec % 60).padStart(2, "0");
      pomodoroText.textContent = `专注中 ${m}:${s}`;

      if (state.pomodoroSec <= 0) {
        clearInterval(state.pomodoroTimer);
        state.pomodoroTimer = null;
        btnPomodoro.classList.remove("active");
        pomodoroText.textContent = "专注 25:00";
        state.affection += 15;
        updateStatsUI();
        pet.setEmotion("jump", 3.5);
        pet.spawnBurst(pet.x, pet.y - pet.getDrawHeight() * 0.65, "star", 14);
        say(V[75]);
      }
    }, 1000);
  });

  // Auto-Pickup Clothes Toggle
  if (btnAutoPickup) {
    btnAutoPickup.addEventListener("click", () => {
      pet.autoPickupClothes = !pet.autoPickupClothes;
      btnAutoPickup.classList.toggle("active", pet.autoPickupClothes);
      btnAutoPickup.textContent = pet.autoPickupClothes ? "🧺 自动捡衣" : "🧺 手动穿衣";
      if (!pet.autoPickupClothes) {
        pet.pickupTargetId = null;
        pet.pickupBendTimer = 0;
        say(V[76], 4500, false);
      } else {
        pet.pickupCooldown = 2.0;
        say(V[77], 4500, false);
      }
    });
  }

  // Voice TTS Toggle
  btnVoice.addEventListener("click", () => {
    state.voiceEnabled = !state.voiceEnabled;
    localStorage.setItem("gemini_pet_voice", state.voiceEnabled ? "1" : "0");
    btnVoice.classList.toggle("active", state.voiceEnabled);
    btnVoice.textContent = state.voiceEnabled ? "🔊 语音" : "🔇 静音";
    if (!state.voiceEnabled && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  });

  // Background Mode Switcher (allows toggling starry background on/off even in Electron!)
  btnBgMode.addEventListener("click", () => {
    state.bgIndex = (state.bgIndex + 1) % BG_MODES.length;
    const mode = BG_MODES[state.bgIndex];
    document.body.classList.remove("bg-galaxy", "bg-desktop", "bg-transparent");
    document.body.classList.add(mode.cls);
    if (isElectronPet) {
      document.documentElement.style.background =
        mode.cls === "bg-transparent" ? "transparent" : "";
    }
    btnBgMode.textContent = mode.label;
    if (!isElectronPet && mode.cls === "bg-transparent") {
      document.body.classList.add("ui-collapsed");
      say(V[78], 4500, false);
    }
  });

  btnExitTransparent.addEventListener("click", () => {
    document.body.classList.remove("ui-collapsed");
  });

  // Settings Modal
  btnSettings.addEventListener("click", () => {
    inputApiKey.value = state.apiKey;
    inputScale.value = String(state.scale);
    scaleLabel.textContent = `${Math.round(state.scale * 100)}%`;
    settingsModal.classList.remove("hidden");
    setElectronMouseCapture(true);
  });

  btnCloseSettings.addEventListener("click", () => {
    settingsModal.classList.add("hidden");
  });

  inputScale.addEventListener("input", () => {
    const val = Number(inputScale.value);
    scaleLabel.textContent = `${Math.round(val * 100)}%`;
    pet.scale = val;
  });

  btnSaveSettings.addEventListener("click", () => {
    state.apiKey = inputApiKey.value.trim();
    state.scale = Number(inputScale.value);
    localStorage.setItem("gemini_pet_api_key", state.apiKey);
    localStorage.setItem("gemini_pet_scale", String(state.scale));
    pet.scale = state.scale;
    settingsModal.classList.add("hidden");
    say(state.apiKey ? V[79] : V[80]);
  });

  // Periodic gentle stat decay & idle autonomous chatter
  setInterval(() => {
    state.hunger = Math.max(15, state.hunger - 1);
    if (pet.emotion === "sleep") {
      state.energy = Math.min(100, state.energy + 3);
    } else {
      state.energy = Math.max(20, state.energy - 1);
    }
    updateStatsUI();

    if (!pet.speaking && Math.random() < 0.35) {
      const idleLines = [V[81], V[82], V[83]];
      say(
        idleLines[Math.floor(Math.random() * idleLines.length)],
        5500,
        false
      );
    }
  }, 45000);
})();
