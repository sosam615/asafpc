export type Category = 'Food' | 'Travel' | 'Nature' | 'Emotions' | 'Family' | 'Shopping' | 'Home' | 'Work' | 'Colors' | 'Numbers';

export interface Word {
  id: string;
  greek: string;
  english: string;
  emoji: string;
  category: Category;
  phonetic?: string; // Optional phonetic aid
}

export type MasteryLevel = 'Beginner' | 'Advanced' | 'Expert' | 'Master';

export interface UserProgress {
  [wordId: string]: number; // Count of correct answers
}

export interface AppSettings {
  fontSize: number; // Scale 1-3
  highContrast: boolean; // Negative mode
  colorBlindMode: 'None' | 'Deuteranopia' | 'Protanopia' | 'Tritanopia';
  speechRate: number; // 0.3 - 2.0
  voiceGender: 'female' | 'male';
}

export type Screen = 'home' | 'categories' | 'game' | 'settings' | 'progress';
