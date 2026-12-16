# ShowAt — Mobile App

Expo / React Native client for **ShowAt**. This repository contains **only the mobile app** (no website code).

## Stack

| Layer | Tech |
| --- | --- |
| Framework | Expo SDK 57, React Native 0.86 |
| Language | TypeScript |
| Routing | expo-router (file-based, typed routes) |
| Backend | Supabase (Postgres, Auth, Storage, Realtime, Push) |
| Validation | Zod |
| Animation | react-native-reanimated + worklets |
| Notifications | expo-notifications |

## Features

- **Feed** — posts with images and videos, likes, comments, saving
- **Messaging** — 1:1 chats, realtime updates, push notifications
- **Explore** — browse and search **posts** and **tools**
- **Profile** — view profiles, follow, message, edit name / username / bio
- **Auth** — sign in, sign up, password reset

## Structure

```
src/
  app/            # routes (tabs, chat, post, profile, settings, …)
  components/     # UI: chat, explore, profile, social, ui
  hooks/          # useFeed, useExplore, useConversations, …
  lib/            # supabase client, theme, shared helpers
  providers/      # AuthProvider
assets/           # icons, splash, tab icons
```

`@/lib/*` and `@/shared/*` both resolve to `src/lib/*` (see `metro.config.js` and `tsconfig.json`).

## Getting started

```bash
npm install
npx expo start
```

Then press `a` (Android emulator), `i` (iOS simulator), or scan the QR code with Expo Go.

Other scripts:

```bash
npm run android   # expo run:android
npm run ios       # expo run:ios
npm run lint      # expo lint
```

Copy `.env.example` to `.env` and fill in the Supabase credentials before running.

## Requirements

- Node 20+
- Expo Go, or a development build for push notifications and native modules
