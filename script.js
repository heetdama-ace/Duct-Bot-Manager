
/* =========================================
   DUCTBOT - COMPLETE DASHBOARD JAVASCRIPT
   ========================================= */


/* =========================================
   1. SELECT HTML ELEMENTS
========================================= */

const forwardBtn = document.getElementById("forward");
const backwardBtn = document.getElementById("backward");
const leftBtn = document.getElementById("left");
const rightBtn = document.getElementById("right");
const stopBtn = document.getElementById("stop");

const emergencyBtn = document.getElementById("emergency-stop");

const speedSlider = document.getElementById("speed");
const speedValue = document.getElementById("speed-value");
const robotSpeedValue = document.getElementById("robot-speed-value");

const modeButtons = document.querySelectorAll(".mode-btn");

const joystick = document.getElementById("joystick");
const joystickThumb = document.getElementById("joystick-thumb");

const brushStartBtn = document.getElementById("brush-start");
const brushStopBtn = document.getElementById("brush-stop");
const brushStatus = document.getElementById("brush-status");

const lightToggleBtn = document.getElementById("light-toggle");
const lightStatus = document.getElementById("light-status");

const activityContent = document.getElementById("activity-content");
const clearHistoryBtn = document.getElementById("clear-history");

const distanceValue = document.getElementById("distance-value");
const obstacleValue = document.getElementById("obstacle-value");


/* =========================================
   2. ROBOT STATE
========================================= */

let currentMovement = "STOPPED";
let currentSpeed = 50;

let brushOn = false;
let lightOn = false;

let emergencyActive = false;
let obstacleDetected = false;

let currentMode = "pc";

const pressedKeys = new Set();

const isMobile = window.matchMedia("(max-width: 850px)");

let joystickPointerId = null;


/* =========================================
   3. SYSTEM HISTORY
========================================= */

function addHistory(message, category = "SYSTEM") {

    if (!activityContent) return;

    const emptyMessage = activityContent.querySelector(".empty-history");

    if (emptyMessage) {
        emptyMessage.remove();
    }

    const entry = document.createElement("div");
    entry.className = "history-entry";

    const details = document.createElement("div");
    details.className = "history-details";

    const messageText = document.createElement("span");
    messageText.className = "history-message";
    messageText.textContent = message;

    const categoryText = document.createElement("span");
    categoryText.className = "history-category";
    categoryText.textContent = category;

    const timeText = document.createElement("span");
    timeText.className = "history-time";

    timeText.textContent = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
    });

    details.appendChild(messageText);
    details.appendChild(categoryText);

    entry.appendChild(details);
    entry.appendChild(timeText);

    activityContent.prepend(entry);
}

if (clearHistoryBtn) {

    clearHistoryBtn.addEventListener("click", () => {

        if (!activityContent) return;

        activityContent.innerHTML = "";

        const empty = document.createElement("p");
        empty.className = "empty-history";
        empty.textContent = "System waiting for initialization...";

        activityContent.appendChild(empty);
    });
}

addHistory("Dashboard initialized", "SYSTEM");


/* =========================================
   4. MOVEMENT CONTROL
========================================= */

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

        robotSpeedValue.textContent =
            currentMovement === "STOPPED"
                ? "0%"
                : currentSpeed + "%";
    }
}


/* =========================================
   5. PC DIRECTION BUTTONS
========================================= */

function setupMovementButton(button, direction) {

    if (!button) return;

    button.addEventListener("pointerdown", (event) => {

        if (currentMode !== "pc" || isMobile.matches) return;

        event.preventDefault();

        button.setPointerCapture(event.pointerId);

        moveRobot(direction);
    });

    function releaseButton() {

        if (currentMovement === direction) {
            stopRobot();
        }
    }

    button.addEventListener("pointerup", releaseButton);
    button.addEventListener("pointercancel", releaseButton);
    button.addEventListener("lostpointercapture", releaseButton);
}

setupMovementButton(forwardBtn, "FORWARD");
setupMovementButton(backwardBtn, "BACKWARD");
setupMovementButton(leftBtn, "LEFT");
setupMovementButton(rightBtn, "RIGHT");

