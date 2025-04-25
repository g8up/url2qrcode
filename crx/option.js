const STORE_SIZE = "qr-size";

var $qrcodeImg = document.querySelector("#qrcodeImg");
var qrcode = new QRCode($qrcodeImg, {
  width: 300,
  height: 300,
});

var $anyText = document.querySelector("#anyText");
$anyText.addEventListener("blur", function (e) {
  genQrcode(this.value);
});
$anyText.addEventListener("keypress", function (e) {
  e.which == 13 && genQrcode(this.value);
});

var saveSize = debounce(function (size) {
  localStorage.setItem(STORE_SIZE, size);
}, 800);

var $sizeRange = document.querySelector("#sizeRange");
var $rangeResult = document.querySelector("#rangeResult");
$sizeRange.addEventListener("input", function (e) {
  var size = e.target.value;
  saveSize(size);
  var x = e.pageX;
  var y = e.pageY;
  showSize(size, x, y);
});

var curSize = getSize();
$sizeRange.value = curSize;
showSize(curSize);

function genQrcode(text) {
  const msg = text.trim();
  if (msg) {
    qrcode.makeCode(msg);
    $qrcodeImg.classList.toggle("rotate");
  }
}

function getSize() {
  return localStorage.getItem(STORE_SIZE) || 300;
}

function debounce(fn, delay) {
  var timer;
  return function () {
    clearTimeout(timer);
    var that = this;
    var args = arguments;
    timer = setTimeout(function () {
      fn.apply(that, args);
    }, delay);
  };
}

function prettySize(size) {
  return new Array(2).fill(`${size}px`).join(" * ");
}

function showSize(size, x) {
  $rangeResult.textContent = prettySize(size);
  $rangeResult.style.left = x;
}

const pin = document.querySelector("#pin");
const HistoryStoreKey = "history";
const HistoryStore = new Store(HistoryStoreKey);

const $list = document.querySelector("#history");
const $clearAll = document.querySelector("#clearAll");

const history = new History({
  node: $list,
  store: HistoryStore,
});

history.render();

history.bindEvent((text) => {
  $anyText.value = text;
  genQrcode(text);
});

// 点击保存
pin.addEventListener("click", () => {
  const text = $anyText.value;
  if (text !== "") {
    history.saveRecord(text).then(() => {
      history.render();
    });
  }
});

$clearAll.addEventListener("click", () => {
  if (confirm("Are you sure to Clear All ?")) {
    history.clearAll().then(() => {
      history.render();
    });
  }
});

// 新增：tab 切换逻辑
document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    const targetTab = tab.getAttribute("data-tab");
    document
      .querySelectorAll(".tab")
      .forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");

    document.querySelectorAll(".tab-content").forEach((content) => {
      content.classList.remove("active");
      if (content.id === `${targetTab}-tab`) {
        content.classList.add("active");
      }
    });
  });
});

// 新增：生成 WiFi QR Code 的逻辑
document.getElementById("generateWifiQR").addEventListener("click", () => {
  const ssid = document.getElementById("ssid").value;
  const password = document.getElementById("password").value;
  const security = document.getElementById("security").value;

  if (!ssid || !password) {
    alert("Please fill in both SSID and Password.");
    return;
  }

  const wifiData = `WIFI:T:${security};S:${ssid};P:${password};;`;
  genQrcode(wifiData);
});
