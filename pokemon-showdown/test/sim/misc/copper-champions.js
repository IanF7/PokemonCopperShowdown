'use strict';

// Pokemon Copper: tests for the Pokemon Champions move, ability and status changes
// that Copper uses. (Changes with an existing upstream test file, such as Fake Out,
// Knock Off and Flash Fire, are tested in those files instead.)

const assert = require('./../../assert');
const common = require('./../../common');

let battle;

describe('Pokemon Copper: Champions changes', () => {
	afterEach(() => {
		if (battle) battle.destroy();
		battle = null;
	});

	it('should use the Champions move data', () => {
		const expected = {
			growth: { type: 'Grass' },
			snaptrap: { type: 'Steel' },
			crabhammer: { accuracy: 95, pp: 12 },
			slash: { basePower: 80 },
			bonerush: { basePower: 30, pp: 12 },
			nightdaze: { basePower: 90 },
			firstimpression: { basePower: 100 },
			spiritshackle: { basePower: 90 },
			firelash: { basePower: 90 },
			tropkick: { basePower: 85 },
			beakblast: { basePower: 120, pp: 8 },
			snipeshot: { basePower: 85 },
			appleacid: { basePower: 90 },
			gravapple: { basePower: 90 },
			meteorassault: { basePower: 170, pp: 8 },
			psyshieldbash: { basePower: 90 },
			mountaingale: { basePower: 120 },
			infernalparade: { basePower: 65 },
			syrupbomb: { accuracy: 90 },
			doubleshock: { pp: 8 },
			protect: { pp: 8 },
			screech: { accuracy: 100 },
			rockslide: { accuracy: 95 },
			steelwing: { accuracy: 100 },
			metalsound: { accuracy: 100 },
			frostbreath: { accuracy: 100 },
			makeitrain: { accuracy: 95, pp: 8 },
		};
		for (const [id, values] of Object.entries(expected)) {
			const move = Dex.moves.get(id);
			for (const [key, value] of Object.entries(values)) {
				assert.equal(move[key], value, `${move.name}'s ${key} should be ${value}`);
			}
		}
		const chances = { ironhead: 20, moonblast: 10, direclaw: 30, rockslide: 20 };
		for (const [id, chance] of Object.entries(chances)) {
			assert.equal(Dex.moves.get(id).secondary.chance, chance, `${id}'s effect chance should be ${chance}%`);
		}
		assert(Dex.moves.get('doubleshock').flags['punch'], `Double Shock should be a punching move`);
		for (const id of ['dragonclaw', 'shadowclaw', 'crushclaw']) {
			assert(Dex.moves.get(id).flags['slicing'], `${id} should be a slicing move`);
		}
		assert(Dex.moves.get('dragoncheer').flags['sound'], `Dragon Cheer should be a sound move`);
	});

	it('Freeze-Dry should never freeze', () => {
		battle = common.createBattle({ customRules: 'guaranteedsecondarymod' }, [[
			{ species: 'Lapras', moves: ['freezedry'] },
		], [
			{ species: 'Blissey', moves: ['sleeptalk'] },
		]]);
		battle.makeChoices();
		assert.false.fullHP(battle.p2.active[0]);
		assert.equal(battle.p2.active[0].status, '');
	});

	it('Toxic Thread should lower Speed by 2 stages', () => {
		battle = common.createBattle([[
			{ species: 'Ariados', moves: ['toxicthread'] },
		], [
			{ species: 'Blissey', moves: ['sleeptalk'] },
		]]);
		battle.makeChoices();
		assert.statStage(battle.p2.active[0], 'spe', -2);
	});

	it('Salt Cure should deal 1/16 max HP per turn, or 1/8 to Water and Steel types', () => {
		for (const [species, fraction] of [['Blissey', 16], ['Vaporeon', 8]]) {
			battle = common.createBattle([[
				{ species: 'Garganacl', moves: ['saltcure', 'sleeptalk'] },
			], [
				{ species, moves: ['sleeptalk'] },
			]]);
			const target = battle.p2.active[0];
			battle.makeChoices('move saltcure', 'move sleeptalk');
			const hpBefore = target.hp;
			battle.makeChoices('move sleeptalk', 'move sleeptalk');
			assert.equal(hpBefore - target.hp, Math.floor(target.maxhp / fraction), `${species} should lose 1/${fraction}`);
			battle.destroy();
		}
		battle = null;
	});

	it('Make It Rain should lower the user\'s Special Attack by 2 stages', () => {
		battle = common.createBattle([[
			{ species: 'Gholdengo', moves: ['makeitrain'] },
		], [
			{ species: 'Blissey', moves: ['sleeptalk'] },
		]]);
		battle.makeChoices();
		assert.false.fullHP(battle.p2.active[0]);
		assert.statStage(battle.p1.active[0], 'spa', -2);
	});

	it('Rage Fist\'s hit counter should reset when the user switches out', () => {
		battle = common.createBattle([[
			{ species: 'Primeape', moves: ['ragefist'] },
			{ species: 'Blissey', moves: ['sleeptalk'] },
		], [
			{ species: 'Umbreon', ability: 'shellarmor', moves: ['tackle', 'sleeptalk'] },
		]]);
		const umbreon = battle.p2.active[0];
		battle.makeChoices('move ragefist', 'move tackle'); // Primeape is hit once
		battle.makeChoices('switch 2', 'move sleeptalk');
		battle.makeChoices('switch 2', 'move sleeptalk');
		const hpBefore = umbreon.hp;
		battle.makeChoices('move ragefist', 'move sleeptalk');
		assert.bounded(hpBefore - umbreon.hp, [17, 21], `Rage Fist should be back to 50 BP`);
	});

	it('Milk Drink should be able to heal an ally, even through Protect', () => {
		battle = common.createBattle({ gameType: 'doubles' }, [[
			{ species: 'Miltank', moves: ['milkdrink'] },
			{ species: 'Blissey', moves: ['protect'] },
		], [
			{ species: 'Chansey', moves: ['sleeptalk'] },
			{ species: 'Chansey', moves: ['sleeptalk'] },
		]]);
		const ally = battle.p1.active[1];
		ally.sethp(Math.floor(ally.maxhp / 4));
		battle.makeChoices('move milkdrink -2, move protect', 'move sleeptalk, move sleeptalk');
		assert.equal(ally.hp, Math.floor(ally.maxhp / 4) + Math.round(ally.maxhp / 2));
	});

	it('Run Away should let the user switch out even when trapped', () => {
		battle = common.createBattle([[
			{ species: 'Rattata', ability: 'runaway', moves: ['sleeptalk'] },
			{ species: 'Blissey', moves: ['sleeptalk'] },
		], [
			{ species: 'Wobbuffet', ability: 'shadowtag', moves: ['sleeptalk'] },
		]]);
		battle.makeChoices('switch 2', 'move sleeptalk');
		assert.species(battle.p1.active[0], 'Blissey');
	});

	it('Stalwart should make moves ignore the target\'s Substitute', () => {
		battle = common.createBattle([[
			{ species: 'Duraludon', ability: 'stalwart', moves: ['flashcannon', 'protect'] },
		], [
			{ species: 'Blissey', moves: ['substitute', 'sleeptalk'] },
		]]);
		battle.makeChoices('move protect', 'move substitute');
		const blissey = battle.p2.active[0];
		const hpBefore = blissey.hp;
		battle.makeChoices('move flashcannon', 'move sleeptalk');
		assert(blissey.volatiles['substitute'], `the Substitute should still be up`);
		assert(blissey.hp < hpBefore, `Blissey itself should take the damage`);
	});

	it('Eelevate should raise the highest stat by exactly 1 stage, even on a double KO', () => {
		battle = common.createBattle({ gameType: 'doubles' }, [[
			{ species: 'Garchomp', ability: 'eelevate', moves: ['earthquake'] },
			{ species: 'Blissey', moves: ['protect'] },
		], [
			{ species: 'Magikarp', level: 1, moves: ['splash'] },
			{ species: 'Feebas', level: 1, moves: ['splash'] },
			{ species: 'Magikarp', level: 1, moves: ['splash'] },
			{ species: 'Feebas', level: 1, moves: ['splash'] },
		]]);
		battle.makeChoices('move earthquake, move protect', 'move splash, move splash');
		assert(battle.p2.active[0].fainted && battle.p2.active[1].fainted);
		assert.statStage(battle.p1.active[0], 'atk', 1);
	});

	it('Unseen Fist should hit through Protect for 1/4 damage', () => {
		const damageWith = targetMove => {
			battle = common.createBattle({ seed: [1, 2, 3, 4] }, [[
				{ species: 'Urshifu', ability: 'unseenfist', moves: ['wickedblow'] },
			], [
				{ species: 'Blissey', moves: [targetMove] },
			]]);
			battle.makeChoices();
			const blissey = battle.p2.active[0];
			const damage = blissey.maxhp - blissey.hp;
			battle.destroy();
			battle = null;
			return damage;
		};
		const normal = damageWith('sleeptalk');
		const throughProtect = damageWith('protect');
		assert(throughProtect > 0, `should hit through Protect`);
		assert.bounded(throughProtect / normal, [0.2, 0.3], `should deal about 1/4 damage`);
	});

	it('First Impression should only be selectable on the user\'s first turn out', () => {
		battle = common.createBattle([[
			{ species: 'Golisopod', moves: ['firstimpression', 'pound'] },
		], [
			{ species: 'Blissey', moves: ['sleeptalk'] },
		]]);
		battle.makeChoices('move firstimpression', 'move sleeptalk');
		assert.throws(() => battle.makeChoices('move firstimpression', 'move sleeptalk'));
	});

	it('paralysis should fully paralyze 1/8 of the time', () => {
		// Count full paralysis over 400 turns (expected: about 50; the old 1/4 would be about 100)
		let fullyParalyzed = 0;
		for (let i = 0; i < 10; i++) {
			battle = common.createBattle({ seed: [i, i, i, i] }, [[
				{ species: 'Blissey', moves: ['splash'] },
			], [
				{ species: 'Chansey', moves: ['splash'] },
			]]);
			battle.p1.active[0].setStatus('par');
			for (let turn = 0; turn < 40; turn++) battle.makeChoices();
			fullyParalyzed += battle.log.filter(line => line.startsWith('|cant|p1a: Blissey|par')).length;
			battle.destroy();
		}
		battle = null;
		assert.bounded(fullyParalyzed, [30, 75]);
	});

	it('sleep should always end by the third turn', () => {
		for (let i = 0; i < 20; i++) {
			battle = common.createBattle({ seed: [i, i, i, i] }, [[
				{ species: 'Blissey', moves: ['splash'] },
			], [
				{ species: 'Chansey', moves: ['splash'] },
			]]);
			const blissey = battle.p1.active[0];
			blissey.setStatus('slp');
			const startTime = blissey.statusState.startTime;
			assert(startTime === 2 || startTime === 3, `sleep should last 2 or 3 turns, not ${startTime}`);
			for (let turn = 0; turn < 3; turn++) battle.makeChoices();
			assert.equal(blissey.status, '');
			battle.destroy();
		}
		battle = null;
	});

	it('freeze should always end on the third turn', () => {
		// With every random chance failing, only the 3-turn limit can thaw it
		battle = common.createBattle({ forceRandomChance: false }, [[
			{ species: 'Blissey', moves: ['splash'] },
		], [
			{ species: 'Chansey', moves: ['splash'] },
		]]);
		const blissey = battle.p1.active[0];
		blissey.setStatus('frz');
		battle.makeChoices();
		battle.makeChoices();
		assert.equal(blissey.status, 'frz');
		battle.makeChoices();
		assert.equal(blissey.status, '');
	});

	it('Healer should cure an ally\'s status 50% of the time', () => {
		// Count cures over 400 turns (expected: about 200; the old 30% would be about 120)
		let cures = 0;
		for (let i = 0; i < 10; i++) {
			battle = common.createBattle({ gameType: 'doubles', seed: [i, i, i, i] }, [[
				{ species: 'Audino', ability: 'healer', moves: ['splash'] },
				{ species: 'Blissey', ability: 'naturalcure', moves: ['splash'] },
			], [
				{ species: 'Chansey', moves: ['splash'] },
				{ species: 'Chansey', moves: ['splash'] },
			]]);
			const ally = battle.p1.active[1];
			for (let turn = 0; turn < 40; turn++) {
				ally.sethp(ally.maxhp); // keep it from fainting to the burn
				ally.setStatus('brn');
				battle.makeChoices();
				if (!ally.status) cures++;
			}
			battle.destroy();
		}
		battle = null;
		assert.bounded(cures, [170, 230]);
	});
});
