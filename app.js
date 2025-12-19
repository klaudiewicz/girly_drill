let allLoadedQuestions = [];
let questions = [];
let currentIndex = 0;

// Logika postępu
let learnedLearnMode = [];
let learnedTestMode = [];
let wrongQuestions = [];

// Flagi stanów
let isTestMode = false;
let isLearnMode = false; 
let isKeyboardMode = false; 
let isAnswerChecked = false;

// Słodkie wiadomości
const sweetMessagesAll = {
  success: [
    "🌸 Brawo księżniczko, dobra robota!",
    "💖 Jesteś niesamowita, super odpowiedź!",
    "✨ Twoja wiedza jest magiczna, kochana!",
    "🧁 Słodka i mądra - idealne połączenie!",
    "⭐ Rozświetlasz ten quiz swoją mądrością!",
    "💗 Odpowiedź perfekcyjna, królowo!",
    "🌷 Jesteś genialna i to widać!",
    "💝 Mózg z Ciebie wychodzi!",
    "🧁 Jesteś wspaniała!",
    "💖 Wow, mam nadzieję, że w siebie nigdy nie zwątpisz",
    "💖 To najlepsza odpowiedź, jaką mogłaś dać!",
  ],
  fail: [
    "🌸 Nie martw się, księżniczko, następnym razem pójdzie Ci lepiej!",
    "💖 Każdy błąd to krok do przodu, jesteś wspaniała!",
    "✨ Twoja wiedza rośnie, nawet jeśli tego nie czujesz!",
    "🧁 Jesteś słodka i mądra, nie poddawaj się!",
    "⭐ Każdy wielki umysł kiedyś się mylił!",
    "💝 Błąd to nie porażka, to Twoja droga do sukcesu!",
    "💗 Twój mózg pracuje na pełnych obrotach, kochana!",
    "🌷 Odpowiedź nie była poprawna, ale Twoja determinacja jest niezwykła!",
  ],
};

function getRandomSweetMessage(type = "success") {
  const arr = sweetMessagesAll[type];
  return arr[Math.floor(Math.random() * arr.length)];
}

// --- Obsługa Klawiatury (Globalny Listener) ---

document.addEventListener('keydown', (e) => {
  // Jeśli tryb klawiatury wyłączony, ignoruj wszystko
  if (!isKeyboardMode) return;

  // --- LOGIKA DLA TRYBU TESTU ---
  if (isTestMode) {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (currentIndex >= questions.length) { startTest(); return; } // Restart na ekranie końcowym

        if (!isAnswerChecked) checkAnswer();
        else nextTestQuestion();
      }

      if (!isAnswerChecked && e.key >= '1' && e.key <= '9') {
        const index = parseInt(e.key) - 1;
        selectAnswerByIndex(index);
      }
  }

  // --- LOGIKA DLA TRYBU NAUKI  ---
  if (isLearnMode) {
      if (e.key === 'ArrowLeft') {
          prevQuestion();
      }
      if (e.key === 'ArrowRight') {
          nextQuestion();
      }
      if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault(); // Blokuj przewijanie strony spacją
          // Jeśli to koniec (ekran gratulacji), Enter wraca do menu
          if (currentIndex >= questions.length) {
              renderHome();
          } else {
              markAsLearned(); // "Już umiem"
          }
      }
      if (e.key === 'Backspace' || e.key === 'Escape') {
          renderHome(); // Wyjście
      }
  }
});

function selectAnswerByIndex(index) {
  const inputs = document.querySelectorAll('input[name="answer"]');
  if (index >= inputs.length) return; 

  const input = inputs[index];
  if (input.type === 'radio') {
    input.checked = true;
  } else if (input.type === 'checkbox') {
    input.checked = !input.checked;
  }
}

// --- Obsługa Plików i UI ---

function toggleInfo() {
  const box = document.getElementById('infoBox');
  box.classList.toggle('visible');
}

