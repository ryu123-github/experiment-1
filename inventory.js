const rarityTiers = [
    { name: "コモン", rate: 0.6, mult: 1, shopValue: 1 },
    { name: "レア", rate: 0.25, mult: 1.5, shopValue: 1.35 },
    { name: "エピック", rate: 0.1, mult: 2.2, shopValue: 1.8 },
    { name: "レジェンド", rate: 0.05, mult: 3.5, shopValue: 2.5 },
    { name: "ミシック", rate: 0, mult: 5, shopValue: 3.4 }
];

const equipmentTypes = [
    { slot: "weapon", label: "剣", names: ["短剣", "ロングソード", "戦斧", "炎の剣", "風切りの剣"], base: 5 },
    { slot: "armor", label: "鎧", names: ["革の服", "鉄の鎧", "銀の鎧", "竜鱗の鎧"], base: 3 }
];

let inventory = { items: [] };

function openInventory(message = "") {
    log.innerText = buildInventoryText(message);

    let buttons = [];

    if (player.chests > 0) {
        buttons.push({ t: `宝箱を開ける (${player.chests})`, f: openAllChests });
    }

    getPotionStacks().forEach(stack => {
        buttons.push({ t: `使う ${stack.name} x${stack.count}`, f: () => useItem(stack.index) });
    });

    getItemsBySlot("weapon").forEach(item => {
        buttons.push({ t: `装備 剣 ${item.name}`, f: () => equip(item.index) });
    });

    getItemsBySlot("armor").forEach(item => {
        buttons.push({ t: `装備 鎧 ${item.name}`, f: () => equip(item.index) });
    });

    if (inventory.items.length > 0) {
        buttons.push({ t: "売却", f: () => openSellMenu() });
    }

    if (getFusionPairs().length > 0) {
        buttons.push({ t: "合成", f: () => openFusionMenu() });
    }

    buttons.push({ t: "戻る", f: update });
    btn(buttons);
}

function buildInventoryText(message = "") {
    const potions = getPotionStacks();
    const weapons = getItemsBySlot("weapon");
    const armors = getItemsBySlot("armor");

    let txt = "インベントリ\n";
    txt += `所持金: ${player.gold}G\n\n`;
    txt += "装備中\n";
    txt += `剣: ${formatEquipped(player.equipment.weapon, "ATK")}\n`;
    txt += `鎧: ${formatEquipped(player.equipment.armor, "DEF")}\n\n`;

    txt += "ポーション\n";
    txt += potions.length > 0 ? potions.map(formatInventoryItem).join("\n") : "なし";
    txt += "\n\n剣\n";
    txt += weapons.length > 0 ? weapons.map(formatInventoryItem).join("\n") : "なし";
    txt += "\n\n鎧\n";
    txt += armors.length > 0 ? armors.map(formatInventoryItem).join("\n") : "なし";

    if (message) {
        txt += `\n\n${message}`;
    }

    return txt;
}

function formatEquipped(item, statLabel) {
    if (!item) return "なし";

    let stat = item.slot === "weapon" ? item.atk : item.def;
    return `${item.name} ${statLabel}+${stat}`;
}

function formatInventoryItem(item) {
    let countText = item.count && item.count > 1 ? ` x${item.count}` : "";
    let parts = [`${item.index}: ${item.name}${countText}`];

    if (item.type === "potion") {
        parts.push(`HP+${item.value}`);
    }

    if (item.type === "equipment" && item.slot === "weapon") {
        parts.push(`ATK+${item.atk}`);
    }

    if (item.type === "equipment" && item.slot === "armor") {
        parts.push(`DEF+${item.def}`);
    }

    if (item.sellPrice) {
        parts.push(`売値 ${item.sellPrice}G`);
    }

    return parts.join(" / ");
}

function getItemsByType(type) {
    return inventory.items
        .map((item, index) => ({ ...item, index }))
        .filter(item => item.type === type);
}

