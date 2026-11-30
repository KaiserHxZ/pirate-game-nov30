// The ledger: port prices, buying and selling, crew, guns, repairs,
// delivery contracts, and the daily wages that keep a crew honest.

import { GOODS, HOLD_CAPACITY, CREW_TUNING, CANNON_COST, CANNON_MAX, REPAIR_COST_PER_HULL } from './config.js';
import { cargoWeight } from './ship.js';

export function portPrice(port, good, day) {
  const drift = 1 + 0.12 * Math.sin(day * 1.7 + port.id * 2.1 + good.base);
  let price = Math.round(good.base * port.priceDrift * drift);
  if (port.cheap.includes(GOODS.indexOf(good))) price = Math.round(price * 0.72);
  if (port.dear === GOODS.indexOf(good)) price = Math.round(price * 1.45);
  return Math.max(1, price);
}

export function holdRoom(ship) {
  return HOLD_CAPACITY - cargoWeight(ship);
}

export function buyCargo(ship, good, qty, price) {
  const room = holdRoom(ship);
  const take = Math.min(qty, Math.floor(room / good.weight), Math.floor(ship.gold / price));
  if (take <= 0) return 0;
  ship.cargo[good.id] += take;
  ship.gold -= take * price;
  return take;
}

export function sellCargo(ship, good, qty, price) {
  const have = ship.cargo[good.id] ?? 0;
  const give = Math.min(qty, have);
  if (give <= 0) return 0;
  ship.cargo[good.id] -= give;
  ship.gold += give * price;
  return give;
}

export function hireCrew(ship, count) {
  const room = CREW_TUNING.maxCrew - ship.crew;
  const hired = Math.min(count, room, Math.floor(ship.gold / CREW_TUNING.hireCost));
  if (hired <= 0) return 0;
  ship.crew += hired;
  ship.gold -= hired * CREW_TUNING.hireCost;
  return hired;
}

export function buyCannon(ship) {
  if (ship.guns >= CANNON_MAX || ship.gold < CANNON_COST) return false;
  ship.guns += 1;
  ship.gold -= CANNON_COST;
  return true;
}

export function repairHull(ship) {
  const missing = ship.maxHull - ship.hull;
  const afford = Math.floor(ship.gold / REPAIR_COST_PER_HULL);
  const fixed = Math.min(missing, afford);
  if (fixed <= 0) return 0;
  ship.hull += fixed;
  ship.gold -= fixed * REPAIR_COST_PER_HULL;
  return fixed;
}

export function makeContract(rng, ports, day) {
  const from = ports[Math.floor(rng() * ports.length)];
  let to = ports[Math.floor(rng() * ports.length)];
  if (to === from) to = ports[(from.id + 2) % ports.length];
  const good = GOODS[Math.floor(rng() * 4)];
  const qty = 3 + Math.floor(rng() * 5);
  return {
    id: `c${day}-${from.id}-${to.id}-${good.id}`,
    from: from.name, to: to.name, toId: to.id,
    goodId: good.id, goodName: good.name, qty,
    reward: qty * good.base * 2 + 30,
    done: false,
  };
}

export function deliverContract(ship, contract) {
  if (contract.done) return false;
  if ((ship.cargo[contract.goodId] ?? 0) < contract.qty) return false;
  ship.cargo[contract.goodId] -= contract.qty;
  ship.gold += contract.reward;
  contract.done = true;
  return true;
}

// A new day at sea: wages, provisions, morale. Returns a note for the log.
export function startNewDay(ship) {
  const wages = ship.crew * CREW_TUNING.wagePerDay;
  const food = ship.crew * CREW_TUNING.foodPerDay;
  const paid = Math.min(ship.gold, wages);
  ship.gold -= paid;
  const eaten = Math.min(ship.cargo.provisions, food);
  ship.cargo.provisions -= eaten;
  if (paid < wages || eaten < food) {
    ship.morale = Math.max(0, ship.morale - 18);
    if (ship.morale < 30 && ship.crew > 4 && Math.random() < 0.5) {
      ship.crew -= 1;
      return 'A hungry hand deserts at dawn.';
    }
    return 'Short wages or short rations: morale falls.';
  }
  ship.morale = Math.min(100, ship.morale + 6);
  return null;
}
