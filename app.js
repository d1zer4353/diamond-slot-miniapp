const tg = window.Telegram.WebApp;
tg.expand();

const API_BASE = "https://diamond-slot-api-1.onrender.com";

/*
SVG символы
*/
const SYMBOL_FILES = {
cherry:"assets/symbols/cherry.svg",
lemon:"assets/symbols/lemon.svg",
bell:"assets/symbols/bell.svg",
diamond:"assets/symbols/diamond.svg",
star:"assets/symbols/star.svg",
seven:"assets/symbols/seven.svg",
coin:"assets/symbols/coin.svg"
};

const reels = [
document.getElementById("reel0"),
document.getElementById("reel1"),
document.getElementById("reel2"),
document.getElementById("reel3"),
document.getElementById("reel4")
];

const balanceEl = document.getElementById("balance");
const resultEl = document.getElementById("result");
const spinBtn = document.getElementById("spinBtn");

const betButtons = Array.from(document.querySelectorAll(".bet-btn"));

let currentBet = 1;
let user = null;
let spinning = false;

function setBalance(value){
balanceEl.textContent = Number(value).toFixed(2);
}

function setResult(text){
resultEl.textContent = text;
}

function setBet(value){

currentBet = Number(value);

betButtons.forEach(btn=>{
btn.classList.toggle("active",Number(btn.dataset.bet)===currentBet);
});

}

function createSymbol(symbol){

const img = document.createElement("img");
img.src = SYMBOL_FILES[symbol];
img.style.width="60px";

return img;

}

function drawReels(reelsData){

for(let col=0;col<5;col++){

const reel = reels[col];
reel.innerHTML="";

const symbol = reelsData[col][1];

reel.appendChild(createSymbol(symbol));

}

}

function animatePreview(){

const keys = Object.keys(SYMBOL_FILES);

reels.forEach(reel=>{

const sym = keys[Math.floor(Math.random()*keys.length)];

reel.innerHTML="";
reel.appendChild(createSymbol(sym));

});

}

async function api(path,options={}){

const response = await fetch(API_BASE+path,{
headers:{ "Content-Type":"application/json"},
...options
});

return response.json();

}

async function bootstrap(){

user = tg.initDataUnsafe?.user;

if(!user){

setResult("Открой MiniApp через Telegram");
spinBtn.disabled=true;
return;

}

try{

const data = await api("/bootstrap",{
method:"POST",
body:JSON.stringify({
user_id:user.id
})
});

if(data.ok){

setBalance(data.balance);
setResult("Привет "+(user.first_name||"игрок"));

}

}catch(e){

console.error(e);
setResult("Ошибка API");

}

}

async function spin(){

if(spinning) return;

spinning=true;
spinBtn.disabled=true;

setResult("Крутим...");

const preview = setInterval(animatePreview,80);

try{

const data = await api("/spin",{
method:"POST",
body:JSON.stringify({
user_id:user.id,
bet:currentBet
})
});

clearInterval(preview);

if(!data.ok){

setResult(data.error);
spinning=false;
spinBtn.disabled=false;
return;

}

drawReels(data.reels);

setBalance(data.balance);

if(data.win>0){

setResult("🎉 "+data.message+" +"+data.win);

tg.HapticFeedback.notificationOccurred("success");

}else{

setResult("😔 Мимо");

tg.HapticFeedback.notificationOccurred("warning");

}

}catch(e){

clearInterval(preview);
console.error(e);

setResult("Ошибка соединения");

}

spinBtn.disabled=false;
spinning=false;

}

betButtons.forEach(btn=>{

btn.addEventListener("click",()=>{
setBet(btn.dataset.bet);
});

});

spinBtn.addEventListener("click",spin);

bootstrap();