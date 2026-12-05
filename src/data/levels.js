// Game level content for the BakeMaster module.
// Each product has 4 levels that must be completed in order:
//   Level 1 'picklist' – LIST-ING!   tap all the correct ingredients
//   Level 2 'match'    – WIEGH-ING!  match each ingredient to its amount
//   Level 3 'sequence' – ORDER-ING!  arrange the procedure steps in order
//   Level 4 'final'    – BAKE-ING!   mixed quiz to finish the bake
import { products } from './products'

const KEYS = 'ABCDEFGHIJ'

// Part B of BAKE-ING: a short sequencing check using key procedure steps.
// `steps` is the scrambled pool shown to the player; `correct` lists the
// display indices in proper recipe order.
function orderPart(product) {
  const mid = product.steps.slice(3, 7)
  const scrambled = [mid[3], mid[0], mid[2], mid[1]]
  return {
    label: 'Part B – Procedure Check',
    kind: 'sequence',
    items: [
      {
        kind: 'order',
        prompt: 'Arrange these steps in the correct order.',
        steps: scrambled,
        correct: [1, 3, 2, 0],
        explanation: 'Follow the recipe steps in order — mix, shape, proof, then finish.',
      },
    ],
  }
}

const TEXT_ITEMS = {
  'soft-roll': {
    clue: 'What is brushed on the buns before they go into the oven?',
    answer: 'Egg white',
    accept: ['egg white', 'egg whites', 'eggwhite', 'beaten egg white'],
  },
  cookie: {
    clue: 'Which sweet mix-in is folded into the cookie dough last?',
    answer: 'Chocolate chips',
    accept: ['chocolate chips', 'chocolate chip', 'choco chips', 'choc chips'],
  },
  'swiss-roll': {
    clue: 'What is dusted on the towel so the warm cake does not stick?',
    answer: 'Powdered sugar',
    accept: ['powdered sugar', 'powdered sugar only', 'confectioners sugar', 'icing sugar'],
  },
  'moist-chocolate': {
    clue: 'What liquid is stirred in last to keep the cake moist?',
    answer: 'Hot water',
    accept: ['hot water', 'water', 'warm water', 'boiling water'],
  },
}

const LEVEL_META = [
  {
    type: 'picklist',
    title: 'LIST-ING!',
    badge: 'Ingredient Lister',
    description: 'Tap every ingredient in the recipe — but watch out for impostors!',
  },
  {
    type: 'match',
    title: 'WIEGH-ING!',
    badge: 'Scale Star',
    description: 'Match each ingredient with its correct amount. Baking is science!',
  },
  {
    type: 'sequence',
    title: 'ORDER-ING!',
    badge: 'Procedure Pro',
    description: 'Arrange the procedure steps in the correct order.',
  },
  {
    type: 'final',
    title: 'BAKE-ING!',
    badge: 'Bake-Off Champ',
    description: 'Final check! Answer everything correctly to finish the bake.',
  },
]

function buildLevels() {
  const out = []
  products.forEach((p, pi) => {
    LEVEL_META.forEach((meta, li) => {
      const level = {
        id: pi * 4 + li + 1,
        productId: p.id,
        productName: p.name,
        productEmoji: p.emoji,
        num: li + 1,
        type: meta.type,
        title: meta.title,
        badge: meta.badge,
        description: meta.description,
        pointsPerCorrect: 10,
      }
      if (meta.type === 'picklist') {
        level.required = p.ingredients.map((i) => i.name)
        level.distractors = p.distractors
      } else if (meta.type === 'match') {
        level.left = p.ingredients.map((i) => i.name)
        // Deterministic scramble: rotate the amounts so A..H look shuffled.
        const n = p.ingredients.length
        const rot = (pi + 2) % n
        const order = p.ingredients.map((_, i) => (i + rot) % n)
        level.right = order.map((ingIdx, k) => ({
          key: KEYS[k],
          text: p.ingredients[ingIdx].amount,
        }))
        level.answers = {}
        p.ingredients.forEach((_, i) => {
          level.answers[i] = KEYS[order.indexOf(i)]
        })
      } else if (meta.type === 'sequence') {
        level.steps = p.steps
      } else if (meta.type === 'final') {
        // Soft Roll's final level is the interactive bake simulation;
        // the other products keep the mixed quiz finale.
        if (p.id === 'soft-roll') {
          level.type = 'sim'
          level.sim = p.sim
          level.simExtras = p.simExtras || []
        } else {
          level.parts = [
            { label: 'Part A – Multiple Choice', kind: 'mcq', items: p.quiz },
            orderPart(p),
            { label: 'Part C – Fill in the Blank', kind: 'wordquest', items: [TEXT_ITEMS[p.id]] },
          ]
        }
      }
      out.push(level)
    })
  })
  return out
}

export const levels = buildLevels()

export const PASS_PERCENT = 80

export function getLevel(id) {
  return levels.find((l) => l.id === Number(id))
}

// All four levels of a product must pass to earn its Master badge.
export function isProductMastered(productId, levelResults) {
  return levels
    .filter((l) => l.productId === productId)
    .every((l) => levelResults[l.id]?.passed)
}
