import * as migration_20261128_212528_initial from './20261128_212528_initial';
import * as migration_20261201_193346_alphabet from './20261201_193346_alphabet';

export const migrations = [
  {
    up: migration_20261128_212528_initial.up,
    down: migration_20261128_212528_initial.down,
    name: '20261128_212528_initial',
  },
  {
    up: migration_20261201_193346_alphabet.up,
    down: migration_20261201_193346_alphabet.down,
    name: '20261201_193346_alphabet'
  },
];