if (stopBtn) {
    stopBtn.addEventListener("click", stopRobot);
}

if (stopBtn) {
    stopBtn.addEventListener("click", () => {
        pressedKeys.clear();
    });
}


/* =========================================
   6. KEYBOARD CONTROL
========================================= */

function isTyping(event) {

    const element = event.target;

    return (
        element.tagName === "INPUT" ||
        element.tagName === "TEXTAREA" ||
        element.tagName === "SELECT" ||
        element.isContentEditable
    );
}

function updateKeyboardMovement() {

    if (currentMode !== "pc" || isMobile.matches || emergencyActive) {
        return;
    }

    let direction = "STOPPED";

    if (pressedKeys.has("w")) {
        direction = "FORWARD";
    }
    else if (pressedKeys.has("s")) {
        direction = "BACKWARD";
    }
    else if (pressedKeys.has("a")) {
        direction = "LEFT";
    }
    else if (pressedKeys.has("d")) {
        direction = "RIGHT";
    }

    if (direction === "STOPPED") {
        stopRobot();
    }
    else {
        moveRobot(direction);
    }
}

document.addEventListener("keydown", (event) => {

    if (isTyping(event)) return;

    const key = event.key.toLowerCase();

    if (currentMode !== "pc" || isMobile.matches) return;

    if (["w", "a", "s", "d", " "].includes(key)) {
        event.preventDefault();
    }

    if (event.repeat && ["e", "f"].includes(key)) return;

    if (key === " ") {
        pressedKeys.clear();
        stopRobot();
        return;
    }

    if (key === "e") {
        toggleBrush();
        return;
    }

    if (key === "f") {
        toggleLight();
        return;
    }

    if (["w", "a", "s", "d"].includes(key)) {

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

window.addEventListener("blur", () => {

    pressedKeys.clear();

    stopRobot();
});

document.addEventListener("visibilitychange", () => {

    if (document.hidden) {

        pressedKeys.clear();

        stopRobot();
    }
});


/* =========================================
   7. PC OPERATING MODES
========================================= */

function setOperatingMode(mode) {

    if (isMobile.matches) return;

    currentMode = mode;

    document.body.classList.toggle(
        "mode-display",
        mode === "display"
    );

    modeButtons.forEach(button => {

        button.classList.toggle(
            "active",
            button.dataset.mode === mode
        );
    });

    pressedKeys.clear();

    stopRobot();

    addHistory(
        mode === "pc"
            ? "PC Control Mode activated"
            : "Display Only Mode activated",
        "SYSTEM"
    );
}

modeButtons.forEach(button => {

    button.addEventListener("click", () => {

        setOperatingMode(button.dataset.mode);
    });
});


/* =========================================
   8. SPEED CONTROL
========================================= */

if (speedSlider) {

    function updateSpeed() {

        currentSpeed = Number(speedSlider.value);

        if (speedValue) {
            speedValue.textContent = currentSpeed + "%";
        }

        updateRobotSpeed();
    }

    speedSlider.addEventListener("input", updateSpeed);

    speedSlider.addEventListener("change", () => {

        addHistory(
            "Motor speed set to " + currentSpeed + "%",
            "MOTOR"
        );
    });

    updateSpeed();
}


/* =========================================
   9. BRUSH CONTROL
========================================= */

function updateBrushStatus() {

    if (brushStatus) {

        brushStatus.textContent =
            brushOn ? "Brush: ON" : "Brush: OFF";
    }
}

function toggleBrush() {

    if (emergencyActive) return;

    brushOn = !brushOn;

    updateBrushStatus();

    addHistory(
        brushOn ? "Cleaning brush turned ON" : "Cleaning brush turned OFF",
        "CLEANING"
    );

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

if (brushStartBtn) {
    brushStartBtn.addEventListener("click", startBrush);
}

if (brushStopBtn) {
    brushStopBtn.addEventListener("click", stopBrush);
}


/* =========================================
   10. COB LED FLASHLIGHT
========================================= */

function updateLightStatus() {

    if (lightStatus) {

        lightStatus.textContent =
            lightOn ? "Light: ON" : "Light: OFF";
    }

    if (lightToggleBtn) {

        lightToggleBtn.textContent =
            lightOn ? "LIGHT ON" : "LIGHT OFF";

        lightToggleBtn.classList.toggle("active", lightOn);

        lightToggleBtn.setAttribute(
            "aria-pressed",
            String(lightOn)
        );
    }
}

function toggleLight() {

    if (emergencyActive) return;

    lightOn = !lightOn;

    updateLightStatus();

    addHistory(
        lightOn ? "COB LED turned ON" : "COB LED turned OFF",
        "LIGHTING"
    );
}

if (lightToggleBtn) {
    lightToggleBtn.addEventListener("click", toggleLight);
}


/* =========================================
   11. EMERGENCY STOP
========================================= */

function emergencyStop() {

    emergencyActive = true;

    pressedKeys.clear();

    stopRobot();

    stopBrush();

    lightOn = false;

    updateLightStatus();

    addHistory(
        "EMERGENCY STOP ACTIVATED",
        "SAFETY"
    );

    console.warn("Emergency stop activated");

    alert(
        "EMERGENCY STOP ACTIVATED\n\n" +
        "Movement and simulated actuators have been stopped."
    );
}

if (emergencyBtn) {

    emergencyBtn.addEventListener("click", emergencyStop);
}


/* =========================================
   12. MOBILE JOYSTICK
========================================= */

if (joystick && joystickThumb) {

    const maxDistance = 48;

    function resetJoystick() {

        joystickThumb.style.transform = "translate(0px, 0px)";

        joystickPointerId = null;

        if (!emergencyActive) {
            stopRobot();
        }
    }

    function handleJoystick(event) {

        if (emergencyActive) return;

        const rect = joystick.getBoundingClientRect();

        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        let x = event.clientX - centerX;
        let y = event.clientY - centerY;

        const distance = Math.sqrt(x * x + y * y);

        if (distance > maxDistance) {

            x = (x / distance) * maxDistance;
            y = (y / distance) * maxDistance;
        }

        joystickThumb.style.transform =
            `translate(${x}px, ${y}px)`;

        const threshold = 18;

        if (Math.abs(x) < threshold && Math.abs(y) < threshold) {
            stopRobot();
            return;
        }

        if (Math.abs(x) > Math.abs(y)) {

            moveRobot(x > 0 ? "RIGHT" : "LEFT");

        } else {

            moveRobot(y > 0 ? "BACKWARD" : "FORWARD");
        }
    }

    joystick.addEventListener("pointerdown", (event) => {

        if (!isMobile.matches || emergencyActive) return;

        event.preventDefault();

        joystickPointerId = event.pointerId;

        joystick.setPointerCapture(event.pointerId);

        handleJoystick(event);
    });

    joystick.addEventListener("pointermove", (event) => {

        if (event.pointerId !== joystickPointerId) return;

        handleJoystick(event);
    });

    joystick.addEventListener("pointerup", (event) => {

        if (event.pointerId !== joystickPointerId) return;

        resetJoystick();
    });

    joystick.addEventListener("pointercancel", resetJoystick);
}


/* =========================================
   13. MOBILE STOP BUTTON
========================================= */

const mobileStopBtn = document.getElementById("mobile-stop");

if (mobileStopBtn) {

    mobileStopBtn.addEventListener("click", () => {

        pressedKeys.clear();

        stopRobot();

        if (joystickThumb) {
            joystickThumb.style.transform = "translate(0px, 0px)";
        }
    });
}


/* =========================================
   14. SENSOR SIMULATION
========================================= */

function updateSensors() {

    const distance = Math.floor(Math.random() * 96) + 5;

    const detected = distance <= 20;

    if (distanceValue) {
        distanceValue.textContent = distance + " cm";
    }

    if (obstacleValue) {

        obstacleValue.textContent =
            detected ? "DETECTED" : "CLEAR";
    }

    if (detected !== obstacleDetected) {

        obstacleDetected = detected;

        addHistory(
            detected
                ? "Obstacle detected nearby"
                : "Obstacle area cleared",
            "SENSORS"
        );

        if (detected && currentMovement === "FORWARD") {
            stopRobot();
        }
    }
}

updateSensors();

setInterval(updateSensors, 2000);


/* =========================================
   15. CAMERA CONTROLS
========================================= */

const cameraPanel = document.getElementById("camera");
const cameraView = document.getElementById("camera-view");

const frontCamera = document.getElementById("front-camera");
const rearCamera = document.getElementById("rear-camera");

const frontFeed = document.getElementById("front-feed");
const rearFeed = document.getElementById("rear-feed");

const cameraModeButtons = document.querySelectorAll(".camera-mode");

const pipBtn = document.getElementById("pip-btn");
const fullscreenBtn = document.getElementById("fullscreen-btn");

let currentCameraMode = "front";

function setCameraMode(mode) {

    if (!cameraView || !frontCamera || !rearCamera) return;

    currentCameraMode = mode;

    cameraModeButtons.forEach(button => {

        button.classList.toggle(
            "active",
            button.dataset.mode === mode
        );
    });

    cameraView.classList.toggle("split", mode === "split");

    frontCamera.classList.toggle(
        "active",
        mode === "front" || mode === "split"
    );

    rearCamera.classList.toggle(
        "active",
        mode === "rear" || mode === "split"
    );

    console.log("Camera mode:", mode.toUpperCase());
}

cameraModeButtons.forEach(button => {

    button.addEventListener("click", () => {

        setCameraMode(button.dataset.mode);
    });
});

setCameraMode("front");


/* =========================================
   16. FULLSCREEN CAMERA
========================================= */

if (fullscreenBtn && cameraPanel) {

    fullscreenBtn.addEventListener("click", async () => {

        try {

            if (!document.fullscreenElement) {

                await cameraPanel.requestFullscreen();

            } else {

                await document.exitFullscreen();
            }

        } catch (error) {

            console.error("Fullscreen error:", error);
        }
    });
}


/* =========================================
   17. PICTURE IN PICTURE
========================================= */

if (pipBtn) {

    pipBtn.addEventListener("click", async () => {

        const selectedFeed =
            currentCameraMode === "rear"
                ? rearFeed
                : frontFeed;

        if (!selectedFeed) return;

        try {

            if (document.pictureInPictureElement) {

                await document.exitPictureInPicture();

            } else if (
                document.pictureInPictureEnabled &&
                selectedFeed.readyState >= 2 &&
                !selectedFeed.paused
            ) {

                await selectedFeed.requestPictureInPicture();

            } else {

                alert(
                    "Camera stream is not ready for Picture-in-Picture."
                );
            }

        } catch (error) {

            console.error("Picture-in-Picture error:", error);
        }
    });
}


/* =========================================
   18. CAMERA CONNECTION STATUS
========================================= */

[frontFeed, rearFeed].forEach((feed, index) => {

    if (!feed) return;

    const cameraName = index === 0 ? "Front" : "Rear";

    feed.addEventListener("playing", () => {

        feed.classList.add("is-playing");

        addHistory(cameraName + " camera connected", "CAMERA");
    });

    feed.addEventListener("pause", () => {

        feed.classList.remove("is-playing");
    });

    feed.addEventListener("error", () => {

        feed.classList.remove("is-playing");

        addHistory(cameraName + " camera connection error", "CAMERA");
    });
});


/* =========================================
   19. RESPONSIVE MODE
========================================= */

function handleScreenChange() {

    if (isMobile.matches) {

        document.body.classList.remove("mode-display");

        currentMode = "mobile";

        pressedKeys.clear();

        stopRobot();

    } else {

        currentMode = "pc";

        document.body.classList.remove("mode-display");

        modeButtons.forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.mode === "pc"
            );
        });
    }
}

handleScreenChange();

if (isMobile.addEventListener) {

    isMobile.addEventListener("change", handleScreenChange);

} else {

    isMobile.addListener(handleScreenChange);
}


/* =========================================
   20. INITIAL STATUS
========================================= */

updateBrushStatus();
updateLightStatus();
updateRobotSpeed();

console.log("DUCTBOT DASHBOARD INITIALIZED");
console.log("PC: WASD | E: Brush | F: Light | SPACE: Stop");
