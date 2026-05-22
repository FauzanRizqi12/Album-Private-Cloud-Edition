function toggleShowPassword() {
    const keyInput = document.getElementById('site-key');
    const isChecked = document.getElementById('show-pass').checked;
    keyInput.type = isChecked ? "text" : "password";
}

function checkSiteKey() {
    const inputKey = document.getElementById('site-key').value.toLowerCase().replace(/\s+/g, '');
    const ACCESS_KEY = "rainmoon"; 

    if (inputKey === ACCESS_KEY) {
        document.getElementById('lock-overlay').classList.add('hidden');
        manageFauna();
        
        setTimeout(() => {
            if(sfxBirds && !isMuted) sfxBirds.play().catch(e => {});
        }, 2000); 
    } else {
        alert("Sandinya salah!");
        document.getElementById('site-key').value = "";
    }
}

document.getElementById('site-key')?.addEventListener('keypress', function (e) {
    if (e.key === 'Enter') {
        checkSiteKey();
    }
});

function initAlbumID() {
    const PRIVATE_KEY = "RAIN-AND-MOON-FOREVER"; 
    localStorage.setItem('MY_PRIVATE_ALBUM_ID', PRIVATE_KEY);
    return PRIVATE_KEY;
}

let ALBUM_ID = initAlbumID();
let isMuted = false;

function hubungkanAlbum() {
    const targetID = prompt("Masukkan 'ID' pasanganmu:", "");
    if (targetID && targetID.trim() !== "") {
        localStorage.setItem('MY_PRIVATE_ALBUM_ID', targetID.trim());
        location.reload();
    }
}

function salinID() {
    navigator.clipboard.writeText(ALBUM_ID);
    alert("ID Disalin: " + ALBUM_ID);
}

