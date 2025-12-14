
const severityLevels = {
    "ARP_positioning": "High",
    "ARP_poisoning": "High",
    "NMAP_TCP_scan": "Medium",
    "Port_Scanning": "Medium",
    "Thing_Speak": "Low",
    "DOS_SYN_Hping": "High",
    "default": "Unknown"
};

const attackColors = {
    "ARP_positioning": "red",
    "ARP_poisoning": "red",
    "NMAP_TCP_scan": "orange",
    "Port_Scanning": "purple",
    "Thing_Speak": "yellow",
    "DOS_SYN_Hping": "lime",
    "default": "white"
};



let historyList = [];
let chart = null;



const canvas = document.getElementById("matrixCanvas");
const ctx = canvas.getContext("2d");

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const letters = "1234567890ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const fontSize = 16;
const columns = canvas.width / fontSize;
let drops = [];

for (let i = 0; i < columns; i++) drops[i] = 1;

function drawMatrix() {
    ctx.fillStyle = "rgba(0, 0, 0, 0.05)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#2fe0ff";
    ctx.font = fontSize + "px Consolas";

    for (let i = 0; i < drops.length; i++) {
        const letter = letters[Math.floor(Math.random() * letters.length)];
        ctx.fillText(letter, i * fontSize, drops[i] * fontSize);

        if (drops[i] * fontSize > canvas.height && Math.random() > 0.95)
            drops[i] = 0;

        drops[i]++;
    }
}
setInterval(drawMatrix, 50);



function showResult(id, name, responseTime = null) {

    const severity = severityLevels[name] || "Unknown";

    document.getElementById("attackSeverity").innerText = severity;
    document.getElementById("attackId").innerText = id;
    document.getElementById("attackName").innerText = name;

    if (responseTime !== null)
        document.getElementById("responseTime").innerText = responseTime + " ms";

    const sevEl = document.getElementById("attackSeverity");
    sevEl.className = "";
    if (severity === "High") sevEl.classList.add("sev-high");
    else if (severity === "Medium") sevEl.classList.add("sev-medium");
    else if (severity === "Low") sevEl.classList.add("sev-low");
    else sevEl.classList.add("sev-unk");

    const resultBox = document.getElementById("resultBox");
    resultBox.className = "glass panel result-panel";

    if (severity === "High") resultBox.classList.add("flash-red");
    else if (severity === "Medium") resultBox.classList.add("flash-yellow");
    else if (severity === "Low") resultBox.classList.add("flash-green");
    else resultBox.classList.add("flash-blue");

    addToHistory(name);

    updateChart();

    generateQR(id, name);
}




async function sendRequest() {
    const jsonText = document.getElementById("jsonInput").value.trim();

    let data;
    try {
        data = JSON.parse(jsonText);
    } catch (err) {
        showResult("Error", "Invalid JSON");
        return;
    }

    const t0 = performance.now();

    try {
        const response = await fetch("http://127.0.0.1:8000/predict", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });

        const t1 = performance.now();
        const result = await response.json();

        showResult(result.attack_type_id, result.attack_name, Math.round(t1 - t0));

    } catch (err) {
        console.error(err);
        showResult("Error", "Connection Failed");
    }
}




async function loadSample() {
    try {
        const response = await fetch("http://127.0.0.1:8000/random-sample");
        const sample = await response.json();

        document.getElementById("jsonInput").value =
            JSON.stringify(sample, null, 2);

        updateTable(sample);

    } catch (err) {
        alert("Failed to load sample.");
    }
}




function updateTable(sample) {
    const tbody = document.getElementById("sampleTableBody");
    tbody.innerHTML = "";

    let index = 1;

    for (const key in sample) {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${index}</td>
            <td>${key}</td>
            <td>${sample[key]}</td>
        `;
        tbody.appendChild(tr);
        index++;
    }
}




function addToHistory(name) {
    const historyListEl = document.getElementById("historyList");

    historyList.unshift(name);
    if (historyList.length > 7) historyList.pop();

    historyListEl.innerHTML = "";

    historyList.forEach((item, index) => {
        const li = document.createElement("li");
        li.textContent = `${index + 1}) ${item}`;
        historyListEl.appendChild(li);
    });
}




function updateChart() {

    const map = {};
    historyList.forEach(h => {
        map[h] = (map[h] || 0) + 1;
    });

    const labels = Object.keys(map);
    const quantities = Object.values(map);

    const ctx = document.getElementById("attackChart").getContext("2d");

    if (chart) chart.destroy();

    chart = new Chart(ctx, {
        type: "pie",
        data: {
            labels,
            datasets: [{
                data: quantities,
                backgroundColor: ["red", "orange", "yellow", "purple", "cyan", "lime"]
            }]
        },
        options: { responsive: true }
    });
}




function generateQR(id, name) {
    const container = document.getElementById("qrContainer");
    container.innerHTML = "";

    const qrData = `Attack ID: ${id}\nAttack Name: ${name}`;
    new QRCode(container, {
        text: qrData,
        width: 128,
        height: 128,
        colorDark: "#00eaff",
        colorLight: "transparent"
    });
}




function copyJson() {
    navigator.clipboard.writeText(document.getElementById("jsonInput").value);
}

function clearJson() {
    document.getElementById("jsonInput").value = "";
    document.getElementById("sampleTableBody").innerHTML = "";
}
