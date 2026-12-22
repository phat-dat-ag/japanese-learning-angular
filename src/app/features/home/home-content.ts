import type { LessonLevelCode } from '../grammar/models/lesson.model';

export const activities = [
  {
    name: 'Grammar lessons',
    route: '/grammar',
    description: 'See how sentences fit together with grammar patterns and examples.',
    action: 'Browse lessons',
    color: 'bg-indigo-50 text-indigo-700',
    icon: 'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
  },
  {
    name: 'Flashcards',
    route: '/flashcards',
    description: 'Recall a word, check its reading and meaning, then try it again.',
    action: 'Study flashcards',
    color: 'bg-teal-50 text-teal-700',
    icon: 'M7 7H21V21H7ZM3 17V3H17M11 12H17M11 16H15',
  },
  {
    name: 'Kanji Quiz',
    route: '/kanji-quiz',
    description: 'Test your recognition of Japanese characters one question at a time.',
    action: 'Explore quizzes',
    color: 'bg-amber-50 text-amber-800',
    icon: 'M9 3H15V7H9ZM9 5H5V21H19V5H15M8 14L11 17L16 11',
  },
] as const;

export const roadmap = {
  N5: ['Beginner', 'Learn kana, basic kanji and essential words for simple exchanges.'],
  N4: ['Elementary', 'Build on core grammar to talk about everyday plans and experiences.'],
  N3: [
    'Intermediate',
    'Communicate more independently and follow the main ideas in short articles.',
  ],
  N2: [
    'Upper intermediate',
    'Read complex texts and use nuanced grammar in professional settings.',
  ],
  N1: ['Advanced', 'Interpret subtle meanings, sophisticated vocabulary and complex expressions.'],
} as const satisfies Record<LessonLevelCode, readonly [string, string]>;

export const routine = [
  ['5 min', 'Recall new words with Flashcards.'],
  ['5 min', 'Study one grammar pattern.'],
  ['3 min', 'Read the examples aloud and change one word.'],
  ['4 min', 'Practice character recognition with Kanji Quiz.'],
  ['3 min', 'Recall yesterday’s words without looking.'],
] as const;

export const tips = [
  'Pair five minutes of Japanese with a daily habit, like making tea. Keep a short lesson ready for busy days.',
  'Give each new word a home in a sentence. For example, practice 水 (water) with 水を飲みます (I drink water).',
  'Before reopening a lesson, write down one pattern you remember. Check it against the examples and correct any gaps.',
  'Read a line of kana aloud, then cover it and write it from memory. Compare similar shapes like シ and ツ.',
  'Learn a kanji through familiar words. Compare the reading of 日 in 日曜日 (にちようび) and 日本 (にほん).',
  'Read a sentence aloud twice. Pause at each phrase first, then try the whole sentence in one breath.',
  'Learn expressions with their situations. Say いただきます before eating and ごちそうさまでした after the meal.',
  'Look at the verb when choosing a particle. 学校に行きます marks the destination, while 学校で勉強します marks where you study.',
  'Compare two ways to make a request. 読んでください asks someone to read. 読んでもらえますか asks if they could read for you.',
  'Picture the scene before translating. When you read 雨が降っています, imagine the falling rain before reaching for English.',
  'Make a grammar pattern personal. After learning ～たいです, name something you want to do today, like 散歩したいです.',
] as const;

export const sayings = [
  ['継続は力なり', 'けいぞくはちからなり', 'Persistence is power.'],
  ['一歩ずつ', 'いっぽずつ', 'One step at a time.'],
  ['七転び八起き', 'ななころびやおき', 'Fall seven times, stand up eight.'],
  ['塵も積もれば山となる', 'ちりもつもればやまとなる', 'Small efforts add up.'],
] as const;