const firebaseConfig = {
    apiKey: "AIzaSyCoQg9Nf1UP2YVSztZ2rRyUnZDPtbwuixA", 
    authDomain: "private-album-vscode-project.firebaseapp.com",
    projectId: "private-album-vscode-project",
    storageBucket: "private-album-vscode-project.firebasestorage.app",
    messagingSenderId: "890425129444",
    appId: "1:890425129444:web:e7c86d85b6d709a2202ff1"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const memoryCollection = db.collection("shared_vaults").doc(ALBUM_ID).collection("photos");

let memories = [];
let isDeleteMode = false;
let currentPhotoIndex = null;
let rainInterval, leafInterval, shootInterval;
let sfxRain, sfxBirds, sfxWind;
let butterflyPC = null;

memoryCollection.orderBy("timestamp", "desc").onSnapshot((snapshot) => {
    memories = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    renderBook();
});

function toggleMute() {
    isMuted = !isMuted;
    const allAudio = [sfxRain, sfxBirds, sfxWind];
    const btnMute = document.getElementById('btnMute');

    allAudio.forEach(audio => {
        if (audio) audio.muted = isMuted;
    });

    if (isMuted) {
        btnMute.innerHTML = "🔇";
        console.log("Audio Muted");
    } else {
        btnMute.innerHTML = "🔊";
        console.log("Audio Unmuted");
    }
}

async function simpanMemori() {
    const fileInput = document.getElementById('inputFoto');
    const file = fileInput.files[0];
    if(!file) return alert("Pilih foto yang mau diupload");

    const btnMain = document.querySelector('.fab-main');
    const originalText = btnMain.innerText;
    btnMain.innerText = "⏳";

    try {
        let base64Image;

        if (file.size > 1000000) {
            console.log("File kegedean, mengompres...");
            base64Image = await compressImage(file);
        } else {

            base64Image = await new Promise((resolve) => {
                const reader = new FileReader();
                reader.onload = (e) => resolve(e.target.result);
                reader.readAsDataURL(file);
            });
        }

        await memoryCollection.add({
            src: base64Image, 
            note: "",
            timestamp: firebase.firestore.FieldValue.serverTimestamp()
        });

        fileInput.value = "";
        btnMain.innerText = originalText;
        console.log("Berhasil simpan kenangan!");

    } catch (error) {
        console.error(error);
        alert("Gagal simpan! Cek koneksi atau ukuran file.");
        btnMain.innerText = originalText;
    }
}

async function handlePhoto(event, index) {
    event.stopPropagation();
    currentPhotoIndex = index;
    const memory = memories[index];

    if (isDeleteMode) {
        if (confirm("Hapus kenangan ini? ⚠️")) {
            await memoryCollection.doc(memory.id).delete();
        }
    } else {
        document.getElementById('popupImg').src = memory.src;
        document.getElementById('popupNote').value = memory.note || "";
        document.getElementById('detailPopup').classList.add('active');
    }
}

async function saveNote() {
    if (currentPhotoIndex !== null) {
        const memory = memories[currentPhotoIndex];
        const newNote = document.getElementById('popupNote').value;
        await memoryCollection.doc(memory.id).update({ note: newNote });
    }
}

function renderBook() {
    const book = document.getElementById('book');
    if(!book) return;
    book.innerHTML = '<div class="back-cover"></div>';
    
    book.appendChild(createPaper(0, 
        `<div style="background:#4e3629; color:gold; height:100%; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; margin:-15px; border-radius:0 10px 10px 0; border:2px solid gold; padding:10px;">
            <h1 style="font-size:1.8em">Rain Moon</h1>
            <p style="font-size:0.8em">Our Memories Are Safe Here</p>
            <div style="margin-top:15px; font-size:0.6em; opacity:0.6;">Sync Key (klik untuk menyalin ID):</div>
            <div onclick="salinID()" style="cursor:pointer; font-size:0.4em; background:rgba(255,215,0,0.1); padding:5px; border:1px dashed gold; width:85%; overflow:hidden;">${ALBUM_ID}</div>
            <button onclick="hubungkanAlbum()" style="margin-top:10px; font-size:0.5em; background:gold; border:none; padding:4px 8px; border-radius:3px; cursor:pointer;">Join Album</button>
        </div>`,
        `<div style="padding:20px; text-align:center; background:#fdf6e3; height:100%">
            <h3>Album Bersama</h3>
            <p style="font-size:0.8em">Property of : Fauzan & Alaia</p>
            
            <p style="font-size:0.7em"> Disini kita bisa menyimpan foto dan saling melihat apa yang kita simpan bersama ke dalam album ini.</p>
            <p style="font-size:0.7em"> Dan hanya kita berdua yang bisa melihat isinya
            <hr style="border:0.5px solid #ddd; margin:10px 0;">
            <p style="font-size:0.7em"> Klik ☀️ untuk mengganti waktu siang ke malam</p>
            <p style="font-size:0.7em"> Klik 🌙 untuk mengganti waktu malam ke siang</p>
            <p style="font-size:0.7em"> Klik ☁️ untuk mengganti cuaca menjadi hujan </p>
            <p style="font-size:0.7em"> Klik 🌸 untuk menampilkan musim bunga</p>
            <p style="font-size:0.7em"> Klik ➕ untuk pengaturan tambahan</p>
            <hr style="border:0.5px solid #ddd; margin:10px 0;">
            <p style="font-size:0.4em">Made with ❤️ by Fauzan</p>
        </div>`
    ));

    const photosPerPage = 6;
    const totalPages = Math.ceil(memories.length / photosPerPage);

    for (let i = 0; i < totalPages; i++) {
        const start = i * photosPerPage;
        const pagePhotos = memories.slice(start, start + photosPerPage);
        const photoHTML = `
            <div class="grid-memories">
                ${pagePhotos.map((item, index) => `<img src="${item.src}" class="photo-item" onclick="handlePhoto(event, ${start + index})">`).join('')}
            </div>
        `;
        book.appendChild(createPaper(i + 1, photoHTML, `<div style="display:flex; align-items:center; justify-content:center; height:100%; color:#999; background:#fdf6e3">Halaman ${i + 1}</div>`));
    }
    updateZIndex();
}

function createPaper(id, frontContent, backContent) {
    const paper = document.createElement('div');
    paper.className = 'paper'; paper.id = `p${id}`;
    paper.innerHTML = `<div class="front" onclick="turnPage(${id}, true)">${frontContent}</div><div class="back" onclick="turnPage(${id}, false)">${backContent}</div>`;
    return paper;
}

function turnPage(id, isNext) {
    const p = document.getElementById(`p${id}`);
    if (isNext) { p.classList.add('flipped'); setTimeout(() => { p.style.zIndex = id + 1; }, 300); } 
    else { p.classList.remove('flipped'); setTimeout(updateZIndex, 400); }
}

function updateZIndex() {
    const papers = document.querySelectorAll('.paper');
    papers.forEach((p, i) => { if (!p.classList.contains('flipped')) p.style.zIndex = papers.length - i; });
}

function toggleRain() {
    const isRainingNow = document.body.classList.toggle('is-raining');
    const birds = document.querySelectorAll('.bird-3d');
    
    if (isRainingNow) {
        startRain();
        if(sfxRain && !isMuted) sfxRain.play().catch(e => {});
        if(sfxBirds) sfxBirds.pause();
        
        birds.forEach(bird => {
            bird.querySelectorAll('.wing').forEach(w => w.classList.add('fast-flap'));
            bird.getAnimations().forEach(anim => anim.playbackRate = 4);
        });
    } else {
        stopRain();
        if(sfxRain) { sfxRain.pause(); sfxRain.currentTime = 0; }
        if(document.body.classList.contains('siang') && sfxBirds && !isMuted) sfxBirds.play().catch(e => {});
        
        birds.forEach(bird => {
            bird.querySelectorAll('.wing').forEach(w => w.classList.remove('fast-flap'));
            bird.getAnimations().forEach(anim => anim.playbackRate = 1);
        });
    }
}

function toSunny() {
    const body = document.body;
    const isSpringActive = document.getElementById('hill-container').classList.contains('active');

    if (body.classList.contains('siang')) {
        body.classList.replace('siang', 'malam');
        initStars();
        if(sfxBirds) { sfxBirds.pause(); sfxBirds.currentTime = 0; }

    } else {
        body.classList.replace('malam', 'siang');
        clearInterval(shootInterval);
        if(!body.classList.contains('is-raining') && sfxBirds && !isMuted) {
            sfxBirds.play().catch(e => {});
        }
 
        if (isSpringActive) startButterflies();
    }
    manageFauna();
}

function startRain() {
    const cont = document.getElementById('rain-container');
    if(!cont) return;
    clearInterval(rainInterval);
    
    rainInterval = setInterval(() => {
        const d = document.createElement('div'); 
        d.className = 'drop'; 
        
        const startX = Math.random() * 100;
        d.style.left = startX + 'vw';
        
        const duration = Math.random() * 0.4 + 0.3;
        d.style.animationDuration = duration + 's';
        
        cont.appendChild(d);

        setTimeout(() => {
            d.classList.add('splash');
        }, (duration * 1000) - 150);

        setTimeout(() => d.remove(), duration * 1000);
    }, 40);
}
function stopRain() { clearInterval(rainInterval); if(document.getElementById('rain-container')) document.getElementById('rain-container').innerHTML = ''; }

let butterflyInterval = null;

function toggleSpring() {
    const hillCont = document.getElementById('hill-container');
    const isSpringActive = hillCont.classList.toggle('active');
    const isSiang = document.body.classList.contains('siang');
    const isRaining = document.body.classList.contains('is-raining');

    if (isSpringActive) {
        if (typeof sfxBirds !== 'undefined' && sfxBirds) sfxBirds.pause();
        if (typeof sfxRain !== 'undefined' && sfxRain) sfxRain.pause();

        initFlowers();
        if (typeof sfxWind !== 'undefined' && sfxWind && !isMuted) {
                    sfxWind.play().catch(e => {});
                }
        
        if (isSiang) {
   
            if (!leafInterval) {
                spawnLeaves();
                leafInterval = setInterval(spawnLeaves, 5000);
            }

            startButterflies();
        }
    } else {
        clearInterval(leafInterval);
        leafInterval = null;
        if (typeof sfxWind !== 'undefined' && sfxWind) { 
                    sfxWind.pause(); 
                    sfxWind.currentTime = 0; 
                }

        if (isSiang && !isRaining) {
                    if (typeof sfxBirds !== 'undefined' && sfxBirds && !isMuted) {
                        sfxBirds.play().catch(e => {});
                    }
                }

        if (isRaining) {
                    if (typeof sfxRain !== 'undefined' && sfxRain && !isMuted) {
                        sfxRain.play().catch(e => {});
                    }
                }
        
        stopButterflies();
    }
}

function startButterflies() {
    const cont = document.getElementById('butterfly-container');
    if (!cont) return;

    for (let i = 0; i < 12; i++) {
        setTimeout(createOneButterfly, i * 800);
    }
}

function createOneButterfly() {
    const cont = document.getElementById('butterfly-container');
    const hillCont = document.getElementById('hill-container');
    if (!cont || !hillCont) return;

    const maxButterflies = 15; 
    if (document.querySelectorAll('.custom-butterfly').length >= maxButterflies) return;
    if (document.body.classList.contains('is-raining')) return;

    const b = document.createElement('div');
    b.className = 'custom-butterfly';
    const color = ['#ff9ff3', '#feca57', '#ff6b6b', '#54a0ff', '#55efc4'][Math.floor(Math.random() * 5)];

    b.innerHTML = `
        <div class="wing left" style="background: ${color}"></div>
        <div class="wing right" style="background: ${color}"></div>
    `;

    const fromLeft = Math.random() > 0.5;
    b.style.left = fromLeft ? '-50px' : '100vw';
    b.style.top = (Math.random() * 80 + 10) + 'vh';
    b.style.transform = fromLeft ? 'scaleX(1)' : 'scaleX(-1)'; 
    cont.appendChild(b);

    const fly = () => {
        if (!b || !document.body.contains(b)) return;

        const isSpringActive = hillCont.classList.contains('active');
        const isMalam = document.body.classList.contains('malam');
        const isHujan = document.body.classList.contains('is-raining');
        const wings = b.querySelectorAll('.wing');
        wings.forEach(w => w.style.animationDuration = isHujan ? '1.5s' : '0.6s');

        if (!isSpringActive || isMalam) {
            exitFauna(b); 
            return;
        }

        const flowers = document.querySelectorAll('.flower');
        const availableFlowers = Array.from(flowers).filter(f => f.getAttribute('data-occupied') !== 'true');
        const wantToLand = Math.random() > 0.6 || isHujan;
        
        if (wantToLand && availableFlowers.length > 0) {
            const targetFlower = availableFlowers[Math.floor(Math.random() * availableFlowers.length)];
            targetFlower.setAttribute('data-occupied', 'true');
            const rect = targetFlower.getBoundingClientRect();
            
            const destX = rect.left + window.scrollX + (rect.width / 2);
            const destY = isHujan ? (rect.top + window.scrollY + 20) : (rect.top + window.scrollY - 10);
            
            b.style.transition = "left 3s ease-in-out, top 3s ease-in-out"; 
            b.style.left = destX + 'px';
            b.style.top = destY + 'px';

            const checkWeatherLoop = () => {
                if (!b || !document.body.contains(b)) return;
                if (document.body.classList.contains('is-raining')) {
                    setTimeout(checkWeatherLoop, 1000);
                } else {
                    setTimeout(() => {
                        targetFlower.removeAttribute('data-occupied');
                        fly();
                    }, 3000);
                }
            };
            setTimeout(checkWeatherLoop, 5000);
            
        } else {
            b.style.transition = "left 7s linear, top 7s linear";
            b.style.left = (Math.random() * 90) + 'vw';
            b.style.top = (Math.random() * 70) + 'vh';
            setTimeout(fly, 7000);
        }
    };
    setTimeout(fly, 100);
}

function stopButterflies() {
    const butterflies = document.querySelectorAll('.custom-butterfly');
    butterflies.forEach((b) => {
        setTimeout(() => {
            exitFauna(b); 
        }, Math.random() * 2000);
    });
}

function toSunny() {
    const body = document.body;
    const isSpringActive = document.getElementById('hill-container').classList.contains('active');

    if (body.classList.contains('siang')) {
        body.classList.replace('siang', 'malam');
        initStars();
        
        if(sfxBirds) { sfxBirds.pause(); sfxBirds.currentTime = 0; }
        
    } else {
        body.classList.replace('malam', 'siang');
        clearInterval(shootInterval);
        
        if(!body.classList.contains('is-raining') && sfxBirds && !isMuted) {
            sfxBirds.play().catch(e => {});
        }
        
        if (isSpringActive) startButterflies();
        
        document.querySelectorAll('.bird-3d').forEach(bird => {
            bird.getAnimations().forEach(anim => anim.playbackRate = 1);
        });
    }
    
    manageFauna();
}

function initFlowers() {
    const cont = document.getElementById('hill-container');
    cont.innerHTML = '<div class="hill"></div>';
    
    const flowerEmojis = ['🌸', '🏵️', '🌺'];
    const berryColors = ['#4834d4', '#eb4d4b', '#ff78b0'];

    for(let i=0; i<6; i++) {
        const bush = document.createElement('div');
        bush.className = 'bush';
        bush.style.left = (i * 16 + Math.random() * 5) + '%';
        bush.style.bottom = (Math.random() * 10 + 15) + 'px';
        bush.style.transform = `scale(${0.7 + Math.random() * 0.4})`;
        
        const oneColor = berryColors[Math.floor(Math.random() * berryColors.length)];
        
        for(let j=0; j<3; j++) {
            const berry = document.createElement('div');
            berry.className = 'berry';
            berry.style.backgroundColor = oneColor;
            berry.style.setProperty('--berry-glow', oneColor);
            berry.style.left = (Math.random() * 35 + 5) + 'px';
            berry.style.top = (Math.random() * 15 + 2) + 'px';
            bush.appendChild(berry);
        }
        cont.appendChild(bush);
    }

    const totalFlowers = 18;
    for(let i=0; i < totalFlowers; i++) {
        const f = document.createElement('div');
        f.className = 'flower';
        
        const leafType = Math.random(); 
        if(leafType < 0.3) f.classList.add('leaf-left');
        else if(leafType < 0.6) f.classList.add('leaf-right');
        else f.classList.add('leaf-left', 'leaf-right');

        const petal = document.createElement('span');
        petal.className = 'petal';
        petal.textContent = flowerEmojis[Math.floor(Math.random() * flowerEmojis.length)];
        f.appendChild(petal);

        const segment = 100 / totalFlowers;
        f.style.left = (i * segment + Math.random() * (segment * 0.8)) + '%';
        f.style.bottom = (Math.random() * 20 + 50) + 'px';
        
        const randomCurve = (Math.random() * 6 - 3);
        f.style.transform = `rotate(${randomCurve}deg)`;
        f.style.animationDelay = (Math.random() * 2) + 's';
        
        cont.appendChild(f);
    }
}

function spawnLeaves() {
    const cont = document.getElementById('leaf-container');
    if(!cont) return;
    for(let i=0; i<5; i++) {
        setTimeout(() => {
            const l = document.createElement('div'); l.className = 'leaf'; l.style.left = Math.random()*100+'vw';
            l.style.background = ['#f16800', '#440d00', '#00cb4a'][Math.floor(Math.random()*3)];
            cont.appendChild(l); setTimeout(() => l.remove(), 6000);
        }, i * 300);
    }
}

function initStars() {
    const sBg = document.getElementById('stars-bg'); const sS = document.getElementById('shooting-stars');
    if(!sBg || !sS) return;
    sBg.innerHTML = ''; sS.innerHTML = '';
    for(let i=0; i<60; i++) {
        const s = document.createElement('div'); s.className = 'star-decoration';
        const size = Math.random() * 3; s.style.width = size+'px'; s.style.height = size+'px';
        s.style.top = Math.random()*80+'vh'; s.style.left = Math.random()*100+'vw';
        sBg.appendChild(s);
    }
    clearInterval(shootInterval);
    shootInterval = setInterval(() => {
        const ss = document.createElement('div'); ss.className = 'shooting-star';
        ss.style.top = Math.random()*40+'vh'; ss.style.left = Math.random()*100+'vw';
        sS.appendChild(ss); setTimeout(() => ss.remove(), 4000);
    }, 3000);
}

function toggleFab() { 
    const opt = document.getElementById('fabOptions'); 
    opt.style.display = (opt.style.display === 'flex') ? 'none' : 'flex'; 
}

function toggleDeleteMode() { 
    isDeleteMode = !isDeleteMode; 
    document.getElementById('btnDelete').innerText = isDeleteMode ? "Hapus: ON" : "Hapus: OFF"; 
}

function showFullscreen() { 
    document.getElementById('fsImg').src = document.getElementById('popupImg').src;
    document.getElementById('fullscreenOverlay').style.display = 'flex'; 
}

function closeFullscreen() { document.getElementById('fullscreenOverlay').style.display = 'none'; }
function closePopup() { document.getElementById('detailPopup').classList.remove('active'); currentPhotoIndex = null; }

function downloadFoto() {
    const imgSrc = document.getElementById('popupImg').src;
    if (!imgSrc || imgSrc === "") return alert("Fotonya belum ada!");
    const link = document.createElement('a');
    link.href = imgSrc; link.download = `Memories_${ALBUM_ID}.png`;
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
}

sfxRain = new Audio('rain.mp3'); 
sfxBirds = new Audio('mini-world-secret-fairyland.mp3'); 
sfxWind = new Audio('wind.mp3'); 

sfxRain.loop = sfxBirds.loop = sfxWind.loop = true;
sfxRain.volume = 0.5; sfxBirds.volume = 0.6; sfxWind.volume = 0.9;

document.addEventListener('click', () => {
    const isLocked = !document.getElementById('lock-overlay').classList.contains('hidden');
    
    if(!isLocked) {
        if(document.body.classList.contains('siang') && !document.body.classList.contains('is-raining')) {
            if(sfxBirds && !isMuted) sfxBirds.play().catch(e => {});
        }
    }
}, { once: true });

async function compressImage(file) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;

                const MAX_WIDTH = 1280;
                const MAX_HEIGHT = 1280;

                if (width > height) {
                    if (width > MAX_WIDTH) {
                        height *= MAX_WIDTH / width;
                        width = MAX_WIDTH;
                    }
                } else {
                    if (height > MAX_HEIGHT) {
                        width *= MAX_HEIGHT / height;
                        height = MAX_HEIGHT;
                    }
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                resolve(canvas.toDataURL('image/jpeg', 0.7));
            };
        };
    });
}

