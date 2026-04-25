let inBattle = false;
let enemy = null;
let battleTile = null;

const enemyGroups = {
    ruins: [
        { name: "遺跡スライム", hp: 30, atk: 10, visual: "( ･ω･ )", def: 0 },
        { name: "欠けたゴブリン像", hp: 25, atk: 15, visual: "ψ(｀∇´)ψ", def: 1, variantGroup: "goblin_statue" },
        { name: "ゴブリン像", hp: 32, atk: 17, visual: "ψ(▼へ▼)ψ", def: 2, variantGroup: "goblin_statue" },
        { name: "ガーゴイル", hp: 38, atk: 18, visual: "(▼皿▼)", def: 3 }
    ],
    armory: [
        { name: "呪われた甲冑", hp: 88, atk: 10, visual: "[::]", def: 9 },
        { name: "武具喰いウルフ", hp: 70, atk: 16, visual: "∪･ω･∪", def: 2 },
        { name: "呪われた剣", hp: 48, atk: 24, visual: "/>==<", def: 1 }
    ],
    tomb: [
        { name: "スケルトンナイト", hp: 120, atk: 20, visual: "☠/", def: 4 },
        { name: "墓守のレイス", hp: 90, atk: 25, visual: "~~~", def: 1 }
    ]
};

const bossTable = [
    { name: "門番スライムキング", hp: 200, atk: 20, visual: "( ﾟДﾟ)", bossId: "slime", def: 2 },
    { name: "呪鉄のオークロード", hp: 300, atk: 30, visual: "щ(ﾟДﾟщ)", bossId: "orc", def: 4 },
    { name: "深淵の王", hp: 450, atk: 40, visual: "☠", bossId: "abyss", def: 5 }
];

function getEnemyData() {
    let floor = dungeon.floor;

    if (isBossFloor()) {
        let bossIndex = Math.min(Math.floor(floor / 5) - 1, bossTable.length - 1);
        return bossTable[bossIndex];
    }

    let group = enemyGroups.ruins;
    if (floor >= 6 && floor <= 9) group = enemyGroups.armory;
    if (floor >= 11 && floor <= 14) group = enemyGroups.tomb;

    let pool = group;

    if (group === enemyGroups.ruins) {
        pool = [
            group.find(enemy => enemy.name === "遺跡スライム"),
            group.find(enemy => enemy.name === "欠けたゴブリン像"),
            group.find(enemy => enemy.name === "ゴブリン像"),
            group.find(enemy => enemy.name === "ガーゴイル"),
            group.find(enemy => enemy.name === "遺跡スライム"),
            group.find(enemy => enemy.name === "欠けたゴブリン像")
        ];
    }

    let selected = pool[Math.floor(Math.random() * pool.length)];

    if (selected.variantGroup === "goblin_statue") {
        return Math.random() < 0.5
            ? group.find(enemy => enemy.name === "欠けたゴブリン像")
            : group.find(enemy => enemy.name === "ゴブリン像");
    }

    return selected;
}

function startBattle() {
    inBattle = true;
    battleTile = { x: dungeon.x, y: dungeon.y };

    let data = getEnemyData();
    let scaledHp = data.hp + dungeon.floor * 5;

    enemy = {
        name: data.name,
        hp: scaledHp,
        maxHp: scaledHp,
        atk: data.atk + dungeon.floor * 2,
        def: data.def || 0,
        visual: data.visual,
        bossId: data.bossId || null
    };

    const visualEl = document.getElementById("enemy-visual");
    const nameEl = document.getElementById("enemy-name");
    const theme = getFloorThemeData();

    if (visualEl) visualEl.innerText = enemy.visual;
    if (nameEl) nameEl.innerText = `${enemy.name} があらわれた`;

    log.innerText = isBossFloor()
        ? `${theme.bossPrompt}\n${enemy.name} が立ちはだかる。`
        : `${enemy.name} があらわれた。`;

    switchScene('battle');
    battleTurn();
}

