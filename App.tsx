import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Settings, Volume2, ArrowLeft, Star, Play, Home, Award, HelpCircle } from 'lucide-react';
import { AppSettings, UserProgress, Word, Screen, Category, MasteryLevel } from './types';
import { VOCABULARY } from './data';
import { playSound, speakGreek } from './utils/audio';
import { MeanderBorder } from './components/MeanderBorder';

// --- Constants & Defaults ---
const DEFAULT_SETTINGS: AppSettings = {
  fontSize: 1,
  highContrast: false,
  colorBlindMode: 'None',
  speechRate: 1.0,
  voiceGender: 'female',
};

// --- Helper Functions ---
const getMasteryLevel = (count: number): MasteryLevel => {
  if (count >= 15) return 'Master';
  if (count >= 9) return 'Expert';
  if (count >= 3) return 'Advanced';
  return 'Beginner';
};

const getLevelColor = (level: MasteryLevel): string => {
  switch (level) {
    case 'Master': return 'bg-yellow-500 text-yellow-900 border-yellow-600';
    case 'Expert': return 'bg-purple-500 text-white border-purple-700';
    case 'Advanced': return 'bg-blue-500 text-white border-blue-700';
    default: return 'bg-stone-300 text-stone-700 border-stone-400';
  }
};

// --- Main Component ---
const App: React.FC = () => {
  // --- State ---
  const [screen, setScreen] = useState<Screen>('home');
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem('greek_app_settings');
    return saved ? JSON.parse(saved) : DEFAULT_SETTINGS;
  });
  const [progress, setProgress] = useState<UserProgress>(() => {
    const saved = localStorage.getItem('greek_app_progress');
    return saved ? JSON.parse(saved) : {};
  });

  // Game State
  const [gameMode, setGameMode] = useState<'random' | 'category'>('random');
  const [activeCategory, setActiveCategory] = useState<Category | null>(null);
  const [currentWord, setCurrentWord] = useState<Word | null>(null);
  const [options, setOptions] = useState<Word[]>([]);
  const [hasAnswered, setHasAnswered] = useState(false);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean>(false);

  // --- Effects ---
  useEffect(() => {
    localStorage.setItem('greek_app_settings', JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem('greek_app_progress', JSON.stringify(progress));
  }, [progress]);

  // Accessibility Root Class Injection
  useEffect(() => {
    const root = document.getElementById('root');
    if (!root) return;
    
    // Reset filters
    root.style.filter = '';
    
    if (settings.highContrast) {
      root.style.filter = 'invert(1) hue-rotate(180deg)';
    }

    // Color Blind Filters (CSS approx)
    if (settings.colorBlindMode === 'Deuteranopia') {
      root.style.filter = 'url(#deuteranopia-filter)'; 
    }
    // Note: Full SVG filters would be added to index.html in a real production app
    // implementing simplified logic here via inline styles if needed, 
    // but high contrast handles most rigorous needs.
    
  }, [settings.highContrast, settings.colorBlindMode]);

  // --- Game Logic ---
  
  const generateRound = useCallback(() => {
    // 1. Filter words by category if needed
    let pool = activeCategory 
      ? VOCABULARY.filter(w => w.category === activeCategory)
      : VOCABULARY;

    if (pool.length < 4) pool = VOCABULARY; // Fallback if category too small

    // 2. Weighted Selection (Spaced Repetition)
    // Calculate total weight
    const weightedPool = pool.map(word => {
      const count = progress[word.id] || 0;
      // If Master (>=15), chance is 10% (0.1 weight), else 1.0
      const weight = count >= 15 ? 0.1 : 1.0;
      return { word, weight };
    });

    const totalWeight = weightedPool.reduce((sum, item) => sum + item.weight, 0);
    let randomVal = Math.random() * totalWeight;
    let selectedWord = weightedPool[0].word;

    for (const item of weightedPool) {
      randomVal -= item.weight;
      if (randomVal <= 0) {
        selectedWord = item.word;
        break;
      }
    }

    // 3. Generate Distractors
    const distractors = VOCABULARY
      .filter(w => w.id !== selectedWord.id)
      .sort(() => 0.5 - Math.random())
      .slice(0, 3);

    // 4. Shuffle Options
    const roundOptions = [selectedWord, ...distractors].sort(() => 0.5 - Math.random());

    setCurrentWord(selectedWord);
    setOptions(roundOptions);
    setHasAnswered(false);
    setSelectedOptionId(null);
    setIsCorrect(false);

    // Auto-play sound on new word
    setTimeout(() => speakGreek(selectedWord.greek, settings), 500);
    
  }, [activeCategory, progress, settings]);

  const handleAnswer = (wordId: string) => {
    if (hasAnswered || !currentWord) return;

    setHasAnswered(true);
    setSelectedOptionId(wordId);

    const correct = wordId === currentWord.id;
    setIsCorrect(correct);

    if (correct) {
      playSound('correct');
      // Update progress
      const currentCount = progress[currentWord.id] || 0;
      const newCount = currentCount + 1;
      setProgress(prev => ({ ...prev, [currentWord.id]: newCount }));

      // Check for Mastery Level Up sound
      if ([3, 9, 15].includes(newCount)) {
        setTimeout(() => playSound('levelUp'), 400);
      }

      // Auto advance
      setTimeout(generateRound, 2000);
    } else {
      playSound('wrong');
    }
  };

  const retryRound = () => {
    generateRound();
  };

  // --- Screens ---

  const renderHome = () => (
    <div className="flex flex-col items-center justify-center h-full p-6 space-y-8 animate-fade-in">
      <div className="text-center space-y-2">
        <h1 className="font-classic text-5xl text-terracotta tracking-widest mb-2">ΕΛΛΑΣ</h1>
        <h2 className="font-sans text-xl text-stone-600 font-semibold tracking-wide">Greek Master</h2>
      </div>

      <div className="w-full space-y-4">
        <button 
          onClick={() => {
            setGameMode('random');
            setActiveCategory(null);
            setScreen('game');
            setTimeout(generateRound, 100);
          }}
          className="w-full bg-terracotta text-white py-4 rounded-xl shadow-lg border-b-4 border-orange-900 active:border-b-0 active:translate-y-1 transition-all flex items-center justify-center gap-3 text-xl font-bold font-sans"
        >
          <Award className="w-6 h-6" /> Random Play
        </button>

        <button 
          onClick={() => setScreen('categories')}
          className="w-full bg-greek-blue text-white py-4 rounded-xl shadow-lg border-b-4 border-blue-900 active:border-b-0 active:translate-y-1 transition-all flex items-center justify-center gap-3 text-xl font-bold font-sans"
        >
          <Home className="w-6 h-6" /> Categories
        </button>
      </div>

      <div className="flex gap-4 w-full">
        <button 
          onClick={() => setScreen('progress')}
          className="flex-1 bg-stone-100 text-stone-700 py-3 rounded-lg shadow border border-stone-300 flex flex-col items-center justify-center hover:bg-stone-200"
        >
          <Star className="w-6 h-6 mb-1 text-yellow-500" />
          <span className="text-xs font-bold uppercase">Progress</span>
        </button>
        <button 
          onClick={() => setScreen('settings')}
          className="flex-1 bg-stone-100 text-stone-700 py-3 rounded-lg shadow border border-stone-300 flex flex-col items-center justify-center hover:bg-stone-200"
        >
          <Settings className="w-6 h-6 mb-1 text-stone-600" />
          <span className="text-xs font-bold uppercase">Settings</span>
        </button>
      </div>

      <div className="absolute bottom-4 text-xs text-stone-400">
        © 2024 GreekMaster
      </div>
    </div>
  );

  const renderCategories = () => {
    const categories: Category[] = Array.from(new Set(VOCABULARY.map(w => w.category)));

    return (
      <div className="flex flex-col h-full bg-papyrus">
        <Header title="Categories" onBack={() => setScreen('home')} />
        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 gap-4 pb-20">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => {
                setGameMode('category');
                setActiveCategory(cat);
                setScreen('game');
                setTimeout(generateRound, 100);
              }}
              className="bg-white p-4 rounded-xl shadow-md border-2 border-stone-200 hover:border-greek-blue flex flex-col items-center text-center transition-all active:scale-95"
            >
              <div className="text-4xl mb-2">
                {VOCABULARY.find(w => w.category === cat)?.emoji}
              </div>
              <span className="font-bold text-stone-700">{cat}</span>
              <span className="text-xs text-stone-400 mt-1">
                {VOCABULARY.filter(w => w.category === cat).length} words
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  };

  const renderGame = () => {
    if (!currentWord) return <div className="flex items-center justify-center h-full">Loading...</div>;

    const textSizeClass = settings.fontSize === 1 ? 'text-4xl' : settings.fontSize === 2 ? 'text-5xl' : 'text-6xl';
    
    return (
      <div className="flex flex-col h-full bg-papyrus relative">
        {/* Top Bar */}
        <div className="h-16 flex items-center justify-between px-4 bg-terracotta text-white shadow-md z-10">
          <button onClick={() => { playSound('click'); setScreen('home'); }} className="p-2 rounded-full hover:bg-white/20">
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div className="font-classic text-lg tracking-wider">
            {activeCategory || 'Random'}
          </div>
          <button 
            onClick={() => { playSound('click'); speakGreek(currentWord.greek, settings); }} 
            className="p-2 rounded-full hover:bg-white/20"
          >
            <Volume2 className="w-6 h-6" />
          </button>
        </div>
        <MeanderBorder />

        {/* Main Content */}
        <div className="flex-1 flex flex-col items-center p-4 pt-8 pb-8 overflow-y-auto">
          
          {/* Word Card */}
          <div className="w-full bg-white rounded-2xl shadow-xl p-8 mb-8 flex flex-col items-center justify-center min-h-[200px] relative border border-stone-200">
             <button 
               onClick={() => speakGreek(currentWord.greek, settings)}
               className="absolute top-4 right-4 text-greek-blue hover:text-blue-700"
             >
               <Volume2 className="w-8 h-8" />
             </button>

             <h2 className={`font-greek font-bold text-stone-800 text-center mb-4 break-words leading-tight ${textSizeClass}`}>
               {currentWord.greek}
             </h2>
             <div className="text-stone-400 text-sm">Select the correct translation</div>
          </div>

          {/* Options Grid */}
          <div className="grid grid-cols-2 gap-4 w-full">
            {options.map((option) => {
              const isSelected = selectedOptionId === option.id;
              const isRight = option.id === currentWord.id;
              
              let btnClass = "bg-white border-b-4 border-stone-300";
              if (hasAnswered) {
                if (isRight) btnClass = "bg-green-100 border-green-500 text-green-800";
                else if (isSelected && !isRight) btnClass = "bg-red-100 border-red-500 text-red-800 opacity-60";
                else btnClass = "bg-stone-100 opacity-50 border-stone-200";
              } else {
                 btnClass = "hover:bg-stone-50 active:translate-y-1 active:border-b-0";
              }

              return (
                <button
                  key={option.id}
                  disabled={hasAnswered}
                  onClick={() => handleAnswer(option.id)}
                  className={`
                    ${btnClass}
                    relative p-4 rounded-xl shadow-sm transition-all duration-200
                    flex flex-col items-center justify-center h-32
                  `}
                >
                  <span className="text-4xl mb-2">{option.emoji}</span>
                  <span className={`font-bold text-center leading-tight ${settings.fontSize > 1 ? 'text-lg' : 'text-base'}`}>
                    {option.english}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Feedback Overlay */}
          {hasAnswered && (
             <div className={`mt-6 w-full p-4 rounded-xl text-center font-bold text-xl animate-bounce shadow-inner
                ${isCorrect ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}
             `}>
               {isCorrect ? 'Correct! Σωστά!' : 'Oops! Try again.'}
               {!isCorrect && (
                 <button onClick={retryRound} className="block mt-2 mx-auto text-sm underline opacity-80">
                   Next Word
                 </button>
               )}
             </div>
          )}

        </div>
      </div>
    );
  };

  const renderProgress = () => {
    const totalWords = VOCABULARY.length;
    const learnedWords = Object.keys(progress).length;
    
    // Group by level
    const counts = { Beginner: 0, Advanced: 0, Expert: 0, Master: 0 };
    Object.values(progress).forEach((count) => {
       counts[getMasteryLevel(count as number)]++;
    });

    return (
      <div className="flex flex-col h-full bg-papyrus overflow-hidden">
         <Header title="Your Journey" onBack={() => setScreen('home')} />
         <div className="flex-1 overflow-y-auto p-4 space-y-6">
            
            <div className="bg-white p-6 rounded-2xl shadow-lg border border-stone-200 text-center">
              <h2 className="text-6xl font-sans font-bold text-greek-blue mb-2">{learnedWords}</h2>
              <p className="text-stone-500 uppercase tracking-wider text-sm">Words Started</p>
              <div className="mt-4 w-full bg-stone-200 h-2 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-greek-blue" 
                  style={{ width: `${(learnedWords / totalWords) * 100}%`}}
                />
              </div>
              <p className="text-xs text-stone-400 mt-2">{learnedWords} / {totalWords} Total Vocabulary</p>
            </div>

            <div className="space-y-4">
               <h3 className="font-classic text-xl text-stone-700">Mastery Levels</h3>
               {(['Beginner', 'Advanced', 'Expert', 'Master'] as MasteryLevel[]).map(level => (
                 <div key={level} className="flex items-center gap-4 bg-white p-4 rounded-xl shadow-sm">
                    <div className={`w-3 h-12 rounded-full ${getLevelColor(level).split(' ')[0]}`}></div>
                    <div className="flex-1">
                       <h4 className="font-bold text-lg">{level}</h4>
                       <p className="text-xs text-stone-500">
                         {level === 'Beginner' ? '1-3 correct' :
                          level === 'Advanced' ? '3-8 correct' :
                          level === 'Expert' ? '9-14 correct' : '15+ correct (Rarely seen)'}
                       </p>
                    </div>
                    <div className="font-bold text-2xl text-stone-700">
                       {counts[level]}
                    </div>
                 </div>
               ))}
            </div>

            <button 
               onClick={() => {
                 if(window.confirm('Reset all progress?')) {
                   setProgress({});
                   localStorage.removeItem('greek_app_progress');
                 }
               }}
               className="w-full mt-8 py-3 text-red-500 text-sm font-semibold hover:bg-red-50 rounded-lg"
            >
              Reset Progress
            </button>
         </div>
      </div>
    );
  };

  const renderSettings = () => (
    <div className="flex flex-col h-full bg-papyrus">
      <Header title="Settings" onBack={() => setScreen('home')} />
      <div className="flex-1 overflow-y-auto p-6 space-y-8">
        
        {/* Voice Section */}
        <section className="space-y-4">
           <h3 className="font-classic text-xl text-terracotta border-b border-terracotta/20 pb-2">Voice & Audio</h3>
           
           <div className="space-y-3">
             <label className="block text-sm font-bold text-stone-600">Speech Speed ({settings.speechRate}x)</label>
             <input 
               type="range" 
               min="0.3" max="2.0" step="0.1"
               value={settings.speechRate}
               onChange={(e) => setSettings({...settings, speechRate: parseFloat(e.target.value)})}
               className="w-full accent-greek-blue"
             />
           </div>

           <div className="space-y-3">
             <label className="block text-sm font-bold text-stone-600">Voice Preference</label>
             <div className="flex gap-4">
                {['female', 'male'].map(g => (
                  <button
                    key={g}
                    onClick={() => setSettings({...settings, voiceGender: g as any})}
                    className={`flex-1 py-3 rounded-lg border-2 capitalize font-semibold transition-colors
                      ${settings.voiceGender === g 
                        ? 'border-greek-blue bg-blue-50 text-greek-blue' 
                        : 'border-stone-200 bg-white text-stone-500'}
                    `}
                  >
                    {g}
                  </button>
                ))}
             </div>
             <p className="text-xs text-stone-400 italic">Note: Depends on device available voices.</p>
           </div>
        </section>

        {/* Accessibility Section */}
        <section className="space-y-4">
           <h3 className="font-classic text-xl text-terracotta border-b border-terracotta/20 pb-2">Accessibility</h3>
           
           <div className="space-y-3">
             <label className="block text-sm font-bold text-stone-600">Text Size</label>
             <div className="flex gap-2">
                {[1, 2, 3].map(size => (
                  <button
                    key={size}
                    onClick={() => setSettings({...settings, fontSize: size})}
                    className={`flex-1 py-2 rounded-lg border-2 font-bold
                      ${settings.fontSize === size 
                        ? 'border-greek-blue bg-blue-50 text-greek-blue' 
                        : 'border-stone-200 bg-white text-stone-500'}
                    `}
                    style={{ fontSize: `${12 + (size * 2)}px`}}
                  >
                    A
                  </button>
                ))}
             </div>
           </div>

           <div className="flex items-center justify-between bg-white p-3 rounded-lg border border-stone-200">
              <span className="font-bold text-stone-700">High Contrast (Negative)</span>
              <button 
                onClick={() => setSettings(s => ({...s, highContrast: !s.highContrast}))}
                className={`w-12 h-6 rounded-full relative transition-colors ${settings.highContrast ? 'bg-greek-blue' : 'bg-stone-300'}`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${settings.highContrast ? 'left-7' : 'left-1'}`} />
              </button>
           </div>

           <div className="space-y-2">
             <label className="block text-sm font-bold text-stone-600">Color Blindness Filter</label>
             <select 
                value={settings.colorBlindMode}
                onChange={(e) => setSettings({...settings, colorBlindMode: e.target.value as any})}
                className="w-full p-3 bg-white border border-stone-300 rounded-lg text-stone-700"
             >
               <option value="None">None</option>
               <option value="Deuteranopia">Deuteranopia (Red-Green)</option>
               <option value="Protanopia">Protanopia (Red-Green)</option>
               <option value="Tritanopia">Tritanopia (Blue-Yellow)</option>
             </select>
           </div>
        </section>

        {/* Developer Suggestions for the User */}
        <div className="bg-orange-50 p-4 rounded-lg border border-orange-200 text-sm text-stone-600 space-y-2">
          <h4 className="font-bold text-terracotta flex items-center gap-2"><HelpCircle size={16}/> Suggestions for Improvement</h4>
          <ul className="list-disc pl-4 space-y-1 text-xs">
            <li><strong>Images:</strong> Replace Emojis with real photos or vector illustrations for better context.</li>
            <li><strong>Grammar:</strong> Add definite articles (ο, η, το) to nouns to teach gender.</li>
            <li><strong>Writing:</strong> Add a mode where users must spell the word.</li>
            <li><strong>Leaderboard:</strong> Add daily streaks to motivate consistency.</li>
            <li><strong>Phrases:</strong> Expand from single words to simple greetings.</li>
          </ul>
        </div>

      </div>
    </div>
  );

  return (
    <div className={`h-full w-full flex flex-col font-sans transition-colors duration-300 ${settings.highContrast ? 'invert' : ''}`}>
       {screen === 'home' && renderHome()}
       {screen === 'categories' && renderCategories()}
       {screen === 'game' && renderGame()}
       {screen === 'progress' && renderProgress()}
       {screen === 'settings' && renderSettings()}
    </div>
  );
};

// --- Sub Components ---
const Header = ({ title, onBack }: { title: string, onBack: () => void }) => (
  <div className="bg-terracotta text-white pt-4 pb-2 px-4 shadow-md sticky top-0 z-20">
    <div className="flex items-center justify-between mb-2">
       <button onClick={() => { playSound('click'); onBack(); }} className="p-2 hover:bg-white/20 rounded-full">
         <ArrowLeft className="w-6 h-6" />
       </button>
       <h1 className="text-xl font-classic tracking-wider font-bold">{title}</h1>
       <div className="w-10"></div> {/* Spacer for center alignment */}
    </div>
    <MeanderBorder className="opacity-50" />
  </div>
);

export default App;