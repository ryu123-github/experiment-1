let player = {
    hp: 100,
    maxHp: 100,
    mp: 30,
    maxMp: 30,
    atk: 10,
    def: 0,
    level: 1,
    exp: 0,
    nextExp: 50,
    gold: 0,
    chests: 0,
    equipment: {
        weapon: null,
        armor: null
    }
};

function gainExp(amount) {
    player.exp += amount;
    log.innerText += `\n${amount} EXP を獲得`;

    while (player.exp >= player.nextExp) {
        levelUp();
    }
}

function levelUp() {
    player.exp -= player.nextExp;
    player.level++;

    player.maxHp += 20;
    player.hp = player.maxHp;
    player.maxMp += 10;
    player.mp = player.maxMp;
    player.atk += 5;
    player.def += 2;
    player.nextExp = Math.floor(player.nextExp * 1.5);

    log.innerText += `\nレベルアップ！ LV ${player.level}`;
}

function getAtk() {
    return player.atk;
}

function getDef() {
    return player.def;
}

function getMaxHp() {
    return player.maxHp;
}

function getMaxMp() {
    return player.maxMp;
}

function getTotalAtk() {
    let bonus = 0;

    if (player.equipment.weapon) {
        bonus += player.equipment.weapon.atk || player.equipment.weapon.stats?.atk || 0;
    }

    return player.atk + bonus;
}

function getTotalDef() {
    let bonus = 0;

    if (player.equipment.armor) {
        bonus += player.equipment.armor.def || player.equipment.armor.stats?.def || 0;
    }

    return player.def + bonus;
}