function getPotionStacks() {
    const stacks = [];
    const stackMap = new Map();

    inventory.items.forEach((item, index) => {
        if (item.type !== "potion") return;

        const key = `${item.name}|${item.value}|${item.cost}|${item.sellPrice}`;
        if (!stackMap.has(key)) {
            const stack = { ...item, index, count: 1 };
            stackMap.set(key, stack);
            stacks.push(stack);
            return;
        }

        stackMap.get(key).count += 1;
    });

    return stacks;
}

function getItemsBySlot(slot) {
    return inventory.items
        .map((item, index) => ({ ...item, index }))
        .filter(item => item.type === "equipment" && item.slot === slot);
}

function equip(index) {
    let item = inventory.items[index];
    if (!item || item.type !== "equipment") return;

    let slot = item.slot;
    if (!slot) return;

    if (player.equipment[slot]) {
        inventory.items.push(player.equipment[slot]);
    }

    player.equipment[slot] = item;
    inventory.items.splice(index, 1);
    openInventory(`${item.name} を装備した`);
}

function useItem(index) {
    let item = inventory.items[index];
    if (!item || item.type !== "potion") return;

    player.hp = Math.min(player.maxHp, player.hp + item.value);
    inventory.items.splice(index, 1);
    openInventory(`${item.name} を使った。HPが回復した`);
}

function openAllChests() {
    if (player.chests === 0) {
        openInventory("宝箱がない");
        return;
    }

    const chestCount = player.chests;
    let results = [];

    for (let i = 0; i < chestCount; i++) {
        let item = generateLoot();
        results.push(item.name);
        inventory.items.push(item);
    }

    player.chests = 0;
    openInventory(`宝箱を ${chestCount} 個開けた\n${results.join("\n")}`);
}

function generateLoot() {
    let r = Math.random();

    if (r < 0.4) {
        let potions = [
            createPotionItem("ポーション", 30, 120),
            createPotionItem("ハイポーション", 60, 260),
            createPotionItem("エリクサー", 100, 520)
        ];

        return potions[Math.floor(Math.random() * potions.length)];
    }

    return generateEquip();
}

function generateEquip(multiplier = 1, options = {}) {
    const slot = options.slot || null;
    const baseName = options.baseName || null;
    const rarityIndex = options.rarityIndex;
    const maxRarityIndex = options.maxRarityIndex ?? 3;

    const typePool = slot
        ? equipmentTypes.filter(type => type.slot === slot)
        : equipmentTypes;
    const type = typePool[Math.floor(Math.random() * typePool.length)];
    const chosenBaseName = baseName || type.names[Math.floor(Math.random() * type.names.length)];
    const rarity = rarityIndex === undefined
        ? rollRarity(maxRarityIndex)
        : rarityTiers[rarityIndex];

    let growth = 1 + Math.max(0, dungeon.floor - 1) * 0.08;
    let power = rarity.mult * growth * multiplier;

    let item = {
        type: "equipment",
        slot: type.slot,
        categoryLabel: type.label,
        baseName: chosenBaseName,
        rarity: rarity.name,
        rarityIndex: rarityTiers.findIndex(entry => entry.name === rarity.name),
        name: `${rarity.name} ${chosenBaseName}`,
        atk: type.slot === "weapon" ? Math.floor(type.base * power) : 0,
        def: type.slot === "armor" ? Math.floor(type.base * power) : 0
    };

    applyItemPricing(item);
    return item;
}

function rollRarity(maxRarityIndex = 3) {
    let roll = Math.random();
    let sum = 0;

    for (let i = 0; i <= maxRarityIndex; i++) {
        sum += rarityTiers[i].rate;
        if (roll < sum) {
            return rarityTiers[i];
        }
    }

    return rarityTiers[maxRarityIndex];
}