function battleTurn() {
    status();
    log.innerText += `\n${enemy.name} のHP: ${enemy.hp}`;

    btn([
        { t: "攻撃", f: attack },
        { t: "魔法", f: magicMenu },
        { t: "逃げる", f: escapeBattle }
    ]);
}

function attack() {
    let dmg = Math.max(1, getTotalAtk() - (enemy.def || 0));
    enemy.hp -= dmg;

    let extraText = enemy.def ? ` 防御を抜いて ${dmg} ダメージ` : ` ${dmg} ダメージ`;
    log.innerText = `攻撃した。${extraText}`;

    if (enemy.hp <= 0) {
        victory();
        return;
    }

    enemyAct();
}

function enemyAct() {
    if (!isBossFloor()) {
        if (enemy.name === "呪われた剣" && Math.random() < 0.35) {
            let hit1 = Math.max(1, Math.floor(enemy.atk * 0.8) - getTotalDef());
            let hit2 = Math.max(1, Math.floor(enemy.atk * 0.8) - getTotalDef());
            player.hp -= hit1 + hit2;
            log.innerText += `\n呪われた剣が閃いた。連続斬りで ${hit1 + hit2} ダメージ`;
        } else {
            let damage = Math.max(1, enemy.atk - getTotalDef());
            player.hp -= damage;
            log.innerText += `\n敵の攻撃。${damage} ダメージ`;
        }

        if (player.hp <= 0) {
            gameover();
            return;
        }

        battleTurn();
        return;
    }

    const result = performBossAttack();
    log.innerText += `\n${result.text}`;

    if (player.hp <= 0) {
        gameover();
        return;
    }

    battleTurn();
}

function performBossAttack() {
    if (enemy.bossId === "slime") return slimeKingAction();
    if (enemy.bossId === "orc") return orcLordAction();
    return abyssKingAction();
}

function slimeKingAction() {
    const roll = Math.random();

    if (roll < 0.34) {
        let damage = Math.max(1, enemy.atk + 6 - getTotalDef());
        player.hp -= damage;
        return { text: `門番スライムキングの押し潰し。${damage} ダメージ` };
    }

    if (roll < 0.67) {
        let hit1 = Math.max(1, Math.floor(enemy.atk * 0.7) - getTotalDef());
        let hit2 = Math.max(1, Math.floor(enemy.atk * 0.7) - getTotalDef());
        player.hp -= hit1 + hit2;
        return { text: `門番スライムキングが跳ね回る。${hit1 + hit2} ダメージ` };
    }

    let heal = Math.min(30, Math.max(12, Math.floor(enemy.maxHp * 0.08)));
    enemy.hp = Math.min(enemy.maxHp, enemy.hp + heal);
    let damage = Math.max(1, enemy.atk - 2 - getTotalDef());
    player.hp -= damage;
    return { text: `門番スライムキングが粘液をまとい ${heal} 回復し、続けて ${damage} ダメージ` };
}

function orcLordAction() {
    const roll = Math.random();

    if (roll < 0.33) {
        let damage = Math.max(1, enemy.atk + 10 - Math.floor(getTotalDef() * 0.5));
        player.hp -= damage;
        return { text: `呪鉄のオークロードの呪鉄斬り。${damage} ダメージ` };
    }

    if (roll < 0.66) {
        let total = 0;
        for (let i = 0; i < 3; i++) {
            total += Math.max(1, Math.floor(enemy.atk * 0.55) - getTotalDef());
        }
        player.hp -= total;
        return { text: `呪鉄のオークロードの連続乱打。${total} ダメージ` };
    }

    let damage = Math.max(1, enemy.atk + 4 - getTotalDef());
    player.hp -= damage;
    return { text: `呪鉄のオークロードが戦吼をあげる。重い一撃で ${damage} ダメージ` };
}

