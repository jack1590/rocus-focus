# Roadmap

The product we're building, and the order we build it in. The PO owns this file and revises it through `po/roadmap-*` PRs.

## The product

RocusFocus is an open source library for guided tours in Roku apps, for Roku developers. It dims the screen, highlights one UI element and explains it, with Next, Back and Skip on the remote. Good means: a developer adds a tour in a few lines, the app underneath never receives a key the tour handled, and focus returns to where it was.

## How quality is measured

- Rooibos unit tests for placement, step navigation and persistence, run on a Roku device.
- The sample channel, checked on a device with screenshots, key presses and the focused node.
- The packed library, installed through ropm into a plain BrightScript app.

## Milestones

### M0: bootstrap
- **Done when:** build, lint and CI are green, with one passing test.

### M1: v0.1.0
- **Goal:** the v1 scope in `docs/superpowers/plans/2026-12-23-v1.md`.
- **Steps:** 1a spotlight, 1b tooltip, 1c navigation and focus, 1d persistence, 1e sample, README and ropm check.
- **Done when:** the sample's 4-step tour passes on a device in FHD and HD, and all unit tests pass.

## Later

RowList and MarkupGrid item targeting, analytics events, advanced theming, "press the real button" steps, screen reader support.

## Parked
