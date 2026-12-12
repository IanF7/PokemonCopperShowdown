'use strict';

const assert = require('./../../assert');
const common = require('./../../common');

let battle;

// Pokemon Copper: Battle Bond is split into two Abilities.
//   Battle Bond (Ash-Greninja): becomes Ash-Greninja after a KO (Gen 7/8 behavior)
//   Battle Bond (Gen 9): +1 Atk/SpA/Spe after a KO (Scarlet/Violet behavior)
const LOW_MAREEP = { species: 'mareep', level: 1, ability: 'static', moves: ['sleeptalk'] };

describe('Battle Bond (Ash-Greninja)', () => {
	afterEach(() => {
		battle.destroy();
	});

	it(`should transform Greninja-Bond into Greninja-Ash after a KO, without stat boosts`, () => {
		battle = common.createBattle([[
			{ species: 'greninjabond', ability: 'battlebondashgreninja', moves: ['surf'] },
		], [LOW_MAREEP, LOW_MAREEP]]);
		const greninja = battle.p1.active[0];
		battle.makeChoices();
		assert.species(greninja, 'Greninja-Ash');
		assert.statStage(greninja, 'atk', 0);
		assert.statStage(greninja, 'spa', 0);
		assert.statStage(greninja, 'spe', 0);
	});

	it(`should make Water Shuriken hit 3 times at 20 power as Greninja-Ash`, () => {
		battle = common.createBattle([[
			{ species: 'greninjabond', ability: 'battlebondashgreninja', moves: ['surf', 'watershuriken'] },
		], [
			LOW_MAREEP,
			{ species: 'blissey', ability: 'naturalcure', moves: ['sleeptalk'] },
		]]);
		battle.makeChoices();
		battle.makeChoices(); // switch in Blissey
		let basePower = 0;
		battle.onEvent('BasePower', battle.format, (bp, attacker, defender, move) => {
			if (move.id === 'watershuriken') basePower = bp;
		});
		battle.makeChoices('move watershuriken', 'auto');
		assert.equal(basePower, 20);
		assert(battle.log.some(line => line.startsWith('|-hitcount|') && line.endsWith('|3')));
	});
});

describe('Battle Bond (Gen 9)', () => {
	afterEach(() => {
		battle.destroy();
	});

	it(`should raise Atk, SpA, and Spe by 1 after a KO, once per battle, without transforming`, () => {
		battle = common.createBattle([[
			{ species: 'greninjabond', ability: 'battlebondgen9', moves: ['surf'] },
		], [LOW_MAREEP, LOW_MAREEP, LOW_MAREEP]]);
		const greninja = battle.p1.active[0];
		battle.makeChoices();
		assert.species(greninja, 'Greninja-Bond');
		assert.statStage(greninja, 'atk', 1);
		assert.statStage(greninja, 'spa', 1);
		assert.statStage(greninja, 'spe', 1);

		battle.makeChoices(); // switch
		battle.makeChoices();
		assert.statStage(greninja, 'spa', 1);
	});
});

describe('Battle Bond team validation', () => {
	it(`should allow either Battle Bond on Greninja, Greninja-Bond, and Greninja-Ash (Ash-Greninja version)`, () => {
		for (const species of ['greninja', 'greninjabond', 'greninjaash']) {
			assert.legalTeam([
				{ species, ability: 'battlebondashgreninja', moves: ['surf'], evs: { hp: 1 } },
			], 'gen9anythinggoes');
		}
		for (const species of ['greninja', 'greninjabond']) {
			assert.legalTeam([
				{ species, ability: 'battlebondgen9', moves: ['surf'], evs: { hp: 1 } },
			], 'gen9anythinggoes');
		}
	});

	it(`should not allow Greninja-Ash with Battle Bond (Gen 9)`, () => {
		assert.false.legalTeam([
			{ species: 'greninjaash', ability: 'battlebondgen9', moves: ['surf'], evs: { hp: 1 } },
		], 'gen9anythinggoes');
	});

	it(`should no longer recognize the old Battle Bond`, () => {
		assert.false(Dex.abilities.get('battlebond').exists);
	});
});