document.getElementById("fileInput").addEventListener("change", function (e) {
  const file = e.target.files[0];
  if (!file) return;

  const nameDisplay = document.getElementById("fileName");
  nameDisplay.textContent = `Wybrano: ${file.name} ✨`;
  nameDisplay.classList.remove("hidden");
  nameDisplay.classList.add("block");

  const reader = new FileReader();
  
  reader.onload = function (e) {
    allLoadedQuestions = parseFile(e.target.result);
    questions = [...allLoadedQuestions]; 
    resetAllProgress(); 
    document.getElementById('infoBox').classList.remove('visible');
    
    if(questions.length === 0) {
        alert("Ojej! Nie udało się znaleźć pytań. Sprawdź instrukcję 🌸");
        return;
    }
    renderHome();
  };
  reader.readAsText(file, "UTF-8");
});

function parseFile(text) {
  const parsedQuestions = [];
  const rawQuestions = text.split(/\n\s*\n/);

  rawQuestions.forEach((q) => {
    const lines = q.split("\n").map((l) => l.trim()).filter((l) => l !== "");
    if (lines.length === 0) return;

    const questionText = lines[0];
    const answers = [];
    let explanation = "";

    lines.slice(1).forEach((line) => {
      if (line.startsWith(">>>")) {
        answers.push({ text: line.substring(3).trim(), correct: true });
      } else if (line.startsWith("---")) {
        explanation = line.substring(3).trim();
      } else {
        answers.push({ text: line, correct: false });
      }
    });

    if (answers.length > 0) {
      const correctCount = answers.filter(a => a.correct).length;
      parsedQuestions.push({
        question: questionText,
        answers: answers,
        explanation: explanation,
        type: correctCount > 1 ? "multi" : "single" 
      });
    }
  });
  return parsedQuestions;
}

// --- Renderowanie Widoków ---

function renderHome() {
  if(questions.length === 0) return; 
  
  // Resetujemy flagi trybów, będąc w menu
  isTestMode = false;
  isLearnMode = false;

  const app = document.getElementById("app");
  app.innerHTML = `
    <div class="bg-white/80 backdrop-blur-md rounded-2xl shadow-xl p-8 border border-white/50 fade-in relative">
      <h2 class="text-3xl font-bold text-pink-500 text-center mb-6">Wybierz tryb</h2>
      
      <div class="absolute top-4 right-4">
        <label class="flex items-center cursor-pointer group" title="Włącz sterowanie klawiaturą">
            <input type="checkbox" id="keyboardToggle" class="sr-only peer" ${isKeyboardMode ? 'checked' : ''}>
            <div class="relative w-9 h-5 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-pink-400"></div>
            <span class="ml-2 text-xs font-bold text-gray-400 group-hover:text-pink-500 transition-colors">Tryb klawiaturowy ⌨️</span>
        </label>
      </div>

      <div class="flex flex-col md:flex-row justify-center gap-4 mb-8 mt-4">
        <button onclick="startLearnMode()" class="bg-pink-400 hover:bg-pink-500 text-white font-bold py-4 px-8 rounded-2xl shadow-md transition transform hover:-translate-y-1 w-full md:w-auto">
            🎓 Tryb nauki
        </button>
        <button onclick="renderTestOptions()" class="bg-purple-400 hover:bg-purple-500 text-white font-bold py-4 px-8 rounded-2xl shadow-md transition transform hover:-translate-y-1 w-full md:w-auto">
            📝 Tryb testu
        </button>
      </div>
      
      ${renderProgressBar("learn")}
      ${renderProgressBar("test")}
      
      <div class="text-center mt-8 pt-6 border-t border-pink-100">
         <button onclick="resetAllProgress()" class="text-sm text-red-400 hover:text-red-600 underline cursor-pointer">
            🔄 Resetuj wszystkie postępy
         </button>
      </div>
    </div>
  `;

  // Obsługa przełącznika w menu
  document.getElementById('keyboardToggle').addEventListener('change', (e) => {
    isKeyboardMode = e.target.checked;
  });
}

function startLearnMode() {
  if (questions.length === 0) { alert("Brak pytań! 🌸"); return; }
  currentIndex = 0;
  isTestMode = false;
  isLearnMode = true; // Włączamy nasłuchiwanie klawiatury dla nauki
  renderLearnMode();
}

