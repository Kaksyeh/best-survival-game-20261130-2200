// Inventory and crafting for ASHEN TIDE.
// Six slots: reed, driftwood, flint, raw fish, cooked fish, bandage.
// The torch is worn, not slotted: crafting one lights it for a while.
(function (global) {
  'use strict';

  var AT = global.AT;

  var SLOTS = ['reed', 'driftwood', 'flint', 'rawfish', 'cookedfish', 'bandage'];

  var ITEMS = {
    reed: { name: 'Reed', color: '#7fae4c', blurb: 'tough marsh reed' },
    driftwood: { name: 'Driftwood', color: '#a9804f', blurb: 'dry grey wood' },
    flint: { name: 'Flint', color: '#9aa3ad', blurb: 'sparks when struck' },
    rawfish: { name: 'Raw fish', color: '#7fb3c8', blurb: 'eat raw and risk it' },
    cookedfish: { name: 'Cooked fish', color: '#e0a458', blurb: 'hot and filling' },
    bandage: { name: 'Bandage', color: '#e8ddc4', blurb: 'woven reed, staunches' }
  };

  // cost: {item: n}; makes: what crafting produces; place: structure to drop.
  var RECIPES = [
    { key: '1', name: 'Torch', cost: { driftwood: 1, flint: 1 }, makes: 'torch',
      blurb: 'Light that pushes the Mirelights back. Burns 75s.' },
    { key: '2', name: 'Campfire', cost: { driftwood: 2, flint: 1 }, makes: 'campfire', place: 'campfire',
      blurb: 'Fixed light and a cooking spot. Cook fish beside it.' },
    { key: '3', name: 'Snare', cost: { reed: 2 }, makes: 'snare', place: 'snare',
      blurb: 'Set it and wait — it catches a fish on its own.' },
    { key: '4', name: 'Bandage', cost: { reed: 1 }, makes: 'bandage',
      blurb: 'Restores 25 health when used.' },
    { key: '5', name: 'Barricade', cost: { driftwood: 2 }, makes: 'barricade', place: 'barricade',
      blurb: 'A wall that stops the Mudlurker charge. Takes 2 hits.' }
  ];

  function createInventory() {
    var counts = {};
    SLOTS.forEach(function (s) { counts[s] = 0; });
    return { counts: counts, flash: {}, torchTime: 0 };
  }

  function add(inv, item, n) {
    inv.counts[item] = (inv.counts[item] || 0) + (n || 1);
    inv.flash[item] = 0.9;
  }

  function has(inv, cost) {
    for (var k in cost) if ((inv.counts[k] || 0) < cost[k]) return false;
    return true;
  }

  function spend(inv, cost) {
    for (var k in cost) inv.counts[k] -= cost[k];
  }

  function canCraft(inv, recipe) { return has(inv, recipe.cost); }

  function craft(inv, recipe) {
    if (!canCraft(inv, recipe)) return false;
    spend(inv, recipe.cost);
    if (recipe.makes === 'torch') inv.torchTime = 75;
    else if (!recipe.place) add(inv, recipe.makes, 1);
    return true;
  }

  // Eating: raw fish is quick but may sicken; cooked fish is the safe meal.
  function eat(inv, item) {
    if ((inv.counts[item] || 0) <= 0) return null;
    inv.counts[item] -= 1;
    if (item === 'rawfish') return { hunger: 18, sick: true };
    if (item === 'cookedfish') return { hunger: 45, sick: false };
    return null;
  }

  function useBandage(inv) {
    if ((inv.counts.bandage || 0) <= 0) return false;
    inv.counts.bandage -= 1;
    return true;
  }

  AT.SLOTS = SLOTS;
  AT.ITEMS = ITEMS;
  AT.RECIPES = RECIPES;
  AT.createInventory = createInventory;
  AT.invAdd = add;
  AT.invHas = has;
  AT.invCanCraft = canCraft;
  AT.invCraft = craft;
  AT.invEat = eat;
  AT.invUseBandage = useBandage;
})(typeof window !== 'undefined' ? window : globalThis);
