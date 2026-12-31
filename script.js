
/* =========================================
   DUCTBOT - COMPLETE DASHBOARD JAVASCRIPT
   LOCAL PYTHON BACKEND CONNECTION
   PC + MOBILE CONTROL SUPPORT
   PYTHON + OPENCV + ESP32 SENSOR INTEGRATION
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

const irValue = document.getElementById("ir-value");
const sensorConnectionStatus =
    document.getElementById("sensor-connection-status");


/* =========================================
   2. ROBOT STATE
========================================= */

let currentMovement = "STOPPED";
let currentSpeed = 50;

let brushOn = false;
let lightOn = false;

let emergencyActive = false;
let obstacleDetected = false;
let sensorOnline = false;

let currentMode = "pc";

const pressedKeys = new Set();

const isMobile = window.matchMedia("(max-width: 850px)");

let joystickPointerId = null;


/* =========================================
   3. BACKEND COMMUNICATION
========================================= */

async function sendCommand() {

    const command = {
        move: currentMovement,
        speed: currentSpeed,
        brush: brushOn,
        light: lightOn,
        estop: emergencyActive
    };

    try {

        const response = await fetch("/api/cmd", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(command)
        });

        if (!response.ok) {
            throw new Error("Backend rejected command: " + response.status);
        }

        const result = await response.json();

        console.log("Backend command accepted:", result);

    } catch (error) {

        console.error("Backend communication error:", error);
    }
}


/* =========================================
   4. SYSTEM HISTORY
========================================= */

function addHistory(message, category = "SYSTEM") {

    if (!activityContent) return;

    const emptyMessage =
        activityContent.querySelector(".empty-history");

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
   5. MOVEMENT CONTROL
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

    sendCommand();
}