function renderLearnMode() {
  const app = document.getElementById("app");
  
  // Jeśli skończyliśmy pytania
  if (currentIndex >= questions.length) {
      renderEndScreen("learn");
      return;
  }

  const q = questions[currentIndex];

  // Podpowiedzi klawiszowe (jeśli tryb włączony)
  const keyPrev = isKeyboardMode ? '<span class="text-[10px] opacity-70 ml-1">(←)</span>' : '';
  const keyNext = isKeyboardMode ? '<span class="text-[10px] opacity-70 ml-1">(→)</span>' : '';
  const keyEnter = isKeyboardMode ? '<span class="text-[10px] opacity-70 ml-1 block text-center">(Enter)</span>' : '';

  app.innerHTML = `
    <div class="bg-white p-6 rounded-2xl border-2 border-pink-200 shadow-xl fade-in max-w-2xl mx-auto">
      <div class="flex justify-between text-xs text-pink-400 mb-2 uppercase font-bold tracking-wider">
        <span>Tryb Nauki</span>
        <span>Pytanie ${currentIndex + 1} / ${questions.length}</span>
      </div>
      
      <p class="font-bold text-xl text-gray-800 mb-6">${q.question}</p>
      
      <div class="space-y-3">
        ${q.answers.filter((a) => a.correct).map((a) => `
          <div class="bg-green-100 text-green-800 p-4 rounded-xl border border-green-200 font-medium flex items-center shadow-sm">
             <span class="mr-3 text-xl">✅</span> ${a.text}
          </div>
        `).join("")}
      </div>
      
      ${q.explanation ? `
        <div class="mt-6 bg-blue-50 p-4 rounded-xl border border-blue-100 text-blue-800 text-sm">
            <span class="font-bold">💡 Wyjaśnienie:</span> ${q.explanation}
        </div>
      ` : ""}
      
      <div class="sweet-message mt-6 text-pink-500 font-semibold text-center italic h-6">
        ${getRandomSweetMessage()}
      </div>

      <div class="mt-8 flex justify-between items-center gap-2 flex-wrap">
        <button onclick="renderHome()" class="bg-gray-200 hover:bg-gray-300 text-gray-600 py-2 px-4 rounded-lg text-sm">Powrót</button>
        
        <div class="flex gap-2 items-center">
            <button onclick="prevQuestion()" class="bg-pink-200 hover:bg-pink-300 text-pink-800 py-2 px-4 rounded-lg disabled:opacity-50 flex items-center" ${currentIndex === 0 ? 'disabled' : ''}>
                ⬅️ ${keyPrev}
            </button>
            
            <button onclick="markAsLearned()" class="bg-green-400 hover:bg-green-500 text-white font-bold py-2 px-6 rounded-lg shadow-md hover:-translate-y-0.5 transition flex flex-col items-center justify-center leading-tight">
                <span>Już umiem! 🧠</span>
                ${keyEnter}
            </button>
            
            <button onclick="nextQuestion()" class="bg-pink-300 hover:bg-pink-400 text-white py-2 px-4 rounded-lg flex items-center">
                ➡️ ${keyNext}
            </button>
        </div>
      </div>
    </div>
    <div class="max-w-2xl mx-auto">${renderProgressBar("learn")}</div>
  `;
}

function prevQuestion() {
  if (currentIndex > 0) { currentIndex--; renderLearnMode(); }
}
function nextQuestion() {
  if (currentIndex < questions.length - 1) { currentIndex++; renderLearnMode(); } 
  else { renderEndScreen("learn"); }
}

function markAsLearned() {
  if (!learnedLearnMode.includes(currentIndex)) {
    learnedLearnMode.push(currentIndex);
    saveProgress();
  }
  nextQuestion();
}

function renderProgressBar(mode = "learn") {
  let learnedList = mode === "learn" ? learnedLearnMode : learnedTestMode;
  if(questions.length === 0) return "";
  
  const percent = Math.round((learnedList.length / questions.length) * 100);
  const color = mode === "learn" ? "bg-pink-500" : "bg-purple-500";
  const label = mode === "learn" ? "Postęp nauki" : "Wynik testu";

  return `
    <div class="mt-6 w-full">
      <div class="flex justify-between text-xs font-bold text-gray-500 mb-1">
        <span>${label}</span>
        <span>${percent}%</span>
      </div>
      <div class="w-full bg-gray-200 rounded-full h-4 overflow-hidden shadow-inner">
        <div class="${color} h-4 rounded-full transition-all duration-500 ease-out flex items-center justify-center text-[10px] text-white font-bold" style="width: ${percent}%;">
          ${percent > 5 ? percent + '%' : ''}
        </div>
      </div>
      <div class="text-xs text-center mt-1 text-gray-400">${learnedList.length} / ${questions.length}</div>
    </div>
  `;
}

