let dungeon = {
    floor: 1,
    size: 7,
    map: [],
    seen: [],
    x: 3,
    y: 3,
    bossDefeated: false,
    shopStock: [],
    floorIntroShown: false
};

function isBossFloor() {
    return dungeon.floor % 5 === 0;
}

function getFloorThemeData(floor = dungeon.floor) {
    if (floor <= 4) {
        return {
            name: "忘れられた入口",
            intro: "崩れた石柱が続く。ここは王都へ至る遺跡の入口らしい。",
            bossPrompt: "遺跡の最深部に、門を守る気配がある。",
            shopName: "遺跡の行商人"
        };
    }

    if (floor === 5) {
        return {
            name: "守護者の間",
            intro: "巨大な扉の前に立つ。ここを守る門番を倒さなければ先へは進めない。",
            bossPrompt: "門番スライムキングが玉座の前で脈打っている。",
            clearText: "封印の第一鍵が砕けた。"
        };
    }

    if (floor <= 9) {
        return {
            name: "古い武器庫",
            intro: "錆びた武器が壁一面に並ぶ。怨念が鉄をまだ動かしている。",
            bossPrompt: "武器庫の奥から、呪われた鉄のうなりが響く。",
            shopName: "武具商の避難所"
        };
    }

    if (floor === 10) {
        return {
            name: "呪鉄の祭壇",
            intro: "鉄の匂いが濃い。祭壇には赤黒い鎧の王が立っている。",
            bossPrompt: "呪鉄のオークロードが斧を打ち鳴らしている。",
            clearText: "封印の第二鍵が崩れ落ちた。"
        };
    }

    if (floor <= 14) {
        return {
            name: "王家の墓所",
            intro: "冷たい霧が漂う。眠れない兵と王族の亡霊が通路をさまよっている。",
            bossPrompt: "墓所の最奥で、深淵の王の囁きが聞こえる。",
            shopName: "墓守の隠し店"
        };
    }

    if (floor === 15) {
        return {
            name: "深淵の王座",
            intro: "王座の間は闇に沈み、失われた都の記憶が壁に揺らめく。",
            bossPrompt: "深淵の王が目を開き、封印の終わりを告げる。",
            clearText: "王都を縛る最後の鎖が断たれた。"
        };
    }

    return {
        name: "深層回廊",
        intro: "さらに深い回廊へ足を踏み入れた。",
        bossPrompt: "さらに強い気配が待ち受けている。",
        shopName: "深層の商人"
    };
}

function genFloor() {
    dungeon.map = [];
    dungeon.seen = [];
    dungeon.bossDefeated = false;
    dungeon.shopStock = [];
    dungeon.floorIntroShown = false;

    if (isBossFloor()) {
        genBossFloor();
        return;
    }

    genNormalFloor();
}

function genNormalFloor() {
    for (let y = 0; y < dungeon.size; y++) {
        dungeon.map[y] = [];
        dungeon.seen[y] = [];

        for (let x = 0; x < dungeon.size; x++) {
            dungeon.map[y][x] = tile();
            dungeon.seen[y][x] = false;
        }
    }

    dungeon.x = Math.floor(dungeon.size / 2);
    dungeon.y = Math.floor(dungeon.size / 2);
    dungeon.seen[dungeon.y][dungeon.x] = true;

    let sx;
    let sy;
    do {
        sx = Math.floor(Math.random() * dungeon.size);
        sy = Math.floor(Math.random() * dungeon.size);
    } while (sx === dungeon.x && sy === dungeon.y);

    dungeon.map[sy][sx] = { type: "stairs" };
}

function genBossFloor() {
    const layout = [
        ["wall", "wall", "wall", "wall", "wall", "wall", "wall"],
        ["wall", "empty", "empty", "enemy", "empty", "empty", "wall"],
        ["wall", "empty", "wall", "empty", "wall", "empty", "wall"],
        ["wall", "empty", "wall", "empty", "wall", "empty", "wall"],
        ["wall", "empty", "wall", "empty", "wall", "empty", "wall"],
        ["wall", "empty", "empty", "rest", "empty", "empty", "wall"],
        ["wall", "wall", "wall", "wall", "wall", "wall", "wall"]
    ];

    for (let y = 0; y < dungeon.size; y++) {
        dungeon.map[y] = [];
        dungeon.seen[y] = [];

        for (let x = 0; x < dungeon.size; x++) {
            dungeon.map[y][x] = { type: layout[y][x] };
            dungeon.seen[y][x] = true;
        }
    }

    dungeon.x = 3;
    dungeon.y = 5;
}

function tile() {
    let r = Math.random();

    if (r < 0.5) return { type: "enemy" };
    if (r < 0.7) return { type: "treasure" };
    if (r < 0.85) return { type: "rest" };
    if (r < 0.95) return { type: "chest" };

    return { type: "empty" };
}

function move(dx, dy) {
    if (inBattle) return;

    let nx = dungeon.x + dx;
    let ny = dungeon.y + dy;

    if (nx < 0 || ny < 0 || nx >= dungeon.size || ny >= dungeon.size) return;
    if (dungeon.map[ny][nx].type === "wall") return;

    dungeon.x = nx;
    dungeon.y = ny;
    dungeon.seen[ny][nx] = true;

    if (typeof regenMP === "function") {
        regenMP();
    }

    tileEvent();
}
