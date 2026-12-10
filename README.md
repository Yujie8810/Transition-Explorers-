# Career Commons

Career Commons helps UTD students and recent graduates navigate their first jobs. Ask workplace questions, save advice, and connect with graduates for guidance and check-ins.

## Use the website

Open [Career Commons](https://career-commons.expo.app) and sign in with the demo account.

- Email — `testdemo1@gmail.com`
- Password — `12345678`

## Run locally
!!Need access to the Supabase database to run the app locally!!

Use Node.js 22.13+ (22.x) or 24.3+ (24.x).

```sh
git clone https://github.com/Yujie8810/Transition-Explorers-.git
cd Transition-Explorers-
npm ci
```

Create `.env.local` in the project root and fill in these values from the team's shared Supabase project.

```dotenv
EXPO_PUBLIC_SUPABASE_URL=your-project-url
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

Run `npm run web` and open the URL printed in your terminal. For Expo Go, run `npm start` and scan the QR code. If you can't find the app using `npm start` on expo, use `npx expo start --go --tunnel ngrok --clear`