function stopRobot() {

    const wasMoving = currentMovement !== "STOPPED";

    currentMovement = "STOPPED";

    if (wasMoving) {

        console.log("Robot stopped");

        addHistory("Robot movement stopped", "MOVEMENT");
    }

    updateRobotSpeed();

    sendCommand();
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
   6. DIRECTION BUTTONS
========================================= */

function setupMovementButton(button, direction) {

    if (!button) return;

    button.addEventListener("pointerdown", (event) => {

        if (currentMode !== "pc") return;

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

    stopBtn.addEventListener("click", () => {

        pressedKeys.clear();

        stopRobot();
    });
}


/* =========================================
   7. KEYBOARD CONTROL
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

    if (currentMode !== "pc" || emergencyActive) {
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

    if (currentMode !== "pc") return;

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
   8. OPERATING MODES
========================================= */

function setOperatingMode(mode) {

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

    if (mode === "display") {
        stopRobot();
    }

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
   9. SPEED CONTROL
========================================= */

if (speedSlider) {

    function updateSpeed() {

        currentSpeed = Number(speedSlider.value);

        if (speedValue) {
            speedValue.textContent = currentSpeed + "%";
        }

        updateRobotSpeed();

        sendCommand();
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
   10. BRUSH CONTROL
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
        brushOn
            ? "Cleaning brush turned ON"
            : "Cleaning brush turned OFF",
        "CLEANING"
    );

    console.log("Brush:", brushOn ? "ON" : "OFF");

    sendCommand();
}

function startBrush() {

    if (emergencyActive || brushOn) return;

    brushOn = true;

    updateBrushStatus();

    addHistory("Cleaning brush started", "CLEANING");

    sendCommand();
}

function stopBrush() {

    if (!brushOn) return;

    brushOn = false;

    updateBrushStatus();

    addHistory("Cleaning brush stopped", "CLEANING");

    sendCommand();
}

if (brushStartBtn) {
    brushStartBtn.addEventListener("click", startBrush);
}

if (brushStopBtn) {
    brushStopBtn.addEventListener("click", stopBrush);
}


/* =========================================
   11. COB LED FLASHLIGHT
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

    sendCommand();
}

if (lightToggleBtn) {
    lightToggleBtn.addEventListener("click", toggleLight);
}


/* =========================================
   12. EMERGENCY STOP
========================================= */

function emergencyStop() {

    emergencyActive = true;

    pressedKeys.clear();

    currentMovement = "STOPPED";
    brushOn = false;
    lightOn = false;

    updateRobotSpeed();
    updateBrushStatus();
    updateLightStatus();

    addHistory(
        "EMERGENCY STOP ACTIVATED",
        "SAFETY"
    );

    console.warn("Emergency stop activated");

    sendCommand();

    alert(
        "EMERGENCY STOP ACTIVATED\n\n" +
        "Movement and simulated actuators have been stopped."
    );
}

if (emergencyBtn) {

    emergencyBtn.addEventListener("click", emergencyStop);
}


/* =========================================
   13. MOBILE JOYSTICK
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

        if (emergencyActive || currentMode !== "pc") return;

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

        if (!isMobile.matches || emergencyActive || currentMode !== "pc") {
            return;
        }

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

    joystick.addEventListener("lostpointercapture", () => {

        if (joystickPointerId !== null) {
            resetJoystick();
        }
    });
}


/* =========================================
   14. MOBILE STOP BUTTON
========================================= */

const mobileStopBtn = document.getElementById("mobile-stop");

function resetMobileJoystick() {

    if (joystickThumb) {
        joystickThumb.style.transform = "translate(0px, 0px)";
    }

    joystickPointerId = null;
}

if (mobileStopBtn) {

    mobileStopBtn.addEventListener("click", () => {

        pressedKeys.clear();

        resetMobileJoystick();

        stopRobot();
    });
}


/* =========================================
   15. LIVE ESP32 SENSOR DATA
   USB SERIAL -> PYTHON -> DASHBOARD
========================================= */

async function updateSensors() {

    try {

        const response = await fetch("/api/sensors", {
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error(
                "Sensor API error: " + response.status
            );
        }

        const data = await response.json();

        sensorOnline = data.online === true;

        // ----------------------------------
        // ESP32 OFFLINE
        // ----------------------------------

        if (!sensorOnline) {

            if (distanceValue) {
                distanceValue.textContent = "-- cm";
            }

            if (obstacleValue) {
                obstacleValue.textContent = "NO DATA";
            }

            if (irValue) {
                irValue.textContent = "NO DATA";
            }

            if (sensorConnectionStatus) {
                sensorConnectionStatus.textContent = "ESP32 OFFLINE";
            }

            // Do not generate simulated sensor readings.
            obstacleDetected = false;

            return;
        }

        // ----------------------------------
        // READ ACTUAL ESP32 VALUES
        // ----------------------------------

        const distance = data.distance;
        const irDetected = data.ir === true;
        const detected = data.obstacle === true;

        // ----------------------------------
        // UPDATE DISTANCE
        // ----------------------------------

        if (distanceValue) {

            distanceValue.textContent =
                distance === null || distance === undefined
                    ? "-- cm"
                    : Number(distance).toFixed(1) + " cm";
        }

        // ----------------------------------
        // UPDATE IR SENSOR
        // ----------------------------------

        if (irValue) {

            irValue.textContent =
                irDetected ? "DETECTED" : "CLEAR";
        }

        // ----------------------------------
        // UPDATE OBSTACLE STATUS
        // ----------------------------------

        if (obstacleValue) {

            obstacleValue.textContent =
                detected ? "DETECTED" : "CLEAR";
        }

        // ----------------------------------
        // UPDATE CONNECTION STATUS
        // ----------------------------------

        if (sensorConnectionStatus) {
            sensorConnectionStatus.textContent = "ESP32 ONLINE";
        }

        // ----------------------------------
        // OBSTACLE EVENT HANDLING
        // ----------------------------------

        if (detected !== obstacleDetected) {

            obstacleDetected = detected;

            addHistory(
                detected
                    ? "ESP32 sensor detected an obstacle"
                    : "ESP32 obstacle warning cleared",
                "SENSORS"
            );

            // Stop forward movement when an obstacle is detected.
            if (detected && currentMovement === "FORWARD") {
                stopRobot();
            }
        }

    } catch (error) {

        console.error("Sensor communication error:", error);

        sensorOnline = false;

        if (distanceValue) {
            distanceValue.textContent = "-- cm";
        }

        if (obstacleValue) {
            obstacleValue.textContent = "NO DATA";
        }

        if (irValue) {
            irValue.textContent = "NO DATA";
        }

        if (sensorConnectionStatus) {
            sensorConnectionStatus.textContent = "BACKEND OFFLINE";
        }
    }
}

// Initial sensor reading.
updateSensors();

// Refresh actual ESP32 readings every 500 milliseconds.
setInterval(updateSensors, 500);


/* =========================================
   16. CAMERA ELEMENTS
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


/* =========================================
   17. CAMERA PLACEHOLDER CONTROL
========================================= */

function setCameraConnection(container, connected) {

    if (!container) return;

    const placeholder =
        container.querySelector(".camera-placeholder");

    if (placeholder) {

        placeholder.style.display =
            connected ? "none" : "flex";
    }

    const feed = container.querySelector("img, video");

    if (feed) {

        feed.classList.toggle("is-playing", connected);
    }
}


/* =========================================
   18. FRONT CAMERA - OPENCV MJPEG
========================================= */

// Python backend provides an MJPEG stream.
// An IMG element is required instead of VIDEO.

if (frontFeed) {

    frontFeed.src = "/video/front";

    frontFeed.addEventListener("load", () => {

        setCameraConnection(frontCamera, true);

        console.log("Front OpenCV camera connected.");

        addHistory(
            "Front OpenCV camera connected",
            "CAMERA"
        );
    });

    frontFeed.addEventListener("error", () => {

        setCameraConnection(frontCamera, false);

        console.error("Front camera stream unavailable.");

        addHistory(
            "Front camera connection error",
            "CAMERA"
        );
    });
}


/* =========================================
   19. REAR CAMERA - FUTURE VIDEO SOURCE
========================================= */

if (rearFeed) {

    rearFeed.addEventListener("playing", () => {

        setCameraConnection(rearCamera, true);

        console.log("Rear camera connected.");

        addHistory(
            "Rear camera connected",
            "CAMERA"
        );
    });

    rearFeed.addEventListener("pause", () => {

        setCameraConnection(rearCamera, false);
    });

    rearFeed.addEventListener("error", () => {

        setCameraConnection(rearCamera, false);

        console.error("Rear camera unavailable.");

        addHistory(
            "Rear camera connection error",
            "CAMERA"
        );
    });
}


/* =========================================
   20. CAMERA MODE SWITCHING
========================================= */

function setCameraMode(mode) {

    if (!cameraView || !frontCamera || !rearCamera) return;

    currentCameraMode = mode;

    cameraModeButtons.forEach(button => {

        button.classList.toggle(
            "active",
            button.dataset.mode === mode
        );
    });

    cameraView.classList.toggle(
        "split",
        mode === "split"
    );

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
   21. FULLSCREEN CAMERA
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
   22. PICTURE IN PICTURE
========================================= */

// Native PiP requires a compatible VIDEO element.
// The front camera is an IMG/MJPEG stream.
// Therefore native PiP is not available for FRONT.

if (pipBtn) {

    pipBtn.addEventListener("click", async () => {

        if (
            currentCameraMode === "front" ||
            currentCameraMode === "split"
        ) {

            alert(
                "Native Picture-in-Picture is not available " +
                "for the OpenCV MJPEG camera stream."
            );

            return;
        }

        if (!rearFeed) return;

        try {

            if (document.pictureInPictureElement) {

                await document.exitPictureInPicture();

            } else if (
                document.pictureInPictureEnabled &&
                rearFeed.readyState >= 2 &&
                !rearFeed.paused
            ) {

                await rearFeed.requestPictureInPicture();

            } else {

                alert("Rear camera stream is not ready for PiP.");
            }

        } catch (error) {

            console.error("Picture-in-Picture error:", error);
        }
    });
}


/* =========================================
   23. FULLSCREEN STATE
========================================= */

document.addEventListener("fullscreenchange", () => {

    if (!fullscreenBtn) return;

    fullscreenBtn.textContent =
        document.fullscreenElement ? "✕" : "⛶";
});


/* =========================================
   24. RESPONSIVE MODE
========================================= */

function handleScreenChange() {

    modeButtons.forEach(button => {

        button.classList.toggle(
            "active",
            button.dataset.mode === currentMode
        );
    });

    document.body.classList.toggle(
        "mode-display",
        currentMode === "display"
    );

    console.log(
        "Screen:",
        isMobile.matches ? "MOBILE LAYOUT" : "DESKTOP LAYOUT"
    );

    console.log("Control mode:", currentMode);
}

handleScreenChange();

if (isMobile.addEventListener) {

    isMobile.addEventListener("change", handleScreenChange);

} else {

    isMobile.addListener(handleScreenChange);
}


/* =========================================
   25. INITIAL STATUS
========================================= */

updateBrushStatus();
updateLightStatus();
updateRobotSpeed();

console.log("DUCTBOT DASHBOARD INITIALIZED");
console.log("PC: WASD | E: Brush | F: Light | SPACE: Stop");
console.log("Mobile: Joystick");
console.log("Backend: Local Python API");
console.log("ESP32: USB Serial through Python");
console.log("Sensor refresh: 500 ms");
console.log("Front Camera: Python + OpenCV MJPEG");
console.log("Rear Camera: Awaiting connection");
console.log("Control support: PC + Mobile");
