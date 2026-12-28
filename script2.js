/* ========= DUCTBOT - DASHBOARD JAVASCRIPT ========= */

/* 1. ELEMENTS */
const $id = id => document.getElementById(id);
const forwardBtn = $id("forward"), backwardBtn = $id("backward");
const leftBtn = $id("left"), rightBtn = $id("right"), stopBtn = $id("stop");
const emergencyBtn = $id("emergency-stop");
const speedSlider = $id("speed"), speedValue = $id("speed-value");
const robotSpeedValue = $id("robot-speed-value");
const modeButtons = document.querySelectorAll(".mode-btn");
const joystick = $id("joystick"), joystickThumb = $id("joystick-thumb");
const brushStartBtn = $id("brush-start"), brushStopBtn = $id("brush-stop");
const brushStatus = $id("brush-status");
const lightToggleBtn = $id("light-toggle"), lightStatus = $id("light-status");
const activityContent = $id("activity-content"), clearHistoryBtn = $id("clear-history");
const distanceValue = $id("distance-value"), obstacleValue = $id("obstacle-value");

/* 2. ROBOT STATE */
let currentMovement = "STOPPED";
let currentSpeed = 50;
let brushOn = false;
let lightOn = false;
let emergencyActive = false;
let obstacleDetected = false;
let currentMode = "pc";
let joystickPointerId = null;
const pressedKeys = new Set();

/* Phone = touch screen AND small width */
const isMobile = window.matchMedia("(hover: none) and (pointer: coarse) and (max-width: 1024px)");
const markPhone = () => document.documentElement.classList.toggle("phone", isMobile.matches);
markPhone();
isMobile.addEventListener("change", markPhone);

/* 3. SYSTEM HISTORY */
function makeEl(tag, className, text) {
    const el = document.createElement(tag);
    el.className = className;
    if (text) el.textContent = text;
    return el;
}

function addHistory(message, category = "SYSTEM") {
    if (!activityContent) return;
    activityContent.querySelector(".empty-history")?.remove();

    const entry = makeEl("div", "history-entry");
    const details = makeEl("div", "history-details");
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

    details.append(makeEl("span", "history-message", message), makeEl("span", "history-category", category));
    entry.append(details, makeEl("span", "history-time", time));
    activityContent.prepend(entry);
}

clearHistoryBtn?.addEventListener("click", () => {
    activityContent?.replaceChildren(makeEl("p", "empty-history", "System waiting for initialization..."));
});

addHistory("Dashboard initialized", "SYSTEM");

/* 4. MOVEMENT */
function moveRobot(direction) {
    if (emergencyActive) return;
    if (obstacleDetected && direction === "FORWARD") {
        stopRobot();
        return;
    }
    if (currentMovement === direction) return;

    currentMovement = direction;
    console.log("Robot movement:", direction);
    addHistory("Robot moving " + direction, "MOVEMENT");
    updateRobotSpeed();
}

function stopRobot() {
    if (currentMovement === "STOPPED") return;
    currentMovement = "STOPPED";
    console.log("Robot stopped");
    addHistory("Robot movement stopped", "MOVEMENT");
    updateRobotSpeed();
}

function updateRobotSpeed() {
    if (robotSpeedValue) {
        robotSpeedValue.textContent = currentMovement === "STOPPED" ? "0%" : currentSpeed + "%";
    }
}

/* 5. PC DIRECTION BUTTONS */
function setupMovementButton(button, direction) {
    if (!button) return;

    button.addEventListener("pointerdown", (event) => {
        if (currentMode !== "pc" || isMobile.matches) return;
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        moveRobot(direction);
    });

    const release = () => {
        if (currentMovement === direction) stopRobot();
    };
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(type => button.addEventListener(type, release));
}

setupMovementButton(forwardBtn, "FORWARD");
setupMovementButton(backwardBtn, "BACKWARD");
setupMovementButton(leftBtn, "LEFT");
setupMovementButton(rightBtn, "RIGHT");

stopBtn?.addEventListener("click", () => {
    pressedKeys.clear();
    stopRobot();
});

/* 6. KEYBOARD */
function isTyping(event) {
    const el = event.target;
    return ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) || el.isContentEditable;
}

function updateKeyboardMovement() {
    if (currentMode !== "pc" || isMobile.matches || emergencyActive) return;

    if (pressedKeys.has("w")) moveRobot("FORWARD");
    else if (pressedKeys.has("s")) moveRobot("BACKWARD");
    else if (pressedKeys.has("a")) moveRobot("LEFT");
    else if (pressedKeys.has("d")) moveRobot("RIGHT");
    else stopRobot();
}