const mainBacksound = document.getElementById('mini-world-secret-fairyland.mp3'); 
const springBacksound = document.getElementById('wind.mp3');

let activeBirdCount = 0;
let activeFireflyCount = 0;

function manageFauna() {
    const isMalam = document.body.classList.contains('malam');
    const container = document.getElementById('fauna-container');
    if (!container) return;

    if (isMalam) {
        document.querySelectorAll('.bird-3d').forEach(el => exitFauna(el));
        
        // Kupu-kupu pergi antre
        document.querySelectorAll('.custom-butterfly').forEach((el, index) => {
            setTimeout(() => exitFauna(el), index * 300); 
        });
        
        startFireflySystem();
    } else {
        document.querySelectorAll('.firefly').forEach(f => exitFauna(f));
        startFaunaSystem(); 
        
        if (typeof startButterflies === 'function') {
            startButterflies();
        }
    }
}

function startFireflySystem() {
    const currentOnScreen = document.querySelectorAll('.firefly').length;
    const maxFireflies = 15; 
    for (let i = 0; i < (maxFireflies - currentOnScreen); i++) {
        setTimeout(createOneFirefly, i * 1000); 
    }
}

function createOneFirefly() {
    const isMalam = document.body.classList.contains('malam');
    const container = document.getElementById('fauna-container');
    if (!isMalam || activeFireflyCount >= 15 || !container) return;

    activeFireflyCount++;
    const f = document.createElement('div');
    f.className = 'firefly';
    f.style.left = (Math.random() * 90 + 5) + 'vw';
    f.style.top = (Math.random() * 60 + 20) + 'vh';
    container.appendChild(f);

    f.animate([
        { transform: 'translate(0, 0)' },
        { transform: `translate(${Math.random() * 60 - 30}px, ${Math.random() * 60 - 30}px)` },
        { transform: 'translate(0, 0)' }
    ], { duration: 4000 + Math.random() * 2000, iterations: Infinity, easing: 'ease-in-out' });

    f.animate([
        { opacity: 0.2, filter: 'brightness(0.5) blur(1px)', scale: 0.8 },
        { opacity: 0.9, filter: 'brightness(1.2) blur(0px)', scale: 1.2 },
        { opacity: 0.2, filter: 'brightness(0.5) blur(1px)', scale: 0.8 }
    ], { duration: 3000 + Math.random() * 2000, iterations: Infinity, easing: 'ease-in-out' });
}

