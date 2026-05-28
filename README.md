# ⚡ Pokelike Shiny Catcher & Autopilot

A modern, highly optimized **Brave / Chrome Browser Extension (Manifest V3)** designed to automate wild encounters and catch target shiny Pokémon at lightning speed.

![Shiny Autopilot Demonstration](demo.gif)

---

## 🚀 Features & Functions

* **Real-time Shiny Detector:** Displays a beautiful, custom golden sparkle overlay and plays a synthesized ascending retro chime the exact millisecond a shiny Pokémon is encountered.
* **Toglable Autopilot UI:** Injects a sleek, glassmorphic control panel directly into the top-right corner of the game screen.
* **Hyper-Speed & Custom Delays:** Features multiple pre-configured speed profiles ranging from slow cruising up to full hyper-speed, as well as a **Custom Delays (ms)** panel to live-adjust your loop speed down to the millisecond!
* **⚡ Hyper-Reset Mode:** Automatically skips all choice rerolls, skip-screen animations, and map transitions to trigger an instant restart immediately from the catch choices screen. 
* **Target Shiny Hunting:** Type any part of a Pokémon's name (fully case-insensitive). If filled, the autopilot will automatically skip non-target shinies and **only** stop when your target is found! If left blank, it catches any shiny.
* **Programmatic Focus Emulation:** Automatically emulates a focused page by overriding `document.hasFocus()` and page visibility APIs, preventing the game from freezing when you click on other windows.

---

## 📁 Installation Guide

1. Download or clone this repository: `pokelike-shiny-catcher`.
2. Open **Brave** (or Chrome) and navigate to `brave://extensions` (or `chrome://extensions`).
3. Toggle the **Developer mode** switch in the top-right corner to **ON**.
4. Click the **Load unpacked** button in the top-left corner.
5. Select this repository's folder (`pokelike-shiny-catcher`).
6. **CRITICAL STEP FOR LOCAL PLAY:**
   If you open your Pokémon game directly from your local computer files (e.g., the URL is `file:///C:/Users/.../index.html`):
   * Click the **Details** button on the *Shiny Autopilot & Detector* extension card.
   * Scroll down and toggle **Allow access to file URLs** to **ON**.

---

## 💤 Background & Minimized Play (Two Options)

Modern browsers freeze background threads to save resources when you minimize a window. To run your automated farm at **full speed in the background**, use one of the following two options:

### Option A: The Virtual Desktop Trick (Easiest - No settings required!)
This is a native Windows productivity trick that bypasses Brave's sleep checks entirely without needing any browser setup:

1. Press **`Win + Tab`** on your keyboard to open Windows Task View.
2. Click **`New Desktop`** at the top of your screen to create a second virtual desktop ("Desktop 2").
3. Switch to Desktop 2, open Brave, load the game, and start the Autopilot. **Do not minimize the window**—leave it fully open on Desktop 2.
4. Press **`Ctrl + Win + Left Arrow`** to return to your main Desktop 1.
5. You can now work, play games, or browse on Desktop 1 at full speed! Brave on Desktop 2 is treated as active and visible, farming encounters at maximum speed behind the scenes.
   *(Press `Ctrl + Win + Right Arrow` to slide back and check your attempts!)*

---

### Option B: The Pinned Taskbar Launch Shortcut (Permanent Fix)
If you want to physically minimize the Brave window to your taskbar on your main desktop:

1. Close Brave completely.
2. **Right-click** on your pinned Brave icon on the taskbar.
3. In the popup list, **right-click** directly on the **`Brave`** (or *Brave Browser*) application name located just above *"Unpin from taskbar"*.
4. Click **`Properties`** (*Propriedades*).
5. Edit the two fields exactly as shown below:
   * **Target (`Destino`):** Append a space at the end of the text (after the quotes) and paste:
     ```text
     --disable-backgrounding-occluded-windows --disable-background-timer-throttling
     ```
     *Example Target string:*
     `"C:\Program Files\BraveSoftware\Brave-Browser\Application\brave.exe" --disable-backgrounding-occluded-windows --disable-background-timer-throttling`
   * **Start in (`Iniciar em`):** Ensure it points to the executable directory:
     ```text
     "C:\Program Files\BraveSoftware\Brave-Browser\Application"
     ```
6. Click **Apply** and **OK**, then launch Brave from that taskbar icon!
