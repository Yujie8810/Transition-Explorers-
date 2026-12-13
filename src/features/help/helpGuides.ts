export const helpGuides = [
  {
    id: 'find-advice',
    title: 'Find advice',
    destination: { label: 'Go to Explore', href: '/' },
    steps: [
      'Open Explore in the bottom navigation.',
      'Use “Search questions and answers” to look up a topic, such as performance reviews. You can also browse using the topic filters.',
      'Open a discussion to read the answers. If you want to keep an answer, tap “Save this tip.”',
      'To read a saved tip again, open Profile and select “Saved advice.”',
    ],
  },
  {
    id: 'ask-a-question',
    title: 'Ask a question',
    destination: { label: 'Go to Ask', href: '/ask' },
    steps: [
      'Open Ask in the bottom navigation and choose a topic.',
      'Write your question and add any details that would help a graduate answer it.',
      'Under “Who can see it?”, choose how your name will appear. Pick “Everyone, anonymously” to hide your name from other users.',
      'Tap “Review question” to check how your post will appear, then tap “Publish question.” You can find it later under “View your posted questions” in Profile.',
    ],
  },
  {
    id: 'connect-with-a-graduate',
    title: 'Connect with a graduate',
    destination: { label: 'Go to People', href: '/people' },
    steps: [
      'Open People in the bottom navigation. Search by name, role, or skill, or tap “Filter by expertise.”',
      'Choose “View profile” to learn about a graduate. To save them as a contact, tap “Add to Your Circle.”',
      'To start a conversation, tap “Ask for guidance” on their profile and describe what you’d like help with.',
      'Tap “Review request” and then “Send request.” Track it in Inbox under “Your guidance requests.”',
    ],
  },
] as const;