function startFaunaSystem() {
    const currentOnScreen = document.querySelectorAll('.bird-3d').length;
    for (let i = 0; i < (5 - currentOnScreen); i++) {
        setTimeout(createOneBird3D, i * 3000);
    }
}

function createOneBird3D() {
    const isMalam = document.body.classList.contains('malam');
    const isHujan = document.body.classList.contains('is-raining');
    const container = document.getElementById('fauna-container');
    if (isMalam || activeBirdCount >= 5 || !container) return;

    activeBirdCount++;
    const bird = document.createElement('div');
    bird.className = 'bird-3d';
    const birdColor = ['#5b5a5b', '#785479', '#393c9e', '#54a0ff', '#dad8e3'][Math.floor(Math.random() * 5)];

    bird.innerHTML = `
        <div class="wing left ${isHujan ? 'fast-flap' : ''}" style="background:${birdColor}"></div>
        <div class="wing right ${isHujan ? 'fast-flap' : ''}" style="background:${birdColor}"></div>
        <div class="bird-head" style="background:${birdColor}"><div class="bird-beak"></div><div class="bird-eye"></div></div>
        <div class="bird-body" style="background:${birdColor}"></div>
        <div class="bird-tail" style="background:${birdColor}"></div>
    `;

    const fromLeft = Math.random() > 0.5;
    const startX = fromLeft ? -100 : window.innerWidth + 100;
    const targetX = fromLeft ? window.innerWidth + 200 : -200;
    const startY = Math.random() * 40 + 5; 

    bird.style.left = startX + 'px';
    bird.style.top = startY + 'vh';
    bird.style.transform = fromLeft ? `scale(1) scaleX(-1)` : `scale(1) scaleX(1)`;
    container.appendChild(bird);

    const flight = bird.animate([
        { left: startX + 'px', top: startY + 'vh' },
        { left: targetX + 'px', top: (startY + 10) + 'vh' }
    ], { duration: isHujan ? 3000 : 12000 + Math.random() * 5000 });

    flight.onfinish = () => {
        bird.remove();
        activeBirdCount--;
        if (!document.body.classList.contains('malam')) setTimeout(createOneBird3D, 5000);
    };
}

