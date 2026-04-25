function switchScene(scene) {
    const explorationView = document.getElementById('exploration-view');
    const battleView = document.getElementById('battle-view');

    if (!explorationView || !battleView) return;

    if (scene === 'battle') {
        explorationView.classList.add('hidden');
        battleView.classList.remove('hidden');
    } else {
        explorationView.classList.remove('hidden');
        battleView.classList.add('hidden');
    }
}

const map = document.getElementById("map");
const log = document.getElementById("log");
const buttons = document.getElementById("buttons");
const statusDiv = document.getElementById("status");
const hpbar = document.getElementById("hpbar");
const mpbar = document.getElementById("mpbar");
const buttonHotkeys = [
    "1", "2", "3", "4", "5", "6", "7", "8", "9", "0",
    "Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P",
    "A", "S", "D", "F", "G", "H", "J", "K", "L",
    "Z", "X", "C", "V", "B", "N", "M"
];
let currentButtons = [];

const themeSkins = {
    ruins: {
        themeId: "ruins",
        symbols: { player: "@", unseen: ".", wall: "#", enemy: "e", treasure: "$", rest: "~", chest: "c", shop: "s", stairs: ">", empty: ":" }
    },
    guardian: {
        themeId: "guardian",
        symbols: { player: "@", unseen: ".", wall: "=", enemy: "B", treasure: "$", rest: "!", chest: "c", shop: "s", stairs: ">", empty: "_" }
    },
    armory: {
        themeId: "armory",
        symbols: { player: "@", unseen: ".", wall: "%", enemy: "a", treasure: "$", rest: "~", chest: "c", shop: "s", stairs: ">", empty: "-" }
    },
    tomb: {
        themeId: "tomb",
        symbols: { player: "@", unseen: ".", wall: "+", enemy: "u", treasure: "$", rest: "~", chest: "c", shop: "s", stairs: ">", empty: "*" }
    },
    abyss: {
        themeId: "abyss",
        symbols: { player: "@", unseen: ".", wall: "X", enemy: "K", treasure: "$", rest: "~", chest: "c", shop: "s", stairs: ">", empty: "^" }
    },
    deep: {
        themeId: "deep",
        symbols: { player: "@", unseen: ".", wall: "#", enemy: "e", treasure: "$", rest: "~", chest: "c", shop: "s", stairs: ">", empty: "." }
    }
};

function getThemeSkin(floor = dungeon.floor) {
    if (floor <= 4) return themeSkins.ruins;
    if (floor === 5) return themeSkins.guardian;
    if (floor <= 10) return themeSkins.armory;
    if (floor <= 14) return themeSkins.tomb;
    if (floor === 15) return themeSkins.abyss;
    return themeSkins.deep;
}

function applyThemeAppearance() {
    const skin = getThemeSkin();
    document.body.dataset.theme = skin.themeId;
    map.dataset.theme = skin.themeId;
}

function status() {
    const expbar = document.getElementById("expbar");
    const currentHp = player.hp;
    const mHp = player.maxHp;
    const currentMp = player.mp || 0;
    const mMp = player.maxMp || 1;
    const currentAtk = getTotalAtk();
    const lv = player.level;
    const gold = player.gold;

    statusDiv.innerText =
        `LV:${lv} HP:${currentHp}/${mHp} MP:${currentMp}/${mMp} ATK:${currentAtk} GOLD:${gold}`;

    hpbar.style.width = (currentHp / mHp * 100) + "%";

    if (mpbar) {
        mpbar.style.width = (currentMp / mMp * 100) + "%";
    }

    if (expbar) {
        let expPercent = (player.exp / player.nextExp * 100);
        expbar.style.width = expPercent + "%";
    }
}