// --- FUNKCJE TESTOWE ---

function renderTestOptions() {
  if (questions.length === 0) { alert("Wgraj plik najpierw! 🌸"); return; }
  
  const app = document.getElementById("app");
  app.innerHTML = `
    <div class="bg-white p-8 rounded-2xl shadow-xl border border-pink-100 fade-in max-w-lg mx-auto text-center">
      <h2 class="text-2xl font-bold text-pink-500 mb-4">Ustawienia testu</h2>
      
      <p class="text-gray-600 mb-6 text-sm">
        Aplikacja automatycznie wykryje typ pytań (jednokrotny/wielokrotny).
      </p>

      <div class="flex justify-center gap-4">
        <button onclick="renderHome()" class="text-gray-400 hover:text-gray-600 underline text-sm">Wróć</button>
        <button onclick="startTest()" class="bg-purple-400 hover:bg-purple-500 text-white font-bold py-3 px-8 rounded-full shadow-lg hover:-translate-y-1 transition">
            Start testu 🚀
        </button>
      </div>
    </div>
  `;
}

function startTest() {
  if (allLoadedQuestions.length === 0) { alert("Wgraj plik najpierw! 🌸"); return; }
  questions = [...allLoadedQuestions];
  isTestMode = true; 
  isLearnMode = false; // Wyłączamy tryb nauki
  currentIndex = 0;
  wrongQuestions = [];
  renderTestQuestion();
}

