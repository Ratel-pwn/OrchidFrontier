import { Game, type Obstacle } from '../src/sim'
import { Journal, type Contract } from '../src/sim/journal'
export * from '../src/sim/content'

export const newGame = (boxes: Obstacle[], roam: boolean) => new Game(boxes, roam)
export const newBook = (catalog: Contract[]) => new Journal(catalog)