function abyssKingAction() {
    const roll = Math.random();

    if (roll < 0.34) {
        let damage = Math.max(1, enemy.atk + 14 - Math.floor(getTotalDef() * 0.5));
        player.hp -= damage;
        return { text: `深淵の王の深黒の刃。${damage} ダメージ` };
    }

    if (roll < 0.67) {
        let damage = 0;
        for (let i = 0; i < 3; i++) {
            damage += Math.max(1, Math.floor(enemy.atk * 0.65) - getTotalDef());
        }
        player.hp -= damage;
        return { text: `深淵の王が亡霊を放つ。合計 ${damage} ダメージ` };
    }

    let damage = Math.max(1, enemy.atk + 6 - getTotalDef());
    player.hp -= damage;
    let heal = Math.max(10, Math.floor(damage * 0.5));
    enemy.hp = Math.min(enemy.maxHp, enemy.hp + heal);
    return { text: `深淵の王の魂喰らい。${damage} ダメージ。敵は ${heal} 回復した` };
}

function victory() {
    let isBoss = isBossFloor();
    let baseExp = Math.floor(enemy.maxHp / 4 + enemy.atk + (enemy.def || 0) * 2);
    let floorBonus = Math.max(0, (dungeon.floor - 1) * 4);
    let exp = baseExp + floorBonus;
    const theme = getFloorThemeData();

    if (isBoss) {
        exp = Math.floor(exp * 2.2);
    }

    if (isBoss) {
        dungeon.bossDefeated = true;
        player.gold += 100;
        gainExp(exp);

        log.innerText = `${enemy.name} を倒した。${theme.clearText || "封印が揺らいだ。"}`;

        setTimeout(() => {
            dungeon.map[dungeon.y][dungeon.x] = { type: "stairs" };
            dungeon.map[dungeon.y][Math.min(dungeon.size - 2, dungeon.x + 1)] = { type: "shop" };

            if (!dungeon.shopStock || dungeon.shopStock.length === 0) {
                dungeon.shopStock = buildShopStock();
            }

            endBattle(`${theme.clearText || "道が開いた。"} 階段の横に店が開いた。`);
        }, 800);

        return;
    }

    if (battleTile) {
        dungeon.map[battleTile.y][battleTile.x] = { type: "empty" };
    }

    player.gold += 30;
    gainExp(exp);
    endBattle(`${enemy.name} を倒した。30G 手に入れた。`);
}

function magicMenu() {
    btn([
        { t: "ファイア (MP10)", f: castFire },
        { t: "ヒール (MP12)", f: castHeal },
        { t: "戻る", f: battleTurn }
    ]);
}

function castFire() {
    if (player.mp < 10) {
        log.innerText = "MP が足りない";
        battleTurn();
        return;
    }

    player.mp -= 10;
    enemy.hp -= 20;
    log.innerText = "ファイア。20ダメージ";

    if (enemy.hp <= 0) {
        victory();
        return;
    }

    enemyAct();
}

function castHeal() {
    if (player.mp < 12) {
        log.innerText = "MP が足りない";
        battleTurn();
        return;
    }

    player.mp -= 12;
    player.hp = Math.min(player.maxHp, player.hp + 30);
    log.innerText = "ヒール。HP を回復した";
    enemyAct();
}

function escapeBattle() {
    if (isBossFloor()) {
        log.innerText = "ボス戦では逃げられない";
        battleTurn();
        return;
    }

    if (Math.random() < 0.6) {
        endBattle("うまく逃げ切った。敵はまだその場にいる。");
        return;
    }

    let damage = Math.max(1, enemy.atk - getTotalDef());
    player.hp -= damage;
    log.innerText = `逃走失敗。敵の攻撃を受けて ${damage} ダメージ`;

    if (player.hp <= 0) {
        gameover();
        return;
    }

    battleTurn();
}

function endBattle(message = "") {
    inBattle = false;
    enemy = null;
    battleTile = null;
    switchScene('exploration');
    update(message);
}