function renderTestQuestion() {
  const app = document.getElementById("app");
  isAnswerChecked = false; 

  // EKRAN KOŃCOWY
  if (currentIndex >= questions.length) {
    const score = questions.length - wrongQuestions.length;
    const percentage = Math.round((score / questions.length) * 100);
    
    if (percentage >= 50) triggerRainbowConfetti();

    let title = percentage < 50 ? "Głowa do góry! 🌸" : (percentage === 100 ? "Perfekcja! 👑" : "Gratulacje! 🎉");
    let message = percentage < 50 ? "Trening czyni mistrza. Spróbujmy jeszcze raz?" : "Jesteś niesamowita, księżniczko! 💖";

    app.innerHTML = `
      <div class="bg-white p-8 rounded-2xl shadow-xl text-center fade-in max-w-lg mx-auto border-2 border-pink-200">
        <h2 class="text-3xl font-bold text-pink-500 mb-2">${title}</h2>
        <p class="text-gray-600 mb-6">${message}</p>
        <div class="text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-purple-500 mb-2">${score} / ${questions.length}</div>
        
        <div class="bg-pink-50 p-4 rounded-xl border border-pink-100 mb-8 mt-6">
            <div class="flex flex-col gap-3">
                <button onclick="startTest()" class="bg-gradient-to-r from-pink-400 to-pink-500 hover:from-pink-500 hover:to-pink-600 text-white font-bold py-3 px-6 rounded-xl shadow-lg transition transform hover:-translate-y-1">🔄 Powtórz cały test</button>
                ${wrongQuestions.length > 0 ? `<button onclick="repeatWrongQuestions()" class="bg-yellow-400 hover:bg-yellow-500 text-white font-bold py-3 px-6 rounded-xl shadow transition hover:-translate-y-1">⚠️ Powtórz tylko błędy (${wrongQuestions.length})</button>` : ''}
            </div>
        </div>
        <button onclick="renderHome()" class="text-gray-400 hover:text-pink-500 underline text-sm">Menu główne</button>
      </div>
    `;
    saveProgress();
    return;
  }

  // PYTANIE
  const q = questions[currentIndex];
  const inputType = q.type === "multi" ? "checkbox" : "radio";
  const typeLabel = q.type === "multi" 
    ? "<span class='bg-purple-100 text-purple-600 px-2 py-1 rounded text-[10px] ml-2 border border-purple-200'>Wielokrotny wybór</span>" 
    : "<span class='bg-pink-100 text-pink-600 px-2 py-1 rounded text-[10px] ml-2 border border-pink-200'>Jedna odpowiedź</span>";

  // Wskazówka o klawiaturze
  const keyboardHint = isKeyboardMode 
    ? `<div class="text-xs text-gray-400 mt-2 italic text-center animate-pulse">⌨️ Wybierz [1-${q.answers.length}], Enter zatwierdź / dalej</div>` 
    : '';

  app.innerHTML = `
    <div class="bg-white p-6 rounded-2xl border-2 border-purple-100 shadow-xl fade-in max-w-2xl mx-auto">
      <div class="flex justify-between text-xs text-purple-400 mb-2 uppercase font-bold tracking-wider items-center">
        <span>Tryb Testu</span>
        <span>Pytanie ${currentIndex + 1} / ${questions.length}</span>
      </div>

      <div class="mb-4">
          <p class="font-bold text-xl text-gray-800 inline align-middle">${q.question}</p>
          ${typeLabel}
      </div>
      
      <div class="space-y-2">
        ${q.answers.map((a, i) => {
            const keyBadge = isKeyboardMode 
                ? `<span class="bg-gray-200 text-gray-600 text-[10px] font-mono px-1.5 py-0.5 rounded mr-2 border border-gray-300 font-bold">${i + 1}</span>` 
                : '';
            
            return `
              <label class="flex items-center bg-gray-50 p-4 rounded-xl cursor-pointer hover:bg-purple-50 border border-transparent hover:border-purple-200 transition group">
                <input type="${inputType}" name="answer" value="${i}" class="mr-3 w-5 h-5 accent-purple-500"> 
                ${keyBadge}
                <span class="group-hover:text-purple-700">${a.text}</span>
              </label>
            `;
        }).join("")}
      </div>

      ${keyboardHint}

      <div class="mt-8 flex justify-between items-center">
        <button onclick="renderHome()" class="text-gray-400 hover:text-gray-600 text-sm">Poddaję się</button>
        <button id="checkBtn" onclick="checkAnswer()" class="bg-green-400 hover:bg-green-500 text-white font-bold py-3 px-8 rounded-xl shadow-lg hover:-translate-y-1 transition">Sprawdzam ✨</button>
      </div>
    </div>
    <div class="max-w-2xl mx-auto">${renderProgressBar("test")}</div>
  `;
}

function checkAnswer() {
  const q = questions[currentIndex];
  const selected = Array.from(document.querySelectorAll('input[name="answer"]:checked')).map((i) => parseInt(i.value));

  if(selected.length === 0) { alert("Zaznacz odpowiedź, skarbie! 🌸"); return; }

  isAnswerChecked = true;

  const app = document.getElementById("app");
  const isCorrect = q.answers.every((a, i) => (a.correct && selected.includes(i)) || (!a.correct && !selected.includes(i)));

  let resultHTML = q.answers.map((a, i) => {
      let cls = "bg-gray-50 border-gray-100 text-gray-500"; 
      if (a.correct) cls = "bg-green-100 border-green-300 text-green-800 font-bold"; 
      else if (selected.includes(i) && !a.correct) cls = "bg-red-100 border-red-300 text-red-800 line-through"; 
      
      return `<div class="p-3 rounded-lg border my-2 ${cls} flex items-center">
                <span class="mr-2">${a.correct ? '✅' : (selected.includes(i) ? '❌' : '⚪')}</span> ${a.text}
              </div>`;
  }).join("");

  if (isCorrect) {
    if (!learnedTestMode.includes(currentIndex)) learnedTestMode.push(currentIndex);
  } else {
    wrongQuestions.push(currentIndex);
  }
  saveProgress();

  const keyboardHint = isKeyboardMode 
    ? `<div class="text-xs text-gray-400 mt-2 italic text-center animate-pulse">⌨️ Wciśnij Enter, aby przejść dalej</div>` 
    : '';

  app.innerHTML = `
    <div class="bg-white p-6 rounded-2xl border-2 ${isCorrect ? 'border-green-200' : 'border-red-200'} shadow-xl fade-in max-w-2xl mx-auto">
      <p class="font-bold text-xl text-gray-800 mb-4">${q.question}</p>
      
      <div class="mb-4">${resultHTML}</div>
      
      ${q.explanation ? `<div class="bg-blue-50 p-3 rounded-lg border border-blue-100 text-blue-800 text-sm mb-4">💡 ${q.explanation}</div>` : ""}
      
      <div class="text-center font-bold text-lg mb-4 ${isCorrect ? 'text-green-500' : 'text-red-400'}">
        ${isCorrect ? "Dobrze! 🎉" : "Ups, pomyłka 💔"}
      </div>
      <div class="sweet-message text-sm text-pink-400 text-center italic mb-6">
         ${getRandomSweetMessage(isCorrect ? "success" : "fail")}
      </div>
      
      ${keyboardHint}

      <div class="flex justify-end">
        <button id="nextBtn" onclick="nextTestQuestion()" class="bg-purple-400 hover:bg-purple-500 text-white font-bold py-3 px-8 rounded-xl shadow-lg">Dalej ➡️</button>
      </div>
    </div>
    <div class="max-w-2xl mx-auto">${renderProgressBar("test")}</div>
  `;
}