document.addEventListener("keydown", (event) => {
    if (isTyping(event)) return;
    const key = event.key.toLowerCase();
    if (currentMode !== "pc" || isMobile.matches) return;

    if (["w", "a", "s", "d", " "].includes(key)) event.preventDefault();
    if (event.repeat && ["e", "f"].includes(key)) return;

    if (key === " ") {
        pressedKeys.clear();
        stopRobot();
    } else if (key === "e") {
        toggleBrush();
    } else if (key === "f") {
        toggleLight();
    } else if (["w", "a", "s", "d"].includes(key)) {
        pressedKeys.add(key);
        updateKeyboardMovement();
    }
});

document.addEventListener("keyup", (event) => {
    const key = event.key.toLowerCase();
    if (["w", "a", "s", "d"].includes(key)) {
        pressedKeys.delete(key);
        updateKeyboardMovement();
    }
});

function releaseAll() {
    pressedKeys.clear();
    joystickPointerId = null;
    if (joystickThumb) joystickThumb.style.transform = "";
    stopRobot();
}

window.addEventListener("blur", releaseAll);
document.addEventListener("visibilitychange", () => {
    if (document.hidden) releaseAll();
});

/* 7. PC OPERATING MODES */
function markModeButtons(mode) {
    modeButtons.forEach(b => b.classList.toggle("active", b.dataset.mode === mode));
}

function setOperatingMode(mode) {
    if (isMobile.matches) return;
    currentMode = mode;
    document.body.classList.toggle("mode-display", mode === "display");
    markModeButtons(mode);
    pressedKeys.clear();
    stopRobot();
    addHistory(mode === "pc" ? "PC Control Mode activated" : "Display Only Mode activated", "SYSTEM");
}

modeButtons.forEach(b => b.addEventListener("click", () => setOperatingMode(b.dataset.mode)));

/* 8. SPEED */
function updateSpeed() {
    currentSpeed = Number(speedSlider.value);
    if (speedValue) speedValue.textContent = currentSpeed + "%";
    updateRobotSpeed();
}

if (speedSlider) {
    speedSlider.addEventListener("input", updateSpeed);
    speedSlider.addEventListener("change", () => addHistory("Motor speed set to " + currentSpeed + "%", "MOTOR"));
    updateSpeed();
}

/* 9. BRUSH */
function updateBrushStatus() {
    if (brushStatus) brushStatus.textContent = brushOn ? "Brush: ON" : "Brush: OFF";
}

function toggleBrush() {
    if (emergencyActive) return;
    brushOn = !brushOn;
    updateBrushStatus();
    addHistory(brushOn ? "Cleaning brush turned ON" : "Cleaning brush turned OFF", "CLEANING");
    console.log("Brush:", brushOn ? "ON" : "OFF");
}

function startBrush() {
    if (emergencyActive || brushOn) return;
    brushOn = true;
    updateBrushStatus();
    addHistory("Cleaning brush started", "CLEANING");
}

function stopBrush() {
    if (!brushOn) return;
    brushOn = false;
    updateBrushStatus();
    addHistory("Cleaning brush stopped", "CLEANING");
}

brushStartBtn?.addEventListener("click", startBrush);
brushStopBtn?.addEventListener("click", stopBrush);

/* 10. FLASHLIGHT */
function updateLightStatus() {
    if (lightStatus) lightStatus.textContent = lightOn ? "Light: ON" : "Light: OFF";
    if (lightToggleBtn) {
        lightToggleBtn.textContent = lightOn ? "LIGHT ON" : "LIGHT OFF";
        lightToggleBtn.classList.toggle("active", lightOn);
        lightToggleBtn.setAttribute("aria-pressed", String(lightOn));
    }
}

function toggleLight() {
    if (emergencyActive) return;
    lightOn = !lightOn;
    updateLightStatus();
    addHistory(lightOn ? "COB LED turned ON" : "COB LED turned OFF", "LIGHTING");
}

lightToggleBtn?.addEventListener("click", toggleLight);

/* 11. EMERGENCY STOP */
function emergencyStop() {
    emergencyActive = true;
    releaseAll();
    stopBrush();
    lightOn = false;
    updateLightStatus();
    addHistory("EMERGENCY STOP ACTIVATED", "SAFETY");
    console.warn("Emergency stop activated");
    alert("EMERGENCY STOP ACTIVATED\n\nMovement and simulated actuators have been stopped.");
}

emergencyBtn?.addEventListener("click", emergencyStop);

