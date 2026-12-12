'use strict';

const assert = require('./../../assert');
const common = require('./../../common');

let battle;

describe('Burn Up', () => {
	afterEach(() => {
		battle.destroy();
	});

	it('should not thaw the user if it is not a Fire type', () => {
		battle = common.createBattle({
			// Pokemon Copper (Champions): freeze has a 25% thaw chance each turn, so use a
			// seed where Moltres doesn't thaw by chance on the second turn
			seed: [1, 1, 1, 1],
			customRules: 'guaranteedsecondarymod',
		}, [[
			{ species: 'Moltres', moves: ['burnup'] },
		], [
			{ species: 'Piplup', moves: ['icebeam', 'sleeptalk'] },
		]]);
		const moltres = battle.p1.active[0];
		battle.makeChoices('move burnup', 'move icebeam');
		assert.equal(moltres.status, 'frz');
		battle.makeChoices('move burnup', 'move sleeptalk');
		assert.equal(moltres.status, 'frz');
	});
});