function createOneButterfly() {
    const cont = document.getElementById('butterfly-container');
    const hillCont = document.getElementById('hill-container');
    if (!cont || !hillCont) return;

    const flowers = document.querySelectorAll('.flower');
    const butterflies = document.querySelectorAll('.custom-butterfly');
    if (butterflies.length >= flowers.length || document.body.classList.contains('malam')) return;

    const b = document.createElement('div');
    b.className = 'custom-butterfly';
    const color = ['#ff9ff3', '#feca57', '#ff6b6b', '#54a0ff', '#55efc4'][Math.floor(Math.random() * 5)];
    
    const isHujanAwal = document.body.classList.contains('is-raining');
    b.innerHTML = `
        <div class="wing left ${isHujanAwal ? 'slow-flap' : ''}" style="background:${color}"></div>
        <div class="wing right ${isHujanAwal ? 'slow-flap' : ''}" style="background:${color}"></div>
    `;

    const fromLeft = Math.random() > 0.5;
    b.style.left = fromLeft ? '-50px' : '100vw';
    b.style.top = (Math.random() * 80 + 10) + 'vh';
    b.style.transform = fromLeft ? 'scaleX(1)' : 'scaleX(-1)'; 
    cont.appendChild(b);

    const fly = () => {
        if (!b || !document.body.contains(b)) return;
        if (!hillCont.classList.contains('active') || document.body.classList.contains('malam')) {
            exitFauna(b);
            return;
        }

        const isHujan = document.body.classList.contains('is-raining');
        
        const wings = b.querySelectorAll('.wing');
        wings.forEach(w => {
            if (isHujan) w.classList.add('slow-flap');
            else w.classList.remove('slow-flap');
        });

        const availableFlowers = Array.from(document.querySelectorAll('.flower'))
            .filter(f => f.getAttribute('data-occupied') !== 'true');
        
        if ((isHujan || Math.random() > 0.8) && availableFlowers.length > 0) {
            const targetFlower = availableFlowers[Math.floor(Math.random() * availableFlowers.length)];
            targetFlower.setAttribute('data-occupied', 'true');
            const rect = targetFlower.getBoundingClientRect();
            
            const destX = rect.left + window.scrollX + (rect.width / 2);
            const initialY = isHujan ? (rect.top + window.scrollY + 20) : (rect.top + window.scrollY - 10);
            
            b.style.transition = "left 4s ease-in-out, top 4s ease-in-out"; 
            b.style.left = destX + 'px';
            b.style.top = initialY + 'px';

            const checkWeatherLoop = () => {
                if (!b || !document.body.contains(b)) return;
                const isHujanSekarang = document.body.classList.contains('is-raining');
                
                const variasiY = (Math.random() * 10 - 5); 
                const currentY = isHujanSekarang ? (rect.top + window.scrollY + 20) : (rect.top + window.scrollY - 10 + variasiY);
                b.style.top = currentY + 'px';

                if (isHujanSekarang) {
                    setTimeout(checkWeatherLoop, 500); 
                } else {
const delayBubar = 500 + Math.random() * 5000;

setTimeout(() => {
    if (!b || !document.body.contains(b)) return;
    targetFlower.removeAttribute('data-occupied');

    const durasiTerbang = 4 + Math.random() * 6;

    if (Math.random() > 0.5) {
        b.style.transition = `left ${durasiTerbang}s ease-in-out, top ${durasiTerbang}s ease-in-out`;
        fly();
    } else {
        b.style.transition = `top ${1 + Math.random() * 2}s ease-in-out`;
        b.style.top = (rect.top + window.scrollY - 15) + 'px';
        
        setTimeout(() => {
            b.style.transition = `left ${durasiTerbang}s ease-in-out, top ${durasiTerbang}s ease-in-out`;
            fly();
        }, 2000 + Math.random() * 3000);
    }
}, delayBubar);
                }
            };
            setTimeout(checkWeatherLoop, 2000);
            
        } else {
            // Mode Terbang Bebas
            const flyDuration = 10000 + Math.random() * 5000;
            b.style.transition = `left ${flyDuration/1000}s linear, top ${flyDuration/1000}s linear`;
            b.style.left = Math.random() * 90 + 'vw';
            b.style.top = Math.random() * 70 + 'vh';
            setTimeout(fly, flyDuration);
        }
    };
    setTimeout(fly, 100);
}