function draw() {
    const theme = getFloorThemeData();
    const skin = getThemeSkin();
    const symbols = skin.symbols;
    let s = `Floor:${dungeon.floor} ${theme.name}\n`;

    for (let y = 0; y < dungeon.size; y++) {
        for (let x = 0; x < dungeon.size; x++) {
            if (x === dungeon.x && y === dungeon.y) {
                s += symbols.player;
                continue;
            }

            if (!dungeon.seen[y][x]) {
                s += symbols.unseen;
                continue;
            }

            let t = dungeon.map[y][x].type;

            s += t === "wall" ? symbols.wall :
                 t === "enemy" ? symbols.enemy :
                 t === "treasure" ? symbols.treasure :
                 t === "rest" ? symbols.rest :
                 t === "chest" ? symbols.chest :
                 t === "shop" ? symbols.shop :
                 t === "stairs" ? symbols.stairs : symbols.empty;
        }
        s += "\n";
    }

    map.innerText = s;
}

function btn(arr) {
    buttons.innerHTML = "";
    currentButtons = arr.map((button, index) => ({
        ...button,
        hotkey: buttonHotkeys[index] || null
    }));

    currentButtons.forEach(button => {
        let el = document.createElement("button");
        el.innerText = button.hotkey ? `[${button.hotkey}] ${button.t}` : button.t;
        el.onclick = button.f;
        buttons.appendChild(el);
    });
}

function activateButtonByKey(key) {
    const upperKey = key.toUpperCase();
    const button = currentButtons.find(entry => entry.hotkey === upperKey);

    if (!button) return false;

    button.f();
    return true;
}

function tileEvent() {
    let t = dungeon.map[dungeon.y][dungeon.x];

    if (t.type === "enemy") {
        switchScene('battle');
        startBattle();
        return;
    }

    if (t.type === "treasure") {
        player.gold += 20;
        t.type = "empty";
        update("20G を拾った");
        return;
    }

    if (t.type === "rest") {
        player.hp = Math.min(player.maxHp, player.hp + 20);
        t.type = "empty";
        update("休憩して HP が回復した");
        return;
    }

    if (t.type === "chest") {
        player.chests += 1;
        t.type = "empty";
        update("宝箱を拾った");
        return;
    }

    if (t.type === "shop") {
        openShop();
        return;
    }

    if (t.type === "stairs") {
        btn([
            { t: "降りる", f: () => { dungeon.floor++; genFloor(); update(); } },
            { t: "戻る", f: update }
        ]);
        log.innerText = "次の階へ進む階段だ";
        return;
    }

    update();
}

function getDefaultFloorMessage() {
    const theme = getFloorThemeData();

    if (!dungeon.floorIntroShown) {
        dungeon.floorIntroShown = true;
        return theme.intro || "さらに奥へ進む。";
    }

    if (isBossFloor() && !dungeon.bossDefeated) {
        return theme.bossPrompt || "強い気配が漂っている。";
    }

    if (isBossFloor() && dungeon.bossDefeated) {
        return `${theme.clearText || "封印がほどけた。"} 階段の横に店が開いた。`;
    }

    return "";
}

function update(message = "") {
    if (inBattle) return;

    switchScene('exploration');
    applyThemeAppearance();
    log.innerText = message || getDefaultFloorMessage();

    status();
    draw();

    btn([
        { t: "上へ移動", f: () => move(0, -1) },
        { t: "下へ移動", f: () => move(0, 1) },
        { t: "左へ移動", f: () => move(-1, 0) },
        { t: "右へ移動", f: () => move(1, 0) },
        { t: "インベントリ", f: openInventory }
    ]);
}

function gameover() {
    log.innerText = "GAME OVER";
    btn([{ t: "リロード", f: () => location.reload() }]);
}

window.onload = () => {
    genFloor();
    update();
};

document.addEventListener("keydown", function(e) {
    if (activateButtonByKey(e.key)) {
        e.preventDefault();
        return;
    }

    if (inBattle) return;

    switch (e.key) {
        case "ArrowUp":
            move(0, -1);
            break;
        case "ArrowDown":
            move(0, 1);
            break;
        case "ArrowLeft":
            move(-1, 0);
            break;
        case "ArrowRight":
            move(1, 0);
            break;
        case "i":
        case "I":
            openInventory();
            break;
    }
});

document.addEventListener("keydown", function(e) {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
    }
});

