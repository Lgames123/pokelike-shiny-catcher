# ⚡ Pokelike Shiny Catcher & Autopilot

A **Brave / Chrome Browser Extension (Manifest V3)** designed to automate wild encounters and catch target shiny Pokémon

![Shiny Autopilot Demonstration](demo.gif)

---

## Functions

* **Real-time Shiny Detector:** Displays a beautiful, custom golden sparkle overlay and plays a synthesized ascending retro chime the exact millisecond a shiny Pokémon is encountered.
* **Toglable Autopilot UI:** Injects a sleek, glassmorphic control panel directly into the top-right corner of the game screen.
* **Hyper-Speed & Custom Delays:** Features multiple pre-configured speed profiles ranging from slow cruising up to full hyper-speed, as well as a **Custom Delays (ms)** panel to live-adjust your loop speed down to the millisecond!
* **Hyper-Reset Mode:** Automatically skips all choice rerolls, skip-screen animations, and map transitions to trigger an instant restart immediately from the catch choices screen. 
* **Target Shiny Hunting:** Type any part of a Pokémon's name (fully case-insensitive). If filled, the autopilot will automatically skip non-target shinies and **only** stop when your target is found! If left blank, it catches any shiny.
* **Programmatic Focus Emulation:** Automatically emulates a focused page by overriding `document.hasFocus()` and page visibility APIs, preventing the game from freezing when you click on other windows.

---

## Installation 

1. Download or clone this repository: `pokelike-shiny-catcher`.
2. Open **Brave** (or Chrome) and navigate to `brave://extensions` (or `chrome://extensions`).
3. Toggle the **Developer mode** switch in the top-right corner to **ON**.
4. Click the **Load unpacked** button in the top-left corner.
5. Select this repository's folder (`pokelike-shiny-catcher`).

---

## Background Play

### Option A: Emulate Focused Page
1. Press CTRL+SHIFT+P
2. Paste the command: Emulate a focused page
3. Press ENTER
4. Repeat every time browser is closed

---

### Option B: Launch Parameters on Shortcut
1. Close Brave completely.
2. **Right-click** on your Brave icon
3. Click **`Properties`**.
4. Edit the two fields exactly as shown below:
   * **Target:** Append a space at the end of the text (after the quotes) and paste:
     ```text
     --disable-backgrounding-occluded-windows --disable-background-timer-throttling
     ```
     *Example Target string:*
     `"C:\Program Files\BraveSoftware\Brave-Browser\Application\brave.exe" --disable-backgrounding-occluded-windows --disable-background-timer-throttling`
   * **Start in:** Ensure it points to the executable directory:
     ```text
     "C:\Program Files\BraveSoftware\Brave-Browser\Application"
     ```
6. Click **Apply** and **OK**, then launch Brave from that taskbar icon