function applyItemPricing(item) {
    if (item.type === "potion") {
        item.sellPrice = Math.max(20, Math.floor(item.cost * 0.18));
        return item;
    }

    let rarity = rarityTiers[item.rarityIndex] || rarityTiers[0];
    let statValue = item.slot === "weapon" ? item.atk : item.def;
    item.cost = Math.floor(160 + dungeon.floor * 18 + statValue * 22 * rarity.shopValue);
    item.sellPrice = Math.max(25, Math.floor(item.cost * 0.16));
    return item;
}

function createPotionItem(name, value, cost) {
    return {
        type: "potion",
        name,
        value,
        cost,
        sellPrice: Math.max(20, Math.floor(cost * 0.18))
    };
}

function getShopRarityCap() {
    if (dungeon.floor < 10) return 1;
    if (dungeon.floor < 15) return 2;
    return 3;
}

function buildShopStock() {
    const floorScale = 1 + Math.floor(dungeon.floor / 5) * 0.12;
    const maxRarityIndex = getShopRarityCap();

    const weapon = generateEquip(1.1 * floorScale, {
        slot: "weapon",
        maxRarityIndex
    });

    const armor = generateEquip(1.05 * floorScale, {
        slot: "armor",
        maxRarityIndex
    });

    return [
        createPotionItem("ポーション", 30, 120),
        createPotionItem("ハイポーション", 60, 260),
        weapon,
        armor
    ];
}

function openShop(message = "") {
    if (!dungeon.shopStock || dungeon.shopStock.length === 0) {
        dungeon.shopStock = buildShopStock();
    }

    const theme = getFloorThemeData();
    let txt = `${theme.shopName || "商店"}\n所持金: ${player.gold}G\n\n`;

    dungeon.shopStock.forEach((item, index) => {
        txt += `${index}: ${formatShopItem(item)}\n`;
    });

    if (message) {
        txt += `\n${message}`;
    }

    log.innerText = txt;

    let shopButtons = dungeon.shopStock.map((item, index) => ({
        t: `買う ${item.name} (${item.cost}G)`,
        f: () => buyFromShop(index)
    }));

    shopButtons.push({ t: "売却", f: () => openSellMenu(true) });
    shopButtons.push({ t: "戻る", f: update });
    btn(shopButtons);
}

function formatShopItem(item) {
    if (item.type === "potion") {
        return `${item.name} HP+${item.value} ${item.cost}G`;
    }

    if (item.slot === "weapon") {
        return `${item.name} ATK+${item.atk} ${item.cost}G`;
    }

    return `${item.name} DEF+${item.def} ${item.cost}G`;
}

function buyFromShop(index) {
    const item = dungeon.shopStock[index];

    if (!item) {
        openShop();
        return;
    }

    if (player.gold < item.cost) {
        openShop("お金が足りない");
        return;
    }

    player.gold -= item.cost;
    inventory.items.push(createPurchasedItem(item));
    dungeon.shopStock.splice(index, 1);

    openShop(`${item.name} を買った`);
}

function createPurchasedItem(item) {
    if (item.type === "potion") {
        return createPotionItem(item.name, item.value, item.cost);
    }

    let copy = {
        type: item.type,
        slot: item.slot,
        categoryLabel: item.categoryLabel,
        baseName: item.baseName,
        rarity: item.rarity,
        rarityIndex: item.rarityIndex,
        name: item.name,
        atk: item.atk || 0,
        def: item.def || 0,
        cost: item.cost || 0,
        sellPrice: item.sellPrice || 0
    };

    applyItemPricing(copy);
    return copy;
}

