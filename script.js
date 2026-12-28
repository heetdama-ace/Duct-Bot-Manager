
// =================================
// 1. SELECT HTML ELEMENTS
// =================================

const forwardBtn = document.getElementById("forward");
const backwardBtn = document.getElementById("backward");
const leftBtn = document.getElementById("left");
const rightBtn = document.getElementById("right");
const stopBtn = document.getElementById("stop");

const emergencyBtn = document.getElementById("emergency-stop");

const speedSlider = document.getElementById("speed");
const speedValue = document.getElementById("speed-value");


// =================================
// 2. ROBOT MOVEMENT FUNCTION
// =================================

let currentMovement = "STOPPED";

function moveRobot(direction) {

    currentMovement = direction;

    console.log("Robot movement:", direction);

    // This is currently a simulation.
    // Later, we will send this command to ESP32.
}


// =================================
// 3. STOP FUNCTION
// =================================

function stopRobot() {

    currentMovement = "STOPPED";

    console.log("Robot stopped");

}


// =================================
// 4. DIRECTION BUTTON CONTROLS
// =================================

function setupMovementButton(button, direction) {

    // Start movement when button is pressed.
    button.addEventListener("pointerdown", function(event) {

        event.preventDefault();

        button.setPointerCapture(event.pointerId);

        moveRobot(direction);

    });

    // Stop when the button is released.
    button.addEventListener("pointerup", stopRobot);

    button.addEventListener("pointercancel", stopRobot);

    button.addEventListener("lostpointercapture", stopRobot);
}


// Connect all four movement buttons.

setupMovementButton(forwardBtn, "FORWARD");
setupMovementButton(backwardBtn, "BACKWARD");
setupMovementButton(leftBtn, "LEFT");
setupMovementButton(rightBtn, "RIGHT");


// =================================
// 5. STOP BUTTON
// =================================

stopBtn.addEventListener("click", function() {

    stopRobot();

});


// =================================
// 6. EMERGENCY STOP
// =================================

emergencyBtn.addEventListener("click", function() {

    stopRobot();

    console.log("EMERGENCY STOP ACTIVATED!");

    alert("DuctBot Emergency Stop Activated!");

});


// =================================
// 7. MOTOR SPEED CONTROL
// =================================

speedSlider.addEventListener("input", function() {

    const speed = speedSlider.value;

    speedValue.textContent = speed + "%";

    console.log("Motor speed:", speed + "%");

});


// =================================
// 8. KEYBOARD CONTROLS (WASD)
// =================================

const keyboardControls = {

    "w": "FORWARD",
    "s": "BACKWARD",
    "a": "LEFT",
    "d": "RIGHT"

};


document.addEventListener("keydown", function(event) {

    // Do not trigger robot controls while typing in a field.
    if (
        event.target.tagName === "INPUT" ||
        event.target.tagName === "TEXTAREA"
    ) {
        return;
    }

    const key = event.key.toLowerCase();

    if (keyboardControls[key]) {

        event.preventDefault();

        // Ignore repeated keydown events.
        if (!event.repeat) {
            moveRobot(keyboardControls[key]);
        }

    }

    // Spacebar stops the robot.
    if (event.code === "Space") {

        event.preventDefault();

        stopRobot();

    }

});


// Stop movement when the keyboard key is released.

document.addEventListener("keyup", function(event) {

    const key = event.key.toLowerCase();

    if (keyboardControls[key]) {

        stopRobot();

    }

});


// Stop if the browser window loses focus.

window.addEventListener("blur", stopRobot);


// Stop if the page becomes hidden.

document.addEventListener("visibilitychange", function() {

    if (document.hidden) {
        stopRobot();
    }

});


console.log("DuctBot Control System Loaded");

// SENSOR SIMULATION

const distanceDisplay = document.getElementById("distance-value");
const obstacleDisplay = document.getElementById("obstacle-value");
const robotSpeedDisplay = document.getElementById("robot-speed-value");

// Generate simulated sensor readings every second

function updateSensors() {

    // Random distance between 5 cm and 100 cm
    const distance = Math.floor(Math.random() * 96) + 5;

    // Update distance
    distanceDisplay.textContent = distance + " cm";

    // Detect obstacle based on distance
    if (distance <= 20) {
        obstacleDisplay.textContent = "Obstacle Detected";
    } 
    else {
        obstacleDisplay.textContent = "Clear";
    }
}

// Run simulation every 1 second
setInterval(updateSensors, 1000);

// Update robot speed display
speedSlider.addEventListener("input", function() {
    robotSpeedDisplay.textContent = speedSlider.value + "%";
});

// ==================================
// DUAL CAMERA CONTROLS
// ==================================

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

// CAMERA MODE SWITCHING

function setCameraMode(mode) {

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

    button.addEventListener("click", function () {
        setCameraMode(button.dataset.mode);
    });

});

// INITIAL CAMERA MODE

setCameraMode("front");


// FULLSCREEN

fullscreenBtn.addEventListener("click", async function () {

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


// PICTURE IN PICTURE

pipBtn.addEventListener("click", async function () {

    try {

        // Choose the visible camera.
        // In split mode, PiP uses the front camera.

        const selectedFeed =
            currentCameraMode === "rear"
                ? rearFeed
                : frontFeed;

        if (!document.pictureInPictureEnabled) {
            alert("Picture-in-Picture is not supported.");
            return;
        }

        if (document.pictureInPictureElement) {

            await document.exitPictureInPicture();

        } else if (
            selectedFeed.readyState >= 2 &&
            !selectedFeed.paused
        ) {

            await selectedFeed.requestPictureInPicture();

        } else {

            alert("Selected camera feed is not available yet.");

        }

    } catch (error) {

        console.error("PiP error:", error);

    }

});


// VIDEO STATUS

[frontFeed, rearFeed].forEach(video => {

    video.addEventListener("playing", function () {
        video.classList.add("is-playing");
    });

    video.addEventListener("pause", function () {
        video.classList.remove("is-playing");
    });

    video.addEventListener("error", function () {
        video.classList.remove("is-playing");
    });

});

console.log("Dual Camera Interface Loaded");
