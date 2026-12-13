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

## App features

- **Explore** lets you search and filter workplace discussions, read answers, and save individual tips.
- **Ask** lets you review and publish questions under your name or anonymously. Community discussions also support answers and follow-up questions.
- **People** lets you find graduates by name, role, skill, or expertise and request private guidance.
- **Your Circle and Inbox** let you manage contacts, exchange private messages, and send, respond to, or reschedule check-in invitations.
- **Profile** lets you edit your details, manage your posted questions, and revisit saved advice. Graduates can opt into the People directory.
- **Need Help?** opens quick guides for finding advice, asking a question, and connecting with a graduate.

## Three app tasks

### 1. Find and save workplace advice

1. Open **Explore** and search for a workplace topic or select a topic filter. Open a question to read its answers.
2. Select **Save this tip** on an answer you want to keep.
3. Open **Profile → Saved advice** and select the saved tip to return to its discussion.

### 2. Find a graduate and request guidance

Use two accounts on separate devices or browser profiles to try both sides of tasks 2 and 3. On the recipient account, select **Profile → Edit profile → Graduate** and save. Then choose **Edit People profile**, fill in the listing, enable **Appear in People**, and save.

1. Open **People**, find the graduate, and select **View profile**.
2. Select **Ask for guidance**, write a message, and choose **Review request → Send request**.
3. On the recipient account, go to **Inbox → Requests received → Open chat** and send a reply. On the sender account, find the conversation under **Inbox → Your guidance requests**.

### 3. Manage contacts and schedule check-ins

1. On a graduate's profile, select **Add to Your Circle**. Open **People → Your Circle** to view your contacts.
2. Select **Schedule check-in** for that contact. Enter a topic, choose the duration and a future date and time, then select **Review check-in → Send invitation**.
3. On the recipient account, open **Inbox → Check-ins** and accept, decline, or select **Reschedule** to propose a new time. The sender can accept or reject the proposal from **Check-ins**.

Fictional graduate profiles let you save practice requests and personal check-in plans. Use a listed graduate account to try message delivery and invitations.