function openSellMenu(fromShop = false, message = "") {
    if (inventory.items.length === 0) {
        if (fromShop) {
            openShop("売れるアイテムがない");
            return;
        }

        openInventory("売れるアイテムがない");
        return;
    }

    const sellEntries = getSellEntries();
    let txt = `売却\n所持金: ${player.gold}G\n\n`;
    txt += sellEntries.map(entry => {
        const countText = entry.count > 1 ? ` x${entry.count}` : "";
        return `${entry.index}: ${entry.name}${countText} 売値 ${entry.sellPrice || 20}G`;
    }).join("\n");

    if (message) {
        txt += `\n\n${message}`;
    }

    log.innerText = txt;

    let buttons = sellEntries.map(entry => ({
        t: `売る ${entry.name}${entry.count > 1 ? ` x${entry.count}` : ""} (${entry.sellPrice || 20}G)`,
        f: () => sellItem(entry.index, fromShop)
    }));

    buttons.push({ t: "戻る", f: fromShop ? () => openShop() : () => openInventory() });
    btn(buttons);
}

function getSellEntries() {
    const entries = [];
    const potionMap = new Map();

    inventory.items.forEach((item, index) => {
        if (item.type !== "potion") {
            entries.push({ ...item, index, count: 1 });
            return;
        }

        const key = `${item.name}|${item.value}|${item.cost}|${item.sellPrice}`;
        if (!potionMap.has(key)) {
            const entry = { ...item, index, count: 1 };
            potionMap.set(key, entry);
            entries.push(entry);
            return;
        }

        potionMap.get(key).count += 1;
    });

    return entries;
}

function sellItem(index, fromShop = false) {
    const item = inventory.items[index];
    if (!item) {
        if (fromShop) openShop(); else openInventory();
        return;
    }

    const sellPrice = item.sellPrice || 20;
    player.gold += sellPrice;
    inventory.items.splice(index, 1);

    if (fromShop) {
        openSellMenu(true, `${item.name} を売った。${sellPrice}G 手に入れた`);
        return;
    }

    openSellMenu(false, `${item.name} を売った。${sellPrice}G 手に入れた`);
}

function getFusionPairs() {
    const equipmentItems = inventory.items
        .map((item, index) => ({ ...item, index }))
        .filter(item => item.type === "equipment" && item.rarityIndex < rarityTiers.length - 1);

    let pairs = [];

    for (let i = 0; i < equipmentItems.length; i++) {
        for (let j = i + 1; j < equipmentItems.length; j++) {
            let first = equipmentItems[i];
            let second = equipmentItems[j];

            if (first.slot !== second.slot) continue;
            if (first.rarityIndex !== second.rarityIndex) continue;

            pairs.push({
                firstIndex: first.index,
                secondIndex: second.index,
                slot: first.slot,
                rarityIndex: first.rarityIndex,
                resultRarityIndex: first.rarityIndex + 1,
                baseName: first.baseName || second.baseName,
                firstName: first.name,
                secondName: second.name
            });
        }
    }

    return pairs;
}

function openFusionMenu(message = "") {
    const pairs = getFusionPairs();

    if (pairs.length === 0) {
        openInventory("合成できる組み合わせがない");
        return;
    }

    let txt = "合成\n同じ種類・同じレア度を2つで合成できる\n\n";
    txt += pairs.map((pair, index) => {
        const nextRarity = rarityTiers[pair.resultRarityIndex].name;
        return `${index}: ${pair.firstName} + ${pair.secondName} => ${nextRarity}`;
    }).join("\n");

    if (message) {
        txt += `\n\n${message}`;
    }

    log.innerText = txt;

    let buttons = pairs.map((pair, index) => ({
        t: `合成 ${index}`,
        f: () => fusePair(index)
    }));

    buttons.push({ t: "戻る", f: () => openInventory() });
    btn(buttons);
}

function fusePair(pairIndex) {
    const pairs = getFusionPairs();
    const pair = pairs[pairIndex];

    if (!pair) {
        openFusionMenu();
        return;
    }

    const removeIndices = [pair.firstIndex, pair.secondIndex].sort((a, b) => b - a);
    for (let index of removeIndices) {
        inventory.items.splice(index, 1);
    }

    const result = generateEquip(1.05, {
        slot: pair.slot,
        baseName: pair.baseName,
        rarityIndex: pair.resultRarityIndex
    });

    inventory.items.push(result);
    openFusionMenu(`${result.name} ができた`);
}
