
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
