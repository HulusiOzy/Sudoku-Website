/* The same words as server/names.go, so a name made here looks like one made there. */
const doing = 'Baking Blinking Bouncing Bowling Camping Climbing Cooking Counting Cycling Dancing Digging Diving Dozing Drumming Ducking Fishing Floating Flying Gardening Giggling Gliding Hiking Hopping Humming Ironing Jogging Juggling Jumping Knitting Leaping Marching Moonwalking Napping Nodding Paddling Painting Parking Pondering Queueing Reading Rolling Rowing Sailing Singing Skating Skiing Skipping Sledging Sliding Sneezing Snoring Spinning Stretching Surfing Swimming Tiptoeing Typing Waddling Waving Whistling'.split(' ')
const animals = 'Alpaca Badger Bat Bear Beaver Bee Camel Cat Crab Crow Deer Dolphin Donkey Duck Eagle Falcon Ferret Flamingo Fox Frog Gecko Giraffe Goat Goose Hamster Hedgehog Heron Hippo Horse Jellyfish Kangaroo Koala Lemur Lizard Llama Lobster Mole Moose Newt Octopus Otter Owl Panda Parrot Pelican Penguin Pigeon Puffin Rabbit Raccoon Robin Salmon Seal Sheep Sloth Snail Squid Swordfish Tortoise Walrus'.split(' ')
const any = (list: string[]) => list[Math.floor(Math.random() * list.length)]

/** "Sliding Llama", never longer than `max` */
export function randomName(max: number): string {
  for (;;) {
    const name = `${any(doing)} ${any(animals)}`
    if (name.length <= max) return name
  }
}
