**  What I did and why

I implemented a bulk approval feature that allows users to approve multiple verification items at once. I chose this feature because it improves reviewer productivity and reduces repetitive actions when processing large queues.

**  Tools: ChatGPT, Cursor

**  Prompt that worked best:
"Create a Next.js API route that validates input, calls the OpenAI API, and returns structured JSON matching the provided TypeScript interface."

** Where the AI made a mistake and what I corrected manually:
The AI initially returned the confidence value as a string instead of a number. I corrected the TypeScript types and added validation to ensure confidence is always between 0 and 1.