/* 12. MOBILE JOYSTICK */
if (joystick && joystickThumb) {
    const maxDistance = 48;
    const threshold = 18;

    const resetJoystick = () => {
        joystickThumb.style.transform = "";
        joystickPointerId = null;
        stopRobot();
    };

    const handleJoystick = (event) => {
        if (emergencyActive) return;
        const rect = joystick.getBoundingClientRect();
        let x = event.clientX - rect.left - rect.width / 2;
        let y = event.clientY - rect.top - rect.height / 2;
        const distance = Math.hypot(x, y);

        if (distance > maxDistance) {
            x = (x / distance) * maxDistance;
            y = (y / distance) * maxDistance;
        }
        joystickThumb.style.transform = `translate(${x}px, ${y}px)`;

        if (Math.abs(x) < threshold && Math.abs(y) < threshold) stopRobot();
        else if (Math.abs(x) > Math.abs(y)) moveRobot(x > 0 ? "RIGHT" : "LEFT");
        else moveRobot(y > 0 ? "BACKWARD" : "FORWARD");
    };

    joystick.addEventListener("pointerdown", (event) => {
        if (!isMobile.matches || emergencyActive) return;
        event.preventDefault();
        joystickPointerId = event.pointerId;
        joystick.setPointerCapture(event.pointerId);
        handleJoystick(event);
    });

    joystick.addEventListener("pointermove", (event) => {
        if (event.pointerId === joystickPointerId) handleJoystick(event);
    });

    ["pointerup", "pointercancel", "lostpointercapture"].forEach(type => {
        joystick.addEventListener(type, (event) => {
            if (event.pointerId === joystickPointerId) resetJoystick();
        });
    });
}

/* 13. MOBILE STOP */
$id("mobile-stop")?.addEventListener("click", releaseAll);

/* 14. SENSOR SIMULATION */
function updateSensors() {
    const distance = Math.floor(Math.random() * 96) + 5;
    const detected = distance <= 20;

    if (distanceValue) distanceValue.textContent = distance + " cm";
    if (obstacleValue) obstacleValue.textContent = detected ? "DETECTED" : "CLEAR";

    if (detected !== obstacleDetected) {
        obstacleDetected = detected;
        addHistory(detected ? "Obstacle detected nearby" : "Obstacle area cleared", "SENSORS");
        if (detected && currentMovement === "FORWARD") stopRobot();
    }
}

updateSensors();
setInterval(updateSensors, 2000);

/* 15. CAMERA */
const cameraPanel = $id("camera"), cameraView = $id("camera-view");
const frontCamera = $id("front-camera"), rearCamera = $id("rear-camera");
const frontFeed = $id("front-feed"), rearFeed = $id("rear-feed");
const cameraModeButtons = document.querySelectorAll(".camera-mode");
const pipBtn = $id("pip-btn"), fullscreenBtn = $id("fullscreen-btn");
let currentCameraMode = "front";

function setCameraMode(mode) {
    if (!cameraView || !frontCamera || !rearCamera) return;
    currentCameraMode = mode;
    cameraModeButtons.forEach(b => b.classList.toggle("active", b.dataset.mode === mode));
    cameraView.classList.toggle("split", mode === "split");
    frontCamera.classList.toggle("active", mode === "front" || mode === "split");
    rearCamera.classList.toggle("active", mode === "rear" || mode === "split");
    console.log("Camera mode:", mode.toUpperCase());
}

cameraModeButtons.forEach(b => b.addEventListener("click", () => setCameraMode(b.dataset.mode)));
setCameraMode("front");

/* 16. FULLSCREEN */
fullscreenBtn?.addEventListener("click", async () => {
    try {
        if (!document.fullscreenElement) await cameraPanel.requestFullscreen();
        else await document.exitFullscreen();
    } catch (error) {
        console.error("Fullscreen error:", error);
    }
});

/* 17. PICTURE IN PICTURE */
pipBtn?.addEventListener("click", async () => {
    const feed = currentCameraMode === "rear" ? rearFeed : frontFeed;
    if (!feed) return;
    try {
        if (document.pictureInPictureElement) {
            await document.exitPictureInPicture();
        } else if (document.pictureInPictureEnabled && feed.readyState >= 2 && !feed.paused) {
            await feed.requestPictureInPicture();
        } else {
            alert("Camera stream is not ready for Picture-in-Picture.");
        }
    } catch (error) {
        console.error("Picture-in-Picture error:", error);
    }
});

/* 18. CAMERA STATUS */
[frontFeed, rearFeed].forEach((feed, index) => {
    if (!feed) return;
    const name = index === 0 ? "Front" : "Rear";

    feed.addEventListener("playing", () => {
        feed.classList.add("is-playing");
        addHistory(name + " camera connected", "CAMERA");
    });
    feed.addEventListener("pause", () => feed.classList.remove("is-playing"));
    feed.addEventListener("error", () => {
        feed.classList.remove("is-playing");
        addHistory(name + " camera connection error", "CAMERA");
    });
});

/* 19. RESPONSIVE MODE */
function handleScreenChange() {
    document.body.classList.remove("mode-display");
    if (isMobile.matches) {
        currentMode = "mobile";
        releaseAll();
    } else {
        currentMode = "pc";
        markModeButtons("pc");
    }
}

handleScreenChange();
isMobile.addEventListener("change", handleScreenChange);

/* 20. INITIAL STATUS */
updateBrushStatus();
updateLightStatus();
updateRobotSpeed();
console.log("DUCTBOT DASHBOARD INITIALIZED");
console.log("PC: WASD | E: Brush | F: Light | SPACE: Stop");