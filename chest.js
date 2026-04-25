function chestEvent() {
    let r = Math.random();

    if (r < 0.5) {
        player.gold += 50;
        log.innerText = "50G 獲得";
    } else {
        let eq = generateChestEquip();
        inventory.items.push(eq);
        log.innerText = `${eq.name} を入手`;
    }

    btn([{ t: "OK", f: update }]);
}

function generateChestEquip() {
    return {
        type: "equipment",
        slot: "weapon",
        name: "剣",
        atk: 5
    };
}
