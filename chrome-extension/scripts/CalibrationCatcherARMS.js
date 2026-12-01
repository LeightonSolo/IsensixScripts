(async function () {
  const scriptSettings = await chrome.storage.local.get('isensix-script:CalibrationCatcherARMS');
  if (scriptSettings['isensix-script:CalibrationCatcherARMS'] === false) return;
  chrome.runtime.sendMessage({ type: 'SCRIPT_STARTED', name: 'CalibrationCatcherARMS' }).catch(() => {});
// ==UserScript==
// @name         Isensix Calibration Catcher (ARMS)
// @namespace    https://github.com/LeightonSolo/IsensixScripts
// @version      2.63
// @description  Catch calibration mistakes for Isensix ARMS servers
// @author       Leighton Solomon
// @match        https://*/arms/admin/sensorcal.php
// @downloadURL  https://raw.githubusercontent.com/LeightonSolo/IsensixScripts/main/CalibrationCatcherARMS.js
// @updateURL    https://raw.githubusercontent.com/LeightonSolo/IsensixScripts/main/CalibrationCatcherARMS.js
// @icon         https://www.google.com/s2/favicons?sz=64&domain=isensix.com
// @grant        none
// ==/UserScript==

//  .--.      .--.      .--.      .--.      .--.      .--.      .--.      .--.
//:::::.\::::::::.\::::::::.\  Leighton's Tools \::::::::.\::::::::.\::::::::.\
//'      `--'      `--'      `--'      `--'      `--'      `--'      `--'      `


//WILL NOT WORK WITHOUT A VALID SENSOR SERIAL NUMBER
//Works on all ARMS servers
//Will warn users when entering an offset outside the allowable range for RE, RM, SC, HU, DP, CO2, and TMC. (assuming valid serial number)
//Will warn if no offset is given
//Will warn if no canned message is selected
//Will warn if there a canned message that does not meet the approved phrasing
//Color code canned messages for easier identification


(function() {
    'use strict';

    const table = document.getElementsByTagName("table")[4];
    const d = table.getElementsByTagName("tr")[6];
    const serialObj = d.getElementsByClassName("sinfodesc")[0];
    const serial = serialObj.innerHTML.trim(); //full serial number here
    const firstFour = serial.slice(0, 4).toLowerCase(); //get first two letters of sensor serial number, used to check sensor type
    var type = "";
    var allowOffset = 0;


    serialObj.style.color="#008000";

    if(firstFour.includes("re")){
        type = "RE";
        allowOffset = "±1.5°C";
    }
    else if(firstFour.includes("rm")){
        type = "RM";
        allowOffset = "±1.5°C";
    }
    else if(firstFour.includes("sc")){
        type = "SC";
        allowOffset = "±3°C";
    }
    else if(firstFour.includes("hu")){
        type = "HU";
        allowOffset = "±5%";
    }
    else if(firstFour.includes("tmc")){
        type = "TMC";
        allowOffset = "±4°C";
    }
    else if(firstFour.includes("co2")){
        type = "CO2";
        allowOffset = "±2%";
    }
    else if(firstFour.includes("o2") && !firstFour.includes("4to")){
        type = "O2";
        allowOffset = "N/A";
    }
    else if(firstFour.includes("dp")){
        type = "DP";
        allowOffset = "±0.05%";
    }
    else if(firstFour.includes("tc")){
        type = "TC";
        allowOffset = "±2°C";
    }
    else if(firstFour.includes("4to2") || firstFour.includes("bin") || firstFour.includes("da") || firstFour.includes("mpm")){
        type = "VerifyOnly";
        allowOffset = "N/A";
    }
    else{
        type = "UNKNOWN FROM SERIAL";
        allowOffset = "?";
        serialObj.style.color="#ff0000";
    }

    // Verify-only sensors do not have an offset field.  Some older ARMS
    // installations also use a numeric serial, so the Verify button is the
    // reliable page-level signal when the serial cannot identify the type.
    const verifyButton = Array.from(document.getElementsByName("submit"))
        .find(button => button.value.trim().toLowerCase() === "verify");
    const verifyOnlyPage = Boolean(verifyButton) || !document.getElementsByName("newoffset")[0];
    if (verifyOnlyPage) {
        type = "VerifyOnly";
        allowOffset = "N/A";
        serialObj.style.color="#008000";
    }

    const sensorText = document.createTextNode(" \u00A0 \u00A0 Sensor Type Detected: " + type + "  \u00A0 \u00A0 \u00A0 Allowed Offset: " + allowOffset);

    serialObj.appendChild(sensorText);

    const checkBoxes = document.querySelectorAll('input[type=checkbox]');
    let canSelected = false;
    let firstClick = true;
    let failed = false;
    let replaced = false;
    let correctCannedFail = false;
    let correctCannedProper = false;
    let correctCannedReplaced = false;

    const properText = "proper functionality has been verified.";
    const failText = "sensor failed calibration/verification, needs to be replaced.";
    const replacedText = "replaced sensor.";

    // Find all <b> tags on the page safely
    const boldTags = document.querySelectorAll('b');
    let cannedHeader = null;

    for (const b of boldTags) {
        if (b.textContent.trim() === "Canned Messages") {
            cannedHeader = b;
            break;
        }
    }

    if (cannedHeader) {
        const parentTd = cannedHeader.parentNode;

        const checkboxes = parentTd.querySelectorAll('input[type="checkbox"]');

        checkboxes.forEach(checkbox => {
            let node = checkbox.nextSibling;

            while (node && node.nodeName !== "INPUT") {
                if (node.nodeType === Node.TEXT_NODE && node.textContent.trim().length > 0) {
                    const text = node.textContent.toLowerCase();
                    let textColor = "";

                    if (text.includes(properText)) {
                        textColor = "#1e7e34"; // Dark Green
                    } else if (text.includes(failText)) {
                        textColor = "#bd2130"; // Dark Red
                    } else if (text.includes(replacedText)) {
                        textColor = "#d39e00"; // Dark Yellow
                    }

                    // Color ONLY the matched elements
                    if (textColor) {
                        const span = document.createElement("span");
                        span.style.setProperty("color", textColor, "important");
                        span.style.setProperty("font-weight", "bold", "important");

                        node.parentNode.insertBefore(span, node);
                        span.appendChild(node);
                    }
                    break; //move to next checkbox
                }
                node = node.nextSibling;
            }
        });
}

    const BTN_CHECK = document.getElementsByName("submit")[2];

    //TEST BUTTON, uncomment to test failure catching without submitting the calibration
    /*let BTN_CHECK = document.createElement("BUTTON");
    BTN_CHECK.textContent = 'Test';
    let div = document.getElementsByClassName("headline3")[0];
    let cell = document.createElement("td");
    cell.appendChild(BTN_CHECK);
    div.prepend(cell);*/
    //=====================================

    const offsetInput = document.getElementsByName("newoffset")[0];
    const warningTable = document.querySelector("body > form > table > tbody > tr:nth-child(3) > td > table");
    let offsetWarningRow = null;

    function getOffsetWarning() {
        if (Array.from(checkBoxes).some(checkbox =>
            checkbox.checked && checkbox.nextSibling?.textContent?.trim().toLowerCase().includes("failed")
        )) {
            return "";
        }

        const offset = offsetInput?.value?.trim() ?? "";
        if ((type == "RE" || type == "RM") && (offset >= 1.5 || offset <= -1.5)) {
            return "Warning: The offset entered (" + offset + ") is greater than or equal to the allowable offset for RE/RM (±1.5°C)";
        }
        if (type == "SC" && (offset >= 3 || offset <= -3)) {
            return "Warning: The offset entered (" + offset + ") is greater than or equal to the allowable offset for SC (±3°C)";
        }
        if (type == "HU" && (offset >= 5 || offset <= -5)) {
            return "Warning: The offset entered (" + offset + ") is greater than or equal to the allowable offset for HU (±5%)";
        }
        if (type == "TMC" && (offset >= 4 || offset <= -4)) {
            return "Warning: The offset entered (" + offset + ") is greater than or equal to the allowable offset for TMC (±4°C)";
        }
        if (type == "DP" && (offset >= 0.05 || offset <= -0.05)) {
            return "Warning: The offset entered (" + offset + ") is greater than or equal to the allowable offset for DP (±0.05%)";
        }
        if (type == "CO2" && (offset >= 2 || offset <= -2)) {
            return "Warning: The offset entered (" + offset + ") is greater than or equal to the allowable offset for CO2 (±2%)";
        }
        if (type == "TC" && (offset >= 2 || offset <= -2)) {
            return "Warning: The offset entered (" + offset + ") is greater than or equal to the allowable offset for TC (±2°)";
        }
        if (offset === "" && type != "VerifyOnly") {
            return "Warning: Please make sure you have entered an offset. Disregard this message if the sensor is only being Verified.";
        }
        if (type == "UNKNOWN FROM SERIAL" && (offset >= 5 || offset <= -5)) {
            return "Warning: The offset entered (" + offset + ") is greater than or equal to the allowable offset for any sensor type.";
        }
        return "";
    }

    function renderOffsetWarning() {
        const warningText = getOffsetWarning();
        if (!warningText) {
            offsetWarningRow?.remove();
            offsetWarningRow = null;
            offsetInput?.style && (offsetInput.style.color = "");
            offsetInput?.style && (offsetInput.style.fontWeight = "");
            return "";
        }

        offsetInput?.style && (offsetInput.style.color = "#ff0000");
        offsetInput?.style && (offsetInput.style.fontWeight = "bold");
        if (warningTable && !offsetWarningRow) {
            offsetWarningRow = document.createElement("tr");
            const warningCell = document.createElement("td");
            warningCell.style.color = "red";
            warningCell.style.fontWeight = "bold";
            warningCell.setAttribute("colspan", "5");
            offsetWarningRow.appendChild(warningCell);
            warningTable.appendChild(offsetWarningRow);
        }
        if (offsetWarningRow) {
            offsetWarningRow.firstElementChild.textContent = warningText;
        }
        return warningText;
    }

    offsetInput?.addEventListener("input", renderOffsetWarning);
    checkBoxes.forEach(checkbox => checkbox.addEventListener("change", renderOffsetWarning));
    renderOffsetWarning();

    BTN_CHECK?.addEventListener("click", (event) => { //wait for user to Set Sensor Offset or Verify button
        canSelected = false;
        failed = false;
        replaced = false;
        correctCannedFail = false;
        correctCannedProper = false;
        correctCannedReplaced = false;

        for(var i = 0; i < checkBoxes.length; i++){ //go through all canned messages and make sure you have selected at least one
            if(checkBoxes[i].nextSibling.textContent.trim().toLowerCase() == "sensor failed calibration/verification, needs to be replaced."){
                correctCannedFail = true;
                console.log("Failed canned correct.");
            }
            if(checkBoxes[i].nextSibling.textContent.trim().toLowerCase() == "proper functionality has been verified."){
                correctCannedProper = true;
                console.log("Proper functionally canned correct.");
            }
            if(checkBoxes[i].nextSibling.textContent.trim().toLowerCase() == "replaced sensor."){
                correctCannedReplaced = true;
                console.log("Replaced canned correct.");
            }
            if(checkBoxes[i].checked){
                canSelected = true;
                const text = checkBoxes[i].nextSibling.textContent.trim().toLowerCase();
                //Check if canned message includes the word "failed"
                if (text.includes("failed")) {
                    failed = true;
                    console.log("Sensor failed.");
                }
                if (text.includes("sensor replaced")) {
                    replaced = true;
                    console.log("Sensor replaced.");
                }

            }
        }

        const offsetWarning = renderOffsetWarning();
        if (offsetWarning) {
            alert(offsetWarning);
            event.preventDefault();
            return;
        }

        if(firstClick && (!canSelected)){
            alert("Please make sure you select a Canned Message.");
            event.preventDefault();
            firstClick = false;
        }
        if(firstClick && !correctCannedProper){
            alert("A correct canned message was not found for proper functionality. Please create a canned message that is EXACTLY \"Proper functionality has been verified.\"");
            event.preventDefault();
            firstClick = false;
        }
        if(firstClick && !correctCannedFail && failed){
            alert("A correct canned message was not found for failing a sensor. Please create a canned message that is EXACTLY \"Sensor failed calibration/verification, needs to be replaced.\"");
            event.preventDefault();
            firstClick = false;
        }
        if(firstClick && !correctCannedReplaced && replaced){
            alert("A correct canned message was not found for replacing a sensor. Please create a canned message that is EXACTLY \"Replaced sensor.\"");
            event.preventDefault();
            firstClick = false;
        }

    });
})();

})();
