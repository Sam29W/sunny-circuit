import { Game } from './game.js'

const game = new Game()
game.init().then(() => game.start())