function exitFauna(element) {
    const isBird = element.classList.contains('bird-3d');
    const isFirefly = element.classList.contains('firefly');
    const currentLeft = element.offsetLeft;
    const currentTop = element.offsetTop;
    const activeAnims = element.getAnimations();
    activeAnims.forEach(anim => anim.cancel());
    
    element.style.transition = 'none';
    element.style.animation = 'none';

    element.style.left = currentLeft + 'px';
    element.style.top = currentTop + 'px';

    if (isFirefly) {
        const fadeOut = element.animate([
            { opacity: 1, transform: 'scale(1)', filter: 'brightness(1.2)' },
            { opacity: 0, transform: 'scale(0.1)', filter: 'brightness(0)' }
        ], { 
            duration: 800,
            easing: 'ease-out',
            fill: 'forwards' 
        });

        fadeOut.onfinish = () => {
            element.remove();
            activeFireflyCount = Math.max(0, activeFireflyCount - 1);
        };
        return; 
    }

    const isHeadingRight = element.style.transform.includes('scaleX(-1)'); 
    const targetX = isHeadingRight ? window.innerWidth + 300 : -300;

    const exitAnim = element.animate([
        { left: currentLeft + 'px', opacity: 1 },
        { left: targetX + 'px', opacity: 0 }
    ], { 
        duration: 2000, 
        easing: 'ease-in' 
    });

    exitAnim.onfinish = () => {
        element.remove();
        if (isBird) activeBirdCount = Math.max(0, activeBirdCount - 1);
    };
}

window.onload = () => {
    renderBook();
    if (document.getElementById('lock-overlay').classList.contains('hidden')) {
        manageFauna();
    }
};

window.checkSiteKey = checkSiteKey;
window.toggleSpring = toggleSpring;
window.toSunny = toSunny;
window.toggleRain = toggleRain;
window.toggleMute = toggleMute;
window.toggleFab = toggleFab;
window.salinID = salinID;
window.hubungkanAlbum = hubungkanAlbum;
window.toggleDeleteMode = toggleDeleteMode;
window.showFullscreen = showFullscreen;
window.closeFullscreen = closeFullscreen;
window.closePopup = closePopup;
window.downloadFoto = downloadFoto;
window.saveNote = saveNote;
window.simpanMemori = simpanMemori;