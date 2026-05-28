// Safety check: Only activate if this page is indeed the Pokémon game page
if (document.getElementById('catch-screen') || document.getElementById('map-screen')) {
  (function() {
    console.log("%c✨ Shiny Autopilot (V12 - Background Keep-Alive Edition) Activated! ✨", "color: gold; font-size: 16px; font-weight: bold; background: #11001a; padding: 6px 12px; border: 1px solid gold; border-radius: 4px;");

    // Force the page to always think it is focused and visible (Emulate Focused Page Hack)
    try {
      Object.defineProperty(document, 'hasFocus', { value: () => true, writable: false });
      Object.defineProperty(document, 'visibilityState', { value: 'visible', writable: false });
      Object.defineProperty(document, 'hidden', { value: false, writable: false });
    } catch (e) {
      console.warn("Could not bind focus properties:", e);
    }

    let isRunning = false;
    let lastShinyTriggeredTime = 0;
    let attempts = parseInt(localStorage.getItem('shiny_detector_attempts') || '0', 10);

    // Background Keep-Alive Audio objects
    let keepAliveAudioCtx = null;
    let keepAliveOscillator = null;

    // --- GLOBAL EXPOSURE OF SPEED PRESETS ---
    window.shinyAutopilotDelays = {
      hyperreset: { settleCatch: 15,  reroll: 0,   skip: 0,   reset: 100, map: 100, retry: 50  }, // Absolute maximum tick limit!
      instareset: { settleCatch: 100, reroll: 0,   skip: 0,   reset: 350, map: 250, retry: 200 }, // Safe insta-reset
      hyper:      { settleCatch: 100, reroll: 150, skip: 150, reset: 350, map: 250, retry: 200 },
      turbo:      { settleCatch: 300, reroll: 350, skip: 400, reset: 800, map: 600, retry: 400 },
      cruising:   { settleCatch: 600, reroll: 700, skip: 800, reset: 1800, map: 1400, retry: 800 }
    };

    function getActiveDelays() {
      const speedEl = document.getElementById('autopilot-speed');
      const preset = speedEl ? speedEl.value : 'hyperreset';
      return window.shinyAutopilotDelays[preset] || window.shinyAutopilotDelays.hyperreset;
    }

    // --- AUDIO ALARM SYSTEM ---
    function playRetroShinyChime() {
      try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const notes = [880, 1320, 1760, 2200];
        
        notes.forEach((freq, index) => {
          setTimeout(() => {
            const osc = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
            
            gainNode.gain.setValueAtTime(0.12, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.35);
            
            osc.connect(gainNode);
            gainNode.connect(audioCtx.destination);
            
            osc.start();
            osc.stop(audioCtx.currentTime + 0.4);
          }, index * 90);
        });
      } catch (e) {
        console.warn("Audio blocked. Click on the webpage to enable sound.", e);
      }
    }

    // --- VISUAL NOTIFICATION OVERLAY ---
    function showShinyOverlay(name, spriteUrl) {
      if (document.getElementById('shiny-detector-overlay')) return;

      const overlay = document.createElement('div');
      overlay.id = 'shiny-detector-overlay';
      overlay.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: rgba(15, 8, 25, 0.96);
        border: 3px solid gold;
        border-radius: 12px;
        box-shadow: 0 0 35px gold, inset 0 0 15px rgba(255, 215, 0, 0.2);
        z-index: 999999;
        padding: 24px;
        text-align: center;
        color: white;
        font-family: 'Outfit', 'Inter', system-ui, -apple-system, sans-serif;
        animation: shinyPop 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
      `;

      if (!document.getElementById('shiny-detector-styles')) {
        const style = document.createElement('style');
        style.id = 'shiny-detector-styles';
        style.textContent = `
          @keyframes shinyPop {
            0% { transform: translate(-50%, -50%) scale(0.6); opacity: 0; }
            100% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
          }
          @keyframes shinySparkle {
            0% { transform: scale(1); filter: drop-shadow(0 0 5px gold); }
            50% { transform: scale(1.1); filter: drop-shadow(0 0 25px gold); }
            100% { transform: scale(1); filter: drop-shadow(0 0 5px gold); }
          }
        `;
        document.head.appendChild(style);
      }

      overlay.innerHTML = `
        <h1 style="color: gold; margin: 0 0 8px 0; font-size: 26px; text-shadow: 0 0 10px gold; font-weight: 800; letter-spacing: 1px;">✨ SHINY SPOTTED! ✨</h1>
        <p style="margin: 0 0 16px 0; font-size: 15px; color: #f0f0f0;">A shiny <strong>${name}</strong> has appeared!</p>
        <div style="background: rgba(255, 255, 255, 0.05); border: 1px dashed rgba(255, 215, 0, 0.3); border-radius: 8px; padding: 16px; margin-bottom: 18px; display: inline-block;">
          <img src="${spriteUrl || ''}" style="width: 110px; height: 110px; image-rendering: pixelated; animation: shinySparkle 1.6s infinite ease-in-out;" alt="${name}" onerror="this.src='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/poke-ball.png'">
        </div>
        <br>
        <button id="btn-close-shiny-detector" style="
          background: linear-gradient(135deg, gold, #ffaa00);
          color: black;
          border: none;
          padding: 10px 28px;
          font-size: 14px;
          font-weight: bold;
          border-radius: 6px;
          cursor: pointer;
          box-shadow: 0 4px 15px rgba(255, 170, 0, 0.45);
          transition: transform 0.1s;
        ">Claim It!</button>
      `;

      document.body.appendChild(overlay);

      const btn = document.getElementById('btn-close-shiny-detector');
      btn.onmousedown = () => btn.style.transform = 'scale(0.95)';
      btn.onclick = () => overlay.remove();
    }

    // --- CENTRAL ALERT DISPATCHER ---
    function triggerShinyAlert(pokemon) {
      const now = Date.now();
      if (now - lastShinyTriggeredTime < 2000) return;
      lastShinyTriggeredTime = now;

      console.log(
        `%c✨ SHINY DETECTED! ✨\n%cName: %c${pokemon.name}\n%cLevel: %c${pokemon.level || 'N/A'}\n%cSprite: %c${pokemon.spriteUrl || 'N/A'}`,
        "color: gold; font-size: 20px; font-weight: bold; text-shadow: 0 0 8px gold; background-color: #1a000c; padding: 8px 16px; border: 1px solid gold; border-radius: 4px;",
        "color: #aaa; font-size: 13px;", "color: gold; font-size: 14px; font-weight: bold;",
        "color: #aaa; font-size: 13px;", "color: #fff; font-size: 13px;",
        "color: #aaa; font-size: 13px;", "color: #4af; font-size: 11px;"
      );

      playRetroShinyChime();
      showShinyOverlay(pokemon.name, pokemon.spriteUrl);
    }

    // --- AUTOMATION UTILITIES ---
    const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

    function updateStatus(text) {
      const statusEl = document.getElementById('autopilot-status');
      if (statusEl) statusEl.textContent = text;
      console.log(`%c[Autopilot]: ${text}`, "color: #00b0ff; font-style: italic;");
    }

    function updateAttemptsDisplay() {
      const attemptsEl = document.getElementById('autopilot-attempts');
      if (attemptsEl) attemptsEl.textContent = attempts;
    }

    // --- CHROMIUM BACKGROUND KEEP-ALIVE HACK ---
    // Instantiates a silent oscillator hooked to the AudioContext.
    // Chromium exempts any media-playing tab from background timer throttling.
    function startBackgroundKeepAlive() {
      try {
        if (keepAliveAudioCtx) return;
        keepAliveAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
        keepAliveOscillator = keepAliveAudioCtx.createOscillator();
        const silentGain = keepAliveAudioCtx.createGain();
        
        silentGain.gain.setValueAtTime(0.0, keepAliveAudioCtx.currentTime); // 100% Muted / Silent
        
        keepAliveOscillator.connect(silentGain);
        silentGain.connect(keepAliveAudioCtx.destination);
        
        keepAliveOscillator.start();
        console.log("🟢 [Keep-Alive Engine] Silent background AudioContext initialized.");
      } catch (e) {
        console.warn("Could not start keep-alive audio context:", e);
      }
    }

    function stopBackgroundKeepAlive() {
      try {
        if (keepAliveOscillator) {
          keepAliveOscillator.stop();
          keepAliveOscillator.disconnect();
          keepAliveOscillator = null;
        }
        if (keepAliveAudioCtx) {
          keepAliveAudioCtx.close();
          keepAliveAudioCtx = null;
        }
        console.log("🔴 [Keep-Alive Engine] Silent background AudioContext deactivated.");
      } catch (e) {}
    }

    // --- CORE SHINY DETECTION ENGINE ---
    function detectShinyInChoices(container, respectTarget = false) {
      const cards = container.querySelectorAll('.poke-card, .pc-slot');
      let targetShinyFound = false;

      // Get target filter
      const targetInput = document.getElementById('autopilot-target');
      const targetName = (respectTarget && targetInput) ? targetInput.value.trim().toLowerCase() : '';
      
      cards.forEach(card => {
        if (card.closest('.pc-box') || card.closest('.pc-slot-owned')) return;
        
        const screen = card.closest('.screen');
        if (screen && !screen.classList.contains('active')) return;
        if (card.offsetParent === null) return;
        
        const hasShinyBadge = card.querySelector('.shiny-badge');
        const hasShinySprite = card.querySelector('.poke-sprite.shiny, img[src*="/shiny/"]');
        
        if (hasShinyBadge || hasShinySprite) {
          const img = card.querySelector('img');
          const spriteUrl = img ? img.src : '';
          
          const nameEl = card.querySelector('.poke-name, .name, .pc-slot-name');
          const name = nameEl ? nameEl.textContent.replace(/[✨★?]/g, '').trim() : "Shiny Pokémon";
          
          const lvlEl = card.querySelector('.poke-level, .lv, .pc-slot-lv');
          const level = lvlEl ? lvlEl.textContent.replace(/[^\d]/g, '') : 'N/A';
          
          // Match condition
          const isMatch = !targetName || name.toLowerCase() === targetName || name.toLowerCase().includes(targetName);

          if (isMatch) {
            targetShinyFound = true;
            triggerShinyAlert({ name, spriteUrl, level });
          } else {
            if (isRunning) {
              console.log(`%c[Autopilot]: Found shiny ${name}, but it does not match target "${targetName}". Skipping...`, "color: #ff9900;");
              updateStatus(`Skipping shiny ${name} (mismatch)`);
            }
          }
        }
      });

      return targetShinyFound;
    }

    function runPassiveScan() {
      const catchChoices = document.getElementById('catch-choices');
      if (catchChoices) detectShinyInChoices(catchChoices, false);

      const shinyContent = document.getElementById('shiny-content');
      if (shinyContent) detectShinyInChoices(shinyContent, false);

      const starterChoices = document.getElementById('starter-choices');
      if (starterChoices) detectShinyInChoices(starterChoices, false);
    }

    // --- AUTOMATION UI DELAYS INTEGRATION ---
    function updateDelayFieldsFromCurrentMode() {
      const speedEl = document.getElementById('autopilot-speed');
      const preset = speedEl ? speedEl.value : 'hyperreset';
      const del = window.shinyAutopilotDelays[preset] || window.shinyAutopilotDelays.hyperreset;

      const catchEl = document.getElementById('delay-catch');
      const resetEl = document.getElementById('delay-reset');
      const mapEl = document.getElementById('delay-map');

      if (catchEl) catchEl.value = del.settleCatch;
      if (resetEl) resetEl.value = del.reset;
      if (mapEl) mapEl.value = del.map;
    }

    function syncDelaysFromInputs() {
      const speedEl = document.getElementById('autopilot-speed');
      const preset = speedEl ? speedEl.value : 'hyperreset';
      const del = window.shinyAutopilotDelays[preset];

      if (!del) return;

      const catchVal = parseInt(document.getElementById('delay-catch')?.value, 10);
      const resetVal = parseInt(document.getElementById('delay-reset')?.value, 10);
      const mapVal = parseInt(document.getElementById('delay-map')?.value, 10);

      if (!isNaN(catchVal)) del.settleCatch = catchVal;
      if (!isNaN(resetVal)) del.reset = resetVal;
      if (!isNaN(mapVal)) del.map = mapVal;
    }

    // --- AUTOMATION CYCLE ---
    async function runAutomationCycle() {
      if (!isRunning) return;

      const speedEl = document.getElementById('autopilot-speed');
      const preset = speedEl ? speedEl.value : 'hyperreset';
      const del = getActiveDelays();

      try {
        const catchScreen = document.getElementById('catch-screen');
        const isCatchActive = catchScreen && catchScreen.classList.contains('active') && catchScreen.offsetParent !== null;

        if (isCatchActive) {
          updateStatus("Analyzing choices...");
          await delay(del.settleCatch); 

          // Check 1: Scan initially generated options (Respect Target)
          if (detectShinyInChoices(document.getElementById('catch-choices'), true)) {
            updateStatus("✨ TARGET SHINY SPOTTED! Autopilot Off! ✨");
            stopAutomation();
            return;
          }

          if (preset === 'instareset' || preset === 'hyperreset') {
            // Instant Reset Modes: skips rerolls and skip animations entirely!
            updateStatus("No shiny. Triggering instant reset...");
            attempts++;
            localStorage.setItem('shiny_detector_attempts', attempts);
            updateAttemptsDisplay();

            if (typeof confirmResetRun === 'function') {
              confirmResetRun();
            } else {
              const resetBtn = document.querySelector('button[title="Restart run"]');
              if (resetBtn) resetBtn.click();
            }

            await delay(del.reset);
          } else {
            // Standard Modes: includes rerolls and skip animations
            let rerollBtn;
            let rerollsPerformed = false;
            
            while (isRunning && (rerollBtn = document.querySelector('#catch-choices .reroll-btn:not(:disabled)'))) {
              updateStatus("Rerolling choice slot...");
              rerollsPerformed = true;
              rerollBtn.click();
              await delay(del.reroll); 
            }

            if (rerollsPerformed && isRunning) {
              updateStatus("Re-analyzing post-reroll choices...");
              await delay(50); // Minimal rendering tick
              
              if (detectShinyInChoices(document.getElementById('catch-choices'), true)) {
                updateStatus("✨ TARGET SHINY SPOTTED AFTER REROLL! Autopilot Off! ✨");
                stopAutomation();
                return;
              }
            }

            if (!isRunning) return;

            // Skip encounter
            updateStatus("Fleeing encounter...");
            const skipBtn = document.getElementById('btn-skip-catch');
            if (skipBtn) {
              skipBtn.click();
              await delay(del.skip); 
            }

            // Reset game
            attempts++;
            localStorage.setItem('shiny_detector_attempts', attempts);
            updateAttemptsDisplay();
            updateStatus(`Resetting run (Attempt #${attempts})...`);

            if (typeof confirmResetRun === 'function') {
              confirmResetRun();
            } else {
              const resetBtn = document.querySelector('button[title="Restart run"]');
              if (resetBtn) resetBtn.click();
            }

            await delay(del.reset); 
          }
        } else {
          updateStatus("Scanning map nodes...");

          const groups = Array.from(document.querySelectorAll('#map-container g'));
          const catchGroup = groups.find(g => {
            const isClickable = g.style.cursor === 'pointer';
            const img = g.querySelector('image');
            if (!img) return false;
            const href = img.getAttribute('href') || '';
            return isClickable && (href.includes('catchPokemon') || href.includes('pokeball'));
          });

          if (catchGroup) {
            updateStatus("Catch node located. Entering...");
            catchGroup.dispatchEvent(new MouseEvent('click', { bubbles: true }));
            await delay(del.map); 
          } else {
            updateStatus("Waiting for map or Catch node...");
            await delay(del.retry);
          }
        }
      } catch (e) {
        console.error("Autopilot encounter error:", e);
        updateStatus("Error. Resuming loop shortly...");
        await delay(1000);
      }

      if (isRunning) {
        runAutomationCycle();
      }
    }

    // --- AUTOMATION UI CONTROLLER ---
    function startAutomation() {
      if (isRunning) return;
      isRunning = true;
      
      const toggleBtn = document.getElementById('btn-autopilot-toggle');
      if (toggleBtn) {
        toggleBtn.textContent = "Stop";
        toggleBtn.style.background = "linear-gradient(135deg, #ff1744, #d50000)";
        toggleBtn.style.boxShadow = "0 4px 10px rgba(213, 0, 0, 0.3)";
      }

      const indicator = document.getElementById('autopilot-indicator');
      if (indicator) {
        indicator.style.background = "#00e676";
        indicator.style.boxShadow = "0 0 8px #00e676";
      }

      updateStatus("Engaged. Initiating cycle...");
      
      // Start silent background keep-alive to bypass Chromium timer throttling!
      startBackgroundKeepAlive();
      
      runAutomationCycle();
    }

    // --- DEACTIVATE ---
    function stopAutomation() {
      if (!isRunning) return;
      isRunning = false;

      const toggleBtn = document.getElementById('btn-autopilot-toggle');
      if (toggleBtn) {
        toggleBtn.textContent = "Start";
        toggleBtn.style.background = "linear-gradient(135deg, #00b0ff, #0076ff)";
        toggleBtn.style.boxShadow = "0 4px 10px rgba(0, 118, 255, 0.3)";
      }

      const indicator = document.getElementById('autopilot-indicator');
      if (indicator) {
        indicator.style.background = "red";
        indicator.style.boxShadow = "0 0 8px red";
      }

      // Stop background keep-alive audio context
      stopBackgroundKeepAlive();

      updateStatus("Autopilot Disengaged.");
    }

    // --- PANEL DOM INJECTION ---
    function createAutopilotPanel() {
      if (document.getElementById('shiny-autopilot-panel')) return;

      const panel = document.createElement('div');
      panel.id = 'shiny-autopilot-panel';
      panel.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: rgba(20, 8, 32, 0.88);
        border: 2px solid gold;
        border-radius: 12px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.6), 0 0 15px rgba(255, 215, 0, 0.25);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        z-index: 99999;
        padding: 16px;
        width: 240px;
        color: white;
        font-family: 'Outfit', 'Inter', system-ui, sans-serif;
        box-sizing: border-box;
      `;

      panel.innerHTML = `
        <div style="font-weight: 800; font-size: 14px; color: gold; text-shadow: 0 0 5px gold; margin-bottom: 12px; display: flex; align-items: center; justify-content: space-between;">
          <span>✨ SHINY AUTOPILOT</span>
          <span id="autopilot-indicator" style="width: 8px; height: 8px; background: red; border-radius: 50%; box-shadow: 0 0 8px red; transition: all 0.3s;"></span>
        </div>
        
        <div style="font-size: 12px; margin-bottom: 8px; display: flex; justify-content: space-between;">
          <span style="color: #ccc;">Attempts:</span>
          <span id="autopilot-attempts" style="font-weight: bold; color: #fff;">${attempts}</span>
        </div>

        <div style="font-size: 11px; margin-bottom: 8px; display: flex; justify-content: space-between; align-items: center;">
          <span style="color: #ccc;">Speed:</span>
          <select id="autopilot-speed" style="background: #200820; color: gold; border: 1px solid gold; border-radius: 4px; padding: 2px 6px; font-size: 10px; font-weight: bold; cursor: pointer; outline: none;">
            <option value="hyperreset" selected>⚡ Hyper-Reset (Max Speed)</option>
            <option value="instareset">⚡ Insta-Reset (Safe Speed)</option>
            <option value="hyper">⚡ Hyper (With Rerolls)</option>
            <option value="turbo">🚀 Turbo</option>
            <option value="cruising">🚢 Cruising</option>
          </select>
        </div>

        <div style="font-size: 11px; margin-bottom: 8px; display: flex; flex-direction: column; gap: 4px;">
          <span style="color: #ccc;">Target Shiny (Optional):</span>
          <input id="autopilot-target" type="text" placeholder="e.g. Charmander" style="
            background: #200820;
            color: gold;
            border: 1px solid gold;
            border-radius: 4px;
            padding: 4px 8px;
            font-size: 10px;
            font-weight: bold;
            outline: none;
            box-sizing: border-box;
            width: 100%;
          " />
        </div>

        <div style="font-size: 11px; margin-bottom: 10px; border-top: 1px solid rgba(255,255,255,0.15); padding-top: 8px;">
          <div style="font-weight: bold; color: gold; margin-bottom: 6px; font-size: 10px; text-shadow: 0 0 3px gold;">CUSTOM DELAYS (ms)</div>
          <div style="display: flex; gap: 6px; margin-bottom: 6px;">
            <div style="flex: 1; display: flex; flex-direction: column; gap: 2px;">
              <span style="color: #aaa; font-size: 8px;">Catch:</span>
              <input id="delay-catch" type="number" style="background: #200820; color: white; border: 1px solid rgba(255, 215, 0, 0.4); border-radius: 4px; padding: 2px 4px; font-size: 9px; font-weight: bold; text-align: center; width: 100%; box-sizing: border-box; outline: none;" />
            </div>
            <div style="flex: 1; display: flex; flex-direction: column; gap: 2px;">
              <span style="color: #aaa; font-size: 8px;">Reset:</span>
              <input id="delay-reset" type="number" style="background: #200820; color: white; border: 1px solid rgba(255, 215, 0, 0.4); border-radius: 4px; padding: 2px 4px; font-size: 9px; font-weight: bold; text-align: center; width: 100%; box-sizing: border-box; outline: none;" />
            </div>
            <div style="flex: 1; display: flex; flex-direction: column; gap: 2px;">
              <span style="color: #aaa; font-size: 8px;">Map:</span>
              <input id="delay-map" type="number" style="background: #200820; color: white; border: 1px solid rgba(255, 215, 0, 0.4); border-radius: 4px; padding: 2px 4px; font-size: 9px; font-weight: bold; text-align: center; width: 100%; box-sizing: border-box; outline: none;" />
            </div>
          </div>
        </div>
        
        <div style="font-size: 11px; margin-bottom: 16px; display: flex; justify-content: space-between;">
          <span style="color: #aaa;">Status:</span>
          <span id="autopilot-status" style="color: #ffaa00; font-weight: 500; font-style: italic; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 170px;">Stopped</span>
        </div>

        <div style="display: flex; gap: 8px;">
          <button id="btn-autopilot-toggle" style="
            flex: 1;
            background: linear-gradient(135deg, #00b0ff, #0076ff);
            color: white;
            border: none;
            padding: 8px 0;
            font-weight: bold;
            font-size: 12px;
            border-radius: 6px;
            cursor: pointer;
            transition: all 0.2s;
            box-shadow: 0 4px 10px rgba(0, 118, 255, 0.3);
          ">Start</button>
          
          <button id="btn-autopilot-reset" style="
            background: rgba(255, 255, 255, 0.1);
            color: #ccc;
            border: 1px solid rgba(255, 255, 255, 0.2);
            padding: 8px 12px;
            font-size: 11px;
            border-radius: 6px;
            cursor: pointer;
            transition: all 0.2s;
          " title="Reset Attempt Count">Reset</button>
        </div>
      `;

      document.body.appendChild(panel);

      const toggleBtn = document.getElementById('btn-autopilot-toggle');
      const resetBtn = document.getElementById('btn-autopilot-reset');
      const targetInput = document.getElementById('autopilot-target');
      const speedEl = document.getElementById('autopilot-speed');

      toggleBtn.onclick = () => {
        if (isRunning) stopAutomation();
        else startAutomation();
      };

      resetBtn.onclick = () => {
        attempts = 0;
        localStorage.setItem('shiny_detector_attempts', '0');
        updateAttemptsDisplay();
        updateStatus("Counter reset.");
      };

      if (targetInput) {
        targetInput.value = localStorage.getItem('shiny_detector_target') || '';
        targetInput.addEventListener('input', () => {
          localStorage.setItem('shiny_detector_target', targetInput.value.trim());
        });
      }

      // Initialise and sync delay fields
      updateDelayFieldsFromCurrentMode();
      
      if (speedEl) {
        speedEl.addEventListener('change', () => {
          updateDelayFieldsFromCurrentMode();
          updateStatus(`Preset changed to ${speedEl.value}`);
        });
      }

      ['delay-catch', 'delay-reset', 'delay-map'].forEach(id => {
        const input = document.getElementById(id);
        if (input) {
          input.addEventListener('input', syncDelaysFromInputs);
        }
      });

      updateAttemptsDisplay();
    }

    // --- PASSIVE MUTATION RUNTIME ENGINE ---
    let scanPending = false;
    const observer = new MutationObserver(() => {
      if (scanPending) return;
      scanPending = true;
      requestAnimationFrame(() => {
        if (!isRunning) runPassiveScan();
        scanPending = false;
      });
    });

    observer.observe(document.body, { childList: true, subtree: true });

    // Initialise Panel UI
    createAutopilotPanel();
    
    // Initial passive scan
    if (!isRunning) runPassiveScan();
  })();
}