function nextTestQuestion() {
  if (currentIndex < questions.length - 1) {
    currentIndex++;
    renderTestQuestion();
  } else {
    currentIndex++; 
    renderTestQuestion();
  }
}

// --- Logika Zapisu i Resetu ---

function saveProgress() {
  const progress = {
    learnedLearnMode: learnedLearnMode,
    learnedTestMode: learnedTestMode,
    wrongQuestions: wrongQuestions,
  };
  localStorage.setItem("quizProgress", JSON.stringify(progress));
}

function loadProgress() {
  const progress = JSON.parse(localStorage.getItem("quizProgress"));
  if (progress) {
    learnedLearnMode = progress.learnedLearnMode || [];
    learnedTestMode = progress.learnedTestMode || [];
    wrongQuestions = progress.wrongQuestions || [];
  }
}

function resetAllProgress() {
  currentIndex = 0;
  learnedLearnMode = [];
  learnedTestMode = [];
  wrongQuestions = [];
  isTestMode = false;
  localStorage.removeItem("quizProgress");
  if(questions.length > 0) renderHome();
}

function repeatWrongQuestions() {
  if (wrongQuestions.length === 0) return;
  questions = wrongQuestions.map((index) => allLoadedQuestions[index]); 
  wrongQuestions = []; 
  currentIndex = 0;
  isTestMode = true;
  isLearnMode = false;
  alert(`Zaczynamy poprawę! Masz ${questions.length} pytań do powtórzenia. Powodzenia! 🍀`);
  renderTestQuestion();
}

function triggerRainbowConfetti() {
    const duration = 3000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };
    function randomInRange(min, max) { return Math.random() * (max - min) + min; }
    const interval = setInterval(function() {
        const timeLeft = animationEnd - Date.now();
        if (timeLeft <= 0) return clearInterval(interval);
        const particleCount = 50 * (timeLeft / duration);
        confetti(Object.assign({}, defaults, { particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }, colors: ['#ff0000', '#ffa500', '#ffff00', '#008000', '#0000ff', '#4b0082', '#ee82ee'] }));
        confetti(Object.assign({}, defaults, { particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }, colors: ['#ff0000', '#ffa500', '#ffff00', '#008000', '#0000ff', '#4b0082', '#ee82ee'] }));
    }, 250);
}

function renderEndScreen(mode) {
    // Dla trybu nauki
    const app = document.getElementById("app");
    app.innerHTML = `
    <div class="bg-white p-8 rounded-2xl shadow-xl text-center fade-in max-w-lg mx-auto border-2 border-pink-300">
      <h2 class="text-3xl font-bold text-pink-500 mb-4">Koniec pytań!</h2>
      <p class="text-gray-600 mb-8">Przeszłaś przez wszystkie fiszki w trybie nauki. Jesteś niesamowita! 🌸</p>
      <button onclick="renderHome()" class="bg-pink-400 hover:bg-pink-500 text-white font-bold py-3 px-8 rounded-full shadow-lg">Wróć do menu</button>
    </div>
  `;
}