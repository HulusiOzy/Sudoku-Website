package main

import "math/rand/v2"

var doing = []string{
	"Baking", "Blinking", "Bouncing", "Bowling", "Camping", "Climbing", "Cooking", "Counting", "Cycling", "Dancing",
	"Digging", "Diving", "Dozing", "Drumming", "Ducking", "Fishing", "Floating", "Flying", "Gardening", "Giggling",
	"Gliding", "Hiking", "Hopping", "Humming", "Ironing", "Jogging", "Juggling", "Jumping", "Knitting", "Leaping",
	"Marching", "Moonwalking", "Napping", "Nodding", "Paddling", "Painting", "Parking", "Pondering", "Queueing", "Reading",
	"Rolling", "Rowing", "Sailing", "Singing", "Skating", "Skiing", "Skipping", "Sledging", "Sliding", "Sneezing",
	"Snoring", "Spinning", "Stretching", "Surfing", "Swimming", "Tiptoeing", "Typing", "Waddling", "Waving", "Whistling",
}

var animals = []string{
	"Alpaca", "Badger", "Bat", "Bear", "Beaver", "Bee", "Camel", "Cat", "Crab", "Crow",
	"Deer", "Dolphin", "Donkey", "Duck", "Eagle", "Falcon", "Ferret", "Flamingo", "Fox", "Frog",
	"Gecko", "Giraffe", "Goat", "Goose", "Hamster", "Hedgehog", "Heron", "Hippo", "Horse", "Jellyfish",
	"Kangaroo", "Koala", "Lemur", "Lizard", "Llama", "Lobster", "Mole", "Moose", "Newt", "Octopus",
	"Otter", "Owl", "Panda", "Parrot", "Pelican", "Penguin", "Pigeon", "Puffin", "Rabbit", "Raccoon",
	"Robin", "Salmon", "Seal", "Sheep", "Sloth", "Snail", "Squid", "Swordfish", "Tortoise", "Walrus",
}

// newName picks a name nobody in the tournament has, with no animal used twice.
func newName(taken func(animal string) bool) string {
	for {
		if a := animals[rand.IntN(len(animals))]; !taken(a) {
			return doing[rand.IntN(len(doing))] + " " + a
		}
	}
}
