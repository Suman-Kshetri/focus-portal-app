# Focus Portal Mobile App 👋

The mobile application for **Focus Portal**, built with [Expo](https://expo.dev), [React Native](https://reactnative.dev), and [Expo Router](https://docs.expo.dev/router/introduction/).

## Getting Started

### 1. Install dependencies

```bash
pnpm install
```

### 2. Start the development server

```bash
pnpm expo start
```

You can run the app using one of the following:

- [Development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [Expo Go](https://expo.dev/go) — limited support for native modules.

Start building by editing files inside the **`src/app`** directory. The project uses file-based routing with Expo Router.

## Android Builds

This project uses [EAS Build](https://docs.expo.dev/build/introduction/) to generate Android APKs for development, testing, and production.

### Development Build

Create an internal development APK with the Expo development client:

```bash
pnpm dlx eas-cli build --platform android --profile development
```

If EAS CLI is installed globally, you can use the shorter command:

```bash
eas build -p android --profile development
```

After installing the development build on your Android device, start the development server:

```bash
pnpm expo start --localhost --dev-client
```

For a physical Android device connected over USB, forward the Metro port:

```bash
adb reverse tcp:8081 tcp:8081
```

### Preview Build

Generate an internal APK for testing:

```bash
pnpm dlx eas-cli build --platform android --profile preview
```

Or, with a globally installed EAS CLI:

```bash
eas build -p android --profile preview
```

### Production Build

Generate a production Android build:

```bash
pnpm dlx eas-cli build --platform android --profile production
```

Or, with a globally installed EAS CLI:

```bash
eas build -p android --profile production
```

### Build Profiles

| Profile       | Purpose                               |
| ------------- | ------------------------------------- |
| `development` | Development client with Metro support |
| `preview`     | Internal APK for testing              |
| `production`  | Production release build              |

**CLI note:** Both command styles do the same thing. `pnpm dlx eas-cli` runs EAS CLI without requiring a global installation, while `eas` uses the globally installed version.

**Signing note:** Production builds must use the existing EAS Android signing credentials to ensure compatibility with previously released versions of the app.
