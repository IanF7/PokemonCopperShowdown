'use strict';

const assert = require('./../../assert');
const common = require('./../../common');

let battle;

describe('Fake Out', () => {
	afterEach(() => {
		battle.destroy();
	});

	it('should flinch on the first turn out', () => {
		battle = common.createBattle([[
			{ species: 'Chansey', ability: 'naturalcure', moves: ['fakeout'] },
		], [
			{ species: 'Venusaur', ability: 'overgrow', moves: ['swift'] },
		]]);
		battle.makeChoices('move fakeout', 'move swift');
		assert.equal(battle.p1.active[0].hp, battle.p1.active[0].maxhp);
	});

	// Pokemon Copper (Champions): Fake Out can't be selected after the user's first turn out
	it('should not be selectable after the first turn out', () => {
		battle = common.createBattle([[
			{ species: 'Chansey', ability: 'naturalcure', moves: ['fakeout', 'pound'] },
		], [
			{ species: 'Venusaur', ability: 'overgrow', moves: ['swift'] },
		]]);
		battle.makeChoices('move fakeout', 'move swift');
		assert.equal(battle.p1.active[0].hp, battle.p1.active[0].maxhp);
		assert(battle.p1.activeRequest.active[0].moves[0].disabled);
		assert.throws(() => battle.makeChoices('move fakeout', 'move swift'));
	});

	it('should flinch after switching out and back in to refresh the move', () => {
		battle = common.createBattle([[
			{ species: 'Chansey', ability: 'naturalcure', moves: ['fakeout'] },
			{ species: 'Blissey', ability: 'naturalcure', moves: ['fakeout'] },
		], [
			{ species: 'Venusaur', ability: 'overgrow', moves: ['swift', 'sleeptalk'] },
		]]);
		battle.makeChoices('move fakeout', 'move swift');
		battle.makeChoices('switch 2', 'move sleeptalk');
		battle.makeChoices('switch 2', 'move sleeptalk');
		battle.makeChoices('move fakeout', 'move swift');
		assert.equal(battle.p1.active[0].hp, battle.p1.active[0].maxhp);
	});

	// Pokemon Copper (Champions): using a Dancer move counts as the user's first turn, so
	// Fake Out can no longer be selected afterwards
	it('should not be selectable if the user has already used a Dancer move first', () => {
		battle = common.createBattle([[
			{ species: 'Chansey', ability: 'naturalcure', moves: ['fakeout'] },
			{ species: 'Oricorio', ability: 'dancer', moves: ['fakeout', 'pound'] },
		], [
			{ species: 'Venusaur', ability: 'overgrow', moves: ['swift', 'quiverdance'] },
		]]);
		battle.makeChoices('switch 2', 'move quiverdance');
		assert.throws(() => battle.makeChoices('move fakeout', 'move swift'));
	});

	it('should not flinch if the target had prepared to Focus Punch', () => {
		battle = common.createBattle([[
			{ species: 'Hitmontop', ability: 'steadfast', moves: ['fakeout'] },
		], [
			{ species: 'Gallade', ability: 'steadfast', moves: ['focuspunch'] },
		]]);
		battle.makeChoices();
		assert.equal(battle.p2.active[0].boosts.spe, 0);
	});
});
