//go:build !dev

package main

// The real build has no bots.
func devFlags()                 {}
func roomOpened(*Server, *Room) {}
