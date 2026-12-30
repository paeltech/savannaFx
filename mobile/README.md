# SavannaFX Mobile App

Native mobile application for SavannaFX built with Expo and React Native.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm start
```

3. Run on iOS:
```bash
npm run ios
```

4. Run on Android:
```bash
npm run android
```

## Preview in Expo Go

The app uses Expo SDK 58. Run `npm install` after pulling, then start the server for Expo Go:

```bash
npm run start:go
```

On an iPhone, Expo CLI (`npx expo login`) and Expo Go must be signed in to the same Expo account. Plain `npm start` shows a QR code for a development build; press `s` there to switch to Expo Go.

## Project Structure

- `app/` - Expo Router app directory with file-based routing
- `components/` - Reusable React Native components
- `lib/` - Utility functions and configurations (Supabase client)
- `constants/` - App constants (Colors, etc.)
- `hooks/` - Custom React hooks
- `types/` - TypeScript type definitions

## Features Implemented

- ✅ Project foundation with Expo Router
- ✅ NativeWind (Tailwind CSS) configuration
- ✅ Supabase client setup with secure storage
- ✅ Home/Dashboard screen matching design
- ✅ Color palette matching web app

## Next Steps

- Authentication flow
- Navigation between screens
- Feature implementations (Signals, Events, etc.)
- Push notifications
- Admin panel
