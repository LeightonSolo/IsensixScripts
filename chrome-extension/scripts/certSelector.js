(async function () {
  const scriptSettings = await chrome.storage.local.get('isensix-script:certSelector');
  if (scriptSettings['isensix-script:certSelector'] === false) return;
  chrome.runtime.sendMessage({ type: 'SCRIPT_STARTED', name: 'certSelector' }).catch(() => {});
// ==UserScript==
// @name         Cert Selector (ARMS, G2.0, G2.1, G3.0)
// @namespace    https://github.com/LeightonSolo/IsensixScripts
// @version      3.62
// @description  Selects certs automatically based on sensor type, highlight certs that you upload, autofill cert data on Guardian 2.1. 3.0, force 3.0 to take any amount of decimal points in cert values
// @author       Leighton Solomon
// @match        https://*/arms2/media/photo_manager.php*
// @match        https://*/arms2/calibration/calsensor.php*
// @match        https://*/arms/admin/index.php?mode=11&certs=1*
// @match        https://*/arms/admin/editcalcert.php*
// @match        https://*/arms/admin/sensorcal.php
// @match        https://*/arms2/admin/index.php?mode=SETUP_CERT*
// @match        https://*/arms/admin/index.php?mode=SETUP_CERT*
// @match        https://*/arms2/calsensor.php?id=*
// @match        https://*/arms/calsensor.php?id=*
// @match        https://*/guardian/media/photo_manager.php*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=isensix.com
// @downloadURL  https://raw.githubusercontent.com/LeightonSolo/IsensixScripts/main/certSelector.js
// @updateURL    https://raw.githubusercontent.com/LeightonSolo/IsensixScripts/main/certSelector.js
// @grant GM_getValue
// @grant GM.setValue
// ==/UserScript==

//  .--.      .--.      .--.      .--.      .--.      .--.      .--.      .--.
//:::::.\::::::::.\::::::::.\  Leighton's Tools \::::::::.\::::::::.\::::::::.\
//'      `--'      `--'      `--'      `--'      `--'      `--'      `--'      `

let arms = 0;
    try { //determine if the system is ARMS or Guardian
        if(document.getElementsByClassName("headline2")[0].innerHTML == "(Advanced Remote Monitoring System)"){
        //console.log("ARMS server detected");
        arms = 1;
        }
    }
    catch(err){}

let threePoint0 = false;
    try {//determine if the server is Guardian 3.0
        if(document.querySelector("#isemainmenu > li:nth-child(1) > a").title == "Guardian 3.0"){
            threePoint0 = true;
            console.log("3.0 Detected");
        }
    }
    catch(err){}

    if((document.URL).includes("calsensor.php") || (document.URL).includes("sensorcal.php")){ //Calibration Pages

        let certName1 = await GM.getValue("highlightCert1");
        let certName2 = await GM.getValue("highlightCert2");
        let certName3 = await GM.getValue("highlightCert3");
        let certName4 = await GM.getValue("highlightCert4");
        let certName5 = await GM.getValue("highlightCert5");

        if(certName1 == undefined){
            certName1 = "empty";
        }
        if(certName2 == undefined){
            certName2 = "empty";
        }
        if(certName3 == undefined){
            certName3 = "empty";
        }
        if(certName4 == undefined){
            certName4 = "empty";
        }
        if(certName5 == undefined){
            certName5 = "empty";
        }

        let dropdown = document.getElementById("slCalibrationCertificate");
        if(dropdown == null){ //handle guardian 2.0 dropdown
            dropdown = document.getElementById("cacert");
        }
        if(arms == 1){
            dropdown = document.querySelector("body > form > table > tbody > tr:nth-child(5) > td > table > tbody > tr:nth-child(1) > td > select");
        }
        // Verify-only sensors have no calibration certificate selector.
        if(!dropdown){
            console.log("No calibration certificate selector found; skipping certificate selection.");
            return;
        }
        let selectedOption = dropdown.options[dropdown.selectedIndex];
        let options = dropdown.options;


        let serial = "";

        if(arms == 1){//ARMS
            let table = document.getElementsByTagName("table")[4];
            let d = table.getElementsByTagName("tr")[6];

            let serialObj = d.getElementsByClassName("sinfodesc")[0];

            serial = serialObj.innerHTML.trim(); //full serial number here

            //let serial = document.querySelector("body > form > table > tbody > tr:nth-child(2) > td > table > tbody > tr:nth-child(5) > th.sinfodesc").innerHTML.text;
            //let serial = document.querySelector("body > form > table > tbody > tr:nth-child(2) > td > table > tbody > tr:nth-child(4) > th.sinfodesc");
        }
        if(arms == 0){ //Guardian
            let form = document.getElementById("calsen");
            let table = form.getElementsByTagName("table")[0];
            let d = table.getElementsByTagName("tr")[6];
            let serialObj = d.getElementsByTagName("td")[0];
            serial = serialObj.innerHTML; //full serial number here
        }

        let firstFour = serial.slice(0, 4).toLowerCase(); //get first two letters of sensor serial number, used to check sensor type

        let meterType = "";

        if(firstFour.includes("re") || firstFour.includes("rm") || firstFour.includes("sc") || firstFour.includes("tmc") || firstFour.includes("tc")){
            meterType = "RE";
        }
        else if(firstFour.includes("hu")){
            meterType = "HU";
        }
        else if(firstFour.includes("co2")){
            meterType = "CO2";
        }
        else if(firstFour.includes("dp")){
            meterType = "DP";
        }
        else if((firstFour.includes("4to2")) || (firstFour.includes("bi"))){
            meterType = "VerifyOnly";
        }
        else{
            meterType = "UNKNOWN";
        }

        for(let i = 0; i < options.length; i++){
             let check = options[i].text;
             let match = check.split(" - ")[0]; //remove expiration date from cert name
            if(arms == 1){
                match = check.split(" Exp:")[0];
            }
            if((match.toLowerCase() == certName1.toLowerCase()) || (match.toLowerCase() == certName2.toLowerCase()) || (match.toLowerCase() == certName3.toLowerCase()) || (match.toLowerCase() == certName4.toLowerCase()) || (match.toLowerCase() == certName5.toLowerCase())){ //check if matches a stored cert name
                dropdown.selectedIndex = i;
                options[i].style.fontWeight = "bold";
                options[i].style.color = "darkblue";
            };
        }
        let cert1index = 0;
        let cert2index = 0;
        let cert3index = 0;
        let cert4index = 0;
        let cert5index = 0;

        console.log("Meter Type Detected: " + meterType);

        if((meterType == "RE") || (meterType == "UNKNOWN")){ //will auto select Oakton and Flukes for RE type sensors
            if(certName1.includes("Oakton") || certName1.includes("Fluke")){
                for (let i = 0; i < dropdown.options.length; i++) {
                    if (dropdown.options[i].text.split(" - ")[0].toLowerCase() === certName1.toLowerCase() || dropdown.options[i].text.split(" Exp:")[0].toLowerCase() === certName1.toLowerCase()) {
                        cert1index = i;
                        dropdown.selectedIndex = cert1index;
                        if(meterType != "UNKNOWN"){
                        dropdown.style.fontWeight = "bold";
                        dropdown.style.color = "darkblue";
                        }
                        break; // Exit the loop if found
                    }
                }
            }
            if(certName2.includes("Oakton") || certName2.includes("Fluke")){
                for (let i = 0; i < dropdown.options.length; i++) {
                    if (dropdown.options[i].text.split(" - ")[0].toLowerCase() === certName2.toLowerCase() || dropdown.options[i].text.split(" Exp:")[0].toLowerCase()=== certName2.toLowerCase()) {
                        cert2index = i;
                        dropdown.selectedIndex = cert2index;
                        if(meterType != "UNKNOWN"){
                        dropdown.style.fontWeight = "bold";
                        dropdown.style.color = "darkblue";
                        }
                        break; // Exit the loop if found
                    }
                }

            }
            if(certName3.includes("Oakton") || certName3.includes("Fluke")){
                for (let i = 0; i < dropdown.options.length; i++) {
                    if (dropdown.options[i].text.split(" - ")[0].toLowerCase() === certName3.toLowerCase() || dropdown.options[i].text.split(" Exp:")[0].toLowerCase()=== certName3.toLowerCase()) {
                        cert3index = i;
                        dropdown.selectedIndex = cert3index;
                        if(meterType != "UNKNOWN"){
                        dropdown.style.fontWeight = "bold";
                        dropdown.style.color = "darkblue";
                        }
                        break; // Exit the loop if found
                    }
                }
            }
            if(certName4.includes("Oakton") || certName4.includes("Fluke")){
                for (let i = 0; i < dropdown.options.length; i++) {
                    if (dropdown.options[i].text.split(" - ")[0].toLowerCase() === certName4.toLowerCase() || dropdown.options[i].text.split(" Exp:")[0].toLowerCase()=== certName4.toLowerCase()) {
                        cert4index = i;
                        dropdown.selectedIndex = cert4index;
                        if(meterType != "UNKNOWN"){
                        dropdown.style.fontWeight = "bold";
                        dropdown.style.color = "darkblue";
                        }
                        break; // Exit the loop if found
                    }
                }
            }
            if(certName5.includes("Oakton") || certName5.includes("Fluke")){
                for (let i = 0; i < dropdown.options.length; i++) {
                    if (dropdown.options[i].text.split(" - ")[0].toLowerCase() === certName5.toLowerCase() || dropdown.options[i].text.split(" Exp:")[0].toLowerCase()=== certName5.toLowerCase()) {
                        cert5index = i;
                        dropdown.selectedIndex = cert5index;
                        if(meterType != "UNKNOWN"){
                        dropdown.style.fontWeight = "bold";
                        dropdown.style.color = "darkblue";
                        }
                        break; // Exit the loop if found
                    }
                }
            }
        }// END RE
        else if(meterType == "HU"){ //will auto select Vaisala for HU type sensors
            if(certName1.includes("Vaisala") && !certName1.includes("CO2")){
                for (let i = 0; i < dropdown.options.length; i++) {
                    if (dropdown.options[i].text.split(" - ")[0].toLowerCase() === certName1.toLowerCase() || dropdown.options[i].text.split(" Exp:")[0].toLowerCase() === certName1.toLowerCase()) {
                        cert1index = i;
                        dropdown.selectedIndex = cert1index;
                        dropdown.style.fontWeight = "bold";
                        dropdown.style.color = "darkblue";
                        break; // Exit the loop if found
                    }
                }
            }
            if(certName2.includes("Vaisala") && !certName2.includes("CO2")){
                for (let i = 0; i < dropdown.options.length; i++) {
                    if (dropdown.options[i].text.split(" - ")[0].toLowerCase() === certName2.toLowerCase() || dropdown.options[i].text.split(" Exp:")[0].toLowerCase() === certName2.toLowerCase()) {
                        cert2index = i;
                        dropdown.selectedIndex = cert2index;
                        dropdown.style.fontWeight = "bold";
                        dropdown.style.color = "darkblue";
                        break; // Exit the loop if found
                    }
                }
            }
            if(certName3.includes("Vaisala") && !certName3.includes("CO2")){
                for (let i = 0; i < dropdown.options.length; i++) {
                    if (dropdown.options[i].text.split(" - ")[0].toLowerCase() === certName3.toLowerCase() || dropdown.options[i].text.split(" Exp:")[0].toLowerCase() === certName3.toLowerCase()) {
                        cert3index = i;
                        dropdown.selectedIndex = cert3index;
                        dropdown.style.fontWeight = "bold";
                        dropdown.style.color = "darkblue";
                        break; // Exit the loop if found
                    }
                }
            }
            if(certName4.includes("Vaisala") && !certName4.includes("CO2")){
                for (let i = 0; i < dropdown.options.length; i++) {
                    if (dropdown.options[i].text.split(" - ")[0].toLowerCase() === certName4.toLowerCase() || dropdown.options[i].text.split(" Exp:")[0].toLowerCase() === certName4.toLowerCase()) {
                        cert4index = i;
                        dropdown.selectedIndex = cert4index;
                        dropdown.style.fontWeight = "bold";
                        dropdown.style.color = "darkblue";
                        break; // Exit the loop if found
                    }
                }
            }
            if(certName5.includes("Vaisala") && !certName5.includes("CO2")){
                for (let i = 0; i < dropdown.options.length; i++) {
                    if (dropdown.options[i].text.split(" - ")[0].toLowerCase() === certName5.toLowerCase() || dropdown.options[i].text.split(" Exp:")[0].toLowerCase() === certName5.toLowerCase()) {
                        cert5index = i;
                        dropdown.selectedIndex = cert5index;
                        dropdown.style.fontWeight = "bold";
                        dropdown.style.color = "darkblue";
                        break; // Exit the loop if found
                    }
                }
            }
        }// END HU
        else if(meterType == "CO2"){ //will auto select Vaisala CO2 for CO2 type
            if(certName1.includes("Vaisala CO2") || certName1.includes("ViaSensor")){
                for (let i = 0; i < dropdown.options.length; i++) {
                    if (dropdown.options[i].text.split(" - ")[0].toLowerCase() === certName1.toLowerCase() || dropdown.options[i].text.split(" Exp:")[0].toLowerCase()=== certName1.toLowerCase()) {
                        cert1index = i;
                        dropdown.selectedIndex = cert1index;
                        dropdown.style.fontWeight = "bold";
                        dropdown.style.color = "darkblue";
                        break; // Exit the loop if found
                    }
                }
            }
            if(certName2.includes("Vaisala CO2") || certName2.includes("ViaSensor")){
                for (let i = 0; i < dropdown.options.length; i++) {
                    if (dropdown.options[i].text.split(" - ")[0].toLowerCase() === certName2.toLowerCase() || dropdown.options[i].text.split(" Exp:")[0].toLowerCase()=== certName2.toLowerCase()) {
                        cert2index = i;
                        dropdown.selectedIndex = cert2index;
                        dropdown.style.fontWeight = "bold";
                        dropdown.style.color = "darkblue";
                        break; // Exit the loop if found
                    }
                }
            }
            if(certName3.includes("Vaisala CO2") || certName3.includes("ViaSensor")){
                for (let i = 0; i < dropdown.options.length; i++) {
                    if (dropdown.options[i].text.split(" - ")[0].toLowerCase() === certName3.toLowerCase() || dropdown.options[i].text.split(" Exp:")[0].toLowerCase()=== certName3.toLowerCase()) {
                        cert3index = i;
                        dropdown.selectedIndex = cert3index;
                        dropdown.style.fontWeight = "bold";
                        dropdown.style.color = "darkblue";
                        break; // Exit the loop if found
                    }
                }
            }
            if(certName4.includes("Vaisala CO2") || certName4.includes("ViaSensor")){
                for (let i = 0; i < dropdown.options.length; i++) {
                    if (dropdown.options[i].text.split(" - ")[0].toLowerCase() === certName4.toLowerCase() || dropdown.options[i].text.split(" Exp:")[0].toLowerCase()=== certName4.toLowerCase()) {
                        cert4index = i;
                        dropdown.selectedIndex = cert4index;
                        dropdown.style.fontWeight = "bold";
                        dropdown.style.color = "darkblue";
                        break; // Exit the loop if found
                    }
                }
            }
            if(certName5.includes("Vaisala CO2") || certName5.includes("ViaSensor")){
                for (let i = 0; i < dropdown.options.length; i++) {
                    if (dropdown.options[i].text.split(" - ")[0].toLowerCase() === certName5.toLowerCase() || dropdown.options[i].text.split(" Exp:")[0].toLowerCase()=== certName5.toLowerCase()) {
                        cert5index = i;
                        dropdown.selectedIndex = cert5index;
                        dropdown.style.fontWeight = "bold";
                        dropdown.style.color = "darkblue";
                        break; // Exit the loop if found
                    }
                }
            }
        }// END CO2
        else if(meterType == "DP"){ //will auto select Dwyer for DP type sensors
            if(certName1.includes("Dwyer")){
                for (let i = 0; i < dropdown.options.length; i++) {
                    if (dropdown.options[i].text.split(" - ")[0].toLowerCase() === certName1.toLowerCase() || dropdown.options[i].text.split(" Exp:")[0].toLowerCase()=== certName1.toLowerCase()) {
                        cert1index = i;
                        dropdown.selectedIndex = cert1index;
                        dropdown.style.fontWeight = "bold";
                        dropdown.style.color = "darkblue";
                        break; // Exit the loop if found
                    }
                }
            }
            if(certName2.includes("Dwyer")){
                for (let i = 0; i < dropdown.options.length; i++) {
                    if (dropdown.options[i].text.split(" - ")[0].toLowerCase() === certName2.toLowerCase() || dropdown.options[i].text.split(" Exp:")[0].toLowerCase()=== certName2.toLowerCase()) {
                        cert2index = i;
                        dropdown.selectedIndex = cert2index;
                        dropdown.style.fontWeight = "bold";
                        dropdown.style.color = "darkblue";
                        break; // Exit the loop if found
                    }
                }
            }
            if(certName3.includes("Dwyer")){
                for (let i = 0; i < dropdown.options.length; i++) {
                    if (dropdown.options[i].text.split(" - ")[0].toLowerCase() === certName3.toLowerCase() || dropdown.options[i].text.split(" Exp:")[0].toLowerCase()=== certName3.toLowerCase()) {
                        cert3index = i;
                        dropdown.selectedIndex = cert3index;
                        dropdown.style.fontWeight = "bold";
                        dropdown.style.color = "darkblue";
                        break; // Exit the loop if found
                    }
                }
            }
            if(certName4.includes("Dwyer")){
                for (let i = 0; i < dropdown.options.length; i++) {
                    if (dropdown.options[i].text.split(" - ")[0].toLowerCase() === certName4.toLowerCase() || dropdown.options[i].text.split(" Exp:")[0].toLowerCase()=== certName4.toLowerCase()) {
                        cert4index = i;
                        dropdown.selectedIndex = cert4index;
                        dropdown.style.fontWeight = "bold";
                        dropdown.style.color = "darkblue";
                        break; // Exit the loop if found
                    }
                }
            }
            if(certName5.includes("Dwyer")){
                for (let i = 0; i < dropdown.options.length; i++) {
                    if (dropdown.options[i].text.split(" - ")[0].toLowerCase() === certName5.toLowerCase() || dropdown.options[i].text.split(" Exp:")[0].toLowerCase()=== certName5.toLowerCase()) {
                        cert5index = i;
                        dropdown.selectedIndex = cert5index;
                        dropdown.style.fontWeight = "bold";
                        dropdown.style.color = "darkblue";
                        break; // Exit the loop if found
                    }
                }
            }
        }// END DP
    }

(async () => {
    'use strict';

    let container = "";

    if(!(document.URL).includes("calsensor.php") && !(document.URL).includes("editcalcert.php") && !(document.URL).includes("sensorcal.php")){ //dont create table on calibration pages (and arms upload page?)
        container = document.getElementById("body");

        if((document.URL).includes("mode=11&certs=1")){
            container = document.getElementById("arms_menu_2");
        }

        let certNames = [];
        certNames[0] = await GM.getValue("highlightCert1");
        if(certNames[0] == undefined){certNames[0] = "empty"};
        certNames[1] = await GM.getValue("highlightCert2");
        if(certNames[1] == undefined){certNames[1] = "empty"};
        certNames[2] = await GM.getValue("highlightCert3");
        if(certNames[2] == undefined){certNames[2] = "empty"};
        certNames[3] = await GM.getValue("highlightCert4");
        if(certNames[3] == undefined){certNames[3] = "empty"};
        certNames[4] = await GM.getValue("highlightCert5");
        if(certNames[4] == undefined){certNames[4] = "empty"};

        const deleteButtons = [
            { text: "Delete", clickFunction: () => deleteCert(1) },
            { text: "Delete", clickFunction: () => deleteCert(2) },
            { text: "Delete", clickFunction: () => deleteCert(3) },
            { text: "Delete", clickFunction: () => deleteCert(4) },
            { text: "Delete", clickFunction: () => deleteCert(5) },
        ];

        // Build the uploaded status array
        let uploadedList = [];
        const pageText = document.body.innerText; // grab all visible text on the page

        for (let i = 0; i < certNames.length; i++) {
            const name = certNames[i];
            // A cert is "uploaded" if it's a real name AND appears somewhere in the page text
            uploadedList[i] = (name !== "empty" && pageText.toLowerCase().includes(name.toLowerCase()));
        }

        const uploadedChecks = uploadedList.map((isUploaded, i) => ({
            text: isUploaded ? "✔ Uploaded" : "✘ Not Uploaded",
        }));

        const line1 = document.createElement("span");
        line1.textContent = "\u00A0 \u00A0Assigned Certificates";
        line1.title = "Certificates you upload will appear here and be highlighted and autoselected when calibrating.";
        createTable(container, [1,2,3,4,5], certNames, deleteButtons, uploadedChecks); //create table of stored certs
        container.prepend(line1);

    }

    if((document.URL).includes("photo_manager.php?id")){ //guardian 2.1 and 3.0 cert pages


        //document.querySelector("#certificateDataTable > tfoot > tr > td");


        const BTN_CHECK = document.getElementById("save");

        let stored1 = await GM.getValue("highlightCert1");
        let stored2 = await GM.getValue("highlightCert2");
        let stored3 = await GM.getValue("highlightCert3");
        let stored4 = await GM.getValue("highlightCert4");
        let stored5 = await GM.getValue("highlightCert5");

        try {
            stored1 = stored1.trim();
            stored2 = stored2.trim();
            stored3 = stored3.trim();
            stored4 = stored4.trim();
            stored5 = stored5.trim();

        }
        catch(err){}
        try {
            stored1 = stored1.toLowerCase();
            stored2 = stored2.toLowerCase();
            stored3 = stored3.toLowerCase();
            stored4 = stored4.toLowerCase();
            stored5 = stored5.toLowerCase();

        }
        catch(err){}

        let firstTh = document.querySelector("#certificateDataTable thead th:first-child");

        checkForStoredData();


        BTN_CHECK.addEventListener("click", (event) => { //wait for user to click the save button
            let certBox = "";
            if(threePoint0){
                let dropdown = document.querySelector("#cat");
                certBox = dropdown.options[dropdown.selectedIndex].text;

                //Fix step size for middle values (fahrenheit) when saving cert. Without this you cannot save certs with more than 1 decimal place in middle column by default
                //===================================================================================================================
                let fVals = document.getElementsByName("certValueF[]");
                for(let i = 0; i < fVals.length; i++){
                    fVals[i].step = "any";
                    console.log(fVals[i].value + " set to any step size");
                }

                //Fix step size for offset because DP certs will often have an extremely small offset. Without this script you cannot save a DP cert properly on 3.0.
                let oVals = document.getElementsByName("certOffset[]");
                for(let i = 0; i < oVals.length; i++){
                    oVals[i].step = "any";
                    console.log(oVals[i].value + " set to any step size");
                }

                //Fix step size for first value column because CO2 certs will often have an offset with multiple decimal points. Without this script you cannot save a CO2 cert properly on 3.0.
                let cVals = document.getElementsByName("certValue[]");
                for(let i = 0; i < cVals.length; i++){
                    cVals[i].step = "any";
                    console.log(cVals[i].value + " set to any step size");
                }
                //===================================================================================================================

            }
            else{
                certBox = document.getElementById("cat2");
            }
            if(certBox.checked || certBox == "Certificate"){// && checkbox.checked){ //save the cert if the certificate box is checked
                let certName = document.getElementById("description").value.trim();

                if((stored1 == certName.toLowerCase()) || (stored2 == certName.toLowerCase()) || (stored3 == certName.toLowerCase()) || (stored4 == certName.toLowerCase()) || (stored5 == certName.toLowerCase())){
                    alert("Cert saved: " + certName);
                }
                else if(stored1 == undefined){
                    GM.setValue("highlightCert1", certName);
                    alert("New Cert saved: " + certName);
                }
                else if(stored2 == undefined){
                    GM.setValue("highlightCert2", certName);
                    alert("New Cert saved: " + certName);
                }
                else if(stored3 == undefined){
                    GM.setValue("highlightCert3", certName);
                    alert("New Cert saved: " + certName);
                }
                else if(stored4 == undefined){
                    GM.setValue("highlightCert4", certName);
                    alert("New Cert saved: " + certName);
                }
                else if(stored5 == undefined){
                    GM.setValue("highlightCert5", certName);
                    alert("New Cert saved: " + certName);
                }
                else{
                    GM.setValue("highlightCert1", certName);
                    alert("New Cert saved: " + certName);
                }
                saveCertificateData();
            }
        });
    }
    else if((document.URL).includes("?mode=SETUP_CERT")){ //guardian 2.0 cert pages

        const BTN_CHECK = document.querySelector("#body > form > table > tbody > tr > td:nth-child(1) > table > tbody > tr:nth-child(7) > td > input:nth-child(1)");
        if(!BTN_CHECK){BTN_CHECK = document.querySelector('input[type="submit"][value="Save"]');}


        let stored1 = await GM.getValue("highlightCert1");
        let stored2 = await GM.getValue("highlightCert2");
        let stored3 = await GM.getValue("highlightCert3");
        let stored4 = await GM.getValue("highlightCert4");
        let stored5 = await GM.getValue("highlightCert5");

        try {
            stored1 = stored1.trim();
            stored2 = stored2.trim();
            stored3 = stored3.trim();
            stored4 = stored4.trim();
            stored5 = stored5.trim();

        }
        catch(err){}
        try {
            stored1 = stored1.toLowerCase();
            stored2 = stored2.toLowerCase();
            stored3 = stored3.toLowerCase();
            stored4 = stored4.toLowerCase();
            stored5 = stored5.toLowerCase();

        }
        catch(err){}


        BTN_CHECK.addEventListener("click", (event) => { //wait for user to click the save button

            let certName = document.querySelector("#body > form > table > tbody > tr > td:nth-child(1) > table > tbody > tr:nth-child(2) > td").textContent.trim();

            if((document.URL).includes("edit=1")){
                certName = document.querySelector("#cert_description").value.trim();
            }
                if((stored1 == certName.toLowerCase()) || (stored2 == certName.toLowerCase()) || (stored3 == certName.toLowerCase()) || (stored4 == certName.toLowerCase()) || (stored5 == certName.toLowerCase())){
                    alert("Cert saved: " + certName);
                }
                else if(stored1 == undefined){
                    GM.setValue("highlightCert1", certName);
                    alert("New Cert saved: " + certName);
                }
                else if(stored2 == undefined){
                    GM.setValue("highlightCert2", certName);
                    alert("New Cert saved: " + certName);
                }
                else if(stored3 == undefined){
                    GM.setValue("highlightCert3", certName);
                    alert("New Cert saved: " + certName);
                }
                else if(stored4 == undefined){
                    GM.setValue("highlightCert4", certName);
                    alert("New Cert saved: " + certName);
                }
                else if(stored5 == undefined){
                    GM.setValue("highlightCert5", certName);
                    alert("New Cert saved: " + certName);
                }
                else{
                    GM.setValue("highlightCert1", certName);
                    alert("New Cert saved: " + certName);
                }

        });
    }

    else if((document.URL).includes("editcalcert.php")){ //ARMS cert pages

        let BTN_CHECK = document.querySelector('input[type="submit"][value="Accept"]'); //ARMS accept cert button
        if(!BTN_CHECK){BTN_CHECK = document.querySelector('input[type="submit"][value="Save"]');
                      }

        let stored1 = await GM.getValue("highlightCert1");
        let stored2 = await GM.getValue("highlightCert2");
        let stored3 = await GM.getValue("highlightCert3");
        let stored4 = await GM.getValue("highlightCert4");
        let stored5 = await GM.getValue("highlightCert5");

        try {
            stored1 = stored1.trim();
            stored2 = stored2.trim();
            stored3 = stored3.trim();
            stored4 = stored4.trim();
            stored5 = stored5.trim();

        }
        catch(err){}
        try {
            stored1 = stored1.toLowerCase();
            stored2 = stored2.toLowerCase();
            stored3 = stored3.toLowerCase();
            stored4 = stored4.toLowerCase();
            stored5 = stored5.toLowerCase();

        }
        catch(err){}


        BTN_CHECK.addEventListener("click", (event) => { //wait for user to click the save button
                let certName = document.querySelector("body > form > table > tbody > tr > td:nth-child(1) > table > tbody > tr:nth-child(3) > td:nth-child(2)").innerHTML; //get cert description

            if((document.URL).includes("&edit=1")){
                certName = document.querySelector("body > form > table > tbody > tr > td:nth-child(1) > table > tbody > tr:nth-child(3) > td:nth-child(2) > input[type=text]").value.trim();
            }


            console.log("Certname = " + certName + " stored1 = " + stored1);


                if((stored1 == certName.toLowerCase()) || (stored2 == certName.toLowerCase()) || (stored3 == certName.toLowerCase()) || (stored4 == certName.toLowerCase()) || (stored5 == certName.toLowerCase())){
                    alert("Cert saved: " + certName);
                }
                else if(stored1 == undefined){
                    GM.setValue("highlightCert1", certName);
                    alert("Cert saved: " + certName);
                }
                else if(stored2 == undefined){
                    GM.setValue("highlightCert2", certName);
                    alert("Cert saved: " + certName);
                }
                else if(stored3 == undefined){
                    GM.setValue("highlightCert3", certName);
                    alert("Cert saved: " + certName);
                }
                else if(stored4 == undefined){
                    GM.setValue("highlightCert4", certName);
                    alert("Cert saved: " + certName);
                }
                else if(stored5 == undefined){
                    GM.setValue("highlightCert5", certName);
                    alert("Cert saved: " + certName);
                }
                else{
                    GM.setValue("highlightCert1", certName);
                    alert("Cert saved: " + certName);
                }
        });
    }

})();


function createTable(append, number, names, buttons, uploadedChecks) {

    var table = document.createElement("TABLE"); //makes a table element for the page

        append.style.margin = "0 auto";
        table.style.width = '490px';
        table.style.border = '1px solid #000';
        //table.style.marginLeft = '50px';

    if(arms == 0){
        if(threePoint0){
            document.querySelector("body > div.ise-container > aside.ise-nav.noprint.ui-widget-header").appendChild(append);
        }
        else{
            document.getElementById("outer").appendChild(append);
        }
    }
    else if(arms == 1){
        document.getElementById("arms_menu_1").appendChild(append);
    }

    for (var i = 0; i < 5; i++) {
        var row = table.insertRow(i);

        // Create cells for number and name
        var cellNumber = row.insertCell(0);
        cellNumber.innerHTML = number[i];

        var cellName = row.insertCell(1);
        cellName.innerHTML = names[i];

        // Create cell for button
        var cellButton = row.insertCell(2);
        // Create a button element
        var buttonElement = document.createElement("button");
        buttonElement.innerText = buttons[i].text;
        // Add click event listener to the button
        buttonElement.addEventListener("click", buttons[i].clickFunction);
        // Append the button element to the cell
        cellButton.appendChild(buttonElement);
        cellButton.title = "Remove this cert from Leighton's Tools and stop highlighting it when calibrating. This does not delete the pdf/png file from this server.";

        var cellUploaded = row.insertCell(3);
        cellUploaded.innerText = uploadedChecks[i].text;
        cellUploaded.style.textAlign = "center";
        cellUploaded.style.color = uploadedChecks[i].text.includes("✔") ? "green" : "red";
        cellUploaded.style.fontWeight = "bold";
        cellUploaded.title = uploadedChecks[i].text.includes("✔")
    ? "This cert text was found on this server"
    : "This cert was not found on this server";

    }
    append.prepend(table);
}

async function deleteCert(certNumber) {
    let toDelete = await GM.getValue("highlightCert" + certNumber);

    alert(toDelete + " will no longer be highlighted when calibrating.");

    GM.deleteValue("highlightCert" + certNumber);

    try{
        location.replace(location.href);
    }
    catch(err){}
}

async function saveCertificateData() {
    let certKey = document.querySelector("#description")?.value.toLowerCase().trim();
    if (!certKey) {
        console.error("No certificate key found.");
        return;
    }
    let tableRows = document.querySelectorAll("#certificateDataTable tbody tr");
    if (tableRows.length === 0) {
        console.error("No table rows found.");
        return;
    }
    let valuesArray = Array.from(tableRows).map(row => {
        let inputs = row.querySelectorAll("input[type='number']");
        return [
            inputs[0]?.value || "",
            inputs[1]?.value || "",
            inputs[2]?.value || ""
        ];
    });
    // Check if the new data is actually valid (not all empty)
    let isEmpty = valuesArray.every(row => row.every(val => val === ""));
    if (isEmpty) {
        console.warn("All inputs are empty. Aborting save to prevent overwriting existing data.");
        return;
    }
    // Optional: Check if there was already existing data
    let existingData = await GM.getValue(certKey, null);
    if (existingData && existingData.length > 0 && isEmpty) {
        console.warn("Existing data detected. New data is empty. Not overwriting.");
        return;
    }
    // Save only if new data isn't junk
    await GM.setValue(certKey, valuesArray);
    console.log("Data saved successfully for:", certKey);
}


async function checkForStoredData() {
    console.log("Checking for stored data");
    let description = document.querySelector("#description");
    if (!description) return;

    async function updateAutofillButton() {
        let certKey = description.value.toLowerCase().trim();
        let storedData = await GM.getValue(certKey, null);
        let firstTh = document.querySelector("#certificateDataTable thead th:first-child");
        let existingButton = document.querySelector("#autofillButton");

        if (storedData) {
            console.log("Stored data found for:", certKey);
            if (!existingButton) {
                let autofillButton = document.createElement("button");
                autofillButton.textContent = "Autofill";
                autofillButton.className = "ui-button ui-corner-all ui-widget";
                autofillButton.id = "autofillButton";
                autofillButton.type = "button";

                autofillButton.addEventListener("click", function (event) {
                    event.preventDefault();
                    autofillCertificateData(certKey);

                    //TRY AND PREVENT STUPID 3.0 BUG OF NOT ALLOWING HUNDREDTHS
                    let certVals = document.getElementsByClassName("p100 certValue");

                    for(let i=0; i < certVals.length; i++){
                        certVals[i].step = 0.01;
                    }
                    //================================================================================================================================
                });

                firstTh.appendChild(autofillButton);
            }
        } else {
            console.log("No data exists for:", certKey);
            if (existingButton) {
                existingButton.remove(); // Remove button if no data exists
            }
        }
    }

    // Run once on load in case the value is already filled
    updateAutofillButton();

    // Also run on every input change
    description.addEventListener("input", updateAutofillButton);
}

async function autofillCertificateData(certKey) {
    console.log("Autofilling data for:", certKey);

    let storedData = await GM.getValue(certKey, null);
    if (!storedData || !Array.isArray(storedData)) {
        console.log("No valid stored data found.");
        return;
    }

    let tableBody = document.querySelector("#certificateDataTable tbody");
    let addButton = document.querySelector("#btnDuplicateCertificateRow");

    // Clear existing rows before adding new ones
    tableBody.innerHTML = "";

    storedData.forEach(row => {
    addButton.click(); // Simulate clicking "Add" button to generate a new row
    let lastRow = tableBody.lastElementChild;
    if (lastRow) {
        let inputs = lastRow.querySelectorAll("input");
        if (inputs.length === 3) {
            inputs[0].value = row[0]; // Celsius value (Index 0)
            inputs[1].value = row[1]; // Fahrenheit value (Index 1)
            inputs[2].value = row[2]; // Offset value (Index 2)
        }
    }
});
    console.log("Autofill complete.");
}

// Ensure this function is available in global scope
window.autofillCertificateData = autofillCertificateData;

})();
